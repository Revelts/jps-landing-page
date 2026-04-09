import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

// POST: Request to join a social meet
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await authenticateUser();
  if (!auth.success || !auth.user) {
    return NextResponse.json(
      { success: false, message: 'Authentication required' },
      { status: 401 }
    );
  }

  const socialId = parseInt(params.id, 10);
  if (isNaN(socialId)) {
    return NextResponse.json({ success: false, message: 'Invalid social ID' }, { status: 400 });
  }

  // Check social exists and user isn't the host
  const social = await query('SELECT id, created_by, total_spots FROM socials WHERE id = $1', [
    socialId,
  ]);
  if (social.rows.length === 0) {
    return NextResponse.json({ success: false, message: 'Social not found' }, { status: 404 });
  }

  if (social.rows[0].created_by === auth.user.id) {
    return NextResponse.json(
      { success: false, message: 'You are the host of this meet' },
      { status: 400 }
    );
  }

  // Check approved spots not exceeded
  const approvedCount = await query(
    `SELECT COUNT(*) FROM social_joins WHERE social_id = $1 AND status = 'approved'`,
    [socialId]
  );
  const approved = parseInt(approvedCount.rows[0].count, 10);
  if (approved >= social.rows[0].total_spots) {
    return NextResponse.json({ success: false, message: 'This meet is full' }, { status: 400 });
  }

  let body: { message?: string } = {};
  try {
    body = await request.json();
  } catch {
    /* optional body */
  }

  try {
    const result = await query(
      `INSERT INTO social_joins (social_id, user_id, status, message)
       VALUES ($1, $2, 'pending', $3)
       ON CONFLICT (social_id, user_id)
       DO UPDATE SET status = CASE
         WHEN social_joins.status = 'rejected' THEN 'pending'
         ELSE social_joins.status
       END, message = EXCLUDED.message, updated_at = NOW()
       RETURNING id, status`,
      [socialId, auth.user.id, body.message || null]
    );

    const row = result.rows[0];
    return NextResponse.json(
      { success: true, data: { id: row.id, status: row.status } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Join error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to request join' },
      { status: 500 }
    );
  }
}

// DELETE: Cancel own join request
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await authenticateUser();
  if (!auth.success || !auth.user) {
    return NextResponse.json(
      { success: false, message: 'Authentication required' },
      { status: 401 }
    );
  }

  const socialId = parseInt(params.id, 10);
  if (isNaN(socialId)) {
    return NextResponse.json({ success: false, message: 'Invalid social ID' }, { status: 400 });
  }

  try {
    const result = await query(
      `DELETE FROM social_joins WHERE social_id = $1 AND user_id = $2 RETURNING id`,
      [socialId, auth.user.id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Join request not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'Join request cancelled' });
  } catch (error) {
    console.error('Cancel join error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to cancel join request' },
      { status: 500 }
    );
  }
}
