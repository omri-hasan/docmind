import { ImageResponse } from "next/og";
import { LOGO_DARK, LOGO_DOT } from "@/components/logo";

// The app icon (logo direction 02): a white "D" with text lines on near-black,
// and an amber "insight" dot. Drawn as SVG shapes only, so no font is needed.
// `padding` keeps the mark inside the safe zone for "maskable" icons.
export function appIcon(size: number, { padding = 0.18, rounded = true } = {}) {
  const mark = size * (1 - padding * 2);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: LOGO_DARK,
          borderRadius: rounded ? size * 0.22 : 0,
        }}
      >
        <svg width={mark} height={mark} viewBox="0 0 120 120">
          <path d="M24 18h34a42 42 0 0 1 0 84H24z" fill="#ffffff" />
          <path
            d="M40 46h26M40 60h32M40 74h20"
            stroke={LOGO_DARK}
            strokeWidth={8}
            strokeLinecap="round"
          />
          <circle cx="98" cy="24" r="11" fill={LOGO_DOT} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
