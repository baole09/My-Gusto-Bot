import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { pageId, pageToken, imageDataUri, caption, hashtags } = await req.json();

    if (!pageId || !pageToken || !imageDataUri) {
      return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
    }

    // Parse data URI
    const matches = imageDataUri.match(/^data:([^;]+);base64,([\s\S]+)$/);
    if (!matches) {
      return NextResponse.json({ error: 'invalid_image' }, { status: 400 });
    }
    const mimeType = matches[1];
    const imageBuffer = Buffer.from(matches[2], 'base64');

    // Compose message
    const hashtagText = typeof hashtags === 'string' ? hashtags : (Array.isArray(hashtags) ? hashtags.join(' ') : '');
    const message = [caption, hashtagText].filter(Boolean).join('\n\n');

    const formData = new FormData();
    formData.append('source', new Blob([imageBuffer], { type: mimeType }), 'photo.jpg');
    formData.append('message', message);
    formData.append('access_token', pageToken);

    const fbRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/photos`, {
      method: 'POST',
      body: formData,
    });

    const fbData = await fbRes.json();

    if (!fbRes.ok || fbData.error) {
      const msg = fbData.error?.message ?? 'Đăng thất bại.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    // Build permalink from post_id: "{page_id}_{post_id}"
    const postId: string = fbData.post_id ?? fbData.id ?? '';
    const parts = postId.split('_');
    const permalink = parts.length === 2
      ? `https://www.facebook.com/${parts[0]}/posts/${parts[1]}`
      : `https://www.facebook.com/${postId}`;

    return NextResponse.json({ success: true, postId, permalink });
  } catch (err) {
    console.error('[Facebook post]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
