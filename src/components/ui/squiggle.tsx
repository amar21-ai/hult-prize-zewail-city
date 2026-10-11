// The wobbly hand-drawn underline motif. Wrap a word to underline it.
export function Squiggle({
  children,
  color = "var(--magenta)",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 300 18"
        preserveAspectRatio="none"
        className="pointer-events-none absolute start-0 -bottom-[0.18em] h-[0.32em] w-full"
      >
        <path
          d="M3 11.5c22-6 41-7.5 63-3.5 18 3.2 31 5.6 50 2.2 21-3.8 38-8 61-4.4 19 3 33 6.8 54 3.6 21-3.2 39-6.2 66-2.4"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
