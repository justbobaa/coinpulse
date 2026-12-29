import { useId } from "react";

interface Props {
  values: number[];
  className?: string;
  animate?: boolean;
  glow?: boolean;
  strokeWidth?: number;
  fill?: boolean;
}

export function trendOf(values: number[]) {
  return values.length > 1 && values[values.length - 1] >= values[0] ? "up" : "down";
}

export function Sparkline({ values, className, animate, glow, strokeWidth = 1.6, fill }: Props) {
  const id = useId();
  if (values.length < 2) return <div className={className} aria-hidden />;

  const W = 100;
  const H = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 2 - ((v - min) / span) * (H - 4)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
  const color = trendOf(values) === "up" ? "var(--color-gain)" : "var(--color-loss)";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      {fill && (
        <>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.35" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${d}L${W} ${H}L0 ${H}Z`} fill={`url(#${id})`} />
        </>
      )}
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={`draw-line ${animate ? "motion-safe:animate-draw" : ""}`}
        style={glow ? { filter: `drop-shadow(0 0 5px ${color})` } : undefined}
      />
    </svg>
  );
}
