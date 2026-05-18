// apiClient.ts
import axios, { AxiosRequestHeaders } from "axios";
import { getFriendlyApiErrorMessage } from "../utils/apiErrorMessage";
import { showGlobalError } from "../context/MessageDialogContext";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    if (!config.headers) {
      config.headers = {} as AxiosRequestHeaders;
    }
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error?.config ?? error?.response?.config;
    const skipDialog = config?.skipErrorDialog === true;
    const isBlob = config?.responseType === "blob";

    if (!skipDialog && !isBlob) {
      showGlobalError(getFriendlyApiErrorMessage(error?.response ?? error));
    }

    return Promise.reject(error?.response ?? error);
  }
);

export default api;
