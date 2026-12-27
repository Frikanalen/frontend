"use client";
import { PublicGrant, ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";
import { Accordion } from "@heroui/react";
import Link from "next/link";
import cx from "classnames";
import { VideoBlurb } from "@/app/videoBlurb";
import { formatOsloTime } from "@/lib/osloTime";
import { formatOsloDateISO } from "@/lib/formatOsloDateISO";
import { useNow } from "@/app/frontpage/useNow";

/** A running time as a viewer would say it: "28 min", "1 t 30 min". */
const minutesBetween = (from: string, to: string) => {
  const minutes = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
  if (!(minutes > 0)) return null;
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} t${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
};

type Entry = { start: number } & ({ item: ScheduleitemRead } | { airtime: PublicGrant });

/**
 * The day in air order: its programmes, and the airtime still to come that has
 * no programme yet. Airtime that passed unused is no news to a viewer.
 */
const entriesOf = (
  items: ScheduleitemRead[],
  grants: PublicGrant[],
  now: number,
  date?: string,
): Entry[] => {
  const programmed = new Set(items.map((item) => item.grant));
  const open = grants.filter(
    (grant) =>
      !programmed.has(grant.id) &&
      Date.parse(grant.endtime) > now &&
      // Airtime running over from the day before is listed on that day.
      (!date || formatOsloDateISO(new Date(grant.starttime)) === date),
  );
  return [
    ...items.map((item) => ({ item, start: Date.parse(item.starttime) })),
    ...open.map((airtime) => ({ airtime, start: Date.parse(airtime.starttime) })),
  ].toSorted((a, b) => a.start - b.start);
};

/**
 * A day's schedule as a TV listing: one row per programme, naming who made it.
 * Whose airtime a programme is in is said on the row, and only when that is
 * another organization than the maker.
 */
export const ScheduleItemList = ({
  items,
  grants = [],
  date,
}: {
  items: ScheduleitemRead[];
  grants?: PublicGrant[];
  /** The Oslo day listed, as 2026-12-27. */
  date?: string;
}) => {
  const now = useNow(30_000);
  const entries = entriesOf(items, grants, now, date);
  const holders = new Map(
    grants.filter(({ station }) => !station).map((grant) => [grant.id, grant.organization]),
  );

  if (entries.length === 0)
    return (
      <p className="border-t-2 border-foreground py-6 text-default-600">
        Ingen programmer er satt opp denne dagen.
      </p>
    );

  return (
    <Accordion className="border-t-2 border-foreground">
      {entries.map((entry) =>
        "airtime" in entry ? (
          <OpenAirtime key={`airtime-${entry.airtime.id}`} grant={entry.airtime} />
        ) : (
          <Row
            key={entry.item.id}
            item={entry.item}
            now={now}
            holder={holders.get(entry.item.grant ?? -1)}
          />
        ),
      )}
    </Accordion>
  );
};

/** Airtime handed out, with nothing in it yet. */
const OpenAirtime = ({ grant }: { grant: PublicGrant }) => (
  <div className="flex items-center gap-4 border-b border-default-200 px-2 py-4 sm:gap-6 sm:px-3">
    <div className="w-16 shrink-0 text-xl font-bold sm:w-20 sm:text-2xl">
      {formatOsloTime(grant.starttime)}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-lg leading-snug text-default-600 sm:text-xl">
        Programmet er ikke klart ennå
      </div>
      <Link
        className="text-sm text-default-600 hover:underline"
        href={`/organization/${grant.organization.id}`}
      >
        {grant.organization.name}
      </Link>
    </div>
  </div>
);

const Row = ({
  item: { id, starttime, endtime, video, defaultName, isLive },
  now,
  holder,
}: {
  item: ScheduleitemRead;
  now: number;
  holder?: PublicGrant["organization"];
}) => {
  const startsAt = formatOsloTime(starttime);
  const name = video?.name || defaultName || "Uten programnavn";
  const onAir = Date.parse(starttime) <= now && now < Date.parse(endtime);
  const over = Date.parse(endtime) <= now && Date.parse(endtime) > Date.parse(starttime);
  const length = minutesBetween(starttime, endtime);
  const maker = video?.organization ?? holder;
  return (
    <Accordion.Item
      key={id}
      id={String(id)}
      className={cx(onAir && "bg-stage text-stage-foreground")}
    >
      <Accordion.Heading>
        <Accordion.Trigger className="gap-4 px-2 py-4 text-base sm:gap-6 sm:px-3">
          <div
            className={cx(
              "w-16 shrink-0 text-xl font-bold sm:w-20 sm:text-2xl",
              over && "font-semibold text-default-600",
            )}
          >
            {startsAt}
          </div>
          <div className="min-w-0 flex-1">
            {onAir ? (
              <div className="pb-1 text-xs font-bold tracking-[0.14em] text-brand-leaf uppercase">
                Nå
              </div>
            ) : null}
            <div
              className={cx(
                "text-lg leading-snug sm:text-xl",
                over ? "font-semibold text-default-600" : "font-bold",
              )}
            >
              {video ? (
                <Link className="hover:underline" href={`/video/${video.id}`}>
                  {name}
                </Link>
              ) : (
                <span>{name}</span>
              )}
            </div>
            {maker || isLive ? (
              <div className={cx("text-sm", onAir ? "text-stage-muted" : "text-default-600")}>
                {isLive ? (
                  <span
                    className={cx("font-semibold", onAir ? "text-brand-coral" : "text-danger-700")}
                  >
                    Direktesending
                  </span>
                ) : null}
                {maker && isLive ? " · " : ""}
                {maker ? (
                  <Link className="hover:underline" href={`/organization/${maker.id}`}>
                    {maker.name}
                  </Link>
                ) : null}
                {maker && holder && holder.id !== maker.id
                  ? `, i sendetiden til ${holder.name}`
                  : ""}
              </div>
            ) : null}
          </div>
          {length ? (
            <div
              className={cx(
                "hidden shrink-0 text-sm sm:block",
                onAir ? "text-stage-muted" : "text-default-600",
              )}
            >
              {length}
            </div>
          ) : null}
          <Accordion.Indicator
            className={cx("size-4", onAir ? "text-stage-muted" : "text-default-600")}
          />
        </Accordion.Trigger>
      </Accordion.Heading>
      <Accordion.Panel>
        <Accordion.Body>
          {video ? (
            <div className="pb-4 pl-20 sm:pl-28">
              <VideoBlurb video={video} />
            </div>
          ) : null}
        </Accordion.Body>
      </Accordion.Panel>
    </Accordion.Item>
  );
};
