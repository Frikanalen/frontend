import Link from "next/link";
import { Video } from "@/generated/frikanalenDjangoAPI.schemas";
import { formatDuration } from "@/app/video/videoMeta";
import { withLead } from "@/app/frontpage/pickEvening";
import { SectionHeading } from "@/app/frontpage/SectionHeading";

const stillOf = (video: Video) => video.files?.largeThumb?.url;

/** The newest programmes in the archive: one large, the others smaller beside it. */
export const FromArchive = ({ videos }: { videos: Video[] }) => {
  if (videos.length === 0) return null;
  const { lead, rest } = withLead(videos, (video) => Boolean(stillOf(video)));

  return (
    <section aria-labelledby="archive-heading" className="flex flex-col gap-6">
      <SectionHeading
        href="/video"
        id="archive-heading"
        more="Se hele arkivet"
        title="Nytt i arkivet"
      />
      <ul className="grid grid-cols-1 gap-x-7 gap-y-5 lg:grid-cols-[minmax(0,3fr)_repeat(3,minmax(0,1.35fr))]">
        {[lead, ...rest].map((video) => {
          const large = video === lead;
          return (
            <li
              // On a phone the smaller ones lie down, picture beside title.
              className={`group relative min-w-0 ${
                large
                  ? "flex flex-col gap-3"
                  : "grid grid-cols-[8.75rem_minmax(0,1fr)] items-start gap-3.5 lg:flex lg:flex-col lg:items-stretch lg:gap-3"
              }`}
              key={video.id}
            >
              <div className="aspect-video overflow-hidden bg-default-200">
                {stillOf(video) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    src={stillOf(video)}
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <h3
                  className={`wrap-break-word ${
                    large
                      ? "text-xl leading-tight font-bold tracking-tight sm:text-2xl"
                      : "line-clamp-3 text-lg leading-snug font-semibold"
                  }`}
                >
                  {/* The title is the anchor and stretches over the whole card,
                      so the organisation below can keep a link of its own. */}
                  <Link
                    className="after:absolute after:inset-0 group-hover:underline"
                    href={`/video/${video.id}`}
                  >
                    {video.name}
                  </Link>
                </h3>
                <p className="mt-1 text-default-600">
                  <Link
                    className="relative z-10 hover:text-foreground hover:underline"
                    href={`/organization/${video.organization.id}`}
                  >
                    {video.organization.name}
                  </Link>
                  {video.durationSec ? ` · ${formatDuration(video.durationSec)}` : ""}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
