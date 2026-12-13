import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getCurrentUser, isDemoUser, DEMO_READONLY_MESSAGE } from '@/lib/auth';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ activityId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '未登入' }, { status: 401 });
    }
    if (isDemoUser(user)) {
      return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
    }

    const { activityId } = await params;
    const { dayId, time, title, description, locationName, bookingUrl, bookingTag, category, sequence, cost, currency } = await req.json();

    if (!title) {
      return NextResponse.json({ error: '標題不能為空' }, { status: 400 });
    }

    const activity = await db.activity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      return NextResponse.json({ error: '找不到該活動' }, { status: 404 });
    }

    const updated = await db.activity.update({
      where: { id: activityId },
      data: {
        dayId,
        time,
        title,
        description,
        locationName,
        bookingUrl,
        bookingTag,
        category,
        cost: cost !== undefined ? (cost !== null && cost !== '' ? Number(cost) : null) : undefined,
        currency: currency !== undefined ? currency : undefined,
        sequence: sequence !== undefined ? Number(sequence) : undefined,
      },
    });

    return NextResponse.json({ success: true, activity: updated });
  } catch (error) {
    console.error('Error updating activity:', error);
    return NextResponse.json({ error: '更新活動失敗' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ activityId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '未登入' }, { status: 401 });
    }
    if (isDemoUser(user)) {
      return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
    }

    const { activityId } = await params;

    const activity = await db.activity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      return NextResponse.json({ error: '找不到該活動' }, { status: 404 });
    }

    await db.activity.delete({
      where: { id: activityId },
    });

    return NextResponse.json({ success: true, message: '活動已刪除' });
  } catch (error) {
    console.error('Error deleting activity:', error);
    return NextResponse.json({ error: '刪除活動失敗' }, { status: 500 });
  }
}
