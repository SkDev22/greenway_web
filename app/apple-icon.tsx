import { ImageResponse } from "next/og";

// iOS home-screen icon (180×180), generated at build time
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0B3B2C" }}>
        <svg width="112" height="112" viewBox="0 0 24 24" fill="none" stroke="#F2C76B" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
        </svg>
      </div>
    ),
    size,
  );
}
