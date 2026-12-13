// DocMind logo (direction 02): a bold "D" holding lines of text, with an amber
// "insight" dot. Shared by the header, the auth pages and the app icon.
export const LOGO_DARK = "#111827";
export const LOGO_DOT = "#f59e0b";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <path d="M24 18h34a42 42 0 0 1 0 84H24z" fill={LOGO_DARK} />
      <path
        d="M40 46h26M40 60h32M40 74h20"
        stroke="#ffffff"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <circle cx="98" cy="24" r="10" fill={LOGO_DOT} />
    </svg>
  );
}

// The mark plus the name. The text stays real text, so screen readers read "DocMind".
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className={large ? "size-9" : "size-7"} />
      <span dir="ltr" className={`${large ? "text-2xl" : "text-lg"} font-extrabold tracking-tight`}>
        DocMind
      </span>
    </span>
  );
}
