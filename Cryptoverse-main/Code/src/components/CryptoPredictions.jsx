import { useState } from "react";
import { Alert, Button, Card, Col, Row, Select, Spin, Tag, Typography } from "antd";
import { LineChartOutlined, ReloadOutlined } from "@ant-design/icons";
import { API_BASE_URL, formatUsd } from "../utils/formatters";
import "./CryptoPredictions.css";

const { Title, Text } = Typography;
const COINS = [
  { value: "bitcoin", label: "Bitcoin (BTC)" },
  { value: "ethereum", label: "Ethereum (ETH)" },
  { value: "solana", label: "Solana (SOL)" },
  { value: "binancecoin", label: "BNB (BNB)" },
  { value: "ripple", label: "XRP (XRP)" },
  { value: "cardano", label: "Cardano (ADA)" },
  { value: "dogecoin", label: "Dogecoin (DOGE)" },
  { value: "avalanche-2", label: "Avalanche (AVAX)" },
  { value: "chainlink", label: "Chainlink (LINK)" },
  { value: "polkadot", label: "Polkadot (DOT)" },
  { value: "litecoin", label: "Litecoin (LTC)" },
  { value: "tron", label: "TRON (TRX)" },
  { value: "sui", label: "Sui (SUI)" },
  { value: "the-open-network", label: "Toncoin (TON)" },
  { value: "uniswap", label: "Uniswap (UNI)" },
  { value: "hyperliquid", label: "Hyperliquid (HYPE)" },
  { value: "zcash", label: "Zcash (ZEC)" },
  { value: "tether", label: "Tether USD (USDT)" },
  { value: "usd-coin", label: "USD Coin (USDC)" },
];

export default function CryptoPredictions() {
  const [coin, setCoin] = useState("bitcoin");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadPrediction() {
    setLoading(true);
    setError("");
    setData(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/predict/${coin}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.detail || result.error || "Prediction failed.");
      }
      setData(result);
    } catch (err) {
      setError(err.message || "Unable to load prediction service.");
    } finally {
      setLoading(false);
    }
  }

  const change = Number(data?.predictedChangePercent || 0);
  return (
    <section className="crypto-predictions-section">
      <div className="prediction-title-row">
        <div>
          <Title level={2}><LineChartOutlined /> Random Forest Price Prediction</Title>
          <Text type="secondary">
            Experimental next-day forecast trained on 365-day historical returns &amp; volatility
          </Text>
        </div>
      </div>
      <Card className="prediction-card">
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={16}>
            <label className="prediction-label" htmlFor="prediction-coin">Choose cryptocurrency</label>
            <Select
              id="prediction-coin"
              value={coin}
              onChange={(value) => { setCoin(value); setData(null); setError(""); }}
              options={COINS}
              showSearch
              optionFilterProp="label"
              className="prediction-select"
              size="large"
            />
          </Col>
          <Col xs={24} sm={8}>
            <Button
              type="primary"
              size="large"
              block
              icon={loading ? <Spin size="small" /> : <ReloadOutlined />}
              onClick={loadPrediction}
              loading={loading}
            >
              Predict Next Day
            </Button>
          </Col>
        </Row>
        {error && (
          <Alert
            className="prediction-alert"
            type="error"
            showIcon
            message="Prediction unavailable"
            description={error}
          />
        )}
        {data && (
          <div className="prediction-results">
            <div className="prediction-results-heading">
              <div>
                <Text type="secondary">{data.coin?.name} ({data.coin?.symbol})</Text>
                <Title level={3}>{formatUsd(data.predictedNextDayPrice)}</Title>
                <Text type="secondary">Predicted next-day price (USD) &bull; {data.model}</Text>
              </div>
              <Tag color={change > 0 ? "green" : change < 0 ? "red" : "blue"}>
                {change > 0 ? "+" : ""}{change.toFixed(3)}%
              </Tag>
            </div>
            <Row gutter={[12, 12]}>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Text type="secondary">Last historical price</Text>
                  <Title level={4}>{formatUsd(data.lastHistoricalPrice)}</Title>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Text type="secondary">Model MAE</Text>
                  <Title level={4}>{Number(data.modelMAEPercent).toFixed(3)}%</Title>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Text type="secondary">Baseline MAE</Text>
                  <Title level={4}>{Number(data.baselineMAEPercent).toFixed(3)}%</Title>
                </Card>
              </Col>
            </Row>
            <Alert
              className="prediction-alert"
              type={data.modelBeatsBaseline ? "success" : "warning"}
              showIcon
              message={data.modelBeatsBaseline ? "Model beat the baseline on this test split" : "Model did not beat the baseline on this test split"}
              description={data.warning}
            />
            <Text type="secondary">Updated: {new Date(data.retrievedAt).toLocaleString()}</Text>
          </div>
        )}
      </Card>
    </section>
  );
}
