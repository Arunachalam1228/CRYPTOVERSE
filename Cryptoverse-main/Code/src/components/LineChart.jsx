import { Line } from "react-chartjs-2";
import { Col, Row, Typography } from "antd";
import "chart.js/auto";

const { Title } = Typography;

const LineChart = ({ coinHistory, currentPrice, coinName }) => {
  const rawHistory = coinHistory?.data?.history || [];
  const chronologicalHistory = rawHistory
    .filter((item) => item && item.price != null && item.timestamp != null)
    .slice()
    .sort((a, b) => Number(a.timestamp) - Number(b.timestamp));

  const coinPrice = chronologicalHistory.map((item) => Number(item.price));
  const coinTimestamp = chronologicalHistory.map((item) =>
    new Date(Number(item.timestamp) * 1000).toLocaleDateString()
  );

  const data = {
    labels: coinTimestamp,
    datasets: [
      {
        label: "Price In USD",
        data: coinPrice,
        fill: true,
        backgroundColor: "rgba(56, 189, 248, 0.14)",
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0.25,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: "#cbd5e1" },
      },
    },
    scales: {
      x: {
        ticks: { color: "#94a3b8", maxTicksLimit: 8 },
        grid: { color: "rgba(148, 163, 184, 0.08)" },
      },
      y: {
        ticks: { color: "#94a3b8" },
        grid: { color: "rgba(148, 163, 184, 0.08)" },
      },
    },
  };

  return (
    <>
      <Row className="chart-header">
        <Title level={2} className="chart-title">
          {coinName} Price Chart
        </Title>
        <Col className="price-container">
          <Title level={5} className="price-change">
            Change: {coinHistory?.data?.change ?? "N/A"}%
          </Title>
          <Title level={5} className="current-price">
            Current {coinName} Price: $ {currentPrice}
          </Title>
        </Col>
      </Row>
      <Line className="chart" data={data} options={options} />
    </>
  );
};

export default LineChart;
