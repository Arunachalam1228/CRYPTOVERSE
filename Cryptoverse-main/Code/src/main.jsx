import React from "react";
import ReactDOM from "react-dom/client";
import { ConfigProvider, theme } from "antd";
import App from "./App.jsx";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import store from "./app/store.js";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Provider store={store}>
        <ConfigProvider
          theme={{
            algorithm: theme.darkAlgorithm,
            token: {
              colorPrimary: "#38bdf8",
              colorBgBase: "#060913",
              colorBgContainer: "#0d1424",
              colorBgElevated: "#141e33",
              colorBorder: "rgba(56, 189, 248, 0.2)",
              colorText: "#f1f5f9",
              colorTextSecondary: "#94a3b8",
              borderRadius: 12,
              fontFamily: "'Inter', sans-serif",
            },
          }}
        >
          <App />
        </ConfigProvider>
      </Provider>
    </BrowserRouter>
  </React.StrictMode>
);
