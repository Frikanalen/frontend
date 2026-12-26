import type { ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";
import { formatOsloDateISO } from "@/lib/formatOsloDateISO";
import { inOsloTime } from "@/lib/osloTime";

/** When the evening starts, on Oslo's clock. */
const EVENING_HOUR = 18;
/** One large programme and three smaller ones. */
const SHOWN = 4;
/** With fewer than this left of tonight, tomorrow evening says more. */
const ENOUGH = 3;
/** Shorter than this is a filler between programmes, not one to tune in for. */
const SHORTEST_MS = 10 * 60_000;

/** The programmes that start on the evening of `date` (Oslo) and haven't yet. */
const eveningOf = (schedule: ScheduleitemRead[], date: string, now: number) =>
  schedule
    .filter((item) => {
      const start = new Date(item.starttime).getTime();
      const length = new Date(item.endtime).getTime() - start;
      return (
        start > now &&
        length >= SHORTEST_MS &&
        // The schedule comes with the items on either side of its day.
        formatOsloDateISO(new Date(start)) === date &&
        inOsloTime(item.starttime).getHours() >= EVENING_HOUR
      );
    })
    .sort((a, b) => new Date(a.starttime).getTime() - new Date(b.starttime).getTime())
    .slice(0, SHOWN);

/** The day after `date` (YYYY-MM-DD), whatever the clocks do in between. */
export const dayAfter = (date: string) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/**
 * The evening to show on the front page: tonight's while there is an evening
 * left, otherwise tomorrow's. Tomorrow is only asked for when it is needed.
 */
export const pickEvening = async (
  scheduleFor: (_date: string) => Promise<ScheduleitemRead[]>,
  now = Date.now(),
): Promise<{ title: string; items: ScheduleitemRead[] }> => {
  const today = formatOsloDateISO(new Date(now));
  const tonight = eveningOf(await scheduleFor(today), today, now);
  if (tonight.length < ENOUGH) {
    const date = dayAfter(today);
    const tomorrow = eveningOf(await scheduleFor(date), date, now);
    if (tomorrow.length > tonight.length) return { title: "I morgen", items: tomorrow };
  }
  return { title: "I kveld", items: tonight };
};

/** The schedule names a video's files, so a still can be known of without asking for the video. */
export const hasStill = (item: ScheduleitemRead) =>
  item.video?.files.some(({ variant }) => variant === "large_thumb") ?? false;

/**
 * The first entry with a picture leads, and the rest keep their order. A rule
 * rather than a choice, so that nobody is favoured.
 */
export const withLead = <T>(entries: T[], hasPicture: (_entry: T) => boolean) => {
  const lead = entries.find(hasPicture) ?? entries[0];
  return { lead, rest: entries.filter((entry) => entry !== lead) };
};
