import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "antd";
import { Navbar, CryptoDetails, Cryptocurrencies, Home } from "./components";
import CryptoChatbot from "./components/CryptoChatbot";
import "./App.css";

const App = () => {
  return (
    <div className="app">
      <div className="navbar">
        <Navbar />
      </div>

      <div className="main">
        <Layout>
          <div className="routes">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/cryptocurrencies" element={<Cryptocurrencies />} />
              <Route path="/crypto/:coinId" element={<CryptoDetails />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </Layout>

        <div className="footer">
          <h1 className="footer-heading">Cryptoverse</h1>
          <p className="footer-subheading">
            Real-Time Market Analytics &bull; Random Forest Price Forecasting
          </p>
        </div>
      </div>
      <CryptoChatbot />
    </div>
  );
};

export default App;
