import type { Currency } from "../api/types";

const OPTIONS: { value: Currency; label: string; name: string }[] = [
  { value: "usd", label: "$ USD", name: "US dollars" },
  { value: "ngn", label: "₦ NGN", name: "Nigerian naira" },
];

export function CurrencyToggle({ value, onChange }: { value: Currency; onChange: (c: Currency) => void }) {
  return (
    <div role="group" aria-label="Currency" className="glass flex h-12 rounded-full p-1">
      {OPTIONS.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            aria-label={o.name}
            onClick={() => onChange(o.value)}
            className={`rounded-full px-4 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-cyan ${
              on ? "bg-gradient-to-r from-cyan to-magenta text-void shadow-glow-magenta" : "text-mute hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
