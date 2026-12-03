import { useEffect, useRef, useState } from "react";
import { Button, Input, Spin } from "antd";
import {
  MessageOutlined,
  SendOutlined,
  CloseOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { API_BASE_URL, formatUsd } from "../utils/formatters";
import "./CryptoChatbot.css";

const COIN_MAP = [
  { pattern: /\b(bitcoin|btc)\b/i, id: "bitcoin", name: "Bitcoin" },
  { pattern: /\b(ethereum|eth)\b/i, id: "ethereum", name: "Ethereum" },
  { pattern: /\b(tether|usdt)\b/i, id: "tether", name: "Tether USD" },
  { pattern: /\b(bnb|binance\s*coin|binancecoin)\b/i, id: "binancecoin", name: "BNB" },
  { pattern: /\b(xrp|ripple)\b/i, id: "ripple", name: "XRP" },
  { pattern: /\b(usdc|usd\s*coin)\b/i, id: "usd-coin", name: "USDC" },
  { pattern: /\b(solana|sol)\b/i, id: "solana", name: "Solana" },
  { pattern: /\b(tron|trx)\b/i, id: "tron", name: "TRON" },
  { pattern: /\b(dogecoin|doge)\b/i, id: "dogecoin", name: "Dogecoin" },
  { pattern: /\b(cardano|ada)\b/i, id: "cardano", name: "Cardano" },
  { pattern: /\b(avalanche|avax)\b/i, id: "avalanche-2", name: "Avalanche" },
  { pattern: /\b(chainlink|link)\b/i, id: "chainlink", name: "Chainlink" },
  { pattern: /\b(polkadot|dot)\b/i, id: "polkadot", name: "Polkadot" },
  { pattern: /\b(litecoin|ltc)\b/i, id: "litecoin", name: "Litecoin" },
  { pattern: /\b(shiba\s*inu|shib)\b/i, id: "shiba-inu", name: "Shiba Inu" },
  { pattern: /\b(sui)\b/i, id: "sui", name: "Sui" },
  { pattern: /\b(toncoin|ton)\b/i, id: "the-open-network", name: "Toncoin" },
  { pattern: /\b(uniswap|uni)\b/i, id: "uniswap", name: "Uniswap" },
  { pattern: /\b(hyperliquid|hype)\b/i, id: "hyperliquid", name: "Hyperliquid" },
  { pattern: /\b(zcash|zec)\b/i, id: "zcash", name: "Zcash" },
];

const STOP_WORDS = new Set([
  "a", "an", "and", "about", "are", "at", "be", "can", "coin", "crypto",
  "cryptocurrency", "current", "day", "do", "does", "down", "estimate",
  "expected", "fall", "for", "forecast", "forest", "future", "give", "go",
  "hit", "how", "in", "increase", "decrease", "is", "it", "me", "much",
  "next", "of", "on", "or", "outlook", "predict", "prediction", "predictions",
  "price", "prices", "projection", "random", "reach", "rise", "should",
  "target", "tell", "the", "this", "today", "tomorrow", "up", "usd", "value",
  "what", "will", "worth", "you",
]);

const PREDICTION_INTENT_REGEX =
  /\b(predict|prediction|predictions|forecast|tomorrow|next\s*day|future\s*price|estimate|expected\s*price|price\s*target|projection|outlook|random\s*forest|will\s+.*\b(rise|fall|increase|decrease|go\s+up|go\s+down|be\s+worth|reach|hit|drop|pump|dump)|what\s+will\s+.*\b(price|value|be))\b/i;

const QUICK_PROMPTS = [
  "Predict Bitcoin price",
  "Forecast ETH tomorrow",
  "Predict Solana",
  "What is BTC price?",
];

function extractCoinId(text, history = []) {
  const matched = COIN_MAP.find((item) => item.pattern.test(text));
  if (matched) return matched.id;

  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

  if (tokens.length > 0) {
    return tokens[0];
  }

  for (let i = history.length - 1; i >= 0; i--) {
    const prevMatch = COIN_MAP.find((item) => item.pattern.test(history[i].content));
    if (prevMatch) return prevMatch.id;
  }

  return null;
}

export default function CryptoChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm Cryptoverse AI. Ask me for live crypto prices, concepts, or next-day Random Forest price predictions (e.g., \"Predict Bitcoin price tomorrow\").",
    },
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  async function sendMessage(overrideText) {
    const message = (typeof overrideText === "string" ? overrideText : input).trim();
    if (!message || loading) return;

    const history = messages.slice(-8).map((item) => ({
      role: item.role,
      content: item.content,
    }));

    setMessages((old) => [...old, { role: "user", content: message }]);
    if (typeof overrideText !== "string") {
      setInput("");
    }
    setLoading(true);

    try {
      const predictionIntent = PREDICTION_INTENT_REGEX.test(message);

      if (predictionIntent) {
        const coinId = extractCoinId(message, history);

        if (!coinId) {
          throw new Error(
            "Please include a cryptocurrency name or symbol (e.g., Bitcoin, ETH, Solana, Cardano, Dogecoin)."
          );
        }

        const response = await fetch(
          `${API_BASE_URL}/api/predict/${encodeURIComponent(coinId)}`
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || data.detail || "Prediction failed.");
        }

        const change = Number(data.predictedChangePercent);
        const answer = [
          `📊 ${data.coin?.name || coinId} (${data.coin?.symbol || ""}) — Random Forest Forecast`,
          "",
          `Algorithm: ${data.model || "Random Forest Regressor"}`,
          `Last historical price: ${formatUsd(data.lastHistoricalPrice)}`,
          `Predicted next-day price: ${formatUsd(data.predictedNextDayPrice)}`,
          `Expected change: ${change > 0 ? "+" : ""}${change.toFixed(3)}%`,
          `Direction: ${
            change > 0
              ? "Potential upward movement"
              : change < 0
              ? "Potential downward movement"
              : "Little or no estimated change"
          }`,
          "",
          `Model MAE: ${Number(data.modelMAEPercent).toFixed(3)}%`,
          `Baseline MAE: ${Number(data.baselineMAEPercent).toFixed(3)}%`,
          `Beat baseline: ${data.modelBeatsBaseline ? "Yes" : "No"}`,
          "",
          data.warning || "Experimental Random Forest forecast, not financial advice.",
        ].join("\n");

        setMessages((old) => [
          ...old,
          {
            role: "assistant",
            content: answer,
            source: data.model || "Random Forest Regressor",
          },
        ]);
      } else {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, history }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.error || "Unable to contact the assistant.");
        }

        setMessages((old) => [
          ...old,
          {
            role: "assistant",
            content: data.answer,
            source: data.marketSource,
          },
        ]);
      }
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          content: error.message || "Unable to reach the backend service right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="crypto-chatbot">
      {open && (
        <section className="crypto-chat-window">
          <header className="crypto-chat-header">
            <span>
              <RobotOutlined /> Cryptoverse AI &bull; ML Assistant
            </span>
            <Button
              type="text"
              aria-label="Close chatbot"
              icon={<CloseOutlined />}
              onClick={() => setOpen(false)}
            />
          </header>

          <div className="crypto-chat-messages">
            {messages.map((item, index) => (
              <div className="crypto-chat-row" key={index}>
                <span className="crypto-chat-avatar">
                  {item.role === "user" ? <UserOutlined /> : <RobotOutlined />}
                </span>
                <div className="crypto-chat-message-wrap">
                  <div
                    className={`crypto-chat-bubble ${
                      item.role === "user" ? "user-message" : ""
                    }`}
                  >
                    {item.content}
                  </div>
                  {item.source && (
                    <small className="crypto-chat-source">
                      Source: {item.source}
                    </small>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="crypto-chat-loading">
                <Spin size="small" /> Running Random Forest &amp; market lookup...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="crypto-chat-suggestions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="crypto-chat-chip"
                disabled={loading}
                onClick={() => sendMessage(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            className="crypto-chat-input-area"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask or predict (e.g. Predict BTC price)..."
              maxLength={1000}
              disabled={loading}
            />
            <Button
              type="primary"
              htmlType="submit"
              aria-label="Send message"
              icon={<SendOutlined />}
              disabled={!input.trim() || loading}
            />
          </form>

          <footer className="crypto-chat-disclaimer">
            Random Forest forecasts &amp; AI responses are experimental, not financial advice.
          </footer>
        </section>
      )}

      <Button
        type="primary"
        shape="circle"
        size="large"
        className="crypto-chat-launcher"
        aria-label="Toggle chatbot"
        icon={open ? <CloseOutlined /> : <MessageOutlined />}
        onClick={() => setOpen((value) => !value)}
      />
    </div>
  );
}
