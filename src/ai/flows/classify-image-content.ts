const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function classifyImageContent(imageDataUri: string): Promise<{ content_type: 'food' | 'fashion' | 'unknown' }> {
    try {
        const response = await fetch(`${PYTHON_BACKEND_URL}/api/classify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ photoDataUri: imageDataUri }),
        });
        if (!response.ok) return { content_type: 'unknown' };
        const data = await response.json();
        return { content_type: data.content_type ?? 'unknown' };
    } catch {
        return { content_type: 'unknown' };
    }
}
