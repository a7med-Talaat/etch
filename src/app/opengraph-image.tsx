import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt = "etch — the late-night commit workbench";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#0f131c",
          color: "#f4efe6",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
        }}
      >
        {/* Warm hanging lamp glow */}
        <div
          style={{
            position: "absolute",
            top: "-120px",
            right: "-80px",
            width: "560px",
            height: "560px",
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(245,184,65,0.28) 0%, rgba(240,107,67,0.08) 45%, transparent 72%)",
          }}
        />

        {/* Top row: logo + pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="56" height="56" viewBox="0 0 38 38" fill="none">
              <path
                d="M7 8.5C7 7.67 7.67 7 8.5 7H27L34 14V32.5C34 33.33 33.33 34 32.5 34H8.5C7.67 34 7 33.33 7 32.5V8.5Z"
                fill="rgba(240,107,67,0.3)"
              />
              <path
                d="M4.5 6C4.5 5.17 5.17 4.5 6 4.5H24.5L31.5 11.5V30C31.5 30.83 30.83 31.5 30 31.5H6C5.17 31.5 4.5 30.83 4.5 30V6Z"
                fill="#1e2536"
                stroke="#5a6988"
                strokeWidth="1.8"
              />
              <path d="M24.5 4.5V11.5H31.5" stroke="#5a6988" strokeWidth="1.5" />
              <path d="M11.5 24L22.5 13" stroke="#f4efe6" strokeWidth="2.6" strokeLinecap="round" />
              <path
                d="M16 24.5H24.5"
                stroke="#f4efe6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
              <circle cx="11.2" cy="24.2" r="2.8" fill="#1e2536" stroke="#f4efe6" strokeWidth="2" />
              <circle cx="23.4" cy="12.2" r="3.4" fill="#f06b43" />
              <circle cx="23.4" cy="12.2" r="1.2" fill="#f5b841" />
            </svg>
            <div style={{ fontSize: "44px", fontWeight: 800, letterSpacing: "-0.03em" }}>etch</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: "9999px",
              border: "1px solid #394560",
              background: "#19202e",
              fontSize: "20px",
              color: "#f5b841",
            }}
          >
            /llms.txt · /skill.md · /api/mcp
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "66px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.035em",
            }}
          >
            <span>Turn messy diffs into</span>
            <span style={{ color: "#f06b43" }}>commits worth reading.</span>
          </div>
          <div style={{ fontSize: "27px", color: "#a8b0c2", lineHeight: 1.35 }}>
            Conventional Commits, Visual Diffs, PR Notes &amp; Changelogs — local-first, zero key required, built as a skill for any AI agent.
          </div>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #283145",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#6f7a93",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", gap: "24px" }}>
            <span style={{ color: "#5db896" }}>● 0–100 commit linter</span>
            <span>● auto-detect type &amp; scope</span>
            <span>● zero API key needed</span>
          </div>
          <div style={{ color: "#f4efe6", fontWeight: 600 }}>feat(auth): add token rotation</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
