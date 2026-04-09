import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await authenticateUser();
  if (!auth.success || !auth.user) {
    return NextResponse.json(
      { success: false, message: 'Authentication required' },
      { status: 401 }
    );
  }

  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ success: false, message: 'Invalid social ID' }, { status: 400 });
  }

  try {
    // Fetch the social to check ownership
    const existing = await query('SELECT id, created_by FROM socials WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return NextResponse.json({ success: false, message: 'Social not found' }, { status: 404 });
    }

    const social = existing.rows[0];
    const isOwner = social.created_by === auth.user.id;
    const isAdmin = auth.user.role === 'Admin';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM socials WHERE id = $1', [id]);

    return NextResponse.json({ success: true, message: 'Social deleted' });
  } catch (error) {
    console.error('Delete social error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete social' },
      { status: 500 }
    );
  }
}
