let until = 0;
const listeners = new Set<() => void>();

export const DEFAULT_COOLDOWN_SECONDS = 30;

export function startCooldown(seconds: number) {
  const next = Date.now() + Math.max(1, seconds) * 1000;
  if (next > until) {
    until = next;
    listeners.forEach((l) => l());
  }
}

export const cooldownUntil = () => until;
export const secondsLeft = () => Math.max(0, Math.ceil((until - Date.now()) / 1000));
export function clearCooldown() {
  until = 0;
  listeners.forEach((l) => l());
}
export function subscribeCooldown(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
