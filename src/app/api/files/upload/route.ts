import { NextResponse } from 'next/server';
import { convex, mutationRef, queryRef } from '@/lib/convex';

// POST — upload a file to Convex storage
// Body: multipart form-data with "file" and "path" fields
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const path = formData.get('path') as string | null;

    if (!file || !path) {
      return NextResponse.json({ error: 'file and path required' }, { status: 400 });
    }

    // 1. Get upload URL from Convex
    const uploadUrl = await convex().mutation(mutationRef('files:generateUploadUrl'), {});

    // 2. Upload the file bytes to Convex storage
    const uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/pdf' },
      body: await file.arrayBuffer(),
    });

    if (!uploadRes.ok) {
      return NextResponse.json({ error: 'Upload to storage failed' }, { status: 502 });
    }

    const { storageId } = await uploadRes.json();

    // 3. Save file metadata
    await convex().mutation(mutationRef('files:saveFile'), { storageId, path });

    // 4. Get the public URL
    const url = await convex().query(queryRef('files:getFileUrl'), { path });

    return NextResponse.json({ success: true, url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('File upload error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
