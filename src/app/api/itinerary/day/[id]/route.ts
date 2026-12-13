import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser, isDemoUser, DEMO_READONLY_MESSAGE } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: '無權限修改行程標題' }, { status: 403 });
    }
    if (isDemoUser(user)) {
      return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
    }

    const { title } = await request.json();

    // Type casting logic to accommodate Next.js 15 params Promise signature
    const resolvedParams = await params;
    const { id } = resolvedParams as any;

    if (!id) {
      return NextResponse.json({ error: '缺少 dayId' }, { status: 400 });
    }

    const updatedDay = await prisma.itineraryDay.update({
      where: { id: id },
      data: { title: title || null },
    });

    return NextResponse.json({ day: updatedDay });
  } catch (error) {
    console.error('Error updating day title:', error);
    return NextResponse.json(
      { error: '更新失敗' },
      { status: 500 }
    );
  }
}
