import { formatPercent } from "../lib/format";

export function Change({ value, className = "" }: { value: number | null | undefined; className?: string }) {
  const tone = value == null ? "text-mute" : value >= 0 ? "text-gain" : "text-loss";
  const arrow = value == null ? "" : value >= 0 ? "▲" : "▼";
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${tone} ${className}`}>
      <span aria-hidden="true" className="text-[0.6em]">{arrow}</span>
      {formatPercent(value)}
    </span>
  );
}
