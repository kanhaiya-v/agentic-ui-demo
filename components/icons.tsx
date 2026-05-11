// Inline SVG icons — same set as the design's components.jsx.
// Kept tiny and consistent with the design's stroke / fill conventions.

import * as React from "react";

type IconProps = React.SVGProps<SVGSVGElement>;

export const Icon = {
  play: (p: IconProps) => (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" {...p}>
      <path d="M4 3l9 5-9 5z" />
    </svg>
  ),
  pause: (p: IconProps) => (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" {...p}>
      <rect x="4" y="3" width="3" height="10" />
      <rect x="9" y="3" width="3" height="10" />
    </svg>
  ),
  reset: (p: IconProps) => (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      {...p}
    >
      <path d="M3 3v4h4M3 7a5 5 0 1 1-1 4" />
    </svg>
  ),
  step: (p: IconProps) => (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" {...p}>
      <path d="M4 3l6 5-6 5z" />
      <rect x="11" y="3" width="2" height="10" />
    </svg>
  ),
  attach: (p: IconProps) => (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      {...p}
    >
      <path d="M9 3l-5 5a2.5 2.5 0 0 0 3.5 3.5l5-5a4 4 0 0 0-5.5-5.5l-5 5" />
    </svg>
  ),
  doc: (p: IconProps) => (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      {...p}
    >
      <path d="M3 1.5h7l3 3V14a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5z" />
      <path d="M10 1.5V4.5h3" />
    </svg>
  ),
  send: (p: IconProps) => (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" {...p}>
      <path d="M2 8l12-5-4 12-2.5-4.5L2 8z" />
    </svg>
  ),
};
