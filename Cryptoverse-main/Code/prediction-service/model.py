import requests
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from datetime import datetime, timezone

COINS = {
    "bitcoin": {"name":"Bitcoin", "symbol":"BTC"},
    "ethereum": {"name":"Ethereum", "symbol":"ETH"},
    "tether": {"name":"Tether", "symbol":"USDT"},
    "binancecoin": {"name":"BNB", "symbol":"BNB"},
    "ripple": {"name":"XRP", "symbol":"XRP"},
    "usd-coin": {"name":"USD Coin", "symbol":"USDC"},
    "solana": {"name":"Solana", "symbol":"SOL"},
    "tron": {"name":"TRON", "symbol":"TRX"},
    "hyperliquid": {"name":"Hyperliquid", "symbol":"HYPE"},
    "zcash": {"name":"Zcash", "symbol":"ZEC"},
}
BASE = "https://api.coingecko.com/api/v3"

def predict_coin(coin_id: str) -> dict:
    coin = COINS[coin_id]
    response = requests.get(
        f"{BASE}/coins/{coin_id}/market_chart",
        params={"vs_currency":"usd", "days":"365", "interval":"daily"},
        headers={"accept":"application/json", "user-agent":"CryptoverseStudentProject/1.0"},
        timeout=25,
    )
    if response.status_code == 429:
        raise ValueError("CoinGecko rate limit reached. Wait a minute and try again.")
    response.raise_for_status()
    payload = response.json()
    prices = payload.get("prices", [])
    if len(prices) < 45:
        raise ValueError(f"Not enough historical price data for {coin['name']}.")

    series = pd.Series(
        [float(point[1]) for point in prices],
        index=pd.to_datetime([point[0] for point in prices], unit="ms", utc=True)
    ).resample("1D").last().dropna()
    if len(series) < 40:
        raise ValueError(f"Not enough daily observations for {coin['name']}.")

    # Build next-day return prediction from lagged daily returns; time-ordered validation.
    returns = series.pct_change()
    frame = pd.DataFrame({
        "ret1": returns.shift(1),
        "ret2": returns.shift(2),
        "ret3": returns.shift(3),
        "ret7": series.pct_change(7).shift(1),
        "vol7": returns.rolling(7).std().shift(1),
        "vol14": returns.rolling(14).std().shift(1),
        "momentum14": series.pct_change(14).shift(1),
        "target": returns,
    }).replace([np.inf, -np.inf], np.nan).dropna()
    if len(frame) < 30:
        raise ValueError("Not enough clean historical observations to train the model.")

    X = frame.drop(columns=["target"])
    y = frame["target"]
    split = max(20, int(len(frame) * 0.8))
    if split >= len(frame):
        split = len(frame) - 5
    X_train, X_test = X.iloc[:split], X.iloc[split:]
    y_train, y_test = y.iloc[:split], y.iloc[split:]

    validation_model = RandomForestRegressor(
        n_estimators=250, max_depth=5, min_samples_leaf=3,
        random_state=42, n_jobs=-1
    )
    validation_model.fit(X_train, y_train)
    pred_test = validation_model.predict(X_test)
    model_mae = float(mean_absolute_error(y_test, pred_test) * 100)
    baseline_mae = float(mean_absolute_error(y_test, np.zeros(len(y_test))) * 100)

    model = RandomForestRegressor(
        n_estimators=250, max_depth=5, min_samples_leaf=3,
        random_state=42, n_jobs=-1
    )
    model.fit(X, y)
    last_features = X.iloc[[-1]]
    predicted_return = float(model.predict(last_features)[0])
    last_price = float(series.iloc[-1])

    # Stablecoins should not be represented as meaningful directional forecasts.
    stablecoin = coin_id in {"tether", "usd-coin"}
    if stablecoin:
        predicted_return = 0.0
    predicted_price = max(0.0, last_price * (1.0 + predicted_return))
    return {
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
        "model": "Random Forest regression on lagged daily returns",
        "retrievedAt": datetime.now(timezone.utc).isoformat(),
        "warning": (
            "Stablecoin forecast is held near its peg; not a directional trading signal."
            if stablecoin else
            "Experimental statistical estimate, not a guarantee or financial advice. "
            + ("Model beat the zero-return baseline on this time split." if model_mae < baseline_mae else
               "Model did not beat the zero-return baseline on this time split.")
        ),
    }
