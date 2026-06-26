import { useEffect, useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { fmtShort } from "../../types";

export function ClusterTooltip() {
  const hoveredCluster = useVenueStore((s) => s.hoveredCluster);
  const clusters = useVenueStore((s) => s.clusters);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (!hoveredCluster) return null;
  const data = clusters.find((c) => c.cluster === hoveredCluster);
  if (!data) return null;

  // Highest-spend category across the cluster's venues.
  const catTotals: Record<string, number> = {};
  for (const v of data.venues)
    for (const [k, val] of Object.entries(v.category_breakdown)) catTotals[k] = (catTotals[k] ?? 0) + val;
  const topCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
  const topCatLabel = topCat ? `${topCat[0]} (${fmtShort(topCat[1])})` : data.top_category;

  const flipX = pos.x + 200 > window.innerWidth;

  return (
    <div
      className="glass-panel pointer-events-none"
      style={{
        position: "fixed",
        left: flipX ? pos.x - 196 : pos.x + 16,
        top: pos.y - 40,
        zIndex: 200,
        padding: "10px 14px",
        minWidth: 180,
        borderTop: "2px solid #00D4AA",
      }}
    >
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#00D4AA]">
        {hoveredCluster}
      </div>
      <div className="space-y-0.5">
        {[
          ["Total Spend", fmtShort(data.total_spend)],
          ["Top Category", topCatLabel],
          ["Top Nationality", data.top_nationality],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 text-[11px]">
            <span className="text-gray-400">{label}</span>
            <span className="font-semibold text-white">{value}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 text-[9px] text-gray-600">Click to explore cluster →</div>
    </div>
  );
}
