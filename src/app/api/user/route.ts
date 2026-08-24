import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '未登入' }, { status: 401 });
    }

    const { avatar, themeColor } = await req.json();

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: {
        ...(avatar !== undefined && { avatar }),
        ...(themeColor !== undefined && { themeColor }),
      },
    });

    return NextResponse.json({
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        avatar: updatedUser.avatar,
        themeColor: updatedUser.themeColor,
      },
    });
  } catch (error: any) {
    console.error('Update user preferences error:', error);
    return NextResponse.json(
      { error: error.message || '更新用戶設定失敗' },
      { status: 500 }
    );
  }
}
