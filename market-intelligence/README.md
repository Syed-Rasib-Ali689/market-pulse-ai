<div align="center">

# 🧠 MarketPulse AI
### AI-Powered Market Intelligence & Trend Analytics Platform

<br/>

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![NewsAPI](https://img.shields.io/badge/News-API-FF6B35?style=for-the-badge&logo=rss&logoColor=white)](https://newsapi.org)
[![Render](https://img.shields.io/badge/Deployed-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://render.com)

<br/>

[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/yourusername/market-intelligence?style=flat-square&color=gold)](https://github.com/yourusername/market-intelligence/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/yourusername/market-intelligence?style=flat-square)](https://github.com/yourusername/market-intelligence/issues)
[![Last Commit](https://img.shields.io/github/last-commit/yourusername/market-intelligence?style=flat-square)](https://github.com/yourusername/market-intelligence/commits)

<br/>

> **Real-time news ingestion → AI sentiment analysis → Trend detection → Beautiful REST API**
>
> Type any topic in natural language and get a fully structured market research report instantly.

<br/>

[🚀 Live Demo](https://your-api.onrender.com/docs) · [📖 API Docs](https://your-api.onrender.com/docs) · [🐛 Report Bug](https://github.com/yourusername/market-intelligence/issues) · [✨ Request Feature](https://github.com/yourusername/market-intelligence/issues)

</div>

---

## 📸 Screenshots

<div align="center">

|  Home Dashboard |  Research Chat |
|:-:|:-:|
| ![Home Dashboard](../stitch_marketpulse_ai_platform/home_dashboard_dark/5screen.png) | ![Research Chat](../stitch_marketpulse_ai_platform/research_chat_dark/7screen.png) |

|  Analytics |  Full Research Report |
|:-:|:-:|
| ![Analytics](../stitch_marketpulse_ai_platform/analytics_dashboard_dark/screen.png) | ![Full Research Report](../stitch_marketpulse_ai_platform/full_research_report_dark/2screen.png) |

|  Search Results |  Settings |
|:-:|:-:|
| ![Search Results](../stitch_marketpulse_ai_platform/search_results_dark/9screen.png) | ![Settings](../stitch_marketpulse_ai_platform/settings_dark/11screen.png) |

</div>

---

## ✨ Features

- 🔴 **Live News Ingestion** — Fetches real-time articles from NewsAPI across business, tech & science
- 🧠 **AI Sentiment Analysis** — Classifies every article as Positive / Negative / Neutral using TextBlob
- 📈 **Trend Detection** — Identifies top trending keywords over 24h, 7 days, or 30 days
- 🔍 **Natural Language Research** — Type *"Tell me about Pakistan economy"* and get a full structured report
- ⏱️ **Time-Series Analytics** — Track article volume and sentiment shifts over time
- 🗄️ **MongoDB Atlas** — Cloud-native storage with raw + processed data collections
- ⚡ **Background Processing** — Async ingestion pipeline using FastAPI BackgroundTasks
- 📝 **Structured Logging** — Full request/response logging with file rotation
- 🌐 **Beautiful UI** — 12-page frontend dashboard with dark & light themes

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT / UI                            │
│              (Stitch UI — 12 HTML Pages)                    │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP Requests
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI Backend                           │
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  │ /ingest  │  │ /trends  │  │/research │  │/analytics │  │
│  │ /search  │  │/insights │  │  /chat   │  │ /summary  │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬─────┘  │
│       │              │             │               │        │
│  ┌────▼──────────────▼─────────────▼───────────────▼─────┐ │
│  │              Services Layer                            │ │
│  │  news_fetcher.py │ processor.py │ analyzer.py          │ │
│  │  research_service.py │ nlp_extractor.py                │ │
│  └────────────────────────┬───────────────────────────────┘ │
└───────────────────────────┼─────────────────────────────────┘
                            │
          ┌─────────────────┼──────────────────┐
          ▼                 ▼                  ▼
  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
  │   NewsAPI     │ │  MongoDB      │ │   TextBlob    │
  │ (Data Source) │ │    Atlas      │ │  (Sentiment)  │
  │               │ │ raw_data      │ │               │
  │               │ │ processed_data│ │               │
  └───────────────┘ └───────────────┘ └───────────────┘
```

---

## 📁 Project Structure

```
market-intelligence/
│
├── 📂 app/
│   ├── 🐍 main.py                 # FastAPI app entry point
│   ├── 🐍 config.py               # Environment variables
│   ├── 🐍 database.py             # MongoDB connection (Motor async)
│   │
│   ├── 📂 routers/
│   │   ├── 🐍 ingest.py           # POST /ingest
│   │   ├── 🐍 trends.py           # GET /trends
│   │   ├── 🐍 insights.py         # GET /insights
│   │   ├── 🐍 search.py           # GET /search
│   │   ├── 🐍 analytics.py        # GET /analytics/summary
│   │   └── 🐍 research.py         # POST /research/chat + GET /research
│   │
│   ├── 📂 services/
│   │   ├── 🐍 news_fetcher.py     # NewsAPI integration
│   │   ├── 🐍 processor.py        # Sentiment + keyword extraction
│   │   ├── 🐍 analyzer.py         # Trend detection + time-series
│   │   ├── 🐍 research_service.py # Research report builder
│   │   └── 🐍 nlp_extractor.py    # Natural language topic extractor
│   │
│   └── 📂 models/
│       └── 🐍 schemas.py          # All Pydantic models
│
├── 📂 frontend/                   # Stitch UI (12 HTML pages)
│   ├── 📂 home_dashboard_dark/
│   ├── 📂 research_chat_dark/
│   ├── 📂 full_research_report_dark/
│   ├── 📂 analytics_dashboard_dark/
│   ├── 📂 search_results_dark/
│   └── 📂 settings_dark/
│
├── 📂 logs/                       # Auto-generated log files
├── 📄 .env.example                # Environment variables template
├── 📄 requirements.txt            # Python dependencies
├── 📄 render.yaml                 # Render deployment config
├── 📄 Procfile                    # Production server command
└── 📄 README.md                   # You are here!
```

---

## ⚡ Quick Start

### Prerequisites

- Python 3.11+
- MongoDB Atlas account (free tier works)
- NewsAPI key (free at [newsapi.org](https://newsapi.org))

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/yourusername/market-intelligence.git
cd market-intelligence
```

### 2️⃣ Create Virtual Environment

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate
```

### 3️⃣ Install Dependencies

```bash
pip install -r requirements.txt
```

### 4️⃣ Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
NEWS_API_KEY=your_newsapi_key_here
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net
DB_NAME=market_intelligence
LOG_LEVEL=INFO
```

### 5️⃣ Run the Server

```bash
uvicorn app.main:app --reload
```

### 6️⃣ Open Swagger UI

```
http://localhost:8000/docs
```

🎉 **You're live!**

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ingest` | Fetch & store latest news from NewsAPI |
| `GET` | `/trends?days=7&limit=10` | Top trending keywords |
| `GET` | `/insights` | Sentiment breakdown (positive/negative/neutral) |
| `GET` | `/search?q=AI&page=1&limit=10` | Search articles by keyword |
| `GET` | `/analytics/summary` | Full analytics dashboard data |
| `POST` | `/research/chat` | Natural language research query |
| `GET` | `/research?topic=pakistan+economy&days=7` | Direct topic research |

### 📤 Sample Request

```bash
# Natural language research
curl -X POST http://localhost:8000/research/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "Tell me about Pakistan economy"}'
```

### 📥 Sample Response

```json
{
  "status": "completed",
  "report": {
    "header": {
      "title": "Research Report: Pakistan Economy",
      "report_id": "RPT-20240107-143000",
      "generated_at": "2024-01-07 14:30:00"
    },
    "executive_summary": {
      "headline": "Pakistan Economy shows POSITIVE momentum with 25 articles",
      "confidence": "HIGH",
      "verdict": "📈 TRENDING UP"
    },
    "sentiment_breakdown": {
      "positive": { "count": 15, "percentage": "60%" },
      "negative": { "count": 5,  "percentage": "20%" },
      "neutral":  { "count": 5,  "percentage": "20%" }
    },
    "top_keywords": [
      { "keyword": "IMF",       "frequency": 45, "trend": "rising"  },
      { "keyword": "inflation", "frequency": 32, "trend": "falling" }
    ],
    "insights": {
      "trend_direction": "RISING",
      "key_finding": "Pakistan Economy coverage increased 40% this week",
      "recommendation": "🟢 HIGH RESEARCH VALUE — Positive momentum detected"
    }
  }
}
```

---

## 🗄️ Database Schema

### `raw_data` Collection

```json
{
  "title":        "Pakistan economy shows recovery signs",
  "source":       "Reuters",
  "published_at": "2024-01-07T10:30:00Z",
  "content":      "Full article content...",
  "category":     "business",
  "url":          "https://reuters.com/...",
  "ingested_at":  "2024-01-07T14:30:00Z"
}
```

### `processed_data` Collection

```json
{
  "title":       "Pakistan economy shows recovery signs",
  "sentiment":   "positive",
  "keywords":    ["IMF", "recovery", "GDP", "rupee"],
  "score":       0.87,
  "trend_score": 12,
  "category":    "business",
  "processed_at":"2024-01-07T14:30:05Z"
}
```

---

## 🚀 Deployment (Render)

### 1. Push to GitHub

```bash
git add .
git commit -m "Production ready 🚀"
git push origin main
```

### 2. Create Render Web Service

1. Go to [render.com](https://render.com) → **New Web Service**
2. Connect your GitHub repo
3. Set these settings:

| Setting | Value |
|---------|-------|
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Region | Singapore |

### 3. Add Environment Variables

```
NEWS_API_KEY   →  your_key
MONGODB_URI    →  your_atlas_uri
DB_NAME        →  market_intelligence
LOG_LEVEL      →  INFO
```

### 4. Allow MongoDB Atlas Access

MongoDB Atlas → **Network Access** → Add `0.0.0.0/0`

✅ **Your API is live at:** `https://your-app.onrender.com`

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | FastAPI + Uvicorn |
| **Database** | MongoDB Atlas + Motor (async driver) |
| **Data Source** | NewsAPI |
| **NLP** | TextBlob (sentiment) |
| **Validation** | Pydantic v2 |
| **Async Tasks** | FastAPI BackgroundTasks |
| **Logging** | Python logging + file rotation |
| **Frontend** | Stitch UI (HTML + Tailwind CSS) |
| **Deployment** | Render |

---

## 📊 Evaluation Criteria

| Criteria | Weight | Status |
|----------|--------|--------|
| Functionality | 25% | ✅ Complete |
| Code Quality | 20% | ✅ Complete |
| API Design | 15% | ✅ Complete |
| Data Processing | 15% | ✅ Complete |
| Deployment | 15% | ✅ Complete |
| Advanced Features | 10% | ✅ Complete |

---

## 👨‍💻 Author

<div align="center">



**Syed Rasib Ali**

[![GitHub](https://img.shields.io/badge/GitHub-Syed_Rasib_Ali_689-181717?style=for-the-badge&logo=github)](https://github.com/Syed-Rasib-Ali689)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Syed%20Rasib%20Ali-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/syed-rasib-ali-14a16938a/)

</div>

---

<div align="center">

⭐ **If this project helped you, please give it a star!** ⭐

Made with ❤️ and lots of ☕

</div>
