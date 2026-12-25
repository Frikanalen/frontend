"use client";
import Link from "next/link";
import { ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";
import { formatOsloTime } from "@/lib/osloTime";
import { useScheduleCursor } from "@/app/useScheduleCursor";
import { useNow } from "@/app/frontpage/useNow";

/** How many coming programmes are listed under the one on air. */
const UPCOMING = 2;

/** Start times are the page's loudest type; titles stay calm beside them. */
const FIGURE = "leading-[0.8] font-extrabold tracking-[-0.04em]";

const nameOf = (item: ScheduleitemRead) =>
  item.video?.name || item.defaultName || "Uten programnavn";

/**
 * What is on now and what follows, beside the player on the stage. This is
 * the heading of the front page: a broadcaster's first answer is always
 * "what's on".
 */
export const NowNextPanel = ({ schedule }: { schedule: ScheduleitemRead[] }) => {
  const { currentProgram } = useScheduleCursor(schedule);
  const now = useNow();

  const upcoming = schedule
    .filter((item) => new Date(item.starttime).getTime() > now)
    .sort((a, b) => new Date(a.starttime).getTime() - new Date(b.starttime).getTime())
    .slice(0, UPCOMING);

  const started = currentProgram ? new Date(currentProgram.starttime).getTime() : 0;
  const ends = currentProgram ? new Date(currentProgram.endtime).getTime() : 0;
  const progress =
    currentProgram && ends > started
      ? Math.min(100, Math.max(0, ((now - started) / (ends - started)) * 100))
      : 0;

  return (
    <div className="flex min-w-0 flex-col gap-7">
      <div className="flex flex-col gap-2.5">
        {currentProgram ? (
          <>
            <p className="text-lg font-bold">Nå</p>
            <p className="flex items-baseline gap-3.5">
              <span className={`text-[5.25rem] sm:text-[6.5rem] ${FIGURE}`}>
                {formatOsloTime(currentProgram.starttime)}
              </span>
              <span className="whitespace-nowrap text-stage-muted">
                til {formatOsloTime(currentProgram.endtime)}
              </span>
            </p>
            <h1 className="mt-4 text-2xl leading-tight font-semibold text-balance">
              {/* A programme without a video behind it - a default name off
                  the weekly plan - has no page to go to, so it stays text. */}
              {currentProgram.video ? (
                <Link className="hover:underline" href={`/video/${currentProgram.video.id}`}>
                  {nameOf(currentProgram)}
                </Link>
              ) : (
                nameOf(currentProgram)
              )}
            </h1>
            {currentProgram.video ? (
              <Link
                className="self-start text-stage-muted hover:text-stage-foreground"
                href={`/organization/${currentProgram.video.organization.id}`}
              >
                {currentProgram.video.organization.name}
              </Link>
            ) : null}
            <div
              aria-label="Hvor langt programmet er kommet"
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={Math.round(progress)}
              className="mt-2 h-[3px] bg-stage-line"
              role="progressbar"
            >
              <div
                className="h-full bg-brand-amber"
                style={{ width: `${progress}%` }}
                suppressHydrationWarning
              />
            </div>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">Nå</p>
            <h1 className="text-2xl leading-tight font-bold text-stage-muted">
              Ingen registrert sending
            </h1>
          </>
        )}
      </div>

      {upcoming.length > 0 ? (
        <div className="flex flex-col">
          <ol aria-label="Senere" className="border-b border-stage-line">
            {upcoming.map((item) => (
              <li
                className="flex gap-3 border-t border-stage-line py-3.5 first:border-t-0 first:pt-0"
                key={item.id}
              >
                <span className={`w-20 shrink-0 pt-1 text-[1.75rem] ${FIGURE}`}>
                  {formatOsloTime(item.starttime)}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 leading-snug font-medium">
                    {item.video ? (
                      <Link className="hover:underline" href={`/video/${item.video.id}`}>
                        {nameOf(item)}
                      </Link>
                    ) : (
                      nameOf(item)
                    )}
                  </span>
                  {item.video || item.isLive ? (
                    <span className="block truncate text-sm text-stage-muted">
                      {item.video?.organization.name}
                      {item.video && item.isLive ? " · " : ""}
                      {item.isLive ? (
                        <span className="font-semibold text-stage-foreground">Direkte</span>
                      ) : null}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <Link
          className="self-start py-1 font-semibold underline underline-offset-4"
          href="/schedule"
        >
          Hele sendeplanen →
        </Link>
        <p className="text-sm text-stage-muted">
          Medlemmet er selv ansvarlig for innholdet i sine sendinger.
        </p>
      </div>
    </div>
  );
};
