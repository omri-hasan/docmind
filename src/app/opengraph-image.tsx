import { ImageResponse } from "next/og";
import { LOGO_DARK, LOGO_DOT } from "@/components/logo";

// The preview image shown when the site's link is shared (WhatsApp, Facebook, LinkedIn).
// Only Latin text: the built-in font has no Hebrew letters. The Hebrew title and
// description come from the metadata in layout.tsx.
export const alt = "DocMind: מארגן מסמכים אישיים מוצפן";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 48,
          background: "#f6f2ea",
        }}
      >
        <div
          style={{
            width: 260,
            height: 260,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 58,
            background: LOGO_DARK,
          }}
        >
          <svg width={190} height={190} viewBox="0 0 120 120">
            <path d="M24 18h34a42 42 0 0 1 0 84H24z" fill="#ffffff" />
            <path d="M40 46h26M40 60h32M40 74h20" stroke={LOGO_DARK} strokeWidth={8} strokeLinecap="round" />
            <circle cx="98" cy="24" r="11" fill={LOGO_DOT} />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 120, fontWeight: 800, color: LOGO_DARK, letterSpacing: -3 }}>DocMind</div>
          <div style={{ fontSize: 40, color: "#57534e" }}>Read · Organize · Remind · Encrypted</div>
        </div>
      </div>
    ),
    size,
  );
}
