import { AxiosError } from "axios";

const TECHNICAL_PATTERNS = [
  /localhost/i,
  /127\.0\.0\.1/i,
  /stack trace/i,
  /sqlstate/i,
  /exception/i,
  /vendor[\\/]/i,
  /at\s+\/[^\s]+:\d+/i,
];

function sanitizeText(text: string): string {
  let cleaned = text.trim();
  if (!cleaned) return "";

  if (TECHNICAL_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return "";
  }

  cleaned = cleaned.replace(/https?:\/\/127\.0\.0\.1:\d+/gi, "");
  cleaned = cleaned.replace(/https?:\/\/localhost:\d+/gi, "");

  return cleaned.trim();
}

function validationMessage(data: Record<string, unknown>): string | null {
  if (data.errors && typeof data.errors === "object") {
    const lines = Object.values(data.errors as Record<string, string[]>)
      .flat()
      .map((line) => sanitizeText(String(line)))
      .filter(Boolean);
    if (lines.length) return lines.join("\n");
  }
  return null;
}

export function getFriendlyApiErrorMessage(error: unknown): string {
  if (!error) {
    return "Something went wrong. Please try again.";
  }

  const axiosErr = error as AxiosError<{ message?: string; error?: string }>;
  const status = axiosErr?.status ?? axiosErr?.response?.status;
  const data = axiosErr?.response?.data as Record<string, unknown> | undefined;

  if (data) {
    const validation = validationMessage(data);
    if (validation) return validation;

    const raw =
      sanitizeText(String(data.message ?? "")) ||
      sanitizeText(String(data.error ?? ""));
    if (raw) return raw;
  }

  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) {
    const path = axiosErr?.config?.url ?? axiosErr?.response?.config?.url;
    if (path && String(path).includes("entity-attachments")) {
      return "Attachments are not available yet. Run database migrations on the server (php artisan migrate).";
    }
    if (path && String(path).includes("organizations")) {
      return "Organization settings could not be loaded. Use Setup → Company Setup to configure your company.";
    }
    return "The requested resource was not found. Check that the API server is running and the route exists.";
  }
  if (status === 422) return "Please check the form and try again.";
  if (status && status >= 500) return "A server error occurred. Please try again later.";

  if (axiosErr?.message) {
    const cleaned = sanitizeText(axiosErr.message);
    if (cleaned && !/^network error$/i.test(cleaned)) {
      return cleaned;
    }
  }

  return "Unable to complete the request. Please check your connection and try again.";
}
