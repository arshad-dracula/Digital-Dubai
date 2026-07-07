import { useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";
import { CATEGORY_COLORS, fmtShort } from "../../types";
import { PulseArrowButton } from "./PulseArrowButton";

export function LandmarkListPanel({
  cluster,
  onClose,
  topOffset = 170,
  bottomOffset = 96,
  side = "left",
}: {
  cluster: string;
  onClose: () => void;
  topOffset?: number;
  bottomOffset?: number;
  side?: "left" | "right";
}) {
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const clusters = useVenueStore((s) => s.clusters);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(true);

  const expandDir = side === "left" ? "right" : "left";
  const collapseDir = side === "left" ? "left" : "right";
  const edgeKey = side === "left" ? "left" : "right";
  const panelWidth = 300;
  const edgeInset = 20;
  const handleSize = 28;
  const handleGap = 8;
  const handleTop = topOffset + 14;
  const handlePos = { [edgeKey]: edgeInset };
  /** Panel sits beside the toggle — never under the arrow button. */
  const panelInset = edgeInset + handleSize + handleGap;

  const summary = clusters.find((c) => c.cluster === cluster);
  const landmarks = LANDMARKS.filter((l) => l.cluster === cluster).sort(
    (a, b) => b.totalSpend - a.totalSpend
  );
  // Honour the active category filter (match if ANY of a venue's categories
  // is selected) so the list stays in sync with the pins.
  const byCategory = categoryFilter.length
    ? landmarks.filter((l) => getLandmarkCategories(l).some((c) => categoryFilter.includes(c)))
    : landmarks;
  const filtered = search
    ? byCategory.filter((l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        getLandmarkCategories(l).some((c) => c.toLowerCase().includes(search.toLowerCase()))
      )
    : byCategory;

  const toggleBtn = (
    <PulseArrowButton
      direction={expanded ? collapseDir : expandDir}
      pulse={!expanded}
      onClick={() => setExpanded((v) => !v)}
      title={expanded ? "Hide venue list" : "Show venue list"}
      size={handleSize}
      style={{
        position: "absolute",
        top: handleTop,
        zIndex: 22,
        ...handlePos,
      }}
    />
  );

  if (!expanded) {
    return toggleBtn;
  }

  return (
    <>
      {toggleBtn}
      <aside
        className="glass-panel pointer-events-auto flex flex-col overflow-hidden"
        style={{
          position: "absolute",
          top: topOffset,
          [side]: panelInset,
          bottom: bottomOffset + 8,
          width: panelWidth,
          zIndex: 20,
          transition: "top 0.3s ease, bottom 0.3s ease, left 0.25s ease, right 0.25s ease",
        }}
      >
      {/* header */}
      <div className="shrink-0 border-b border-white/10 p-3.5">
        <div className="mb-2 flex items-start justify-between">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-[#00D4AA]">
              {cluster}
            </div>
            <h2 className="text-sm font-bold text-white">
              {landmarks.length} Venues
            </h2>
            {summary && (
              <div className="mt-0.5 text-[10px] text-gray-400">
                {fmtShort(summary.total_spend)} ·{" "}
                {summary.tx_count.toLocaleString()} tx
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/50 text-sm text-white hover:bg-black/80"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <input
          type="text"
          placeholder="Search venues…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-[#00D4AA]/50"
        />
      </div>

      {/* venue list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.map((l, i) => {
          const isActive = activeLandmark?.id === l.id;
          return (
            <button
              key={l.id}
              onClick={() => setActiveLandmark(isActive ? null : l)}
              className={`flex w-full items-start gap-2.5 border-b border-white/5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/5 ${
                isActive ? "bg-[#00D4AA]/10" : ""
              }`}
            >
              <span className="mt-0.5 w-4 shrink-0 text-[11px] font-bold text-[#00D4AA]">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: CATEGORY_COLORS[l.category] ?? "#607D8B" }}
                  />
                  <span className="truncate text-[12px] font-semibold text-gray-100">
                    {l.name}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {getLandmarkCategories(l).map((c) => (
                    <span
                      key={c}
                      className="rounded px-1.5 py-px text-[9px] font-medium"
                      style={{
                        background: `${CATEGORY_COLORS[c] ?? "#607D8B"}22`,
                        color: CATEGORY_COLORS[c] ?? "#9CA3AF",
                      }}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[11px] font-bold text-white">
                  {fmtShort(l.totalSpend)}
                </div>
                <div className="text-[10px] text-gray-500">
                  {l.txCount.toLocaleString()} tx
                </div>
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="py-8 text-center text-[12px] text-gray-500">
            No venues found
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
