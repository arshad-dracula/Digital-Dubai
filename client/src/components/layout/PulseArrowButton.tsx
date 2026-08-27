type Direction = "left" | "right" | "up" | "down";

const ROTATION: Record<Direction, number> = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
};

/** Chevron arrow — pulses when collapsed to invite expand. */
export function PulseArrowButton({
  direction,
  pulse = false,
  onClick,
  title,
  className = "",
  style,
  size = 32,
}: {
  direction: Direction;
  pulse?: boolean;
  onClick: () => void;
  title: string;
  className?: string;
  style?: React.CSSProperties;
  size?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`pointer-events-auto flex items-center justify-center rounded-full border border-white/15 bg-[#0d1117]/85 text-[#00D4AA] shadow-lg backdrop-blur-md transition-colors hover:border-[#00D4AA]/50 hover:bg-[#00D4AA]/10 hover:text-white ${pulse ? "pulse-expand-btn" : ""} ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <svg
        width={size * 0.42}
        height={size * 0.42}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: `rotate(${ROTATION[direction]}deg)` }}
        aria-hidden
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
    </button>
  );
}
