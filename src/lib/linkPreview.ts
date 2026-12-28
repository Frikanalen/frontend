import type { Metadata } from "next";

/**
 * What every page's link preview says. Next replaces `openGraph` whole rather
 * than merging it, so a page that sets its own spreads this into it.
 */
export const siteOpenGraph = {
  type: "website",
  siteName: "Frikanalen",
  locale: "nb_NO",
} satisfies Metadata["openGraph"];

const SUMMARY_LENGTH = 200;

/**
 * A description written for a page of its own, as the couple of lines a link
 * preview has room for: one paragraph, without Markdown, cut between words.
 */
export const linkSummary = (text: string | null | undefined, maxLength = SUMMARY_LENGTH) => {
  const plain = (text ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:#{1,6}|[-*+>])\s+/gm, "")
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  const cut = plain.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, "")} …`;
};
