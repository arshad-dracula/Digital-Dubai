/** Themed SVG icons for map-layer toggles — matches glass-panel / #00D4AA accent. */
const stroke = "currentColor";

export function PinLayerIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
        stroke={stroke}
        strokeWidth="1.8"
        fill="currentColor"
        fillOpacity="0.15"
      />
      <circle cx="12" cy="9" r="2.5" fill="currentColor" />
    </svg>
  );
}

export function HeatmapLayerIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.9" />
      <circle cx="12" cy="12" r="6" stroke={stroke} strokeWidth="1.4" opacity="0.55" />
      <circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="1.2" opacity="0.3" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function MetroLayerIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="8" width="18" height="9" rx="2.5" stroke={stroke} strokeWidth="1.8" fill="currentColor" fillOpacity="0.12" />
      <path d="M3 11h18" stroke={stroke} strokeWidth="1.4" opacity="0.5" />
      <circle cx="7.5" cy="14.5" r="1.6" fill="currentColor" />
      <circle cx="16.5" cy="14.5" r="1.6" fill="currentColor" />
      <path d="M8 5.5L12 8l4-2.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Bars3DLayerIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="13" width="4" height="7" rx="0.8" fill="currentColor" fillOpacity="0.85" />
      <rect x="10" y="9" width="4" height="11" rx="0.8" fill="currentColor" fillOpacity="0.65" />
      <rect x="16" y="5" width="4" height="15" rx="0.8" fill="currentColor" fillOpacity="0.45" />
      <path d="M3 20.5h18" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

/** What-if / growth projection — used for Scenario Planner entry. */
export function ScenarioPlannerIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 17V11M9 17V8M13 17V12M17 17V6"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M4 18h16" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.35" />
      <path
        d="M16 5l2.5-2.5M16 5l2.5 2.5"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="5" r="1.4" fill="currentColor" />
    </svg>
  );
}
