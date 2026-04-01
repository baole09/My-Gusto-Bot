
export const dynamic = 'force-dynamic';

const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Proxy to Python backend
    const response = await fetch(`${PYTHON_BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`Backend error ${response.status}:`, text);
      throw new Error(`Backend error: ${response.status} ${text}`);
    }

    if (!response.body) {
      throw new Error('Response body is empty');
    }

    // Return streaming response
    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Accel-Buffering': 'no',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);

    const encoder = new TextEncoder();
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    const errorData = {
      type: 'error',
      error: `Backend failed: ${errorMessage}`,
    };

    return new Response(
      encoder.encode(`data: ${JSON.stringify(errorData)}\n\n`),
      {
        status: 500,
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  }
} 
