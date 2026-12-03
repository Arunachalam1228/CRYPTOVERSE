import re
import threading
import time
from datetime import datetime, timezone
import numpy as np
import pandas as pd
import requests
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error

COINS = {
    "bitcoin": {"name": "Bitcoin", "symbol": "BTC"},
    "ethereum": {"name": "Ethereum", "symbol": "ETH"},
    "tether": {"name": "Tether", "symbol": "USDT"},
    "binancecoin": {"name": "BNB", "symbol": "BNB"},
    "ripple": {"name": "XRP", "symbol": "XRP"},
    "usd-coin": {"name": "USD Coin", "symbol": "USDC"},
    "solana": {"name": "Solana", "symbol": "SOL"},
    "tron": {"name": "TRON", "symbol": "TRX"},
    "dogecoin": {"name": "Dogecoin", "symbol": "DOGE"},
    "cardano": {"name": "Cardano", "symbol": "ADA"},
    "avalanche-2": {"name": "Avalanche", "symbol": "AVAX"},
    "chainlink": {"name": "Chainlink", "symbol": "LINK"},
    "polkadot": {"name": "Polkadot", "symbol": "DOT"},
    "litecoin": {"name": "Litecoin", "symbol": "LTC"},
    "shiba-inu": {"name": "Shiba Inu", "symbol": "SHIB"},
    "sui": {"name": "Sui", "symbol": "SUI"},
    "the-open-network": {"name": "Toncoin", "symbol": "TON"},
    "uniswap": {"name": "Uniswap", "symbol": "UNI"},
    "hyperliquid": {"name": "Hyperliquid", "symbol": "HYPE"},
    "zcash": {"name": "Zcash", "symbol": "ZEC"},
}

ALIASES = {
    "btc": "bitcoin",
    "eth": "ethereum",
    "usdt": "tether",
    "bnb": "binancecoin",
    "xrp": "ripple",
    "usdc": "usd-coin",
    "sol": "solana",
    "trx": "tron",
    "doge": "dogecoin",
    "ada": "cardano",
    "avax": "avalanche-2",
    "avalanche": "avalanche-2",
    "link": "chainlink",
    "dot": "polkadot",
    "ltc": "litecoin",
    "shib": "shiba-inu",
    "ton": "the-open-network",
    "toncoin": "the-open-network",
    "uni": "uniswap",
    "hype": "hyperliquid",
    "zec": "zcash",
}

BASE = "https://api.coingecko.com/api/v3"
CACHE_TTL_SECONDS = 600

_cache_lock = threading.Lock()
_coin_lookup_cache: dict[str, tuple[float, dict]] = {}
_chart_cache: dict[str, tuple[float, list]] = {}
_prediction_cache: dict[str, tuple[float, dict]] = {}


def resolve_coin_metadata(query: str) -> dict:
    cleaned = re.sub(r"[^a-z0-9\-]", "", query.lower().strip())
    if not cleaned:
        raise ValueError("Please provide a valid cryptocurrency name or symbol.")

    mapped_id = ALIASES.get(cleaned, cleaned)
    if mapped_id in COINS:
        return {"id": mapped_id, **COINS[mapped_id]}

    now = time.monotonic()
    with _cache_lock:
        cached = _coin_lookup_cache.get(cleaned)
        if cached and now - cached[0] < CACHE_TTL_SECONDS:
            return cached[1]

    resp = requests.get(
        f"{BASE}/search",
        params={"query": cleaned},
        headers={"accept": "application/json", "user-agent": "CryptoverseProject/1.0"},
        timeout=15,
    )
    if resp.status_code == 429:
        raise ValueError("CoinGecko rate limit reached. Wait a minute and try again.")
    resp.raise_for_status()
    coins = resp.json().get("coins", [])
    if not coins:
        raise ValueError(f"Unsupported or unknown cryptocurrency: '{query}'.")

    exact = next(
        (
            c
            for c in coins
            if c.get("id", "").lower() == cleaned
            or c.get("symbol", "").lower() == cleaned
            or c.get("name", "").lower() == cleaned
        ),
        coins[0],
    )
    meta = {
        "id": exact["id"],
        "name": exact.get("name", exact["id"].title()),
        "symbol": str(exact.get("symbol", exact["id"])).upper(),
    }
    with _cache_lock:
        _coin_lookup_cache[cleaned] = (time.monotonic(), meta)
    return meta


