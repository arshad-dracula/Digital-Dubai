import { useEffect, useRef, useState } from "react";
import { useFilterStore } from "../../store/filterStore";
import { useUIStore } from "../../store/uiStore";
import { CATEGORIES, NATIONALITIES, SCHEMES } from "../../types";
import { RangeCalendar } from "./RangeCalendar";

/** Menus sit above cluster/landmark side panels (z 20–25). */
export const RIGHT_MENU_Z = 100;

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
      {children}
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
        active
          ? "border-[#00C292] bg-[#00C292]/10 text-[#00C292]"
          : "border-white/15 bg-white/5 text-gray-200 hover:border-white/25 hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  );
}

export function FilterSidebar({ topOffset = 56 }: { topOffset?: number }) {
  const open = useUIStore((s) => s.filterPanelOpen);
  const setFilterPanelOpen = useUIStore((s) => s.setFilterPanelOpen);
  const {
    filters,
    toggleCategory,
    toggleNationality,
    toggleScheme,
    setHourRange,
    setSortBy,
    setDayMode,
    setDateRange,
    clearAllFilters,
  } = useFilterStore();

  const [range, setRange] = useState<[number, number]>([filters.hour_min, filters.hour_max]);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setRange([filters.hour_min, filters.hour_max]);
  }, [filters.hour_min, filters.hour_max]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setHourRange(range[0], range[1]), 200);
    return () => clearTimeout(debounceRef.current);
  }, [range, setHourRange]);

  if (!open) return null;

  return (
    <aside
      className="pointer-events-auto flex flex-col overflow-hidden"
      style={{
        position: "fixed",
        top: topOffset,
        right: 16,
        bottom: 72,
        width: 272,
        zIndex: RIGHT_MENU_Z,
      }}
    >
      <div
        className="flex h-full flex-col rounded-2xl border border-white/10 shadow-2xl"
        style={{ background: "rgba(43, 40, 38, 0.96)" }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <h2 className="text-sm font-bold text-[#00C292]">Filters</h2>
          <button
            type="button"
            onClick={() => setFilterPanelOpen(false)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white"
            aria-label="Close filters"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
          <section>
            <SectionLabel>Category</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  active={filters.categories.includes(c)}
                  onClick={() => toggleCategory(c)}
                />
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>Nationality</SectionLabel>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-2">
              {NATIONALITIES.map((n) => (
                <label
                  key={n}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-200 hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={filters.nationalities.includes(n)}
                    onChange={() => toggleNationality(n)}
                    className="accent-[#00C292]"
                  />
                  {n}
                </label>
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>Payment Method</SectionLabel>
            <div className="rounded-xl border border-white/10 bg-black/20 p-2">
              {SCHEMES.map((s) => (
                <label
                  key={s}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-200 hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={filters.schemes.includes(s)}
                    onChange={() => toggleScheme(s)}
                    className="accent-[#00C292]"
                  />
                  {s}
                </label>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <SectionLabel>Date Range</SectionLabel>
              {(filters.date_start || filters.date_end) && (
                <button
                  type="button"
                  onClick={() => setDateRange(null, null)}
                  className="text-[10px] font-medium text-[#00C292] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="mb-2 text-[10px] text-gray-500">
              {filters.date_start
                ? `${filters.date_start}${filters.date_end ? ` → ${filters.date_end}` : " → …"}`
                : "All dates"}
            </div>
            <RangeCalendar
              start={filters.date_start}
              end={filters.date_end}
              onChange={setDateRange}
            />
          </section>

          <section>
            <SectionLabel>Time of Day</SectionLabel>
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span className="text-gray-500">From</span>
                  <span className="font-semibold text-[#00C292]">{fmtHour(range[0])}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={23}
                  value={range[0]}
                  onChange={(e) =>
                    setRange([Math.min(Number(e.target.value), range[1]), range[1]])
                  }
                  className="w-full accent-[#00C292]"
                  aria-label="Start hour"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span className="text-gray-500">To</span>
                  <span className="font-semibold text-[#00C292]">{fmtHour(range[1])}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={23}
                  value={range[1]}
                  onChange={(e) =>
                    setRange([range[0], Math.max(Number(e.target.value), range[0])])
                  }
                  className="w-full accent-[#00C292]"
                  aria-label="End hour"
                />
              </div>
            </div>
          </section>

          <section>
            <SectionLabel>Day Type</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "weekday", "weekend"] as const).map((mode) => (
                <Chip
                  key={mode}
                  label={mode === "all" ? "All" : mode === "weekday" ? "Weekday" : "Weekend"}
                  active={filters.day_mode === mode}
                  onClick={() => setDayMode(mode)}
                />
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>Sort Venues</SectionLabel>
            <select
              value={filters.sort_by}
              onChange={(e) => setSortBy(e.target.value as "total_spend" | "tx_count")}
              className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs text-gray-200 [&>option]:bg-gray-900"
            >
              <option value="total_spend">Total Spend</option>
              <option value="tx_count">Transaction Count</option>
            </select>
          </section>
        </div>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={clearAllFilters}
            className="w-full rounded-xl border border-[#00C292]/60 py-2.5 text-xs font-semibold text-[#00C292] transition-colors hover:bg-[#00C292]/10"
          >
            Clear All Filters
          </button>
        </div>
      </div>
    </aside>
  );
}
