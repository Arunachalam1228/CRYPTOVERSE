import { resolvePrediction } from "../../server/lib/predictionService.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const coin = Array.isArray(req.query.coin) ? req.query.coin[0] : req.query.coin;
  const result = await resolvePrediction(coin, process.env.PREDICTION_API_URL || "");
  return res.status(result.status).json(result.body);
}
