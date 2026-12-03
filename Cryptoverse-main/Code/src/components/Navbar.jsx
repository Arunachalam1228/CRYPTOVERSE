import { useState, useEffect } from "react";
import { Button, Typography, Avatar } from "antd";
import { Link, useLocation } from "react-router-dom";
import {
  HomeOutlined,
  FundOutlined,
  MenuOutlined,
} from "@ant-design/icons";

import icon from "../assets/cryptocurrency.png";

const Navbar = () => {
  const [activeMenu, setActiveMenu] = useState(true);
  const [screenSize, setScreenSize] = useState(undefined);
  const location = useLocation();

  useEffect(() => {
    const handleResize = () => setScreenSize(window.innerWidth);
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (screenSize <= 1000) {
      setActiveMenu(false);
    } else {
      setActiveMenu(true);
    }
  }, [screenSize]);

  const handleLinkClick = () => {
    if (screenSize <= 1000) {
      setActiveMenu(false);
    }
  };

  return (
    <div className="nav-container">
      <div className="logo-container">
        <Avatar src={icon} size="large" />
        <Typography.Title level={4} className="logo">
          <Link to="/" onClick={handleLinkClick}>Cryptoverse</Link>
        </Typography.Title>
        <Button
          className="menu-control-container"
          aria-label="Toggle navigation menu"
          onClick={() => setActiveMenu((prev) => !prev)}
        >
          <MenuOutlined />
        </Button>
      </div>

      {activeMenu && (
        <ul className="menu">
          <li className={`menu-item ${location.pathname === "/" ? "active" : ""}`}>
            <Link className="link" to="/" onClick={handleLinkClick}>
              <HomeOutlined className="menu-icon" />
              Home
            </Link>
          </li>
          <li
            className={`menu-item ${
              location.pathname.startsWith("/cryptocurrencies") ||
              location.pathname.startsWith("/crypto/")
                ? "active"
                : ""
            }`}
          >
            <Link className="link" to="/cryptocurrencies" onClick={handleLinkClick}>
              <FundOutlined className="menu-icon" />
              Cryptocurrencies
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
};

export default Navbar;
