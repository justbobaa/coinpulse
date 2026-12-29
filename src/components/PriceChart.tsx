import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ChartPoint, ChartRange, Currency } from "../api/types";
import { formatPrice } from "../lib/format";

interface Props {
  points: ChartPoint[];
  currency: Currency;
  range: ChartRange;
  name: string;
}

const W = 800;
const H = 300;
const PAD = { t: 16, r: 12, b: 34, l: 12 };

function fmtTime(t: number, range: ChartRange) {
  const d = new Date(t);
  if (range === "1") return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (range === "365") return d.toLocaleDateString([], { month: "short", year: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function PriceChart({ points, currency, range, name }: Props) {
  const gid = useId();
  const [active, setActive] = useState<number | null>(null);

  const geo = useMemo(() => {
    const ps = points.map((p) => p.p);
    const min = Math.min(...ps);
    const max = Math.max(...ps);
    const span = max - min || 1;
    const t0 = points[0].t;
    const tSpan = points[points.length - 1].t - t0 || 1;
    const xy = points.map((p) => ({
      x: PAD.l + ((p.t - t0) / tSpan) * (W - PAD.l - PAD.r),
      y: PAD.t + (1 - (p.p - min) / span) * (H - PAD.t - PAD.b),
    }));
    const line = xy.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("");
    const area = `${line}L${xy[xy.length - 1].x} ${H - PAD.b}L${xy[0].x} ${H - PAD.b}Z`;
    return { min, max, xy, line, area };
  }, [points]);

  const up = points[points.length - 1].p >= points[0].p;
  const color = up ? "var(--color-gain)" : "var(--color-loss)";
  const cur = active ?? points.length - 1;
  const cp = points[cur];
  const cxy = geo.xy[cur];

  const indexFromX = (clientX: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    let dist = Infinity;
    geo.xy.forEach((q, i) => {
      const d = Math.abs(q.x - x);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  };

  const onPointer = (e: PointerEvent<HTMLDivElement>) => setActive(indexFromX(e.clientX, e.currentTarget));
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") setActive(Math.max(0, cur - 1));
    else if (e.key === "ArrowRight") setActive(Math.min(points.length - 1, cur + 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(points.length - 1);
    else return;
    e.preventDefault();
  };

  const rangeLabel = { "1": "24 hours", "7": "7 days", "30": "30 days", "90": "90 days", "365": "1 year" }[range];

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="font-display text-2xl tracking-tight sm:text-3xl" aria-live="polite">
          {formatPrice(cp.p, currency)}
        </p>
        <p className="text-sm text-mute">{fmtTime(cp.t, range)}</p>
      </div>

      <div
        className="relative touch-pan-y select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-cyan"
        tabIndex={0}
        role="img"
        aria-label={`${name} price over ${rangeLabel}. Low ${formatPrice(geo.min, currency)}, high ${formatPrice(geo.max, currency)}. Use left and right arrow keys to inspect.`}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={onKey}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.32" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={PAD.l}
              x2={W - PAD.r}
              y1={PAD.t + f * (H - PAD.t - PAD.b)}
              y2={PAD.t + f * (H - PAD.t - PAD.b)}
              stroke="white"
              strokeOpacity="0.06"
              strokeDasharray="2 6"
            />
          ))}

          <path d={geo.area} fill={`url(#${gid})`} />
          <path
            d={geo.line}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            className="draw-line motion-safe:animate-draw"
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          />

          <line x1={cxy.x} x2={cxy.x} y1={PAD.t} y2={H - PAD.b} stroke="white" strokeOpacity={active === null ? 0 : 0.28} />
          <circle cx={cxy.x} cy={cxy.y} r="5" fill="var(--color-void)" stroke={color} strokeWidth="2.4" style={{ filter: `drop-shadow(0 0 6px ${color})` }} />

          <text x={PAD.l} y={H - 6} fill="var(--color-mute)" fontSize="19">
            {fmtTime(points[0].t, range)}
          </text>
          <text x={W - PAD.r} y={H - 6} fill="var(--color-mute)" fontSize="19" textAnchor="end">
            {fmtTime(points[points.length - 1].t, range)}
          </text>
        </svg>
      </div>

      <dl className="mt-3 flex gap-6 text-sm">
        <div>
          <dt className="text-mute">Low</dt>
          <dd className="font-semibold">{formatPrice(geo.min, currency)}</dd>
        </div>
        <div>
          <dt className="text-mute">High</dt>
          <dd className="font-semibold">{formatPrice(geo.max, currency)}</dd>
        </div>
      </dl>
    </div>
  );
}
