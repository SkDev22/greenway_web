import { ImageResponse } from "next/og";

// Default preview image when a page is shared (WhatsApp, Facebook, LinkedIn…). Blog articles use their own cover.
export const alt = "Greenway Visa Center — Your Visa Journey Starts Here";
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
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0B3B2C 0%, #0F4A37 60%, #17804A 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "#F2C76B", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#0B3B2C" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 40, fontWeight: 700 }}>Greenway</span>
            <span style={{ fontSize: 20, letterSpacing: 4, color: "#CFE0D6" }}>VISA CENTER</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span style={{ fontSize: 26, letterSpacing: 3, color: "#F2C76B", fontWeight: 600 }}>VISA CONSULTANTS IN KURUNEGALA</span>
          <span style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>Your Visa Journey Starts Here</span>
        </div>

        <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#E3EEE7" }}>
          <span>Free consultations</span>
          <span style={{ color: "#F2C76B" }}>·</span>
          <span>IELTS preparation</span>
          <span style={{ color: "#F2C76B" }}>·</span>
          <span>Student &amp; tourist visas</span>
        </div>
      </div>
    ),
    size,
  );
}
