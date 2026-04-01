# GustoBot Python Backend

Python backend for GustoBot chatbot using **FastAPI**, **OpenAI API**, and **Firebase**.

This Python backend replaces the original TypeScript Genkit backend while maintaining 100% compatibility with the Next.js frontend.

## Architecture Overview

```
NextJS Frontend (React) ←→ FastAPI Backend (Python)
                          ├── OpenAI API (primary LLM)
                          ├── Google Gemini API (fallback)
                          ├── Replicate API (Image transformation)
                          └── Firebase (User data)
```

## Features

- ✅ **AI Flows**: Image classification, caption generation, outfit matching, recipe suggestions
- ✅ **Streaming Responses**: Real-time chat with Server-Sent Events (SSE)
- ✅ **Image Analysis**: Process images as data URIs from frontend
- ✅ **Multi-language Support**: Vietnamese expert mode
- ✅ **CORS Enabled**: Works seamlessly with Next.js frontend
- ✅ **Firebase Integration**: Save and retrieve user interactions

## Project Structure

```
python_backend/
├── main.py                    # FastAPI application entry point
├── requirements.txt           # Python dependencies
├── .env.example              # Environment variables template
│
└── src/
    ├── config.py             # Configuration settings
    ├── models/
    │   └── schemas.py        # Pydantic models for validation
    ├── ai/
    │   ├── openai_genkit_equivalent.py  # OpenAI-first AI wrapper
    │   ├── gemini_fallback.py    # Shared Gemini fallback utilities
    │   ├── flows/            # AI flow definitions
    │   │   ├── classify_image_content.py
    │   │   ├── generate_image_caption.py
    │   │   ├── suggest_outfit_matching.py
    │   │   ├── suggest_recipe_from_image.py
    │   │   └── transform_image_style.py
    │   └── tools/            # AI tools for context
    │       ├── recipe_tool.py
    │       └── style_tool.py
    ├── api/
    │   └── chat.py           # Chat endpoint
    └── utils/
        └── firebase.py       # Firebase manager
```

## Setup Instructions

### 1. Install Dependencies

```bash
cd python_backend
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

**Required environment variables:**
- `OPENAI_API_KEY` - Get from [OpenAI Platform](https://platform.openai.com/api-keys)
- `GOOGLE_GENAI_API_KEY` - Optional Gemini fallback key
- `REPLICATE_API_TOKEN` - Get from [Replicate](https://replicate.com/account/api-tokens)
- `FIREBASE_CREDENTIALS_PATH` - Path to your Firebase service account JSON (optional)

### 3. Run the Server

```bash
# Development mode (with auto-reload)
python main.py

# Or using uvicorn directly
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at `http://localhost:8000`

## API Endpoints

### Health Check

```http
GET /health
```

### Chat (Streaming)

```http
POST /api/chat
Content-Type: application/json

{
  "prompt": "Bạn có thể giới thiệu về ẩm thực Việt không?",
  "history": [
    {"role": "user", "content": "Xin chào"},
    {"role": "model", "content": "Xin chào!"}
  ],
  "photo_data_uri": "data:image/jpeg;base64,..."
}
```

**Response** (Server-Sent Events):
```
data: {"type": "content", "content": "Ẩm thực Việt Nam..."}
data: {"type": "content", "content": " là độc đáo..."}
data: {"type": "metadata", "metadata": {"contentType": "food", "recipes": [...]}}
```

## Frontend Integration

### Update Next.js API Route

Replace `src/api/chat/route.ts` to proxy requests to Python backend:

```typescript
export async function POST(req: Request) {
  const body = await req.json();
  
  const response = await fetch('http://localhost:8000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  return response;
}
```

Or connect directly in components:

```typescript
const response = await fetch('http://localhost:8000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    prompt: userMessage,
    history: chatHistory,
    photo_data_uri: imageDataUri? 
  })
});

const reader = response.body?.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader!.read();
  if (done) break;
  
  const text = decoder.decode(value);
  const lines = text.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.slice(6));
      if (data.type === 'content') {
        // Handle streamed content
        console.log(data.content);
      } else if (data.type === 'metadata') {
        // Handle metadata from image analysis
        console.log(data.metadata);
      }
    }
  }
}
```

## AI Flows Explanation

### 1. Image Classification
- Classifies images as "food", "fashion", or "unknown"
- Used to determine which flows to trigger

### 2. Caption Generation
- Generates Vietnamese captions for images
- Produces relevant hashtags

### 3. Outfit Matching
- Analyzes fashion images
- Suggests matching items based on color theory (100+ rules)
- Returns Vietnamese style descriptions

### 4. Recipe Suggestions
- Identifies Vietnamese dishes
- Generates detailed recipes with ingredients
- Provides traditional cooking instructions

### 5. Image Style Transformation
- Uses Replicate + Stability AI SDXL
- Applies artistic styles (anime, vintage, oil painting, etc.)
- Returns transformed image as data URI

## Multi-language Support

All prompts are in Vietnamese as per the original design. To add English or other languages:

1. Update prompts in flow files
2. Add language parameter to chat request
3. Update system prompts based on language selection

## Deployment

### Docker

Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
CMD ["python", "main.py"]
```

Build and run:
```bash
docker build -t gustobot-backend .
docker run -p 8000:8000 \
  -e OPENAI_API_KEY=your_key \
  -e REPLICATE_API_TOKEN=your_token \
  gustobot-backend
```

### Cloud Platforms

The backend is compatible with:
- **Google Cloud Run**: `gcloud run deploy gustobot-backend --source .`
- **Azure Container Instances**: Configure with Docker image
- **AWS Lambda** (with ServerlessFramework)
- **DigitalOcean App Platform**

## API Key Costs

- **OpenAI API**: Depends on the selected model
- **Google Gemini API**: Optional fallback
- **Replicate API**: ~$0.025 per image (SDXL)
- **Firebase**: Free tier covers most use cases

## Troubleshooting

### Import Errors After Installation

Ensure dependencies are installed:
```bash
pip install -r requirements.txt --upgrade
```

### CORS Issues

If frontend can't reach backend:
- Check CORS origins in `main.py`
- Ensure backend is running on correct port
- Use proxy in frontend if needed

### Image Processing

- Images must be valid data URIs with proper MIME types
- Max recommended size: 5MB
- Supported formats: JPEG, PNG, WebP

### Firebase Errors

If Firebase isn't configured, the app continues without user data storage. To enable:
1. Download Firebase service account JSON
2. Set `FIREBASE_CREDENTIALS_PATH` in `.env`
3. Enable Firestore in Firebase console

## Next Steps

1. ✅ Backend setup complete
2. Update Next.js frontend to point to Python backend
3. Test end-to-end flow
4. Deploy backend to your hosting platform
5. Update frontend to use deployed backend URL

## License

Same as main GustoBot project
