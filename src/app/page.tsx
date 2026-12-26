import { Live } from "@/components/stream/live";
import { getScheduleForToday } from "@/app/getScheduleForToday";
import { StageLight } from "@/app/frontpage/StageLight";
import { NowNextPanel } from "@/app/frontpage/NowNextPanel";
import { Evening } from "@/app/frontpage/Evening";
import { hasStill, onePerOrganization, pickTonight, withLead } from "@/app/frontpage/selection";
import { Wing } from "@/app/frontpage/Wing";
import { FromArchive } from "@/app/frontpage/FromArchive";
import { LatestNews } from "@/app/frontpage/LatestNews";
import { fetchArticles, frontPageArticles } from "@/app/news/articles";
import { ssrVideosList, ssrVideosRetrieve } from "@/generated/ssr/videos/videos";
import { Video } from "@/generated/frikanalenDjangoAPI.schemas";
import Link from "next/link";
import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

/** How far back to look for four organizations, past one that uploads a lot at once. */
const NEWEST = 100;

/**
 * The newest programme of each organization, shared by every visitor for a
 * minute. Throws on a bad answer so that the failure isn't what gets cached.
 */
const fetchNewestVideos = async (): Promise<Video[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const { data, status } = await ssrVideosList({
    publish_on_web: true,
    ordering: "-created_time",
    limit: NEWEST,
  });
  if (status !== 200) throw new Error(`the API answered ${status}`);
  return onePerOrganization(data.results ?? []);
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

/** Where a video's still is. The schedule says that there is one, but not its address. */
const fetchStill = async (id: number): Promise<string | undefined> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const { data, status } = await ssrVideosRetrieve(id);
  if (status !== 200) throw new Error(`the API answered ${status}`);
  return data.files?.largeThumb?.url;
};

/** Tonight's programmes, while there is an evening left. */
const Tonight = async () => {
  const items = pickTonight(await getScheduleForToday());
  const { lead } = withLead(items, hasStill);
  const still =
    lead?.video && hasStill(lead)
      ? await fetchStill(lead.video.id).catch((error: unknown) => {
          console.error("Could not load the evening's picture", error);
          return undefined;
        })
      : undefined;
  return <Evening items={items} still={still} />;
};

/** The articles that are still news. Like the archive, the page does without them if it must. */
const News = async () => {
  await connection();
  const articles = await fetchArticles().catch((error: unknown) => {
    console.error("Could not load the front page news", error);
    return [];
  });
  return <LatestNews articles={frontPageArticles(articles)} />;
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
          <aside aria-label="Frikanalen i unntakstilstand">
            <Link
              href="/unntakstilstand"
              className="flex flex-wrap gap-x-4 gap-y-1 border-y border-stage-line py-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stage-foreground"
            >
              <span className="font-bold">Frikanalen i unntakstilstand</span>
              <span className="underline underline-offset-4">Les redegjørelsen →</span>
            </Link>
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
            <News />
          </Suspense>
          <Suspense fallback={null}>
            <Tonight />
          </Suspense>
          <Suspense fallback={null}>
            <NewestVideos />
          </Suspense>
        </div>
      </div>

      <section
        aria-labelledby="join-heading"
        className="relative -mb-16 overflow-hidden bg-[#0b4d3e] text-white"
      >
        {/* Behind the text, and clear of it: to its right where there is room,
            below it where there isn't. */}
        <Wing className="absolute -right-28 -bottom-72 h-[30rem] lg:-top-24 lg:-right-10 lg:bottom-auto lg:h-[62rem]" />
        <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-16 pb-56 sm:px-6 lg:py-24">
          <h2
            className="max-w-[10em] text-5xl leading-[1.02] font-extrabold tracking-tighter sm:text-6xl"
            id="join-heading"
          >
            Lag fjernsyn selv.
          </h2>
          <div className="flex max-w-lg flex-col gap-6">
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
