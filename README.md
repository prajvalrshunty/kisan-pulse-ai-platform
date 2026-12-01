# KISAN PULSE AI

**Know Your Market. Predict Your Price. Sell Smarter.**

A real-data-powered Karnataka APMC & AGMARKNET agricultural crop price intelligence and 5-day forecasting platform built with **React + Vite**, **TypeScript**, **Tailwind CSS**, **Recharts**, **IndexedDB**, and **Vercel Serverless Functions**.

---

## Verified Government Data Sources

| Source | Role | Integration Status | Auth / Notes |
| --- | --- | --- | --- |
| **KRAMA / Krishimaratavahini** (`krama.karnataka.gov.in`) | Primary Live & Multi-Month Historical Karnataka APMC Prices (174 markets, 271 commodities) | Active via `/api/krama` | Public Dept. of Agricultural Marketing portal; minimal serverless proxy handles IIS CORS headers |
| **SUJALA-III LRI / KAPC** (`sujala3lri.karnataka.gov.in`) | Live Karnataka Daily Snapshot & Master Codes | Active via `/api/sujala` | Public ASMX service (`GetAPMCMasters`, `GetMarketPriceFromKAPC`) |
| **AGMARKNET 2.0** (`api.agmarknet.gov.in`) | Authoritative Karnataka District-to-Market Registry (32 districts, 167 markets) | Metadata Active via `/api/agmarknet?action=karnataka-metadata` | Price report endpoints require interactive CAPTCHA (`TOKEN_OR_CAPTCHA_REQUIRED`) and are not bypassed |
| **data.gov.in OGD API** (`9ef84268-d588-465a-a308-a864a43d0070`) | Optional AGMARKNET Cross-Verification | Ready via `/api/agmarknet?action=records` | Requires server-side `DATA_GOV_API_KEY` env var |
| **Open-Meteo** (`api.open-meteo.com`) | Historical & 5-day District Weather Context | Active (browser direct) | Free, no API key required |

---

## Forecasting Methodology

- **Consistent Series Isolation**: Separates `(market, commodity, variety, grade)` series so incompatible varieties or units are never mixed.
- **Unit Normalization**: All prices normalized to **INR/quintal**.
- **Minimum History Guard**: Requires at least **14 distinct dated observations** (`INSUFFICIENT DATA` / `FORECAST UNAVAILABLE` otherwise — zero fabricated history).
- **Walk-Forward Validation**: Chronologically evaluates 4 models (`Holt Damped Exponential Smoothing`, `Ridge-ARX`, `Gradient Boosted Trees`, `Differenced AR(3)`) across expanding out-of-sample origins and computes **MAE, RMSE, MAPE, sMAPE, WAPE**.
- **Empirical Uncertainty & Reliability**: Prediction intervals are derived from out-of-sample walk-forward horizon errors, and reliability scores reflect validation accuracy, sample size, data freshness, and recent volatility.

---

## Local Setup & Testing

```bash
# 1. Install dependencies
npm install

# 2. Optional: configure data.gov.in API key in .env.local
cp .env.example .env.local

# 3. Start local dev server (includes /api/* middleware)
npm run dev

# 4. Run unit tests & production build
npm test
npm run build
```

### API Connection Testing Commands

```bash
# Test KRAMA Karnataka catalog
curl "http://localhost:5173/api/krama?action=catalog"

# Test KRAMA Tomato (code 78) multi-month historical + live records
curl "http://localhost:5173/api/krama?action=history&commodityCode=78&months=4"

# Test SUJALA-III live snapshot
curl "http://localhost:5173/api/sujala"

# Test AGMARKNET Karnataka district/market metadata
curl "http://localhost:5173/api/agmarknet?action=karnataka-metadata"
```

---

## Vercel Deployment

1. Push this directory (`kisan-pulse-ai-platform`) to a Git repository or deploy via Vercel CLI (`npx vercel --prod`).
2. In **Vercel Project Settings -> Environment Variables**, optionally add `DATA_GOV_API_KEY` (never prefix with `VITE_`).
3. Vercel automatically builds the React + Vite frontend (`dist/`) and deploys `/api/krama.ts`, `/api/sujala.ts`, and `/api/agmarknet.ts` as Serverless Functions per `vercel.json`.
