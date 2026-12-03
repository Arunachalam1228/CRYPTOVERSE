export const COINS = {
  bitcoin: { name: "Bitcoin", symbol: "BTC" },
  ethereum: { name: "Ethereum", symbol: "ETH" },
  tether: { name: "Tether", symbol: "USDT" },
  binancecoin: { name: "BNB", symbol: "BNB" },
  ripple: { name: "XRP", symbol: "XRP" },
  "usd-coin": { name: "USD Coin", symbol: "USDC" },
  solana: { name: "Solana", symbol: "SOL" },
  tron: { name: "TRON", symbol: "TRX" },
  dogecoin: { name: "Dogecoin", symbol: "DOGE" },
  cardano: { name: "Cardano", symbol: "ADA" },
  "avalanche-2": { name: "Avalanche", symbol: "AVAX" },
  chainlink: { name: "Chainlink", symbol: "LINK" },
  polkadot: { name: "Polkadot", symbol: "DOT" },
  litecoin: { name: "Litecoin", symbol: "LTC" },
  "shiba-inu": { name: "Shiba Inu", symbol: "SHIB" },
  sui: { name: "Sui", symbol: "SUI" },
  "the-open-network": { name: "Toncoin", symbol: "TON" },
  uniswap: { name: "Uniswap", symbol: "UNI" },
  hyperliquid: { name: "Hyperliquid", symbol: "HYPE" },
  zcash: { name: "Zcash", symbol: "ZEC" },
};

const ALIASES = {
  btc: "bitcoin",
  eth: "ethereum",
  usdt: "tether",
  bnb: "binancecoin",
  "binance-coin": "binancecoin",
  xrp: "ripple",
  usdc: "usd-coin",
  sol: "solana",
  trx: "tron",
  doge: "dogecoin",
  ada: "cardano",
  avax: "avalanche-2",
  avalanche: "avalanche-2",
  link: "chainlink",
  dot: "polkadot",
  ltc: "litecoin",
  shib: "shiba-inu",
  ton: "the-open-network",
  toncoin: "the-open-network",
  uni: "uniswap",
  hype: "hyperliquid",
  zec: "zcash",
};

export const ALLOWED_COINS = Object.keys(COINS);

const CACHE_TTL_MS = 10 * 60 * 1000;
const coinLookupCache = new Map();
const chartCache = new Map();
const predictionCache = new Map();

function createSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function mean(values) {
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stddev(values) {
  const avg = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - avg) * (v - avg), 0) /
    Math.max(1, values.length - 1);
  return Math.sqrt(variance);
}

function buildTree(X, y, indices, depth, maxDepth, minSamplesLeaf, rng, nFeatures) {
  if (depth >= maxDepth || indices.length < minSamplesLeaf * 2) {
    let sum = 0;
    for (const idx of indices) sum += y[idx];
    return { leaf: true, value: sum / indices.length };
  }

  let totalSum = 0;
  let totalSq = 0;
  for (const idx of indices) {
    const val = y[idx];
    totalSum += val;
    totalSq += val * val;
  }
  const n = indices.length;
  const parentImpurity = totalSq - (totalSum * totalSum) / n;

  const featureOrder = Array.from({ length: nFeatures }, (_, i) => i);
  for (let i = featureOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [featureOrder[i], featureOrder[j]] = [featureOrder[j], featureOrder[i]];
  }
  const candidateFeatures = featureOrder.slice(0, Math.max(2, Math.ceil(Math.sqrt(nFeatures))));

  let bestGain = 1e-12;
  let bestFeature = -1;
  let bestThreshold = 0;
  let bestLeft = null;
  let bestRight = null;

  for (const f of candidateFeatures) {
    const sorted = indices.slice().sort((a, b) => X[a][f] - X[b][f]);
    let leftSum = 0;
    let leftSq = 0;

    for (let i = 0; i < sorted.length - minSamplesLeaf; i++) {
      const idx = sorted[i];
      const val = y[idx];
      leftSum += val;
      leftSq += val * val;
      const leftCount = i + 1;

      if (leftCount < minSamplesLeaf) continue;
      if (X[sorted[i]][f] === X[sorted[i + 1]][f]) continue;

      const rightCount = n - leftCount;
      const rightSum = totalSum - leftSum;
      const rightSq = totalSq - leftSq;

      const leftImp = leftSq - (leftSum * leftSum) / leftCount;
      const rightImp = rightSq - (rightSum * rightSum) / rightCount;
      const gain = parentImpurity - (leftImp + rightImp);

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = f;
        bestThreshold = (X[sorted[i]][f] + X[sorted[i + 1]][f]) / 2;
        bestLeft = sorted.slice(0, leftCount);
        bestRight = sorted.slice(leftCount);
      }
    }
  }

  if (bestFeature === -1) {
    return { leaf: true, value: totalSum / n };
  }

  return {
    leaf: false,
    feature: bestFeature,
    threshold: bestThreshold,
    left: buildTree(X, y, bestLeft, depth + 1, maxDepth, minSamplesLeaf, rng, nFeatures),
    right: buildTree(X, y, bestRight, depth + 1, maxDepth, minSamplesLeaf, rng, nFeatures),
  };
}

