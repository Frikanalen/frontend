import type { Metadata } from "next";
import Markdown from "markdown-to-jsx";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArticleParams, parseParamsOr404 } from "@/lib/routeParams";
import { dateOf, fetchArticle, summaryOf } from "../articles";

type ArticlePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await parseParamsOr404(ArticleParams, params);
  const article = await fetchArticle(slug);
  if (!article) return { title: "Frikanalen" };
  const url = `/news/${article.slug}`;
  const title = article.heading;
  const description = summaryOf(article);
  // The pictures come from opengraph-image.tsx next to this file.
  return {
    title: `${title} - Frikanalen`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: "Frikanalen",
      locale: "nb_NO",
      title,
      description,
      publishedTime: article.publishedTime ?? undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** One news article. */
export default function Page({ params }: ArticlePageProps) {
  return (
    <main className="w-full max-w-7xl grow space-y-6 px-4 pt-10 pb-10 sm:px-6">
      <p className="text-sm font-semibold">
        <Link className="text-link hover:underline" href="/news">
          ← Nyheter
        </Link>
      </p>
      <Suspense fallback={<div className="min-h-96" />}>
        <Article params={params} />
      </Suspense>
    </main>
  );
}

const Article = async ({ params }: ArticlePageProps) => {
  // Reading a date on Oslo's clock looks at the current time, which has to
  // be the request's.
  await connection();
  const { slug } = await parseParamsOr404(ArticleParams, params);
  const article = await fetchArticle(slug);
  if (!article) return notFound();
  return (
    <article className="max-w-3xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl sm:leading-tight">
          {article.heading}
        </h1>
        {article.publishedTime ? (
          <p className="text-default-600">
            <time dateTime={article.publishedTime}>{dateOf(article)}</time>
          </p>
        ) : null}
      </header>
      <div className="prose prose-lg max-w-none wrap-break-word dark:prose-invert">
        <Markdown options={{ disableParsingRawHTML: true, forceBlock: true }}>
          {article.article ?? ""}
        </Markdown>
      </div>
    </article>
  );
};
