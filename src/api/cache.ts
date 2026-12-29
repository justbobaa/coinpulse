import { ApiError } from "./errors";

interface Entry<T> {
  data: T;
  at: number;
}

const PREFIX = "coinpulse:v1:";
const memory = new Map<string, Entry<unknown>>();

function readStorage<T>(key: string): Entry<T> | undefined {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as Entry<T>) : undefined;
  } catch {
    return undefined;
  }
}

function writeStorage<T>(key: string, entry: Entry<T>) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    
  }
}

export function peek<T>(key: string): Entry<T> | undefined {
  const hit = memory.get(key) as Entry<T> | undefined;
  if (hit) return hit;
  const stored = readStorage<T>(key);
  if (stored) memory.set(key, stored);
  return stored;
}

export const isFresh = (e: Entry<unknown> | undefined, ttlMs: number, now = Date.now()) =>
  !!e && now - e.at < ttlMs;

export function put<T>(key: string, data: T) {
  const entry = { data, at: Date.now() };
  memory.set(key, entry);
  writeStorage(key, entry);
}

export function clearCache() {
  memory.clear();
  inflight.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    
  }
}

interface Flight {
  promise: Promise<unknown>;
  controller: AbortController;
  callers: number;
}
const inflight = new Map<string, Flight>();

export function dedupe<T>(
  key: string,
  run: (signal: AbortSignal) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  let flight = inflight.get(key);

  if (!flight) {
    const controller = new AbortController();
    const promise = run(controller.signal).finally(() => inflight.delete(key));
    flight = { promise, controller, callers: 0 };
    inflight.set(key, flight);
  }

  const f = flight;
  f.callers++;

  return new Promise<T>((resolve, reject) => {
    const release = () => {
      f.callers--;
      if (f.callers <= 0) f.controller.abort();
    };
    if (signal) {
      if (signal.aborted) {
        release();
        reject(new ApiError("aborted", "Request cancelled"));
        return;
      }
      signal.addEventListener(
        "abort",
        () => {
          release();
          reject(new ApiError("aborted", "Request cancelled"));
        },
        { once: true },
      );
    }
    (f.promise as Promise<T>).then(resolve, reject);
  });
}
