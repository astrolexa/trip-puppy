import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getCurrentUser, isDemoUser, DEMO_READONLY_MESSAGE } from '@/lib/auth';

export async function GET() {
  try {
    const trip = await db.trip.findFirst({
      include: {
        days: {
          include: {
            activities: {
              orderBy: {
                sequence: 'asc',
              },
            },
          },
          orderBy: {
            dayNumber: 'asc',
          },
        },
      },
    });

    if (!trip) {
      return NextResponse.json({ error: '找不到旅程' }, { status: 404 });
    }

    return NextResponse.json(trip);
  } catch (error) {
    console.error('Error fetching itinerary:', error);
    return NextResponse.json({ error: '獲取行程失敗' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '未登入' }, { status: 401 });
    }
    if (isDemoUser(user)) {
      return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
    }

    const { dayId, time, title, description, locationName, bookingUrl, bookingTag, category, cost, currency } = await req.json();

    if (!dayId || !title) {
      return NextResponse.json({ error: '缺少必要欄位（天ID與標題）' }, { status: 400 });
    }

    const day = await db.itineraryDay.findUnique({
      where: { id: dayId },
    });

    if (!day) {
      return NextResponse.json({ error: '找不到該天日程' }, { status: 404 });
    }

    const lastActivity = await db.activity.findFirst({
      where: { dayId },
      orderBy: { sequence: 'desc' },
    });

    const newSequence = lastActivity ? lastActivity.sequence + 1 : 0;

    const activity = await db.activity.create({
      data: {
        dayId,
        time,
        title,
        description,
        locationName,
        bookingUrl,
        bookingTag,
        category,
        cost: cost !== undefined && cost !== null && cost !== '' ? Number(cost) : null,
        currency: currency || 'EUR',
        sequence: newSequence,
      },
    });

    return NextResponse.json({ success: true, activity });
  } catch (error) {
    console.error('Error creating activity:', error);
    return NextResponse.json({ error: '新增活動失敗' }, { status: 500 });
  }
}
