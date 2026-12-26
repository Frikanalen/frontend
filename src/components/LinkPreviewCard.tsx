/**
 * The picture a shared link gets, 1200 × 630: a headline in white on black.
 * Drawn by next/og, so inline styles and flex only.
 */
export const LinkPreviewCard = ({ headline, address }: { headline: string; address: string }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "72px 80px",
      background: "#000",
      color: "#fff",
    }}
  >
    <div style={{ fontSize: 32, letterSpacing: 4, textTransform: "uppercase", opacity: 0.7 }}>
      Frikanalen
    </div>
    <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.15 }}>{headline}</div>
    <div style={{ fontSize: 30, opacity: 0.7 }}>{address}</div>
  </div>
);
