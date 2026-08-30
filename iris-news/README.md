# IRIS: News Aggregator and AI Synthesis Platform

I built IRIS (Intelligence, Research, Insight, Synthesis) to tackle the problem of information overload in fast-moving news cycles. Instead of manually sifting through dozens of RSS feeds and regional outlets, IRIS continuously aggregates dispatches, scores articles for relevance and clickbait, and synthesizes multi-source coverage into cohesive editorial briefings with verified citations.

---

## Architecture and Design

The platform is split into three decoupled services communicating over HTTP REST APIs:

```
[React Frontend] (Port 5173)
       │
       ├─► [Node.js Aggregator Service] (Port 5000) ──► RSS Feeds & Language Translation
       │                                                      │
       │                                                      ▼
       └─► [Django REST Backend] (Port 8000) ◄────────────────┘
                 │
                 ├─► SQLite Database (FeedSource, ScrapedArticle, GeneratedArticle, Ads)
                 └─► Gemini 2.5 Flash Synthesis & Vector Embeddings (with NLP fallback)
```

1. **Frontend (`frontend`)**: Built with React and Vite. It provides a dark glassmorphic reader interface, customizable topic feeds, an editorial briefing generator with footnote citation highlights, and a self-serve advertiser portal.
2. **Aggregator Service (`node-service`)**: An Express service utilizing `rss-parser` and `node-cron`. It handles concurrent feed parsing, rule-based clickbait scoring, multi-language detection, and dispatching daily digest emails.
3. **Core API & Database (`django-service`)**: Built with Django and Django REST Framework. It manages data persistence, JWT authentication with brute-force lockout protection, semantic vector search, editorial ad approval workflows with payment verification, and the AI synthesis pipeline.

---

## Running Locally

To run the entire system locally, start each service in its own terminal window.

### 1. Django REST Backend (Port 8000)

Navigate to the `django-service` directory, activate the Python environment, configure your environment variables, and run migrations:

```bash
cd django-service

# Activate the virtual environment
.\venv\Scripts\activate

# Set required environment variables
$env:SECRET_KEY="your-local-development-secret-key"
$env:DEBUG="True"
$env:ALLOWED_HOSTS="127.0.0.1,localhost"
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"

# Initialize a clean database and apply migrations
python manage.py migrate

# Seed initial feed sources (TechCrunch, Wired, CNBC Finance, CNBC Healthcare)
python manage.py seed_sources

# Optional: Seed sample regional and multilingual dispatches
python seed_indian_news.py
python seed_multilingual_news.py

# Start the API server
python manage.py runserver
```

The Django REST API will be accessible at `http://127.0.0.1:8000/api/`.

### 2. Node.js Aggregator Service (Port 5000)

In a second terminal, start the ingestion service:

```bash
cd node-service
npm start
```

This starts the Express aggregator on `http://localhost:5000`, which schedules background feed parsing and provides translation endpoints.

### 3. React Frontend (Port 5173)

In a third terminal, start the Vite development server:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser to launch the reader interface.

---

## AI Synthesis and Fallback Mode

To enable true generative synthesis with live citations, set your Gemini API key before starting the Django service:

```powershell
$env:GEMINI_API_KEY="your-gemini-api-key"
python manage.py runserver
```

If `GEMINI_API_KEY` is omitted, the backend seamlessly switches to an internal deterministic NLP synthesizer and TF-IDF embedding simulator. This generates structured executive summaries, key highlights, and footnote citations directly from parsed article text, ensuring the application remains completely functional offline or without external API keys.

---

## Core Capabilities

- **Automated RSS Ingestion**: Parses incoming RSS XML feeds, extracts full text and hero imagery, and evaluates clickbait patterns.
- **Multilingual Support**: Detects regional language scripts (Hindi, Tamil, Telugu, Bengali, etc.) and provides English translations alongside sentiment indicators.
- **Multi-Source Synthesis**: Select multiple stories on any topic to generate a unified editorial briefing with clickable footnote citations linking back to original sources.
- **Self-Serve Advertising & Safety Moderation**: Advertisers submit campaigns through a dedicated portal with automated keyword safety guardrails, admin pricing review, and verified checkout before going live on the front page.
- **Export Formats**: Download generated synthesis briefings as clean Markdown files or standalone HTML pages.

