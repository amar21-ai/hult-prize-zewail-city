import type { SVGProps } from "react";

// Small hand-tuned icon set. 24px grid, 2.25 stroke, round caps to match the
// chunky outlines. Decorative by default; pass aria-label to make one meaningful.
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...props }: IconProps) {
  const labelled = Boolean(props["aria-label"]);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={labelled ? undefined : true}
      role={labelled ? "img" : undefined}
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

// Arrows point "forward" in reading direction, so they mirror in RTL.
const flip = (p: IconProps) => ({ ...p, className: `rtl:-scale-x-100 ${p.className ?? ""}` });

export const ArrowRight = (p: IconProps) => (
  <Svg {...flip(p)}>
    <path d="M4 12.5h15" />
    <path d="M13 6.5l6 6-6 6" />
  </Svg>
);

export const ArrowLeft = (p: IconProps) => (
  <Svg {...flip(p)}>
    <path d="M20 12.5H5" />
    <path d="M11 6.5l-6 6 6 6" />
  </Svg>
);

export const Menu = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16" />
    <path d="M4 12.5h12" />
    <path d="M4 18h16" />
  </Svg>
);

export const Close = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12" />
    <path d="M18 6L6 18" />
  </Svg>
);

export const Calendar = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17" />
    <path d="M8 3v4M16 3v4" />
  </Svg>
);

export const Pin = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0113 0c0 4.9-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </Svg>
);

export const People = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" />
    <path d="M15.5 5.6a3 3 0 010 5.8" />
    <path d="M17.5 14.8c1.9.6 3.1 2.2 3.5 4.7" />
  </Svg>
);

export const Plus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const Pencil = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15.5 4.5l4 4L8.5 19.5 4 20l.5-4.5z" />
  </Svg>
);

export const Trash = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16" />
    <path d="M9.5 7V4.5h5V7" />
    <path d="M6 7l1 13h10l1-13" />
  </Svg>
);

export const Restore = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 102.3-5.6" />
    <path d="M4 4v4.5h4.5" />
  </Svg>
);

export const Copy = (p: IconProps) => (
  <Svg {...p}>
    <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
    <path d="M15.5 8.5V5.5a1.5 1.5 0 00-1.5-1.5H5.5A1.5 1.5 0 004 5.5V14a1.5 1.5 0 001.5 1.5h3" />
  </Svg>
);

export const Eye = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </Svg>
);

export const Upload = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 15.5V4" />
    <path d="M7 8.5l5-5 5 5" />
    <path d="M4.5 15v4.5h15V15" />
  </Svg>
);

export const Drag = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="6.5" r="0.9" fill="currentColor" />
    <circle cx="15" cy="6.5" r="0.9" fill="currentColor" />
    <circle cx="9" cy="12" r="0.9" fill="currentColor" />
    <circle cx="15" cy="12" r="0.9" fill="currentColor" />
    <circle cx="9" cy="17.5" r="0.9" fill="currentColor" />
    <circle cx="15" cy="17.5" r="0.9" fill="currentColor" />
  </Svg>
);

export const Star = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z" />
  </Svg>
);

export const Download = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4v11.5" />
    <path d="M7 10.5l5 5 5-5" />
    <path d="M4.5 19.5h15" />
  </Svg>
);

export const Link = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
  </Svg>
);

export const Check = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 12.5l5 5 10-11" />
  </Svg>
);

export const Alert = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5L21.5 20h-19z" />
    <path d="M12 10v4.5" />
    <path d="M12 17.3v.2" />
  </Svg>
);
