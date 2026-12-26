import { cacheLife, cacheTag } from "next/cache";
import { format } from "date-fns";
import { nb } from "date-fns/locale/nb";
import type { Bulletin } from "@/generated/frikanalenDjangoAPI.schemas";
import { ssrNewsBulletinsList } from "@/generated/ssr/news/news";
import { inOsloTime } from "@/lib/osloTime";

/**
 * The news articles on the website, newest first: the bulletins that have
 * one. Shared by every visitor for a minute, and expired at once when staff
 * save a bulletin (refreshNews). Throws on a bad answer, because a throw is
 * never cached.
 */
export const fetchArticles = async (): Promise<Bulletin[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("news");

  const { data, status } = await ssrNewsBulletinsList({ placement: "web", limit: 100 });
  if (status !== 200) throw new Error(`News: the API answered ${status}`);
  return data.results;
};

/** The article at an address, or null if there is none. */
export const fetchArticle = async (slug: string): Promise<Bulletin | null> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("news");

  const { data, status } = await ssrNewsBulletinsList({ placement: "web", slug });
  if (status !== 200) throw new Error(`News article ${slug}: the API answered ${status}`);
  return data.results[0] ?? null;
};

/** The text for the screen, whose blank lines are page turns there, as one paragraph. */
export const summaryOf = ({ text }: Pick<Bulletin, "text">) => text.trim().replace(/\s+/g, " ");

/** "26. desember 2026", on Oslo's calendar. */
export const dateOf = ({ publishedTime }: Pick<Bulletin, "publishedTime">) =>
  publishedTime ? format(inOsloTime(publishedTime), "d. MMMM yyyy", { locale: nb }) : "";

const FRONT_PAGE_DAYS = 14;
const FRONT_PAGE_ARTICLES = 3;

/**
 * The articles on the front page: the newest few, each for as long as it is
 * news. That is until the bulletin's own end, or two weeks if it has none.
 */
export const frontPageArticles = (articles: Bulletin[], now = Date.now()) =>
  articles
    .filter(({ endsAt, publishedTime }) => {
      if (endsAt) return now < Date.parse(endsAt);
      return !!publishedTime && now < Date.parse(publishedTime) + FRONT_PAGE_DAYS * 86_400_000;
    })
    .slice(0, FRONT_PAGE_ARTICLES);
