import { VideoList } from "@/app/video/VideoList";
import { ssrSeriesRetrieve } from "@/generated/ssr/series/series";
import { ssrVideosList } from "@/generated/ssr/videos/videos";
import { orderSeriesEpisodes } from "@/app/series/orderSeriesEpisodes";
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { linkSummary, siteOpenGraph } from "@/lib/linkPreview";
import { SeriesParams, parseParamsOr404 } from "@/lib/routeParams";
import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { cacheableResponse } from "@/lib/cacheableResponse";

type SeriesPageProps = { params: Promise<{ seriesId: string }> };

/**
 * A series and its published episodes, shared by every visitor for a minute
 * and by the page and its metadata. Statuses are returned rather than thrown
 * so a missing series is cached as missing; a network failure throws, and a
 * throw is never cached.
 */
const loadSeries = async (seriesId: number) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(`series:${seriesId}`, "videos");

  const [series, videos] = await Promise.all([
    ssrSeriesRetrieve(seriesId),
    ssrVideosList({ series: seriesId, publish_on_web: true, ordering: "id", limit: 100 }),
  ]);
  return { series: cacheableResponse(series), videos: cacheableResponse(videos) };
};

export async function generateMetadata({ params }: SeriesPageProps): Promise<Metadata> {
  const { seriesId } = await parseParamsOr404(SeriesParams, params);
  const { series: response } = await loadSeries(seriesId);
  if (response.status !== 200 || !response.data.organization.fkmember)
    return { title: "Frikanalen" };
  const { id, name, synopsis, imageUrl, organization } = response.data;
  const description = linkSummary(synopsis) || `Serie av ${organization.name} på Frikanalen.`;
  return {
    title: `${name} – Frikanalen`,
    description,
    openGraph: {
      ...siteOpenGraph,
      title: name,
      description,
      url: `https://frikanalen.tv/series/${id}`,
      // Without an image, the picture comes from opengraph-image.tsx next to
      // this file; an `images` key, even an empty one, would replace it.
      ...(imageUrl && { images: [{ url: imageUrl, alt: name }] }),
    },
  };
}

export default function Page({ params }: SeriesPageProps) {
  return (
    <Suspense>
      <Series params={params} />
    </Suspense>
  );
}

const Series = async ({ params }: SeriesPageProps) => {
  const { seriesId } = await parseParamsOr404(SeriesParams, params);
  const { series: seriesResponse, videos: videosResponse } = await loadSeries(seriesId);

  if (seriesResponse.status === 404) return notFound();
  if (seriesResponse.status !== 200)
    throw new Error(`Unexpected status ${seriesResponse.status} when fetching series ${seriesId}`);
  if (!seriesResponse.data.organization.fkmember) return notFound();
  if (videosResponse.status !== 200)
    throw new Error(`Unexpected status ${videosResponse.status} when fetching series episodes`);

  const series = seriesResponse.data;
  const episodes = orderSeriesEpisodes(videosResponse.data.results);
  return (
    <article className="space-y-6 rounded-xl bg-background p-6 text-foreground shadow-lg">
      <header className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(14rem,1fr)]">
        <div className="prose dark:prose-invert">
          <h1>{series.name}</h1>
          {series.synopsis && <p>{series.synopsis}</p>}
          <p>
            En serie fra{" "}
            <Link href={`/organization/${series.organization.id}`}>{series.organization.name}</Link>
          </p>
        </div>
        {series.imageUrl && (
          // Artwork may live on any member-controlled HTTPS host, so Next's
          // build-time image host allowlist cannot know it in advance.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={series.imageUrl}
            alt={`Seriebilde for ${series.name}`}
            className="aspect-video w-full rounded-xl object-cover"
          />
        )}
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Episoder</h2>
        {episodes.length ? (
          // Neither the organization nor the category is drawn: every episode
          // of a series shares both, and the header above already names the
          // organization. What tells two episodes of a weekly programme apart
          // is the episode number, the date and the running time, which is
          // what the rows carry instead.
          <VideoList videos={episodes} showOrganization={false} showCategory={false} />
        ) : (
          <p>Denne serien har ingen publiserte episoder ennå.</p>
        )}
      </section>
    </article>
  );
};
