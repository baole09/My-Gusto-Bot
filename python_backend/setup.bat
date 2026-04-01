@echo off
REM Quick setup script for GustoBot Python Backend (Windows)

echo 🚀 GustoBot Python Backend Setup
echo ================================

REM Check Python version
echo 📦 Checking Python version...
python --version
if errorlevel 1 (
    echo ❌ Python not found. Please install Python 3.11+
    exit /b 1
)

REM Create virtual environment
echo 🏗️ Creating virtual environment...
if not exist "venv" (
    python -m venv venv
    echo    ✅ Virtual environment created
) else (
    echo    ✅ Virtual environment already exists
)

REM Activate virtual environment
echo 🔌 Activating virtual environment...
call venv\Scripts\activate.bat
echo    ✅ Activated

REM Install dependencies
echo 📥 Installing Python dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo ❌ Failed to install dependencies
    exit /b 1
)
echo    ✅ Dependencies installed

REM Create .env if not exists
if not exist ".env" (
    echo ⚙️ Creating .env file...
    copy .env.example .env
    echo    ⚠️ IMPORTANT: Edit .env and add your API keys:
    echo       - OPENAI_API_KEY (from OpenAI Platform)
    echo       - GOOGLE_GENAI_API_KEY (optional Gemini fallback)
    echo       - REPLICATE_API_TOKEN (from Replicate)
    echo       - FIREBASE_CREDENTIALS_PATH (optional)
) else (
    echo    ✅ .env file already exists
)

echo.
echo ✅ Setup complete!
echo.
echo 🚀 To start the backend, run:
echo    python main.py
echo.
echo 📍 Backend will be available at: http://localhost:8000
echo 📚 API Documentation: http://localhost:8000/docs
