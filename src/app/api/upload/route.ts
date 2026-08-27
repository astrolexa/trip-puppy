import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: '找不到上傳的檔案' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Create public/uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Generate unique filename to prevent overwrite
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    let originalName = file.name || 'image.png';
    // Clean original name to ensure filesystem safety
    originalName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
    
    const ext = path.extname(originalName) || '.png';
    const baseName = path.basename(originalName, ext);
    const filename = `${baseName}-${uniqueSuffix}${ext}`;
    const filePath = path.join(uploadsDir, filename);

    // Write buffer array to filesystem
    await writeFile(filePath, buffer);

    const fileUrl = `/uploads/${filename}`;
    return NextResponse.json({ url: fileUrl });
  } catch (error: any) {
    console.error('Upload API error:', error);
    return NextResponse.json({ error: error.message || '圖片上傳失敗' }, { status: 500 });
  }
}
