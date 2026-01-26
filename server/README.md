# PortfolioPro - AI Resume Analysis System

A complete 3-tier AI system for resume analysis and ATS scoring.

## 🚀 Features
- **3-Tier AI Analysis**: Cloud AI → Local AI → Rules-based ATS
- **Multiple File Support**: PDF, DOCX, DOC, TXT
- **Real-time Analysis**: Get ATS scores and feedback instantly
- **Professional Dashboard**: Track your resume performance

## 🏗️ Architecture
- **Backend**: Node.js + Express
- **AI**: Groq Cloud AI + Ollama Local AI + Rules Engine
- **Database**: Supabase (PostgreSQL + Storage)
- **File Processing**: PDF parsing + OCR fallback

## 📦 Quick Start
1. Extract this zip file
2. Navigate to `server` folder
3. Run: `npm install`
4. Copy `.env.example` to `.env`
5. Configure your API keys in `.env`
6. Run: `node index.cjs`
7. Open browser to `http://localhost:3001`

## 🔧 Configuration
See `.env.example` for required environment variables:
- `GROQ_API_KEY`: Get from https://console.groq.com
- `SUPABASE_*`: Your Supabase credentials
- `OLLAMA_*`: For local AI (optional)

## �� Project Structure

portfolio-pro/
├── server/ # Backend server
│ ├── ai-system/ # 3-tier AI system
│ ├── index.cjs # Main server file
│ ├── extractText.cjs # Resume text extraction
│ └── package.json # Dependencies
├── README.md # This file
├── AI_README.md # Detailed AI documentation
└── SETUP_GUIDE.md # Step-by-step setup
text


## 🌐 API Endpoints
- `POST /api/upload` - Upload resume
- `POST /api/ai-ats-check` - AI analysis
- `GET /api/ai-health` - System health
- `GET /api/test` - Server test

## 🤖 AI System Details
For detailed information about the 3-tier AI system, see [AI_README.md](AI_README.md).

## 📞 Support
- Check `AI_README.md` for troubleshooting
- Ensure all environment variables are set
- Verify API keys are valid

---
**Version**: 1.0.0  
**Last Updated**: $(date +%Y-%m-%d)
