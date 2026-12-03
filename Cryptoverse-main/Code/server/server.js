import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { handleChatRequest } from "./lib/chatService.js";
import { resolvePrediction } from "./lib/predictionService.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const PREDICTION_API = process.env.PREDICTION_API_URL || "http://127.0.0.1:8000";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

const defaultOrigins = ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173"];
const configuredOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: configuredOrigins.length > 0 ? configuredOrigins : defaultOrigins,
  })
);

app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Cryptoverse AI Assistant",
  });
});

app.get("/api/predict/:coin", async (req, res) => {
  const result = await resolvePrediction(req.params.coin, PREDICTION_API);
  return res.status(result.status).json(result.body);
});

app.post("/api/chat", async (req, res) => {
  try {
    const result = await handleChatRequest(req.body, {
      apiKey: GEMINI_API_KEY,
      model: MODEL,
      predictionApiUrl: PREDICTION_API,
    });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Chat endpoint error:", error.message || error);
    const detail = String(error.message || error);
    const temporary =
      /503|UNAVAILABLE|429|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(detail);

    return res.status(temporary ? 503 : 500).json({
      error: temporary
        ? "The AI service is busy right now. Please wait a few seconds and try again."
        : "The assistant could not answer. Check the backend terminal for the error.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Cryptoverse AI backend running at http://localhost:${PORT}`);
  console.log(`Gemini: ${GEMINI_API_KEY ? MODEL : "not configured (add GEMINI_API_KEY to server/.env)"}`);
  console.log(`Python prediction API: ${PREDICTION_API} (with JS fallback)`);
});
