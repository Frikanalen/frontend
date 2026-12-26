import { describe, expect, it, vi } from "vitest";
import type { Bulletin } from "@/generated/frikanalenDjangoAPI.schemas";
import { dateOf, frontPageArticles, summaryOf } from "./articles";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const article = (fields: Partial<Bulletin>) =>
  ({ publishedTime: "2026-12-26T23:30:00Z", endsAt: null, ...fields }) as Bulletin;
const at = (instant: string) => Date.parse(instant);

describe("news articles", () => {
  it("joins the pages of the screen text into a summary", () => {
    expect(summaryOf({ text: "Første side.\n\nAndre side.\n" })).toBe("Første side. Andre side.");
  });

  it("dates an article on Oslo's calendar", () => {
    expect(dateOf(article({}))).toBe("27. desember 2026");
  });

  it("keeps the newest few on the front page while they are news", () => {
    const open = article({});
    const ending = article({ endsAt: "2026-12-30T15:30:00Z" });
    expect(frontPageArticles([open, ending], at("2026-12-30T15:00:00Z"))).toEqual([open, ending]);
    expect(frontPageArticles([open, ending], at("2026-12-30T16:00:00Z"))).toEqual([open]);
    expect(frontPageArticles([open, ending], at("2027-01-10T00:00:00Z"))).toEqual([]);
    expect(frontPageArticles(Array(5).fill(open), at("2026-12-30T00:00:00Z"))).toHaveLength(3);
  });
});
