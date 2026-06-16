import {
  AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine,
} from "recharts";
import { fmtShort } from "../../types";

export function PeakHoursArea({ hourlySpend }: { hourlySpend: number[] }) {
  const data = hourlySpend.map((spend, hour) => ({ hour, spend }));
  const peakHour = hourlySpend.indexOf(Math.max(...hourlySpend));

  return (
    <div className="h-32">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 16, bottom: 0 }}>
          <defs>
            <linearGradient id="peakFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="hour" tick={{ fontSize: 10, fill: "#6B7280" }} ticks={[0, 6, 12, 18, 23]}
            tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
          />
          <YAxis hide />
          <Tooltip
            formatter={(v: number) => fmtShort(v)}
            labelFormatter={(h) => `${String(h).padStart(2, "0")}:00`}
            contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
          />
          <ReferenceLine
            x={peakHour}
            stroke="#FF4D6E"
            strokeDasharray="4 3"
            label={{ value: `Peak ${String(peakHour).padStart(2, "0")}:00`, position: "top", fontSize: 10, fill: "#FF4D6E" }}
          />
          <Area type="monotone" dataKey="spend" stroke="#60A5FA" strokeWidth={2} fill="url(#peakFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
