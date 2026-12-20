import { AxiosError } from "axios";
import type { ApiErrorPayload } from "@/types";

export class ApiError extends Error {
  code: string;
  payload: ApiErrorPayload | null;
  status?: number;

  constructor(message: string, code = "ERROR", status?: number, payload: ApiErrorPayload | null = null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.payload = payload;
  }
}

function firstMessage(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return firstMessage(Object.values(value)[0]);
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const payload = error.response?.data as Partial<ApiErrorPayload> | undefined;
    const message = firstMessage(payload?.message ?? (typeof payload === "object" ? payload : null)) || error.message;
    return new ApiError(message, payload?.code ?? "HTTP_ERROR", error.response?.status, payload as ApiErrorPayload);
  }
  if (error instanceof Error) return new ApiError(error.message);
  return new ApiError("Something went wrong.");
}
