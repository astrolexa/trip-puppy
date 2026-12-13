import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getCurrentUser, isDemoUser, DEMO_READONLY_MESSAGE } from '@/lib/auth';

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '未登入' }, { status: 401 });
    }
    if (isDemoUser(user)) {
      return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
    }

    const { tripId, title, coverImage, summary } = await req.json();

    if (!tripId) {
      return NextResponse.json({ error: '缺少必要欄位：tripId' }, { status: 400 });
    }

    const updated = await db.trip.update({
      where: { id: tripId },
      data: {
        title,
        coverImage,
        summary,
      },
    });

    return NextResponse.json({ success: true, trip: updated });
  } catch (error) {
    console.error('Error updating trip:', error);
    return NextResponse.json({ error: '更新旅程資訊失敗' }, { status: 500 });
  }
}
