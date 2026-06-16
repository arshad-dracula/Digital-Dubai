import { useEffect, useRef, useState } from "react";
import { useFilterStore } from "../../store/filterStore";
import { NATIONALITIES, CATEGORIES, SCHEMES, CATEGORY_COLORS } from "../../types";

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Multi-select dropdown: closed shows "All X" or "N selected". */
function MultiSelect({
  label,
  allLabel,
  options,
  selected,
  onToggle,
  onClear,
  dots,
}: {
  label: string;
  allLabel: string;
  options: readonly string[];
  selected: string[];
  onToggle: (v: string) => void;
  onClear: () => void;
  dots?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="mb-3" ref={ref}>
      <div className="mb-1 text-[11px] font-medium text-gray-400">{label}</div>
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-200 hover:bg-white/10"
        >
          <span className="truncate">{selected.length === 0 ? allLabel : `${selected.length} selected`}</span>
          <span className="text-gray-500">{open ? "▴" : "▾"}</span>
        </button>
        {open && (
          <div className="glass-panel absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto p-1.5 shadow-xl">
            {selected.length > 0 && (
              <button onClick={onClear} className="mb-1 w-full rounded px-2 py-1 text-left text-[11px] text-blue-400 hover:bg-white/5">
                Clear selection
              </button>
            )}
            {options.map((o) => (
              <label key={o} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-gray-200 hover:bg-white/5">
                <input type="checkbox" checked={selected.includes(o)} onChange={() => onToggle(o)} className="accent-blue-500" />
                {dots?.[o] && <span className="h-2 w-2 rounded-full" style={{ background: dots[o] }} />}
                {o}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function FilterRail({ topOffset = 104, bottomOffset = 72 }: { topOffset?: number; bottomOffset?: number }) {
  const {
    filters, layers,
    toggleNationality, clearNationalities,
    toggleCategory, clearCategories,
    toggleScheme, clearSchemes,
    setHourRange, setSortBy, toggleLayer,
  } = useFilterStore();

  // local slider state, debounced 200ms before dispatching to the store/API
  const [range, setRange] = useState<[number, number]>([filters.hour_min, filters.hour_max]);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setHourRange(range[0], range[1]), 200);
    return () => clearTimeout(debounceRef.current);
  }, [range, setHourRange]);

  return (
    <aside
      className="pointer-events-auto space-y-3 overflow-y-auto"
      style={{ position: "absolute", top: topOffset, left: 20, bottom: bottomOffset, width: 218, zIndex: 10, transition: "top 0.3s ease, bottom 0.3s ease" }}
    >
      <div className="glass-panel p-3.5">
        <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-white">
          FILTERS <span className="text-gray-500">⚲</span>
        </h3>
        <MultiSelect
          label="Nationality" allLabel="All Nationalities" options={NATIONALITIES}
          selected={filters.nationalities} onToggle={toggleNationality} onClear={clearNationalities}
        />
        <MultiSelect
          label="Merchant Category" allLabel="All Categories" options={CATEGORIES}
          selected={filters.categories} onToggle={toggleCategory} onClear={clearCategories} dots={CATEGORY_COLORS}
        />
        <MultiSelect
          label="Payment Method" allLabel="All Methods" options={SCHEMES}
          selected={filters.schemes} onToggle={toggleScheme} onClear={clearSchemes}
        />

        <div className="mb-2 text-[11px] font-medium text-gray-400">Time of Day</div>
        <div className="space-y-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="text-gray-500">From</span>
              <span className="font-semibold text-blue-400">{fmtHour(range[0])}</span>
            </div>
            <input
              type="range" min={0} max={23} value={range[0]}
              onChange={(e) => setRange([Math.min(Number(e.target.value), range[1]), range[1]])}
              className="w-full accent-blue-500" aria-label="Start hour"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="text-gray-500">To</span>
              <span className="font-semibold text-blue-400">{fmtHour(range[1])}</span>
            </div>
            <input
              type="range" min={0} max={23} value={range[1]}
              onChange={(e) => setRange([range[0], Math.max(Number(e.target.value), range[0])])}
              className="w-full accent-blue-500" aria-label="End hour"
            />
          </div>
        </div>

        <div className="mt-3 mb-1 text-[11px] font-medium text-gray-400">Sort Venues</div>
        <select
          value={filters.sort_by}
          onChange={(e) => setSortBy(e.target.value as "total_spend" | "tx_count")}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-gray-200 [&>option]:bg-gray-900"
        >
          <option value="total_spend">Total Spend</option>
          <option value="tx_count">Transaction Count</option>
        </select>
      </div>

      <div className="glass-panel p-3.5">
        <h3 className="mb-2 text-sm font-bold text-white">MAP LAYERS</h3>
        {(
          [
            ["flags", "Landmark Pins", "◉"],
            ["heatmap", "Heatmap Overlay", "⊞"],
          ] as const
        ).map(([key, label, icon]) => (
          <label key={key} className="flex cursor-pointer items-center gap-2 py-1.5 text-xs text-gray-200">
            <span className="w-4 text-center text-gray-500">{icon}</span>
            <span className="flex-1">{label}</span>
            <input type="checkbox" checked={layers[key]} onChange={() => toggleLayer(key)} className="accent-blue-500" />
          </label>
        ))}
      </div>
    </aside>
  );
}
