import { describe, expect, it } from "vitest";
import { linkSummary } from "./linkPreview";

describe("linkSummary", () => {
  it("makes one paragraph of several", () => {
    expect(linkSummary("Første avsnitt.\r\n\r\nAndre avsnitt.\n")).toBe(
      "Første avsnitt. Andre avsnitt.",
    );
  });

  it("drops the Markdown and keeps the words", () => {
    expect(
      linkSummary("## Om oss\n\n- Vi er **åpne**, se [nettsiden](https://example.test)."),
    ).toBe("Om oss Vi er åpne, se nettsiden.");
  });

  it("cuts a long text between words", () => {
    expect(linkSummary("Havna er åpen, hele døgnet", 16)).toBe("Havna er åpen …");
  });

  it("cuts a single long word where it must", () => {
    expect(linkSummary("abcdefghij", 4)).toBe("abcd …");
  });

  it("is empty when there is no text", () => {
    expect(linkSummary(null)).toBe("");
    expect(linkSummary(undefined)).toBe("");
  });
});
