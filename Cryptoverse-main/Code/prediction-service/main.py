import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from model import predict_coin, COINS

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]
raw_origins = os.getenv("ALLOWED_ORIGINS", "")
allowed_origins = (
    [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    if raw_origins.strip()
    else DEFAULT_ORIGINS
)

app = FastAPI(title="Cryptoverse Prediction API", version="1.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "Cryptoverse Python ML",
        "supportedCoins": list(COINS.keys()),
    }


@app.get("/api/predict/{coin_id}")
def predict(coin_id: str):
    try:
        return predict_coin(coin_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Prediction failed: {str(exc)[:250]}")
