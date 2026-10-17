
import React, { useState } from "react";
import { Button, Input, Spin } from "antd";
import {
  MessageOutlined,
  SendOutlined,
  CloseOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";
import "./CryptoChatbot.css";

export default function CryptoChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm Cryptoverse AI. Ask me about cryptocurrency prices or concepts.",
    },
  ]);

  async function sendMessage() {
    const message = input.trim();
    if (!message || loading) return;

    const history = messages.slice(-8).map((item) => ({
      role: item.role,
      content: item.content,
    }));

    setMessages((old) => [...old, { role: "user", content: message }]);
    setInput("");
    setLoading(true);

    try {
      const predictionIntent =
        /\b(predict|prediction|forecast|tomorrow|next day|next-day|will .* (rise|fall|increase|decrease|go up|go down))\b/i.test(message);

      if (predictionIntent) {
        const coinMap = [
          { pattern: /\b(bitcoin|btc)\b/i, id: "bitcoin", name: "Bitcoin" },
          { pattern: /\b(ethereum|eth)\b/i, id: "ethereum", name: "Ethereum" },
          { pattern: /\b(tether|usdt)\b/i, id: "tether", name: "Tether USD" },
          { pattern: /\b(bnb|binance coin)\b/i, id: "binancecoin", name: "BNB" },
          { pattern: /\b(xrp|ripple)\b/i, id: "ripple", name: "XRP" },
          { pattern: /\b(usdc|usd coin)\b/i, id: "usd-coin", name: "USDC" },
          { pattern: /\b(solana|sol)\b/i, id: "solana", name: "Solana" },
          { pattern: /\b(tron|trx)\b/i, id: "tron", name: "TRON" },
          { pattern: /\b(hyperliquid|hype)\b/i, id: "hyperliquid", name: "Hyperliquid" },
          { pattern: /\b(zcash|zec)\b/i, id: "zcash", name: "Zcash" },
        ];
        const selectedCoin = coinMap.find((item) => item.pattern.test(message));

        if (!selectedCoin) {
          throw new Error("Please mention a coin: Bitcoin, Ethereum, Tether, BNB, XRP, USDC, Solana, TRON, Hyperliquid, or Zcash.");
        }

        const response = await fetch(`/api/predict/${selectedCoin.id}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || data.detail || "Prediction failed.");
        }

        const money = (value) =>
          Number(value).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: Number(value) < 1 ? 6 : 2,
          });
        const change = Number(data.predictedChangePercent);
        const answer = [
          `📊 ${data.coin?.name || selectedCoin.name} — Next-Day ML Forecast`,
          "",
          `Last historical price: ${money(data.lastHistoricalPrice)}`,
          `Predicted next-day price: ${money(data.predictedNextDayPrice)}`,
          `Expected change: ${change > 0 ? "+" : ""}${change.toFixed(3)}%`,
          `Direction: ${change > 0 ? "Potential upward movement" : change < 0 ? "Potential downward movement" : "Little or no estimated change"}`,
          "",
          `Model MAE: ${Number(data.modelMAEPercent).toFixed(3)}%`,
          `Baseline MAE: ${Number(data.baselineMAEPercent).toFixed(3)}%`,
          `Beat baseline: ${data.modelBeatsBaseline ? "Yes" : "No"}`,
          "",
          data.warning || "Experimental forecast, not financial advice.",
        ].join("\n");

        setMessages((old) => [
          ...old,
          { role: "assistant", content: answer, source: "Python ML Model" },
        ]);
      } else {
        const response = await fetch("/api/chat", {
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
          content: `${error.message} Check that the Node and Python services are running.`,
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
              <RobotOutlined /> Cryptoverse AI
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
                  {item.role === "user" ? (
                    <UserOutlined />
                  ) : (
                    <RobotOutlined />
                  )}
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
                      Market data: {item.source}
                    </small>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="crypto-chat-loading">
                <Spin size="small" /> Checking market data and generating answer...
              </div>
            )}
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
              placeholder="Ask about Bitcoin..."
              maxLength={1000}
              disabled={loading}
            />
            <Button
              type="primary"
              htmlType="submit"
              icon={<SendOutlined />}
              disabled={!input.trim() || loading}
            />
          </form>

          <footer className="crypto-chat-disclaimer">
            AI responses may be inaccurate. Not investment advice.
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
