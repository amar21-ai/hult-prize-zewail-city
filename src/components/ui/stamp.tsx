type Tone = "magenta" | "indigo" | "ink" | "white";

const tones: Record<Tone, string> = {
  magenta: "text-magenta",
  indigo: "text-indigo",
  ink: "text-ink",
  white: "text-white",
};

// Stamp-style label, e.g. "SEASON 2026/27" or "NEXT UP". Slight tilt by default.
export function Stamp({
  children,
  tone = "magenta",
  tilt = -3,
  className = "",
}: {
  children: React.ReactNode;
  tone?: Tone;
  tilt?: number;
  className?: string;
}) {
  return (
    <span className={`stamp ${tones[tone]} ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </span>
  );
}
