export const dynamic = 'force-dynamic';
export const maxDuration = 120; // IDM-VTON can take up to 2 minutes

const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function POST(req: Request) {
  try {
    const { personImageUri, clothingImageUri, garmentDescription } = await req.json();

    if (!personImageUri || !clothingImageUri) {
      return Response.json({ error: 'Thiếu ảnh người mặc hoặc trang phục.' }, { status: 400 });
    }

    const backendRes = await fetch(`${PYTHON_BACKEND_URL}/api/tryon-generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        person_data_uri: personImageUri,
        clothing_data_uri: clothingImageUri,
        garment_description: garmentDescription || 'a piece of clothing',
      }),
      signal: AbortSignal.timeout(115_000),
    });

    if (!backendRes.ok) {
      const text = await backendRes.text().catch(() => '');
      return Response.json({ error: text || `Backend error ${backendRes.status}` }, { status: backendRes.status });
    }

    const data = await backendRes.json();
    return Response.json({ imageUri: data.image_uri });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi tạo ảnh thử đồ.';
    return Response.json({ error: message }, { status: 500 });
  }
}
