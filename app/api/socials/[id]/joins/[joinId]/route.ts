import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

// PATCH: Host approves or rejects a join request
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; joinId: string } }
) {
  const auth = await authenticateUser();
  if (!auth.success || !auth.user) {
    return NextResponse.json(
      { success: false, message: 'Authentication required' },
      { status: 401 }
    );
  }

  const socialId = parseInt(params.id, 10);
  const joinId = parseInt(params.joinId, 10);
  if (isNaN(socialId) || isNaN(joinId)) {
    return NextResponse.json({ success: false, message: 'Invalid ID' }, { status: 400 });
  }

  // Only the host can approve/reject
  const social = await query('SELECT created_by FROM socials WHERE id = $1', [socialId]);
  if (social.rows.length === 0) {
    return NextResponse.json({ success: false, message: 'Social not found' }, { status: 404 });
  }

  if (social.rows[0].created_by !== auth.user.id) {
    return NextResponse.json(
      { success: false, message: 'Only the host can approve or reject requests' },
      { status: 403 }
    );
  }

  let body: { status: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body' }, { status: 400 });
  }

  if (!['approved', 'rejected'].includes(body.status)) {
    return NextResponse.json(
      { success: false, message: 'Status must be "approved" or "rejected"' },
      { status: 400 }
    );
  }

  try {
    const result = await query(
      `UPDATE social_joins SET status = $1, updated_at = NOW()
       WHERE id = $2 AND social_id = $3
       RETURNING id, status, user_id`,
      [body.status, joinId, socialId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Join request not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Approve/reject error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update join request' },
      { status: 500 }
    );
  }
}
