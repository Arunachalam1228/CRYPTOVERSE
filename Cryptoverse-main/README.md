# Cryptoverse AI — Updated Project

This package preserves your original React/Vite Cryptoverse interface and adds a Python ML prediction service for 10 coins.

## Run on Windows (3 terminals)

### Terminal 1 — Python prediction service
```powershell
cd Code\prediction-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Test `http://127.0.0.1:8000/api/health`.

### Terminal 2 — Node/Express backend
```powershell
cd Code\server
npm install
copy .env.example .env
```
Edit `Code\server\.env` and set `GEMINI_API_KEY=your_actual_key` (optional for price prediction, required for Gemini chat explanations). Then:
```powershell
npm run dev
```
Test `http://localhost:3001/api/health` and `http://localhost:3001/api/predict/bitcoin`.

### Terminal 3 — React frontend
```powershell
cd Code
copy .env.example .env
```
Edit `Code\\.env` and add your own RapidAPI key (needed for the original CoinRanking dashboard data). Then run:
```powershell
npm install
npm run dev
```
Open the local URL Vite prints, normally `http://localhost:5173`.

## Prediction UI
The home page includes an AI Price Prediction panel. Select any of the 10 supported assets and press **Predict next day**. The chatbot also recognizes prediction questions when you name a supported coin, e.g. `Predict TRON tomorrow`.

Supported IDs: bitcoin, ethereum, tether, binancecoin, ripple, usd-coin, solana, tron, hyperliquid, zcash.

## Notes
- Your original `.env` files and all API secrets are intentionally excluded from this ZIP. Copy each `.env.example` to `.env` and add your own keys locally. Never share API keys in a public archive.
- Forecasts are experimental, not investment advice. The model reports its test-set mean absolute error (MAE) compared with a zero-return baseline. It can perform poorly, and it must not be described as reliably predicting market movements.
- CoinGecko may rate-limit requests. If a prediction fails, check the Python terminal for the detailed error and retry after a short wait.
- Tether and USDC are stablecoins; their forecast is held near the peg and is not a directional trading signal.
