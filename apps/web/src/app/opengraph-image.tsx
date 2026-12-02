import { ImageResponse } from "next/og";

/** The preview image shown when a Noor link is shared in a chat or on social media. */
export const alt = "Noor: read the Quran and practise with AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0c1014",
          color: "#f4f6f7",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -2 }}>Noor</div>
        <div style={{ fontSize: 48, marginTop: 24, color: "#9aa6ae" }}>Read the Quran. Practice with AI.</div>
        <div style={{ fontSize: 32, marginTop: 40, color: "#34d399" }}>Free for everyone · 56 languages</div>
      </div>
    ),
    size,
  );
}
