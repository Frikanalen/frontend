// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import VideoPlayer from "./VideoPlayer";

// The server has no `window`. Rendering the player there must not throw, or React
// abandons the whole page's server render and builds it in the browser (error #419).
describe("VideoPlayer on the server", () => {
  it.each([
    ["a WebM file", { src: "https://example.test/a.webm", type: "video/webm" as const }],
    [
      "a DASH manifest",
      { src: "https://example.test/a.mpd", type: "application/dash+xml" as const },
    ],
  ])("renders %s without touching window", (_, source) => {
    expect(typeof window).toBe("undefined");
    const html = renderToString(
      <VideoPlayer title="Test" src={[source]} poster="https://example.test/t.jpg" />,
    );
    expect(html).toContain("https://example.test/t.jpg");
  });
});
