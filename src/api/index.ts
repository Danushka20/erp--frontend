import axios, { AxiosRequestHeaders } from "axios";
import { getFriendlyApiErrorMessage } from "../utils/apiErrorMessage";
import { showGlobalError } from "../context/MessageDialogContext";

axios.interceptors.request.use(
  function (config) {
    config.baseURL = getBaseUrl();

    try {
      const token = `Bearer ${localStorage.getItem("token") || ""}`;

      if (!config.headers) {
        config.headers = {} as AxiosRequestHeaders;
      }

      config.headers.Authorization = token;

      config.validateStatus = (status: number) => status >= 200 && status < 300;
    } catch (error) {
      console.error(
        "Error setting Authorization header or validateStatus:",
        error
      );
    }

    return config;
  },
  function (error) {
    return Promise.reject(error);
  }
);

function getBaseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
}

axios.interceptors.response.use(
  (response) => response,
  function (error) {
    const config = error?.config ?? error?.response?.config;
    const skipDialog = config?.skipErrorDialog === true;
    const isBlob = config?.responseType === "blob";

    if (!skipDialog && !isBlob) {
      const message = getFriendlyApiErrorMessage(error?.response ?? error);
      showGlobalError(message);
    }

    return Promise.reject(error?.response ?? error);
  }
);
