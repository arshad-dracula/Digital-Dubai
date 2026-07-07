import { useState, useEffect, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { Landmark } from "../../data/landmarks";
import { getReviews } from "../../data/reviews";
import { getLandmarkCategories } from "../../data/landmarks";
import { CATEGORY_COLORS, SCHEME_COLORS } from "../../types";

const REVIEWS_PER_PAGE = 3;

const fmtAED = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.min(1, Math.max(0, rating - (i - 1)));
        return (
          <span key={i} className="relative inline-block text-lg leading-none">
            <span className="text-gray-600">★</span>
            <span
              className="absolute inset-0 overflow-hidden text-amber-400"
              style={{ width: `${fill * 100}%` }}
            >★</span>
          </span>
        );
      })}
      <span className="ml-1.5 text-sm font-bold text-white">{rating.toFixed(1)}</span>
    </div>
  );
}

function WalletBar({ name, pct, color }: { name: string; pct: number; color: string }) {
  return (
    <div className="flex items-center gap-2 py-0.5 text-[11px]">
      <span className="w-24 truncate text-gray-300">{name}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="w-8 text-right font-medium text-gray-200">{pct}%</span>
    </div>
  );
}

export function LandmarkPanel({
  landmark,
  onClose,
  topOffset = 170,
  bottomOffset = 56,
  side = "right",
}: {
  landmark: Landmark;
  onClose: () => void;
  topOffset?: number;
  bottomOffset?: number;
  side?: "left" | "right";
}) {
  const [tab, setTab] = useState<"spend" | "ratings">("spend");
  const [reviewPage, setReviewPage] = useState(0);

  const reviews = useMemo(() => getReviews(landmark), [landmark.id]);
  const reviewPages = Math.ceil(reviews.length / REVIEWS_PER_PAGE);
  const pageReviews = reviews.slice(reviewPage * REVIEWS_PER_PAGE, reviewPage * REVIEWS_PER_PAGE + REVIEWS_PER_PAGE);

  // reset to first page when a different landmark is opened
  useEffect(() => { setReviewPage(0); }, [landmark.id]);

  const payData = Object.entries(landmark.paymentBreakdown)
    .map(([name, pct]) => ({ name, pct }))
    .filter((d) => d.pct > 0);

  const totalPayPct = payData.reduce((a, d) => a + d.pct, 0) || 1;
  const totalWallet = landmark.walletUsage.reduce((a, w) => a + w.pct, 0);

  return (
    <aside
      className="glass-panel pointer-events-auto flex flex-col overflow-hidden"
      style={{ position: "absolute", top: topOffset, [side]: 20, bottom: bottomOffset + 8, width: 320, zIndex: 20, transition: "top 0.3s ease, bottom 0.3s ease" }}
    >
      {/* header */}
      <div className="relative shrink-0 border-b border-white/10 p-3.5 pr-10">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm text-gray-300 hover:bg-white/20 hover:text-white"
          aria-label="Close"
        >✕</button>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{landmark.cluster}</div>
        <h2 className="text-lg font-bold leading-tight text-white">{landmark.name}</h2>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {getLandmarkCategories(landmark).map((c) => (
            <span
              key={c}
              className="rounded px-1.5 py-px text-[9px] font-semibold"
              style={{ background: `${CATEGORY_COLORS[c] ?? "#607D8B"}cc`, color: "#0d1117" }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* tab toggle */}
      <div className="flex shrink-0 border-b border-white/10">
        {(["spend", "ratings"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              tab === t ? "border-b-2 border-[#00D4AA] text-[#00D4AA]" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {t === "spend" ? "Spend Details" : "Venue Ratings"}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto p-3.5">
        {tab === "spend" ? (
          <>
            {/* KPI row */}
            <div className="grid grid-cols-3 gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Total Spend</div>
                <div className="text-base font-bold text-white">AED {fmtAED(landmark.totalSpend)}</div>
              </div>
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Transactions</div>
                <div className="text-base font-bold text-white">{landmark.txCount.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Top Payment</div>
                <div className="text-base font-bold text-white">{landmark.topPayment}</div>
              </div>
            </div>

            {/* Payment breakdown */}
            <div className="mt-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Payment Method Breakdown
              </h4>
              <div className="flex items-center gap-2">
                <div className="h-28 w-28 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={payData}
                        dataKey="pct"
                        innerRadius={28}
                        outerRadius={48}
                        paddingAngle={2}
                        strokeWidth={0}
                      >
                        {payData.map((d) => (
                          <Cell key={d.name} fill={SCHEME_COLORS[d.name] ?? "#607D8B"} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: number) => `${v.toFixed(1)}%`}
                        contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="flex-1 space-y-1.5 text-[11px]">
                  {payData.map((d) => (
                    <li key={d.name} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: SCHEME_COLORS[d.name] ?? "#607D8B" }} />
                      <span className="flex-1 text-gray-300">{d.name}</span>
                      <span className="font-medium text-gray-200">{((d.pct / totalPayPct) * 100).toFixed(0)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Wallet usage */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Digital Wallet Usage <span className="normal-case text-gray-600">({totalWallet}% of transactions)</span>
              </h4>
              {landmark.walletUsage.map((w) => (
                <WalletBar key={w.name} name={w.name} pct={w.pct} color={w.color} />
              ))}
            </div>

            {/* Contactless rate */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Contactless Rate</span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                  {landmark.contactlessPct.toFixed(1)}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${landmark.contactlessPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] text-gray-500">
                <span>0%</span><span>50%</span><span>100%</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Star rating */}
            <div className="border-b border-white/10 pb-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Overall Rating</h4>
              <Stars rating={landmark.starRating} />
              <p className="mt-1 text-[11px] text-gray-500">
                Based on {landmark.reviewCount.toLocaleString()} reviews
              </p>
            </div>

            {/* User reviews — 3 per page */}
            <div className="mt-3 border-b border-white/10 pb-3">
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">User Reviews</h4>
                <span className="text-[10px] text-gray-500">Page {reviewPage + 1} of {reviewPages}</span>
              </div>
              <div className="space-y-2.5">
                {pageReviews.map((r, i) => (
                  <div key={reviewPage * REVIEWS_PER_PAGE + i} className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{r.flag}</span>
                        <span className="text-[12px] font-semibold text-gray-200">{r.author}</span>
                      </div>
                      <span className="text-[10px] text-gray-500">{r.date}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] leading-none text-amber-400">
                      {"★".repeat(r.rating)}<span className="text-gray-600">{"★".repeat(5 - r.rating)}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-gray-300">{r.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <button
                  onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                  disabled={reviewPage === 0}
                  className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-gray-200 enabled:hover:bg-white/10 disabled:opacity-40"
                >‹ Prev</button>
                <div className="flex gap-1">
                  {Array.from({ length: reviewPages }).map((_, p) => (
                    <button
                      key={p}
                      onClick={() => setReviewPage(p)}
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${p === reviewPage ? "bg-[#00D4AA]" : "bg-white/20 hover:bg-white/40"}`}
                      aria-label={`Go to review page ${p + 1}`}
                    />
                  ))}
                </div>
                <button
                  onClick={() => setReviewPage((p) => Math.min(reviewPages - 1, p + 1))}
                  disabled={reviewPage >= reviewPages - 1}
                  className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-gray-200 enabled:hover:bg-white/10 disabled:opacity-40"
                >Next ›</button>
              </div>
            </div>

            {/* Most visited by */}
            <div className="mt-3 border-b border-white/10 pb-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Most Visited By
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{landmark.nationalityBreakdown[0]?.flag}</span>
                <div>
                  <div className="text-sm font-bold text-white">{landmark.topNationality}</div>
                  <div className="text-[11px] text-gray-400">
                    {landmark.nationalityBreakdown[0]?.pct}% of visitors
                  </div>
                </div>
              </div>
            </div>

            {/* Nationality breakdown */}
            <div className="mt-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Visitor Nationalities
              </h4>
              {landmark.nationalityBreakdown.map((n) => (
                <div key={n.country} className="flex items-center gap-2 py-0.5 text-[11px]">
                  <span className="text-base">{n.flag}</span>
                  <span className="w-24 truncate text-gray-300">{n.country}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#00D4AA]"
                      style={{ width: `${n.pct * 3}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-medium text-gray-200">{n.pct}%</span>
                </div>
              ))}
            </div>

            {/* Avg ticket */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 p-2.5">
                <div>
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Avg Spend / Visit</div>
                  <div className="text-lg font-bold text-white">
                    AED {Math.round(landmark.totalSpend / landmark.txCount).toLocaleString()}
                  </div>
                </div>
                <div className="text-3xl opacity-20">🎫</div>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
