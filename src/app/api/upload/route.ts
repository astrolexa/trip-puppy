import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { put } from '@vercel/blob';
import { getCurrentUser, isDemoUser, DEMO_READONLY_MESSAGE } from '@/lib/auth';

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Stores an uploaded image and returns its public URL.
 * On Vercel the filesystem is read-only, so files go to Vercel Blob when
 * BLOB_READ_WRITE_TOKEN is set; local/Docker runs fall back to public/uploads.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '未登入' }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: '找不到上傳的檔案' }, { status: 400 });
    }
    if (!file.type.startsWith('image/') || file.size > MAX_BYTES) {
      return NextResponse.json({ error: '僅接受 5MB 以內的圖片' }, { status: 400 });
    }

    const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, '') || '.png';
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`uploads/${filename}`, file, { access: 'public' });
      return NextResponse.json({ url: blob.url });
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, filename), Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json({ error: '圖片上傳失敗' }, { status: 500 });
  }
}
