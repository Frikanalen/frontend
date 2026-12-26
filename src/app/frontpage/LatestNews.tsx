import Link from "next/link";
import { dateOf, summaryOf } from "@/app/news/articles";
import type { Bulletin } from "@/generated/frikanalenDjangoAPI.schemas";

/** The channel's own news: a heading and a few lines of each article. */
export const LatestNews = ({ articles }: { articles: Bulletin[] }) =>
  articles.length === 0 ? null : (
    <section aria-labelledby="news-heading" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-2 border-foreground pt-4">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" id="news-heading">
          Nyheter
        </h2>
        <Link className="py-1 font-semibold text-primary-700 hover:underline" href="/news">
          Alle nyheter →
        </Link>
      </div>
      {/* A single article keeps a readable width rather than filling the row. */}
      <ul className="flex flex-col gap-x-10 gap-y-8 lg:flex-row">
        {articles.map((article) => (
          <li className="flex max-w-2xl min-w-0 flex-1 flex-col gap-2" key={article.id}>
            <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance wrap-break-word">
              <Link className="hover:underline" href={`/news/${article.slug}`}>
                {article.heading}
              </Link>
            </h3>
            <p className="line-clamp-4 text-lg text-default-800">{summaryOf(article)}</p>
            <p className="text-sm text-default-600">{dateOf(article)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
