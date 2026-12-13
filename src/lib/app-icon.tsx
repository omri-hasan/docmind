import { ImageResponse } from "next/og";

// The app icon, drawn with shapes only (no text, so no font is needed):
// a white page with lines and a folded corner on the brand indigo.
// `padding` keeps the page inside the safe zone for "maskable" icons.
export function appIcon(size: number, { padding = 0.18, rounded = true } = {}) {
  const page = size * (1 - padding * 2);
  const line = (width: number) => (
    <div
      style={{
        width: page * width,
        height: page * 0.06,
        borderRadius: page * 0.03,
        background: "#4338ca",
        opacity: 0.85,
        marginTop: page * 0.07,
      }}
    />
  );
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#4338ca",
          borderRadius: rounded ? size * 0.22 : 0,
        }}
      >
        <div
          style={{
            width: page * 0.74,
            height: page * 0.92,
            background: "#ffffff",
            borderRadius: page * 0.08,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            padding: page * 0.1,
            paddingTop: page * 0.16,
          }}
        >
          {line(0.5)}
          {line(0.36)}
          {line(0.5)}
          {line(0.26)}
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
