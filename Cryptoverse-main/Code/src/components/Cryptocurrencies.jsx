import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, Row, Col, Input, Empty } from "antd";
import { useGetCryptosQuery } from "../services/cryptoApi";
import Loader from "./Loader";
import { safeMillify } from "../utils/formatters";

const Cryptocurrencies = ({ simplified }) => {
  const count = simplified ? 10 : 100;
  const { data: cryptosList, isFetching, error } = useGetCryptosQuery(count);
  const [searchTerm, setSearchTerm] = useState("");

  const cryptos = useMemo(() => {
    const coins = cryptosList?.data?.coins || [];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return coins;
    return coins.filter(
      (item) =>
        item.name?.toLowerCase().includes(query) ||
        item.symbol?.toLowerCase().includes(query)
    );
  }, [cryptosList, searchTerm]);

  if (isFetching) return <Loader />;

  if (error) {
    return (
      <p>Unable to load cryptocurrencies right now. Please check your API connection.</p>
    );
  }

  return (
    <>
      {!simplified && (
        <div className="search-crypto">
          <Input
            placeholder="Search Cryptocurrency"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
          />
        </div>
      )}
      {cryptos.length === 0 ? (
        <Empty description="No cryptocurrencies found." />
      ) : (
        <Row gutter={[32, 32]} className="crypto-card-container">
          {cryptos.map((currency) => (
            <Col
              xs={24}
              sm={12}
              lg={6}
              className="crypto-card"
              key={currency.uuid}
            >
              <Link to={`/crypto/${currency.uuid}`}>
                <Card
                  extra={
                    <img
                      className="crypto-image"
                      src={currency.iconUrl}
                      alt={currency.name}
                    />
                  }
                  title={`${currency.rank}. ${currency.name}`}
                >
                  <p>Price: ${safeMillify(currency.price)}</p>
                  <p>Market Cap: ${safeMillify(currency.marketCap)}</p>
                  <p>Daily Change: {safeMillify(currency.change)}%</p>
                </Card>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
};

export default Cryptocurrencies;
