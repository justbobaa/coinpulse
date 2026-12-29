interface Props {
  value: string;
  onChange: (v: string) => void;
  busy?: boolean;
}

export function SearchBox({ value, onChange, busy }: Props) {
  return (
    <div className="glass relative flex h-12 items-center rounded-full px-4 focus-within:border-cyan/60 focus-within:shadow-glow-cyan">
      <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-mute" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search any coin"
        aria-label="Search coins"
        autoComplete="off"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:appearance-none"
      />
      {busy && (
        <span
          role="status"
          aria-label="Searching"
          className="size-4 animate-spin rounded-full border-2 border-cyan/30 border-t-cyan"
        />
      )}
      {value && !busy && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="grid size-7 place-items-center rounded-full text-mute hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
        >
          ✕
        </button>
      )}
    </div>
  );
}
