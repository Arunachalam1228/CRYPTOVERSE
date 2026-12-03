# Session Handoff & Knowledge Transfer

**Repository:** `Cryptoverse`  
**Current Branch:** `bugfix`  
**Date:** 2026-11-08  
**Purpose:** Provides context, findings, and current state to onboard another agent or continue this work in a new chat session without redundant analysis.

---

## 1. Project Overview & Architecture

Cryptoverse is a cryptocurrency tracking and AI/ML analysis dashboard consisting of three layers:

1. **Frontend (`Cryptoverse-main/Code`)**:
   - React 18 SPA built with Vite.
   - UI: Ant Design (`antd`) and Chart.js via `react-chartjs-2`.
   - Data fetching & state: Redux Toolkit Query (`@reduxjs/toolkit/query/react`) communicating with Coinranking API (via RapidAPI).
   - Features: Market overview, coin details, price charts, experimental ML price prediction card, and a Gemini AI-powered chatbot widget.

2. **Node.js Gateway (`Cryptoverse-main/Code/server`)**:
   - Express server running on port `3001`.
   - Handles `/api/chat` (interfacing with Google Gemini `@google/genai` and fetching contextual market data from CoinGecko search/markets APIs).
   - Proxies `/api/predict/:coin` requests to the Python ML prediction service on port `8000`.

3. **Python ML Microservice (`Cryptoverse-main/Code/prediction-service`)**:
   - FastAPI application running on port `8000` via Uvicorn.
   - Historical daily market prices fetched from CoinGecko (`/coins/{coin_id}/market_chart`).
   - Runs a `RandomForestRegressor` model predicting price direction/returns.

---

## 2. Work Done in This Session

1. **In-Depth Codebase Audit**:
   - Audited React frontend components, state management, and charting routines.
   - Evaluated Express backend API endpoints, error handling, and Gemini AI pipeline.
   - Audited the Python FastAPI machine learning pipeline, data preparation, feature engineering, and inference workflow.
   - Analyzed repository configuration, build setup, dependencies, and environment files.

2. **Branch Management**:
   - Created and checked out new git branch: **`bugfix`** (branched off `main`).

3. **Issue Tracking Documentation**:
   - Created and structured [`bugtracker.md`](file:///d:/CRYPTOVERSE/bugtracker.md) at the workspace root, cataloging 12 discrete flaws tagged by severity:
     - **Security:** Exposed API keys (`BUG-001`), open CORS (`BUG-002`), unescaped HTML parsing XSS risk (`BUG-003`).
     - **ML / Prediction:** Target temporal lookahead leakage (`BUG-004`), cold model retraining on request threads causing CPU spikes/DoS (`BUG-005`), lack of caching for CoinGecko 429 rate limits (`BUG-006`).
     - **Frontend:** Unstable list keys using `uuidv4()` inside `.map()` render blocks (`BUG-007`), redundant state mirroring of RTK Query (`BUG-008`), reverse chronological charting (`BUG-009`), unsafe nested access on volume stats (`BUG-010`), unused imports and navbar gaps (`BUG-011`).
     - **Deployment:** Hardcoded Vite dev proxy dependency breaking static production builds (`BUG-012`).

---

## 3. Current Git & File Status

- **Branch:** `bugfix`
- **Key Files Created/Modified:**
  - [`bugtracker.md`](file:///d:/CRYPTOVERSE/bugtracker.md) (Created, untracked)
  - [`HANDOFF.md`](file:///d:/CRYPTOVERSE/HANDOFF.md) (This file)
  - `Cryptoverse-main/Code/.env` (Modified working tree)

---

## 4. Priority Action Items for the Next Agent

When picking up this codebase, start with these prioritized tasks:

1. **Security Remediation (BUG-001 - COMPLETED)**:
   - Root [`.gitignore`](file:///d:/CRYPTOVERSE/.gitignore) created protecting `.env*`, `node_modules/`, and Python caches.
   - Removed `Cryptoverse-main/Code/.env` and `Cryptoverse-main/Code/server/.env` from Git staging/tracking without deleting files from local disk (retaining keys as requested).
   - Added template files `Code/.env.example` and `Code/server/.env.example`.

2. **Fix High-Impact React UI Bugs**:
   - In [`CryptoDetails.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/CryptoDetails.jsx), replace `key={uuidv4()}` with stable IDs/titles, remove the redundant `useState`/`useEffect` mirroring of `coinHistoryData`, and sanitize HTML in descriptions with `DOMPurify`.
   - In [`LineChart.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/LineChart.jsx), ensure history data is ordered chronologically before rendering.

3. **Fix ML Service Performance & Data Leakage**:
   - In [`prediction-service/model.py`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/prediction-service/model.py):
     - Correct the lookahead target alignment: `target = returns.shift(-1)`.
     - Prevent retraining 500 decision trees per user request: add caching or save/load trained models.
     - Add in-memory TTL caching for CoinGecko market data to stop 429 rate-limiting.

4. **Verify & Test**:
   - Run backend: `node server/server.js` (port 3001).
   - Run prediction service: `uvicorn main:app --port 8000` (in `prediction-service`).
   - Run frontend: `npm run dev` in `Cryptoverse-main/Code`.
