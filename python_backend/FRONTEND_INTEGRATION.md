# Frontend Integration Guide

## Converting Next.js Frontend to Use Python Backend

Your Next.js frontend remains unchanged, but we need to update the API layer to communicate with the Python backend.

## Option 1: Update Next.js API Route (Recommended for Development)

Replace the content of `src/api/chat/route.ts`:

```typescript
/**
 * Proxy endpoint that forwards requests to Python backend.
 * This maintains the same interface for frontend components.
 */

export const dynamic = 'force-dynamic';

const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Forward request to Python backend
    const response = await fetch(`${PYTHON_BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: `Backend error: ${response.statusText}` }),
        { status: response.status }
      );
    }

    // Return streaming response
    return new Response(response.body, {
      status: response.status,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to reach backend' }),
      { status: 500 }
    );
  }
}
```

Add to `.env.local`:
```env
NEXT_PUBLIC_PYTHON_BACKEND_URL=http://localhost:8000
```

For production:
```env
NEXT_PUBLIC_PYTHON_BACKEND_URL=https://your-backend.example.com
```

## Option 2: Direct Frontend-to-Backend Calls

Update your chat component to call Python backend directly:

```typescript
// Example in src/components/app/chat-tab.tsx

export async function sendMessage(prompt: string, history: any[], imageDataUri?: string) {
  const response = await fetch('http://localhost:8000/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      history,
      photo_data_uri: imageDataUri,
    }),
  });

  // Handle streaming response
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader!.read();
    if (done) break;

    buffer += decoder.decode(value);
    const lines = buffer.split('\n');
    buffer = lines.pop() || ''; // Keep incomplete line

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          
          if (data.type === 'content') {
            // Update chat with streamed content
            yield { type: 'content', data: data.content };
          } else if (data.type === 'metadata') {
            // Handle image analysis results
            yield { type: 'metadata', data: data.metadata };
          } else if (data.type === 'error') {
            // Handle errors
            yield { type: 'error', data: data.error };
          }
        } catch (e) {
          console.error('Failed to parse response', e);
        }
      }
    }
  }
}
```

## Environment Setup

### Development

1. **Terminal 1 - Python Backend**:
```bash
cd python_backend
python main.py
```

Backend runs on `http://localhost:8000`

2. **Terminal 2 - Next.js Frontend**:
```bash
npm run dev
```

Frontend runs on `http://localhost:9002` (as configured in package.json)

### Production

1. Deploy Python backend to cloud platform (Google Cloud Run, Azure, AWS, etc.)
2. Update `NEXT_PUBLIC_PYTHON_BACKEND_URL` in production environment
3. Deploy Next.js with proper environment variable

## Response Format

The Python backend sends Server-Sent Events (SSE) with the following format:

### Content Stream
```json
{
  "type": "content",
  "content": "Text response chunk..."
}
```

### Image Metadata (when image is provided)
```json
{
  "type": "metadata",
  "metadata": {
    "contentType": "food",
    "timestamp": "2024-03-29T10:00:00",
    "recipes": [
      {
        "name": "Phở Bò",
        "ingredients": ["Thịt bò", "Cà phê rô"],
        "instructions": "1. Nấu nước dùng..."
      }
    ],
    "caption": "Một tô phở bò nóng...",
    "hashtags": "#phở #ẩmthực #việtnam"
  }
}
```

Or for fashion:
```json
{
  "type": "metadata",
  "metadata": {
    "contentType": "fashion",
    "timestamp": "2024-03-29T10:00:00",
    "outfitSuggestions": {
      "matches": ["Áo khoác denim", "Giày thể thao trắng"],
      "styleDescription": "Phong cách Casual..."
    },
    "caption": "Trang phục phong cách...",
    "hashtags": "#thời trang #style"
  }
}
```

### Error
```json
{
  "type": "error",
  "error": "Error message describing what went wrong"
}
```

## CORS Configuration

The Python backend already has CORS enabled for:
- `http://localhost:9002` (Next.js dev)
- `http://localhost:3000` (Next.js default)
- `*` (All origins for development)

For production, update `src/api/chat.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],  # Your production domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## Message History Format

Both frontend and backend use consistent message format:

```typescript
interface ChatMessage {
  role: "user" | "model";
  content: string;
}
```

This matches the original TypeScript implementation, so no UI changes are needed.

## Testing the Integration

1. Start Python backend: `python main.py`
2. Start Next.js: `npm run dev`
3. Open `http://localhost:9002`
4. Test chat without image ✅
5. Test chat with image ✅
6. Check browser console for streaming responses

## Debugging

### Enable Verbose Logging

Add to Python backend `main.py`:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Check Network Requests

In browser DevTools:
1. Network tab → filter by "api/chat"
2. Look for SSE response with chunked data
3. Check for CORS errors in Console

### Backend Logs

Watch Python backend console for:
- API requests received
- Image processing
- Gemini API calls
- Firebase operations

## Migration Checklist

- [ ] Python backend running and tested
- [ ] `.env.local` configured with `NEXT_PUBLIC_PYTHON_BACKEND_URL`
- [ ] Next.js API route updated to proxy requests
- [ ] Test basic chat works
- [ ] Test image uploads work
- [ ] Test streaming responses appear correctly
- [ ] Test image analysis (food/fashion detection)
- [ ] Test recipe suggestions appear
- [ ] Test outfit suggestions appear
- [ ] Test in production environment
- [ ] Update CI/CD pipelines if applicable

## Rollback Plan

If you need to go back to TypeScript backend:

1. Keep the original TypeScript code in a branch
2. Revert API route to original
3. Run `npm run genkit:dev` instead of Python backend

```bash
git checkout main -- src/api/chat/route.ts
npm run genkit:dev
```

## Performance Notes

- Python backend is typically faster than TypeScript Genkit for CPU-bound operations
- Streaming is maintained for real-time responses
- Image processing is the same (uses same Replicate API)
- Gemini API calls are now more optimized with Python SDK

## Support & Issues

For problems with integration:

1. Check Python backend is running: `curl http://localhost:8000/health`
2. Check Next.js can reach backend from console
3. Review CORS headers in Network tab
4. Check `.env` variables are set correctly
5. Look at Python backend console for errors

---

Your frontend UI remains 100% unchanged. You're just swapping out the backend! 🎉
