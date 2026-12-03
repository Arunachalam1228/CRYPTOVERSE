import { handleChatRequest } from "../server/lib/chatService.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const result = await handleChatRequest(req.body, {
      apiKey: process.env.GEMINI_API_KEY || "",
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      predictionApiUrl: process.env.PREDICTION_API_URL || "",
    });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Vercel chat endpoint error:", error.message || error);
    const detail = String(error.message || error);
    const temporary =
      /503|UNAVAILABLE|429|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(detail);

    return res.status(temporary ? 503 : 500).json({
      error: temporary
        ? "The AI service is busy right now. Please wait a few seconds and try again."
        : "The assistant could not answer right now.",
    });
  }
}
