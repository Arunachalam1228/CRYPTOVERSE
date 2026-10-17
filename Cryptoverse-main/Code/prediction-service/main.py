from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from model import predict_coin, COINS

app = FastAPI(title="Cryptoverse Prediction API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Cryptoverse Python ML", "supportedCoins": list(COINS.keys())}

@app.get("/api/predict/{coin_id}")
def predict(coin_id: str):
    coin_id = coin_id.lower().strip()
    if coin_id not in COINS:
        raise HTTPException(status_code=400, detail=f"Supported coins: {', '.join(COINS.keys())}")
    try:
        return predict_coin(coin_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        # Keep error useful for local development while avoiding false predictions.
        raise HTTPException(status_code=502, detail=f"Prediction failed: {str(exc)[:250]}")