def _fetch_market_prices(coin_id: str, name: str) -> list:
    now = time.monotonic()
    with _cache_lock:
        cached = _chart_cache.get(coin_id)
        if cached and now - cached[0] < CACHE_TTL_SECONDS:
            return cached[1]

    response = requests.get(
        f"{BASE}/coins/{coin_id}/market_chart",
        params={"vs_currency": "usd", "days": "365", "interval": "daily"},
        headers={"accept": "application/json", "user-agent": "CryptoverseProject/1.0"},
        timeout=25,
    )
    if response.status_code == 429:
        raise ValueError("CoinGecko rate limit reached. Wait a minute and try again.")
    if response.status_code == 404:
        raise ValueError(f"Cryptocurrency '{coin_id}' not found on CoinGecko.")
    response.raise_for_status()
    payload = response.json()
    prices = payload.get("prices", [])
    if len(prices) < 45:
        raise ValueError(f"Not enough historical price data for {name}.")

    with _cache_lock:
        _chart_cache[coin_id] = (time.monotonic(), prices)
    return prices


def predict_coin(coin_query: str) -> dict:
    coin = resolve_coin_metadata(coin_query)
    coin_id = coin["id"]

    now = time.monotonic()
    with _cache_lock:
        cached_pred = _prediction_cache.get(coin_id)
        if cached_pred and now - cached_pred[0] < CACHE_TTL_SECONDS:
            return cached_pred[1]

    prices = _fetch_market_prices(coin_id, coin["name"])

    series = (
        pd.Series(
            [float(point[1]) for point in prices],
            index=pd.to_datetime([point[0] for point in prices], unit="ms", utc=True),
        )
        .resample("1D")
        .last()
        .dropna()
    )
    if len(series) < 40:
        raise ValueError(f"Not enough daily observations for {coin['name']}.")

    # Build features known at day t to predict next-day return at t+1 (no lookahead leakage).
    returns = series.pct_change()
    features_df = pd.DataFrame(
        {
            "ret1": returns,
            "ret2": returns.shift(1),
            "ret3": returns.shift(2),
            "ret7": series.pct_change(7),
            "vol7": returns.rolling(7).std(),
            "vol14": returns.rolling(14).std(),
            "momentum14": series.pct_change(14),
        }
    ).replace([np.inf, -np.inf], np.nan)

    latest_clean = features_df.dropna()
    if len(latest_clean) < 31:
        raise ValueError("Not enough clean historical observations to train the model.")

    latest_features = latest_clean.iloc[[-1]]

    frame = features_df.copy()
    frame["target"] = returns.shift(-1)
    train_frame = frame.dropna()
    if len(train_frame) < 30:
        raise ValueError("Not enough clean training observations to train the model.")

    X = train_frame.drop(columns=["target"])
    y = train_frame["target"]
    split = max(20, int(len(train_frame) * 0.8))
    if split >= len(train_frame):
        split = len(train_frame) - 5
    X_train, X_test = X.iloc[:split], X.iloc[split:]
    y_train, y_test = y.iloc[:split], y.iloc[split:]

    validation_model = RandomForestRegressor(
        n_estimators=250, max_depth=5, min_samples_leaf=3, random_state=42, n_jobs=-1
    )
    validation_model.fit(X_train, y_train)
    pred_test = validation_model.predict(X_test)
    model_mae = float(mean_absolute_error(y_test, pred_test) * 100)
    baseline_mae = float(mean_absolute_error(y_test, np.zeros(len(y_test))) * 100)

    model = RandomForestRegressor(
        n_estimators=250, max_depth=5, min_samples_leaf=3, random_state=42, n_jobs=-1
    )
    model.fit(X, y)
    predicted_return = float(model.predict(latest_features)[0])
    last_price = float(series.iloc[-1])

    # Stablecoins should not be represented as meaningful directional forecasts.
    stablecoin = coin_id in {"tether", "usd-coin"}
    if stablecoin:
        predicted_return = 0.0
    predicted_price = max(0.0, last_price * (1.0 + predicted_return))

    result = {
        "coin": {"id": coin_id, "name": coin["name"], "symbol": coin["symbol"]},
        "forecastHorizon": "next day",
        "currency": "USD",
        "lastHistoricalPrice": round(last_price, 8),
        "predictedNextDayPrice": round(predicted_price, 8),
        "predictedChangePercent": round(predicted_return * 100, 4),
        "modelMAEPercent": round(model_mae, 4),
        "baselineMAEPercent": round(baseline_mae, 4),
        "testSamples": int(len(y_test)),
        "historicalDataPoints": int(len(series)),
        "modelBeatsBaseline": bool(model_mae < baseline_mae),
        "model": "Random Forest Regressor (250 trees, lagged returns & volatility)",
        "retrievedAt": datetime.now(timezone.utc).isoformat(),
        "warning": (
            "Stablecoin forecast is held near its peg; not a directional trading signal."
            if stablecoin
            else "Experimental Random Forest statistical estimate, not financial advice. "
            + (
                "Model beat the zero-return baseline on this time split."
                if model_mae < baseline_mae
                else "Model did not beat the zero-return baseline on this time split."
            )
        ),
    }

    with _cache_lock:
        _prediction_cache[coin_id] = (time.monotonic(), result)
    return result
