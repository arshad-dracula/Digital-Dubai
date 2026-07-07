import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { fmtShort } from "../../types";

const BAR_COLORS = ["#3B82F6", "#60A5FA", "#93C5FD", "#BFDBFE", "#DBEAFE"];

export function NationalityBars({ breakdown }: { breakdown: Record<string, number> }) {
  const data = Object.entries(breakdown)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5); // top 5 only

  return (
    <div className="h-36">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 44, top: 4, bottom: 4 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category" dataKey="name" width={88}
            tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false}
          />
          <Tooltip
            formatter={(v: number) => fmtShort(v)}
            contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
          />
          <Bar
            dataKey="value" radius={[0, 4, 4, 0]} barSize={12}
            label={{ position: "right", fontSize: 9, fill: "#9CA3AF", formatter: (v: number) => fmtShort(v).replace(" AED", "") }}
          >
            {data.map((d, i) => (
              <Cell key={d.name} fill={BAR_COLORS[i]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
