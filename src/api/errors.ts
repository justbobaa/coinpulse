export type ApiErrorKind = "rate-limit" | "network" | "server" | "client" | "aborted";

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  retryAfter?: number;

  constructor(kind: ApiErrorKind, message: string, opts: { status?: number; retryAfter?: number } = {}) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = opts.status;
    this.retryAfter = opts.retryAfter;
  }
}

export const isAbort = (e: unknown) =>
  (e instanceof DOMException && e.name === "AbortError") || (e instanceof ApiError && e.kind === "aborted");
