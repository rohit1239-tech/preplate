import axios from "axios";

import { appConfig } from "@/lib/config";
import { useAuthStore } from "@/store";
import { normalizeApiError } from "./errors";

export const apiClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && !config.url?.startsWith("/auth/otp/")) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let pending: { token: string; request: Promise<{ data: { access: string } }> } | undefined;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const { refreshToken, accessToken, user } = useAuthStore.getState();
    if (error.response?.status !== 401 || !refreshToken || !user || !config?.headers.Authorization || config.retried) {
      throw normalizeApiError(error);
    }
    config.retried = true;
    if (config.headers.Authorization !== `Bearer ${accessToken}`) throw normalizeApiError(error);
    if (pending?.token !== refreshToken) {
      const request = axios.post<{ access: string }>("/auth/refresh/", { refresh: refreshToken }, {
        baseURL: appConfig.apiBaseUrl, timeout: 15000,
      }).finally(() => {
        if (pending?.token === refreshToken) pending = undefined;
      });
      pending = { token: refreshToken, request };
    }
    try {
      const { data } = await pending.request;
      if (useAuthStore.getState().refreshToken !== refreshToken) throw error;
      useAuthStore.setState({ accessToken: data.access });
      return apiClient.request(config);
    } catch (cause) {
      if (axios.isAxiosError(cause) && cause.response?.status === 401 && useAuthStore.getState().refreshToken === refreshToken) {
        useAuthStore.getState().clearSession();
      }
      throw normalizeApiError(cause);
    }
  },
);
