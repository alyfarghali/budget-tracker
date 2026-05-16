# Budget Tracker

A full-stack personal finance app with AI-powered tax estimation, spending coaching, credit score optimization, and Power BI export.

## Quick Start

### 1. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
uvicorn main:app --reload
```

Backend runs at: http://localhost:8000

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```

App runs at: http://localhost:5173

## Getting an Anthropic API Key

1. Go to https://console.anthropic.com
2. Create an account and go to API Keys
3. Create a new key and paste it into `backend/.env`

## Features

- **Profile Setup** — Enter your accounts, credit cards, debit cards with full details
- **Dashboard** — Net worth, debt, credit utilization, spending charts
- **Transactions** — Log expenses by date/vendor/category/card; food tracks quantity + cost per unit
- **Earnings & Tax** — AI estimates your federal/state tax and take-home pay
- **AI Coach** — Spending analysis, stop-spending warnings, credit score ML optimizer, purchase evaluator
- **Export** — Download Excel (.xlsx) or CSV; connect to Power BI

## Power BI Connection

- **Excel**: Download from Export page → open in Power BI Desktop
- **Live CSV**: Get Data → Web → `http://localhost:8000/export/csv/1`

## Tech Stack

- Frontend: React + TypeScript + Tailwind CSS + Recharts
- Backend: Python + FastAPI + SQLite + SQLAlchemy
- AI: Claude claude-sonnet-4-6 (Anthropic)
- ML: scikit-learn (credit score optimizer)
- Export: openpyxl (Excel), csv (Power BI)
