import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

// GET: Host sees all join requests; approved members see approved list
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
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

  // Check social exists
  const social = await query('SELECT created_by FROM socials WHERE id = $1', [socialId]);
  if (social.rows.length === 0) {
    return NextResponse.json({ success: false, message: 'Social not found' }, { status: 404 });
  }

  const isHost = social.rows[0].created_by === auth.user.id;

  // Host sees all requests, others see only approved
  const statusFilter = isHost
    ? `AND sj.status IN ('pending', 'approved', 'rejected')`
    : `AND sj.status = 'approved'`;

  const result = await query(
    `SELECT
       sj.id,
       sj.social_id,
       sj.user_id,
       sj.status,
       sj.message,
       sj.created_at,
       u.name AS user_name
     FROM social_joins sj
     JOIN users u ON sj.user_id = u.id
     WHERE sj.social_id = $1 ${statusFilter}
     ORDER BY sj.created_at ASC`,
    [socialId]
  );

  return NextResponse.json({
    success: true,
    isHost,
    data: result.rows.map((r: any) => ({
      id: r.id,
      socialId: r.social_id,
      userId: r.user_id,
      status: r.status,
      message: r.message,
      createdAt: r.created_at,
      userName: r.user_name,
    })),
  });
}
