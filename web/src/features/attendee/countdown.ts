import { useEffect, useState } from "react";

/** Seconds remaining until `target`, clamped at zero. */
export function useCountdown(target: string | null | undefined): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const compute = () =>
      target ? Math.max(0, Math.ceil((new Date(target).getTime() - Date.now()) / 1000)) : 0;
    setSeconds(compute());
    if (!target) return;
    const timer = window.setInterval(() => {
      const next = compute();
      setSeconds(next);
      if (next === 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  return seconds;
}

export function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}
