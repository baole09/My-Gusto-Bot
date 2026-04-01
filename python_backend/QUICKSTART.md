# GustoBot Python Backend - Quick Start

## 🚀 Get Started in 5 Minutes

### Windows Users

```bash
# 1. Run setup (one time)
setup.bat

# 2. Activate virtual environment
venv\Scripts\activate.bat

# 3. Edit .env with your API keys
# Then start the backend
python main.py
```

### Mac/Linux Users

```bash
# 1. Run setup (one time)
bash setup.sh

# 2. Start the backend
python main.py
```

## 📋 Prerequisites

- Python 3.11+ ([Download](https://www.python.org/downloads/))
- OpenAI API Key ([Get here](https://platform.openai.com/api-keys))
- Replicate API Token ([Get here](https://replicate.com/account/api-tokens))

## 🔑 Get Your API Keys

### 1. OpenAI API

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Click "Create API Key"
3. Copy the key
4. Paste into `.env` as `OPENAI_API_KEY`

### 2. Replicate API

1. Go to [Replicate Dashboard](https://replicate.com/account/api-tokens)
2. Create new token
3. Copy the token
4. Paste into `.env` as `REPLICATE_API_TOKEN`

### 3. Firebase (Optional)

1. Download service account JSON from Firebase Console
2. Set `FIREBASE_CREDENTIALS_PATH` in `.env`

## ⚙️ Configuration

Edit `.env`:

```env
OPENAI_API_KEY=your_key_here
REPLICATE_API_TOKEN=your_token_here
FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json
ENVIRONMENT=development
```

## ✅ Run the Backend

```bash
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

## 🧪 Test the Backend

### Health Check

```bash
curl http://localhost:8000/health
```

Response:
```json
{"status": "ok", "service": "GustoBot API"}
```

### Test Chat Endpoint

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Xin chào",
    "history": []
  }'
```

You should see streaming SSE responses.

## 📚 API Documentation

Once running, visit:
- **Swagger Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🐳 Docker Setup

### Build Image

```bash
docker build -t gustobot-backend .
```

### Run Container

```bash
docker run -p 8000:8000 \
  -e OPENAI_API_KEY=your_key \
  -e REPLICATE_API_TOKEN=your_token \
  gustobot-backend
```

### Or Use Docker Compose

```bash
docker compose up
```

## 🌐 Connect Frontend

Update your Next.js frontend to point to this backend:

### Option 1: Update .env.local

```
NEXT_PUBLIC_PYTHON_BACKEND_URL=http://localhost:8000
```

### Option 2: Update API route

Edit `src/api/chat/route.ts` to proxy to `http://localhost:8000/api/chat`

## 🛠️ Development

### Virtual Environment

Activate before development:

```bash
# Windows
venv\Scripts\activate.bat

# Mac/Linux
source venv/bin/activate
```

### Install Dev Dependencies

```bash
pip install -r requirements.txt
```

### Code Structure

```
src/
├── ai/              # AI flows and tools
├── api/             # API endpoints
├── models/          # Pydantic schemas
└── utils/           # Helper functions
```

### Add New Flow

1. Create file in `src/ai/flows/my_flow.py`
2. Define async function
3. Import in `src/api/chat.py`
4. Add to chat endpoint logic

## 📝 Logs & Debugging

### Enable Debug Logging

Add to `main.py`:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Check Backend Status

```bash
curl -v http://localhost:8000/health
```

### Monitor Responses

```bash
# See raw streaming response
curl -N http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt": "test"}'
```

## ⚠️ Troubleshooting

### "Port already in use"
```bash
# Kill process using port 8000
# Windows:
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Mac/Linux:
lsof -i :8000
kill -9 <PID>
```

### "Module not found"
```bash
# Reinstall dependencies
pip install -r requirements.txt --upgrade
```

### "API Key not found"
```bash
# Check .env exists and has correct keys
cat .env

# Or set environment variable directly
export OPENAI_API_KEY=your_key
python main.py
```

### CORS errors from frontend
- Check frontend URL is in CORS origins (see `main.py`)
- Ensure backend is running on 8000
- Check Network tab in DevTools for CORS headers

## 🚀 Next Steps

1. ✅ Backend running locally
2. ✅ Test with curl or Postman
3. Update Next.js frontend to use backend
4. Test complete flow (chat, images, streams)
5. Deploy to production

## 📞 Support

- Check [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) for TypeScript → Python differences
- See [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md) for frontend setup
- Read [README.md](README.md) for full documentation

---

**You're all set!** 🎉 Now connect your Next.js frontend and enjoy your Python-powered GustoBot backend!
