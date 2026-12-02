import { ImageResponse } from "next/og";

export const alt = "ToyTale: toys that start the story";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share card: paper background, the three toy shapes, the promise. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f6eddb",
          padding: "64px 72px",
          color: "#1b2742",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 22, height: 22, borderRadius: 22, background: "#e3a53b" }} />
            <div style={{ width: 44, height: 40, borderTopLeftRadius: 22, borderTopRightRadius: 22, background: "#c8553d", marginTop: -4 }} />
            <div style={{ width: 66, height: 18, borderRadius: 8, background: "#8aab94", marginTop: -2 }} />
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>ToyTale</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 0.95, letterSpacing: -3 }}>Toys that start</div>
          <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 0.95, letterSpacing: -3, color: "#c8553d" }}>the story.</div>
          <div style={{ fontSize: 34, marginTop: 28, color: "#46536f" }}>
            Wooden, tactile, screen-free toys for ages 0 to 14.
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3", "#f1c1b0"].map((c, i) => (
            <div key={c} style={{ width: 84, height: 18, borderRadius: 9, background: c, opacity: 1 - i * 0.04 }} />
          ))}
        </div>
      </div>
    ),
    size
  );
}
