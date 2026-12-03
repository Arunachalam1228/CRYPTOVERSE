import { Typography, Row, Col, Statistic } from "antd";
import { Link } from "react-router-dom";
import { useGetCryptosQuery } from "../services/cryptoApi";
import Cryptocurrencies from "./Cryptocurrencies";
import Loader from "./Loader";
import CryptoPredictions from "./CryptoPredictions";
import { safeMillify } from "../utils/formatters";

const { Title } = Typography;

const Home = () => {
  const { data, isFetching, error } = useGetCryptosQuery(10);

  if (isFetching) return <Loader />;

  const globalStats = data?.data?.stats;

  // Prevent the page from crashing if API data is unavailable
  if (error || !globalStats) {
    return (
      <div>
        <Title level={2} className="heading">
          Global Crypto Market Stats
        </Title>
        <p>Unable to load cryptocurrency statistics.</p>
        <p>Please check your RapidAPI key and network connection.</p>
      </div>
    );
  }

  return (
    <>
      <div className="hero-badge">Live Market Intelligence &bull; Random Forest ML</div>
      <Title level={2} className="heading">
        Global Crypto Market Stats
      </Title>

      <div className="stats-grid">
        <Row gutter={[24, 24]}>
          <Col xs={12} sm={8} lg={4}>
            <Statistic
              title="Cryptocurrencies"
              value={globalStats.total ?? "N/A"}
            />
          </Col>

          <Col xs={12} sm={8} lg={5}>
            <Statistic
              title="Exchanges"
              value={safeMillify(globalStats.totalExchanges)}
            />
          </Col>

          <Col xs={12} sm={8} lg={5}>
            <Statistic
              title="Total Market Cap"
              value={safeMillify(globalStats.totalMarketCap)}
            />
          </Col>

          <Col xs={12} sm={8} lg={5}>
            <Statistic
              title="24h Volume"
              value={safeMillify(globalStats.total24hVolume)}
            />
          </Col>

          <Col xs={12} sm={8} lg={5}>
            <Statistic
              title="Total Markets"
              value={safeMillify(globalStats.totalMarkets)}
            />
          </Col>
        </Row>
      </div>

      <div className="home-heading-container">
        <Title level={2} className="home-title">
          Top 10 Cryptocurrencies
        </Title>

        <Title level={3} className="show-more">
          <Link to="/cryptocurrencies">Show More</Link>
        </Title>
      </div>

      <Cryptocurrencies simplified />

      <CryptoPredictions />
    </>
  );
};

export default Home;
