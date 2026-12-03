import millify from "millify";

/**
 * Base URL for backend API requests (/api/chat, /api/predict).
 * Empty string uses same-origin (Vite proxy in dev, Vercel Functions in prod).
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

/**
 * Safely format numeric strings or numbers using millify without crashing on null/NaN.
 */
export function safeMillify(value, fallback = "N/A") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return millify(numeric);
}

/**
 * Format a USD value with adaptive decimal precision for sub-dollar coins.
 */
export function formatUsd(value, fallback = "N/A") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return numeric.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(numeric) < 1 ? 6 : 2,
  });
}