function predictTree(node, row) {
  let curr = node;
  while (!curr.leaf) {
    curr = row[curr.feature] <= curr.threshold ? curr.left : curr.right;
  }
  return curr.value;
}

function trainForest(X, y, { nEstimators = 60, maxDepth = 5, minSamplesLeaf = 3, seed = 42 } = {}) {
  const rng = createSeededRng(seed);
  const n = X.length;
  const nFeatures = X[0].length;
  const trees = [];

  for (let t = 0; t < nEstimators; t++) {
    const sampleIndices = new Array(n);
    for (let i = 0; i < n; i++) {
      sampleIndices[i] = Math.floor(rng() * n);
    }
    trees.push(buildTree(X, y, sampleIndices, 0, maxDepth, minSamplesLeaf, rng, nFeatures));
  }

  return (row) => {
    let sum = 0;
    for (const tree of trees) sum += predictTree(tree, row);
    return sum / trees.length;
  };
}

export async function resolveCoinMetadata(query) {
  const cleaned = String(query || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "");
  if (!cleaned) {
    const err = new Error("Please specify a valid cryptocurrency name or symbol.");
    err.status = 400;
    throw err;
  }

  const mappedId = ALIASES[cleaned] || cleaned;
  if (COINS[mappedId]) {
    return { id: mappedId, ...COINS[mappedId] };
  }

  const cached = coinLookupCache.get(cleaned);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.meta;
  }

  const resp = await fetch(
    `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(cleaned)}`,
    {
      headers: {
        accept: "application/json",
        "user-agent": "CryptoverseProject/1.0",
      },
      signal: AbortSignal.timeout(15000),
    }
  );
  if (resp.status === 429) {
    const err = new Error("CoinGecko rate limit reached. Wait a minute and try again.");
    err.status = 429;
    throw err;
  }
  if (!resp.ok) {
    const err = new Error(`Coin lookup failed (HTTP ${resp.status}).`);
    err.status = 502;
    throw err;
  }

  const data = await resp.json();
  const coins = data.coins || [];
  if (coins.length === 0) {
    const err = new Error(`Unsupported or unknown cryptocurrency: "${query}".`);
    err.status = 404;
    throw err;
  }

  const exact =
    coins.find(
      (c) =>
        c.id?.toLowerCase() === cleaned ||
        c.symbol?.toLowerCase() === cleaned ||
        c.name?.toLowerCase() === cleaned
    ) || coins[0];

  const meta = {
    id: exact.id,
    name: exact.name || exact.id,
    symbol: String(exact.symbol || exact.id).toUpperCase(),
  };
  coinLookupCache.set(cleaned, { ts: Date.now(), meta });
  return meta;
}

async function fetchDailyPrices(coinId, name) {
  const cached = chartCache.get(coinId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.prices;
  }

  const response = await fetch(
    `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=365&interval=daily`,
    {
      headers: {
        accept: "application/json",
        "user-agent": "CryptoverseProject/1.0",
      },
      signal: AbortSignal.timeout(20000),
    }
  );

  if (response.status === 429) {
    const err = new Error("CoinGecko rate limit reached. Wait a minute and try again.");
    err.status = 429;
    throw err;
  }
  if (!response.ok) {
    const err = new Error(`CoinGecko HTTP ${response.status}`);
    err.status = response.status === 404 ? 404 : 502;
    throw err;
  }

  const payload = await response.json();
  const rawPrices = payload.prices || [];
  if (rawPrices.length < 45) {
    const err = new Error(`Not enough historical price data for ${name}.`);
    err.status = 422;
    throw err;
  }

  const dailyMap = new Map();
  for (const [ts, price] of rawPrices) {
    const dayKey = new Date(ts).toISOString().slice(0, 10);
    const val = Number(price);
    if (Number.isFinite(val) && val > 0) {
      dailyMap.set(dayKey, val);
    }
  }
  const dailyPrices = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, p]) => p);

  if (dailyPrices.length < 40) {
    const err = new Error(`Not enough daily observations for ${name}.`);
    err.status = 422;
    throw err;
  }

  chartCache.set(coinId, { ts: Date.now(), prices: dailyPrices });
  return dailyPrices;
}

