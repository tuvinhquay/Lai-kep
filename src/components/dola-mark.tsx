import type { SVGProps } from "react";

export function DolaMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label="Logo Đôla" fill="none" {...props}>
      <path d="M24 4.5v5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="3.5" r="2.5" fill="#e8c979" />
      <rect x="7" y="12" width="34" height="28" rx="9" fill="#0d6049" stroke="#e8c979" strokeWidth="1.8" />
      <path d="M13 12V9.5h22V12" stroke="#e8c979" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="18" cy="24" r="3" fill="#f4dfaa" />
      <circle cx="30" cy="24" r="3" fill="#f4dfaa" />
      <path d="M17 32c2.2 2.3 4.5 3.4 7 3.4s4.8-1.1 7-3.4" stroke="#f4dfaa" strokeWidth="2" strokeLinecap="round" />
      <path d="M4 22h3M41 22h3" stroke="#e8c979" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
