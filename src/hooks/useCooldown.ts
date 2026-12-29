import { useEffect, useState, useSyncExternalStore } from "react";
import { cooldownUntil, secondsLeft, subscribeCooldown } from "../api/cooldown";

/** Seconds left on the shared rate-limit cooldown, ticking once a second. */
export function useCooldown() {
  const until = useSyncExternalStore(subscribeCooldown, cooldownUntil);
  const [left, setLeft] = useState(secondsLeft());
  useEffect(() => {
    setLeft(secondsLeft());
    if (until <= Date.now()) return;
    const id = setInterval(() => {
      const s = secondsLeft();
      setLeft(s);
      if (s <= 0) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
  }, [until]);
  return left;
}
