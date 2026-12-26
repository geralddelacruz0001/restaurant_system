import { Platform } from "react-native";
import { supabase } from "./supabase";

const configuredApiUrl =
  process.env.EXPO_PUBLIC_GERALDZONE_API_URL?.trim();

const defaultApiUrl =
  Platform.OS === "android"
    ? "http://10.0.2.2:4243"
    : "http://localhost:4243";

export const API_BASE_URL = (
  configuredApiUrl || defaultApiUrl
).replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(
    message: string,
    status: number,
    code?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type ApiErrorResponse = {
  message?: string;
  error?: string;
  code?: string;
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { data, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) {
    throw new ApiError(
      "Unable to retrieve the current session.",
      401
    );
  }

  const accessToken = data.session?.access_token;

  if (!accessToken) {
    throw new ApiError(
      "You must sign in before accessing this resource.",
      401
    );
  }

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${accessToken}`);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${normalizedPath}`,
      {
        ...options,
        headers,
      }
    );
  } catch {
    throw new ApiError(
      "Unable to connect to the GeraldZone backend.",
      0,
      "NETWORK_ERROR"
    );
  }

  const responseText = await response.text();

  let responseData: unknown = null;

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      throw new ApiError(
        "The backend returned an invalid response.",
        response.status,
        "INVALID_RESPONSE"
      );
    }
  }

  if (!response.ok) {
    const errorData =
      responseData as ApiErrorResponse | null;

    throw new ApiError(
      errorData?.message ||
        errorData?.error ||
        `Request failed with status ${response.status}.`,
      response.status,
      errorData?.code
    );
  }

  return responseData as T;
}