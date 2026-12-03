# Cryptoverse Bug Tracker & Code Issues

This document tracks identified bugs, vulnerabilities, architecture flaws, and fixes applied across the codebase.

---

## 1. Critical & Security Issues

### BUG-001: Committed Gemini & RapidAPI Keys in Environment Files
- **Severity:** Critical
- **Status:** Resolved
- **Location:** `Cryptoverse-main/Code/server/.env`, `Cryptoverse-main/Code/.env`
- **Resolution:** Added root [`.gitignore`](file:///d:/CRYPTOVERSE/.gitignore), untracked `.env` files from Git, and provided `.env.example` templates.

### BUG-002: Overly Permissive CORS Policy in Prediction Microservice
- **Severity:** High
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/prediction-service/main.py`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/prediction-service/main.py), [`Cryptoverse-main/Code/server/server.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/server/server.js)
- **Resolution:** Restricted FastAPI and Express CORS origins to local development origins or `ALLOWED_ORIGINS` / `CORS_ORIGINS` environment variables, and limited FastAPI methods to `GET, OPTIONS`.

### BUG-003: Unsanitized HTML Rendering (XSS Risk) & Invalid DOM Nesting
- **Severity:** Medium / High
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/src/components/CryptoDetails.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/CryptoDetails.jsx)
- **Resolution:** Added `DOMPurify.sanitize(...)` before `HTMLReactParser`, guarded missing descriptions, and moved parsed HTML out of `<Title level={3}>` into a `<div>`.

---

## 2. Machine Learning & Prediction Flaws

### BUG-004: Target-Feature Temporal Lookahead Leakage
- **Severity:** High
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/prediction-service/model.py`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/prediction-service/model.py), [`Cryptoverse-main/Code/server/lib/predictionService.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/server/lib/predictionService.js)
- **Resolution:** Aligned features at day `t` to predict `target = returns.shift(-1)` (next day `t + 1`) during training and used the final day's features (`latest_features`) for tomorrow's forecast.

### BUG-005 & BUG-006: Per-Request Retraining & Missing External API Caching
- **Severity:** High
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/prediction-service/model.py`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/prediction-service/model.py), [`Cryptoverse-main/Code/server/lib/chatService.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/server/lib/chatService.js), [`Cryptoverse-main/Code/server/lib/predictionService.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/server/lib/predictionService.js)
- **Resolution:** Added thread-safe 10-minute in-memory TTL caches for CoinGecko market chart data and prediction results, plus a 2-minute TTL cache and coin-query extraction in `getMarketData()`.

---

## 3. Frontend Architecture & React Anti-Patterns

### BUG-007 & BUG-008: Unstable List Keys & Redundant RTK Query Mirroring
- **Severity:** Medium
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/src/components/CryptoDetails.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/CryptoDetails.jsx)
- **Resolution:** Replaced `uuidv4()` keys with stable identifiers (`title` and link keys), removed redundant `useState`/`useEffect` mirroring `coinHistoryData`, and removed debug `console.log`.

### BUG-009: Reverse Chronological Order in Price History Chart
- **Severity:** Medium
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/src/components/LineChart.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/LineChart.jsx)
- **Resolution:** Sorted history chronologically ascending by `timestamp` and styled Chart.js axes/legend for the NIO dark theme.

### BUG-010: Potential Runtime Crash on Missing Nested Properties / `millify` Inputs
- **Severity:** Medium
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/src/components/CryptoDetails.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/CryptoDetails.jsx), [`Cryptoverse-main/Code/src/components/Cryptocurrencies.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/Cryptocurrencies.jsx), [`Cryptoverse-main/Code/src/components/Home.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/Home.jsx), [`Cryptoverse-main/Code/src/utils/formatters.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/utils/formatters.js)
- **Resolution:** Added error/empty guards, optional chaining, and `safeMillify()` so `null`/`undefined` API values never throw runtime errors.

### BUG-011: Unused Imports, Active Nav State, and ESLint Config
- **Severity:** Low
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/src/components/Navbar.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/components/Navbar.jsx), [`Cryptoverse-main/Code/src/App.jsx`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/src/App.jsx), [`Cryptoverse-main/Code/.eslintrc.cjs`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/.eslintrc.cjs)
- **Resolution:** Cleaned up unused imports, added `useLocation()` active styling and mobile menu auto-close matching the 1000px CSS breakpoint, added fallback route in `App.jsx`, and configured ESLint.

---

## 4. Deployment & Infrastructure

### BUG-012: Production & Vercel Serverless Compatibility
- **Severity:** High
- **Status:** Resolved
- **Location:** [`Cryptoverse-main/Code/vercel.json`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/vercel.json), [`Cryptoverse-main/Code/api/chat.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/api/chat.js), [`Cryptoverse-main/Code/api/health.js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/api/health.js), [`Cryptoverse-main/Code/api/predict/[coin].js`](file:///d:/CRYPTOVERSE/Cryptoverse-main/Code/api/predict/%5Bcoin%5D.js)
- **Resolution:** Added Vercel SPA rewrites, Vercel Node.js serverless functions for `/api/health`, `/api/chat`, and `/api/predict/[coin]` (with a zero-dependency JS Random Forest model that fits well inside Vercel's 250 MB serverless limit and optionally proxies to `PREDICTION_API_URL`), plus optional `VITE_API_BASE_URL` support.
