// API client — session is carried by the httpOnly `ds_token` cookie
// with fallback to Authorization header for cross-origin scenarios.

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const TOKEN_KEY = "docuscan_token";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function api(path, { method = "GET", body, formData, params } = {}) {
  let url = `${API_URL}/api/v1${path}`;
  if (params) {
    const qs = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
      )
    ).toString();
    if (qs) url += `?${qs}`;
  }

  const headers = {};
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  // Add Authorization header from localStorage as fallback for cross-origin
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  } catch {}

  const res = await fetch(url, {
    method,
    headers,
    body: payload,
    credentials: "include",
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }

  if (res.status === 428 && data?.needsOnboarding) {
    window.dispatchEvent(new CustomEvent("docuscan:needs-onboarding"));
  }
  if (res.status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new CustomEvent("docuscan:unauthorized"));
  }

  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export { API_URL };

export async function apiBlob(path) {
  const res = await fetch(`${API_URL}/api/v1${path}`, { credentials: "include" });
  if (!res.ok) throw new ApiError(`Export failed (${res.status})`, res.status, null);
  return res.blob();
}
