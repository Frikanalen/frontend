import { Live } from "@/components/stream/live";
import { getScheduleForToday } from "@/app/getScheduleForToday";
import { StageLight } from "@/app/frontpage/StageLight";
import { NowNextPanel } from "@/app/frontpage/NowNextPanel";
import { TonightStrip } from "@/app/frontpage/TonightStrip";
import { FromArchive } from "@/app/frontpage/FromArchive";
import { fetchArticles, frontPageArticle } from "@/app/news/articles";
import { ssrVideosList } from "@/generated/ssr/videos/videos";
import { Video } from "@/generated/frikanalenDjangoAPI.schemas";
import Link from "next/link";
import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

/**
 * The newest programmes published to the web, shared by every visitor for a
 * minute. Throws on a bad answer so that the failure isn't what gets cached.
 */
const fetchNewestVideos = async (): Promise<Video[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const { data, status } = await ssrVideosList({
    publish_on_web: true,
    ordering: "-created_time",
    limit: 4,
  });
  if (status !== 200) throw new Error(`the API answered ${status}`);
  return data.results ?? [];
};

/**
 * The newest programmes, or nothing if the archive can't be had. Like the
 * schedule, it is context around the live stream: a backend that is down
 * costs the page this section, not the page. Asked at request time (Django
 * isn't there during the build), but from the cache above.
 */
const NewestVideos = async () => {
  await connection();
  const videos = await fetchNewestVideos().catch((error: unknown) => {
    console.error("Could not load the front page archive", error);
    return [];
  });
  return <FromArchive videos={videos} />;
};

const NowNext = async () => <NowNextPanel schedule={await getScheduleForToday()} />;
const Tonight = async () => <TonightStrip schedule={await getScheduleForToday()} />;

/** The newest article, while it is news, on the line above the player. */
const LatestNews = async () => {
  await connection();
  const articles = await fetchArticles().catch((error: unknown) => {
    console.error("Could not load the front page news", error);
    return [];
  });
  const article = frontPageArticle(articles);
  if (!article) return null;
  return (
    <Link
      className="flex flex-wrap gap-x-4 gap-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stage-foreground"
      href={`/news/${article.slug}`}
    >
      <span className="font-bold">{article.heading}</span>
      <span className="underline underline-offset-4">Les saken →</span>
    </Link>
  );
};

/** The light is the request's, not the build's, hence connection(). */
const Light = async () => {
  await connection();
  return <StageLight />;
};

/**
 * The front page. Everything but the schedule and the newest videos is the
 * same for everyone and always, so it is served as a static shell at once;
 * those two stream in behind it from a cache shared by all visitors.
 */
export default function Home() {
  return (
    <main className="w-full grow">
      {/* The stage: the channel itself, on the same dark surface as the bar
          above it. Everything below is about the channel, on paper. */}
      <Suspense fallback={null}>
        <Light />
      </Suspense>
      <div data-stage className="bg-stage text-stage-foreground">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-2 pb-12 sm:px-6">
          <aside
            aria-label="Fra Frikanalen"
            className="flex flex-wrap justify-between gap-x-10 gap-y-3 border-y border-stage-line py-3"
          >
            <Link
              href="/unntakstilstand"
              className="flex flex-wrap gap-x-4 gap-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stage-foreground"
            >
              <span className="font-bold">Frikanalen i unntakstilstand</span>
              <span className="underline underline-offset-4">Les redegjørelsen →</span>
            </Link>
            <Suspense fallback={null}>
              <LatestNews />
            </Suspense>
          </aside>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2.25fr)_minmax(18rem,1fr)] lg:gap-11">
            <Live />
            {/* Holds the column's height so the player doesn't move when
                the schedule arrives. */}
            <Suspense fallback={<div className="min-h-64" />}>
              <NowNext />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="bg-canvas">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-4 py-16 sm:px-6 lg:gap-20 lg:py-20">
          <section className="grid grid-cols-1 items-end gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <h2 className="text-5xl leading-[1.02] font-extrabold tracking-tighter text-balance sm:text-6xl">
              Sivilsamfunnets egen TV‑kanal.
            </h2>
            <div className="flex flex-col gap-3 text-lg text-default-800">
              <p>
                Frikanalen er sivilsamfunnets videoplattform. Her lager og sender organisasjonene
                programmene selv, og hvert medlem er selv ansvarlig for innholdet i sine sendinger.
              </p>
              <Link
                className="self-start py-1 font-semibold text-primary-700 hover:underline"
                href="/about"
              >
                Om Frikanalen →
              </Link>
            </div>
          </section>

          <Suspense fallback={null}>
            <Tonight />
          </Suspense>
          <Suspense fallback={null}>
            <NewestVideos />
          </Suspense>
        </div>
      </div>

      <section aria-labelledby="join-heading" className="-mb-16 bg-brand-deep text-white">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-x-16 gap-y-6 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-20">
          <h2
            className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl"
            id="join-heading"
          >
            Lag fjernsyn selv.
          </h2>
          <div className="flex flex-col gap-5">
            <p className="text-lg text-[#cfe9c8]">
              Er dere en frivillig organisasjon? Som medlem får dere sendetid på kanalen og plass i
              arkivet.
            </p>
            <Link
              className="inline-flex min-h-12 items-center self-start rounded-md bg-white px-5 text-lg font-bold text-brand-deep hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              href="/about/join"
            >
              Bli med
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