export async function predictCoinInJs(coinQuery) {
  const coin = await resolveCoinMetadata(coinQuery);
  const coinId = coin.id;

  const cached = predictionCache.get(coinId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.result;
  }

  const prices = await fetchDailyPrices(coinId, coin.name);
  const n = prices.length;

  const returns = new Array(n).fill(NaN);
  for (let i = 1; i < n; i++) {
    returns[i] = (prices[i] - prices[i - 1]) / prices[i - 1];
  }

  const featureRows = [];
  const targets = [];
  let latestFeatures = null;

  for (let t = 14; t < n; t++) {
    const ret1 = returns[t];
    const ret2 = returns[t - 1];
    const ret3 = returns[t - 2];
    const ret7 = (prices[t] - prices[t - 7]) / prices[t - 7];
    const vol7 = stddev(returns.slice(t - 6, t + 1));
    const vol14 = stddev(returns.slice(t - 13, t + 1));
    const momentum14 = (prices[t] - prices[t - 14]) / prices[t - 14];

    const row = [ret1, ret2, ret3, ret7, vol7, vol14, momentum14];
    if (row.some((v) => !Number.isFinite(v))) continue;

    if (t < n - 1 && Number.isFinite(returns[t + 1])) {
      featureRows.push(row);
      targets.push(returns[t + 1]);
    } else if (t === n - 1) {
      latestFeatures = row;
    }
  }

  if (featureRows.length < 30 || !latestFeatures) {
    const err = new Error("Not enough clean historical observations to train the model.");
    err.status = 422;
    throw err;
  }

  let split = Math.max(20, Math.floor(featureRows.length * 0.8));
  if (split >= featureRows.length) {
    split = featureRows.length - 5;
  }

  const XTrain = featureRows.slice(0, split);
  const yTrain = targets.slice(0, split);
  const XTest = featureRows.slice(split);
  const yTest = targets.slice(split);

  const valPredict = trainForest(XTrain, yTrain);
  let modelMaeSum = 0;
  let baselineMaeSum = 0;
  for (let i = 0; i < XTest.length; i++) {
    modelMaeSum += Math.abs(yTest[i] - valPredict(XTest[i]));
    baselineMaeSum += Math.abs(yTest[i]);
  }
  const modelMAE = (modelMaeSum / XTest.length) * 100;
  const baselineMAE = (baselineMaeSum / XTest.length) * 100;

  const fullPredict = trainForest(featureRows, targets);
  let predictedReturn = fullPredict(latestFeatures);
  const lastPrice = prices[n - 1];

  const stablecoin = coinId === "tether" || coinId === "usd-coin";
  if (stablecoin) {
    predictedReturn = 0.0;
  }
  const predictedPrice = Math.max(0.0, lastPrice * (1.0 + predictedReturn));
  const beatsBaseline = modelMAE < baselineMAE;

  const result = {
    coin: { id: coinId, name: coin.name, symbol: coin.symbol },
    forecastHorizon: "next day",
    currency: "USD",
    lastHistoricalPrice: Number(lastPrice.toFixed(8)),
    predictedNextDayPrice: Number(predictedPrice.toFixed(8)),
    predictedChangePercent: Number((predictedReturn * 100).toFixed(4)),
    modelMAEPercent: Number(modelMAE.toFixed(4)),
    baselineMAEPercent: Number(baselineMAE.toFixed(4)),
    testSamples: yTest.length,
    historicalDataPoints: n,
    modelBeatsBaseline: beatsBaseline,
    model: "Random Forest Regressor (60 trees, lagged returns & volatility)",
    retrievedAt: new Date().toISOString(),
    warning: stablecoin
      ? "Stablecoin forecast is held near its peg; not a directional trading signal."
      : "Experimental Random Forest statistical estimate, not financial advice. " +
        (beatsBaseline
          ? "Model beat the zero-return baseline on this time split."
          : "Model did not beat the zero-return baseline on this time split."),
  };

  predictionCache.set(coinId, { ts: Date.now(), result });
  return result;
}

export async function resolvePrediction(coinQuery, predictionApiUrl) {
  const cleaned = String(coinQuery || "").trim();
  if (!cleaned) {
    return { status: 400, body: { error: "Please specify a cryptocurrency to predict." } };
  }

  let resolvedCoin;
  try {
    resolvedCoin = await resolveCoinMetadata(cleaned);
  } catch (error) {
    return {
      status: error.status || 400,
      body: { error: error.message || "Invalid cryptocurrency." },
    };
  }

  if (predictionApiUrl) {
    try {
      const response = await fetch(
        `${predictionApiUrl.replace(/\/+$/, "")}/api/predict/${encodeURIComponent(resolvedCoin.id)}`,
        { signal: AbortSignal.timeout(45000) }
      );
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        return { status: 200, body };
      }
      if (response.status >= 400 && response.status < 500) {
        return {
          status: response.status,
          body: { error: body.detail || body.error || "Prediction service returned an error." },
        };
      }
    } catch (error) {
      console.warn("Python prediction service unavailable, using JS Random Forest fallback:", error.message);
    }
  }

  try {
    const result = await predictCoinInJs(resolvedCoin.id);
    return { status: 200, body: result };
  } catch (error) {
    return {
      status: error.status || 502,
      body: { error: error.message || "Prediction failed." },
    };
  }
}
