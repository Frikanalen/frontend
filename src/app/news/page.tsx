import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { dateOf, fetchArticles, summaryOf } from "./articles";

export const metadata: Metadata = {
  title: "Nyheter - Frikanalen",
  description: "Nyheter fra Frikanalen.",
  alternates: { canonical: "/news" },
};

/** Asked at request time: Django isn't there during the build. */
const Articles = async () => {
  await connection();
  const articles = await fetchArticles().catch((error: unknown) => {
    console.error("Could not load the news", error);
    return null;
  });
  if (!articles) return <p className="text-default-600">Nyhetene kan ikke vises akkurat nå.</p>;
  if (!articles.length) return <p className="text-default-600">Ingen nyheter ennå.</p>;
  return (
    <ul className="max-w-3xl border-t border-default-300">
      {articles.map((article) => (
        <li className="space-y-2 border-b border-default-300 py-6" key={article.id}>
          <h2 className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl">
            <Link className="hover:underline" href={`/news/${article.slug}`}>
              {article.heading}
            </Link>
          </h2>
          <p className="text-lg text-default-700">{summaryOf(article)}</p>
          <p className="text-sm text-default-600">{dateOf(article)}</p>
        </li>
      ))}
    </ul>
  );
};

/** The channel's own news: the bulletins that have an article. */
export default function Page() {
  return (
    <main className="w-full max-w-7xl grow space-y-8 px-4 pt-10 pb-10 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Nyheter</h1>
      <Suspense fallback={<div className="min-h-96" />}>
        <Articles />
      </Suspense>
    </main>
  );
}
