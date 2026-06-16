import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { SCHEME_COLORS, fmtShort } from "../../types";

export function PaymentDonut({
  breakdown,
  contactlessPct,
}: {
  breakdown: Record<string, number>;
  contactlessPct: number;
}) {
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;
  const data = ["Visa", "Mastercard", "Amex", "UnionPay"]
    .map((name) => ({ name, value: breakdown[name] ?? 0 }))
    .filter((d) => d.value > 0);

  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="h-28 w-1/2">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" innerRadius={28} outerRadius={48} paddingAngle={2} strokeWidth={0}>
                {data.map((d) => (
                  <Cell key={d.name} fill={SCHEME_COLORS[d.name]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number) => fmtShort(v)}
                contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="w-1/2 space-y-1 text-[11px]">
          {data.map((d) => (
            <li key={d.name} className="flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: SCHEME_COLORS[d.name] }} />
              <span className="flex-1 truncate text-gray-300">{d.name}</span>
              <span className="font-medium text-gray-200">{((d.value / total) * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-1.5 flex justify-center">
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
          {contactlessPct.toFixed(1)}% contactless
        </span>
      </div>
    </div>
  );
}
