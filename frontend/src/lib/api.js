const messages = {
  401: "Your session has ended. Please sign in again.",
  404: "This project is unavailable in this workspace.",
  409: "The project changed. Review the latest revision before submitting again.",
  422: "The server could not accept this input or state change.",
  502: "The analysis failed validation. Review the request before retrying.",
  503: "Analysis is unavailable. Check the service and its analysis mode.",
};

export class ApiError extends Error {
  constructor(status, detail) {
    const summary =
      messages[status] || "The server could not complete this request.";
    super(detail ? summary + " " + detail : summary);
    this.status = status;
  }
}

export function client(base, token, fetcher = fetch) {
  const url = new URL(base);
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
  ) {
    throw new Error("Use HTTPS for a remote API.");
  }
  const root = url.href.replace(/\/$/, "");
  return async (path, options = {}) => {
    const { method = "GET", body, signal, format = "json" } = options;
    const isPublic = ["/sample", "/health", "/auth/login", "/auth/register"].includes(path);
    const headers = {
      Accept:
        format === "text" ? "text/markdown, text/plain" : "application/json",
    };
    if (!isPublic) headers.Authorization = "Bearer " + token;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetcher(
        path === "/health" ? url.origin + path : root + path,
        {
          method,
          headers,
          body: JSON.stringify(body),
          signal,
          redirect: "error",
          cache: "no-store",
          credentials: "omit",
        },
      );
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new Error(
        "Cannot reach the backend. Check its address, connection and CORS settings.",
      );
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (path.startsWith("/auth/") && typeof error.detail === "string")
        throw new Error(error.detail);
      const detail =
        typeof error.detail === "string"
          ? error.detail
          : error.detail?.map?.((e) => e.msg).join(" ");
      throw new ApiError(response.status, detail);
    }
    if (response.status === 204) return null;
    return format === "text" ? response.text() : response.json();
  };
}

export const projectPath = (id) => "/projects/" + encodeURIComponent(id);
