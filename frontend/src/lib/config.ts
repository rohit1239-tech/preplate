export const demoMode = process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_API_BASE_URL;
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ||
  (demoMode ? "http://127.0.0.1:8000/api/v1" : "https://preplate.onrender.com/api/v1")).replace(/\/+$/, "");

export const appConfig = {
  apiBaseUrl,
  wsBaseUrl: process.env.NEXT_PUBLIC_WS_BASE_URL || apiBaseUrl.replace(/^http/, "ws").replace(/\/api\/v1$/, "/ws"),
  appName: "Preplate",
} as const;
