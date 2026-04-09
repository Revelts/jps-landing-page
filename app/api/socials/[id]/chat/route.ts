import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

async function isAllowedToChat(socialId: number, userId: number): Promise<boolean> {
  // Host is always allowed
  const social = await query('SELECT created_by FROM socials WHERE id = $1', [socialId]);
  if (social.rows.length === 0) return false;
  if (social.rows[0].created_by === userId) return true;

  // Approved joiners can chat
  const join = await query(
    `SELECT id FROM social_joins WHERE social_id = $1 AND user_id = $2 AND status = 'approved'`,
    [socialId, userId]
  );
  return join.rows.length > 0;
}

// GET: Fetch chat messages (approved members and host only)
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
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

  const allowed = await isAllowedToChat(socialId, auth.user.id);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: 'You must be an approved member to view chat' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const after = searchParams.get('after'); // optional: fetch only messages after this ID

  let sql = `
    SELECT
      sc.id,
      sc.social_id,
      sc.user_id,
      sc.message,
      sc.created_at,
      u.name AS user_name
    FROM social_chats sc
    JOIN users u ON sc.user_id = u.id
    WHERE sc.social_id = $1
  `;
  const queryParams: any[] = [socialId];

  if (after) {
    queryParams.push(parseInt(after, 10));
    sql += ` AND sc.id > $${queryParams.length}`;
  }

  sql += ` ORDER BY sc.created_at ASC LIMIT 100`;

  const result = await query(sql, queryParams);

  return NextResponse.json({
    success: true,
    data: result.rows.map((r: any) => ({
      id: r.id,
      socialId: r.social_id,
      userId: r.user_id,
      userName: r.user_name,
      message: r.message,
      createdAt: r.created_at,
    })),
  });
}

// POST: Send a chat message (approved members and host only)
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

  const allowed = await isAllowedToChat(socialId, auth.user.id);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: 'You must be an approved member to send messages' },
      { status: 403 }
    );
  }

  let body: { message: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body' }, { status: 400 });
  }

  const msg = body.message?.trim();
  if (!msg) {
    return NextResponse.json(
      { success: false, message: 'Message cannot be empty' },
      { status: 400 }
    );
  }

  if (msg.length > 1000) {
    return NextResponse.json(
      { success: false, message: 'Message too long (max 1000 chars)' },
      { status: 400 }
    );
  }

  try {
    const result = await query(
      `INSERT INTO social_chats (social_id, user_id, message)
       VALUES ($1, $2, $3)
       RETURNING id, social_id, user_id, message, created_at`,
      [socialId, auth.user.id, msg]
    );

    const row = result.rows[0];
    return NextResponse.json(
      {
        success: true,
        data: {
          id: row.id,
          socialId: row.social_id,
          userId: row.user_id,
          userName: auth.user.name,
          message: row.message,
          createdAt: row.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Chat send error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to send message' },
      { status: 500 }
    );
  }
}
