import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authenticateUser } from '@/lib/auth-middleware';

export const dynamic = 'force-dynamic';

// GET: Fetch upcoming social meets sorted by date
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    let sql = `
      SELECT
        s.id,
        s.venue,
        s.location,
        TO_CHAR(s.event_date, 'YYYY-MM-DD') AS event_date,
        TO_CHAR(s.event_time, 'HH24:MI') AS event_time,
        s.total_spots,
        s.price,
        s.description,
        s.booking_proof_url,
        s.created_by,
        u.name AS host_name,
        s.created_at,
        (SELECT COUNT(*) FROM social_joins sj WHERE sj.social_id = s.id AND sj.status = 'approved')::int AS approved_count
      FROM socials s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE 1=1
    `;

    if (!all) {
      sql += ` AND s.event_date >= CURRENT_DATE`;
    }

    sql += ` ORDER BY s.event_date ASC, s.event_time ASC`;

    const result = await query(sql);

    const socials = result.rows.map((row: any) => ({
      id: row.id,
      venue: row.venue,
      location: row.location,
      eventDate: row.event_date,
      eventTime: row.event_time,
      totalSpots: row.total_spots,
      price: row.price,
      description: row.description,
      bookingProofUrl: row.booking_proof_url,
      createdBy: row.created_by,
      hostName: row.host_name,
      createdAt: row.created_at,
      approvedCount: row.approved_count,
    }));

    return NextResponse.json({ success: true, data: socials, count: socials.length });
  } catch (error) {
    console.error('Get socials error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch socials' },
      { status: 500 }
    );
  }
}

// POST: Create a new social meet (requires auth)
export async function POST(request: NextRequest) {
  const auth = await authenticateUser();
  if (!auth.success || !auth.user) {
    return NextResponse.json(
      { success: false, message: 'Authentication required' },
      { status: 401 }
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body' }, { status: 400 });
  }

  const {
    venue,
    location,
    event_date,
    event_time,
    total_spots,
    price,
    description,
    booking_proof_url,
  } = body;

  // Validate required fields
  if (
    !venue ||
    !location ||
    !event_date ||
    !event_time ||
    !total_spots ||
    price === undefined ||
    price === null ||
    !booking_proof_url
  ) {
    return NextResponse.json(
      { success: false, message: 'All required fields must be filled' },
      { status: 400 }
    );
  }

  if (Number(total_spots) < 1) {
    return NextResponse.json(
      { success: false, message: 'Total spots must be at least 1' },
      { status: 400 }
    );
  }

  if (Number(price) < 0) {
    return NextResponse.json(
      { success: false, message: 'Price cannot be negative' },
      { status: 400 }
    );
  }

  // Validate date is not in the past
  const today = new Date().toISOString().split('T')[0];
  if (event_date < today) {
    return NextResponse.json(
      { success: false, message: 'Event date cannot be in the past' },
      { status: 400 }
    );
  }

  try {
    const result = await query(
      `INSERT INTO socials (venue, location, event_date, event_time, total_spots, price, description, booking_proof_url, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, venue, location,
         TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
         TO_CHAR(event_time, 'HH24:MI') AS event_time,
         total_spots, price, description, booking_proof_url, created_by, created_at`,
      [
        venue.trim(),
        location.trim(),
        event_date,
        event_time,
        Number(total_spots),
        Number(price),
        description?.trim() || null,
        booking_proof_url,
        auth.user.id,
      ]
    );

    const row = result.rows[0];
    return NextResponse.json(
      {
        success: true,
        data: {
          id: row.id,
          venue: row.venue,
          location: row.location,
          eventDate: row.event_date,
          eventTime: row.event_time,
          totalSpots: row.total_spots,
          price: row.price,
          description: row.description,
          bookingProofUrl: row.booking_proof_url,
          createdBy: row.created_by,
          createdAt: row.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create social error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create social meet' },
      { status: 500 }
    );
  }
}
