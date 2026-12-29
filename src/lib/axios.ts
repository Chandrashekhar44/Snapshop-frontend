
import axios, { AxiosRequestConfig } from "axios";
import { connectSocket } from "./socket";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthRedirect?: boolean;
  }
}

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

export let isLoggingOut = false;

export const setLoggingOut = (value: boolean) => {
  isLoggingOut = value;
};

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  timeout: 20000,
});

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest =
      error.config as CustomAxiosRequestConfig;

    if (isLoggingOut) {
      return Promise.reject(error);
    }

    const url = originalRequest?.url || "";

    const isAuthCheck = url.includes("/api/auth/me");
    const isRefreshRequest = url.includes("/api/auth/refresh-token");
    const isLogoutRequest = url.includes("/api/auth/logout");

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthCheck &&
      !isRefreshRequest &&
      !isLogoutRequest
    ) {
      originalRequest._retry = true;

      try {
        await api.post("/api/auth/refresh-token");

        const retryResponse = await api(originalRequest);

        connectSocket();

        return retryResponse;
      } catch (err) {
        if (!isLoggingOut && !originalRequest.skipAuthRedirect) {
          window.location.href = "/sign-in";
        }

        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
