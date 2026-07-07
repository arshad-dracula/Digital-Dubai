import { useState } from "react";

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return { y, m: m - 1, d }; };

/**
 * Compact inline month calendar with start→end range selection. Click a day
 * to set the start; click a later day to set the end; clicking again starts a
 * fresh range. Emits ISO yyyy-mm-dd strings via onChange.
 */
export function RangeCalendar({
  start,
  end,
  onChange,
}: {
  start: string | null;
  end: string | null;
  onChange: (start: string | null, end: string | null) => void;
}) {
  const today = new Date();
  // Dashboard reporting period is January 2026 — default the calendar there.
  const anchor = start ? parse(start) : { y: 2026, m: 0, d: 1 };
  const [view, setView] = useState<{ y: number; m: number }>({ y: anchor.y, m: anchor.m });

  const firstDow = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const todayIso = iso(today.getFullYear(), today.getMonth(), today.getDate());

  const prevMonth = () => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  const nextMonth = () => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));

  const onDay = (dayIso: string) => {
    if (!start || (start && end)) {
      onChange(dayIso, null); // begin a fresh range
    } else if (dayIso < start) {
      onChange(dayIso, null); // clicked before start → restart
    } else {
      onChange(start, dayIso); // complete the range
    }
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const teal = "#00D4AA";

  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-2">
      {/* header */}
      <div className="mb-1.5 flex items-center justify-between">
        <button onClick={prevMonth} className="h-5 w-5 rounded text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Previous month">‹</button>
        <span className="text-[11px] font-semibold text-gray-200">{MONTHS[view.m]} {view.y}</span>
        <button onClick={nextMonth} className="h-5 w-5 rounded text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Next month">›</button>
      </div>
      {/* weekday header */}
      <div className="grid grid-cols-7 text-center text-[9px] text-gray-500">
        {DOW.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      {/* days */}
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-[10px]">
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />;
          const cur = iso(view.y, view.m, d);
          const isStart = cur === start;
          const isEnd = cur === end;
          const inRange = start && end && cur > start && cur < end;
          const isEndpoint = isStart || isEnd;
          const isToday = cur === todayIso;
          return (
            <button
              key={i}
              onClick={() => onDay(cur)}
              className="mx-auto flex h-5 w-5 items-center justify-center rounded-full transition-colors"
              style={{
                background: isEndpoint ? teal : inRange ? "rgba(0,212,170,0.18)" : "transparent",
                color: isEndpoint ? "#0d1117" : inRange ? teal : "#cbd5e1",
                fontWeight: isEndpoint ? 700 : 400,
                outline: isToday && !isEndpoint ? "1px solid rgba(0,212,170,0.5)" : "none",
              }}
              onMouseEnter={(e) => { if (!isEndpoint && !inRange) e.currentTarget.style.background = "rgba(255,255,255,0.08)"; }}
              onMouseLeave={(e) => { if (!isEndpoint && !inRange) e.currentTarget.style.background = "transparent"; }}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
