import type { AggregatedVenue } from "../../types";
import { CATEGORY_COLORS, fmtShort } from "../../types";
import { SpendDonut } from "../charts/SpendDonut";
import { NationalityBars } from "../charts/NationalityBars";
import { PaymentDonut } from "../charts/PaymentDonut";
import { PeakHoursArea } from "../charts/PeakHoursArea";

const CATEGORY_ICONS: Record<string, string> = {
  Restaurants: "🍽", Shopping: "🛍", Hotels: "🏨",
  Attractions: "🎡", Transport: "🚇", Entertainment: "🎭",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">{label}</div>
      <div className="truncate text-lg font-bold text-white">{value}</div>
    </div>
  );
}

export function VenuePanel({ venue, onClose }: { venue: AggregatedVenue; onClose: () => void }) {
  const topScheme =
    Object.entries(venue.card_scheme_breakdown).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
  const color = CATEGORY_COLORS[venue.top_category] ?? "#607D8B";

  return (
    <aside
      className="glass-panel pointer-events-auto overflow-y-auto"
      style={{ position: "absolute", top: 64, right: 20, bottom: 290, width: 300, zIndex: 10 }}
    >
      <div className="p-3.5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Selected Location</div>
            <h2 className="text-lg font-bold text-white">{venue.name}</h2>
          </div>
          <button onClick={onClose} className="text-lg leading-none text-gray-500 hover:text-white" aria-label="Close panel">
            ✕
          </button>
        </div>

        {/* hero block (no venue imagery in the dataset — category-tinted) */}
        <div
          className="mt-2 flex h-28 items-center justify-center rounded-lg text-5xl"
          style={{ background: `linear-gradient(135deg, ${color}33, ${color}11), linear-gradient(180deg, #0b1226, #060a18)` }}
        >
          {CATEGORY_ICONS[venue.top_category] ?? "📍"}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-b border-white/10 pb-3">
          <Stat label="Total Spend (AED)" value={fmtShort(venue.total_spend).replace(" AED", "")} />
          <Stat label="Transactions" value={venue.tx_count.toLocaleString()} />
          <Stat label="Top Payment" value={topScheme} />
        </div>

        <div className="mt-3">
          <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Payment Method Breakdown <span className="normal-case text-gray-500">(share of spend)</span>
          </h4>
          <PaymentDonut breakdown={venue.card_scheme_breakdown} contactlessPct={venue.contactless_pct} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Contactless Rate</div>
            <div className="text-xl font-bold text-white">{venue.contactless_pct.toFixed(1)}%</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Avg Ticket</div>
            <div className="text-xl font-bold text-white">
              {venue.tx_count ? fmtShort(venue.total_spend / venue.tx_count) : "—"}
            </div>
          </div>
        </div>

        <div className="mt-3">
          <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Spend by Category</h4>
          <SpendDonut breakdown={venue.category_breakdown} />
        </div>

        <div className="mt-3">
          <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Top Nationalities</h4>
          <NationalityBars breakdown={venue.nationality_breakdown} />
        </div>

        <div className="mt-3">
          <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Peak Hours</h4>
          <PeakHoursArea hourlySpend={venue.hourly_spend} />
        </div>
      </div>
    </aside>
  );
}
