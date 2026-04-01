#!/bin/bash
# Quick setup script for GustoBot Python Backend

set -e

echo "🚀 GustoBot Python Backend Setup"
echo "================================"

# Check Python version
echo "📦 Checking Python version..."
python_version=$(python --version 2>&1 || python3 --version 2>&1)
echo "   Found: $python_version"

# Create virtual environment
echo "🏗️ Creating virtual environment..."
if [ ! -d "venv" ]; then
    python -m venv venv
    echo "   ✅ Virtual environment created"
else
    echo "   ✅ Virtual environment already exists"
fi

# Activate virtual environment
echo "🔌 Activating virtual environment..."
source venv/bin/activate || . venv/Scripts/activate
echo "   ✅ Activated"

# Install dependencies
echo "📥 Installing Python dependencies..."
pip install -r requirements.txt
echo "   ✅ Dependencies installed"

# Create .env if not exists
if [ ! -f ".env" ]; then
    echo "⚙️ Creating .env file..."
    cp .env.example .env
    echo "   ⚠️  IMPORTANT: Edit .env and add your API keys:"
    echo "      - OPENAI_API_KEY (from OpenAI Platform)"
    echo "      - GOOGLE_GENAI_API_KEY (optional Gemini fallback)"
    echo "      - REPLICATE_API_TOKEN (from Replicate)"
    echo "      - FIREBASE_CREDENTIALS_PATH (optional)"
else
    echo "   ✅ .env file already exists"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "🚀 To start the backend, run:"
echo "   python main.py"
echo ""
echo "📍 Backend will be available at: http://localhost:8000"
echo "📚 API Documentation: http://localhost:8000/docs"
