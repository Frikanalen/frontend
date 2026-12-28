import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Logo } from "@/components/Logo";

export const linkPreviewSize = { width: 1200, height: 630 };

// next/og can't use the variable font next/font serves, so the two weights
// the picture needs are kept as files.
const font = (file: string) => readFileSync(join(process.cwd(), "src/assets/fonts", file));
const medium = font("SchibstedGrotesk-Medium.ttf");
const extraBold = font("SchibstedGrotesk-ExtraBold.ttf");

const headlineSize = (headline: string) => {
  if (headline.length <= 40) return 104;
  if (headline.length <= 90) return 76;
  return 58;
};

/**
 * The picture a shared link gets: the logo, a headline and the address, on
 * the dark stage of the site's channel bar. Without arguments it is the
 * channel's own, for every page that has nothing more specific to show.
 * Drawn by next/og, so inline styles and flex only.
 */
export const linkPreviewImage = ({
  headline = "Sivilsamfunnets egen TV-kanal.",
  address = "frikanalen.tv",
}: { headline?: string; address?: string } = {}) =>
  new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#15181b",
        color: "#f4f1ea",
        fontFamily: "Schibsted Grotesk",
      }}
    >
      <div style={{ display: "flex", height: 14 }}>
        <div style={{ flexGrow: 1, background: "#f15645" }} />
        <div style={{ flexGrow: 1, background: "#faaa3f" }} />
        <div style={{ flexGrow: 1, background: "#64bc50" }} />
      </div>
      <div
        style={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 80px",
        }}
      >
        <Logo width={360} height={78} color="#f4f1ea" />
        <div
          style={{
            display: "block",
            fontSize: headlineSize(headline),
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.08,
            lineClamp: 4,
          }}
        >
          {headline}
        </div>
        <div style={{ fontSize: 32, fontWeight: 500, color: "#a9a49a" }}>{address}</div>
      </div>
    </div>,
    {
      ...linkPreviewSize,
      fonts: [
        { name: "Schibsted Grotesk", data: medium, weight: 500 },
        { name: "Schibsted Grotesk", data: extraBold, weight: 800 },
      ],
    },
  );
