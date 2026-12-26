import type { ScheduleitemRead, Video } from "@/generated/frikanalenDjangoAPI.schemas";
import { formatOsloDateISO } from "@/lib/formatOsloDateISO";
import { inOsloTime } from "@/lib/osloTime";

/** One large programme and three smaller ones, in either section. */
const SHOWN = 4;
/** When the evening starts, on Oslo's clock. */
const EVENING_HOUR = 18;
/** The next two are listed beside the player, so fewer than this says nothing new. */
const ENOUGH = 3;
/** Shorter than this is a filler between programmes, not one to tune in for. */
const SHORTEST_MS = 10 * 60_000;

/** The programmes still to start this evening, or none once the evening is nearly over. */
export const pickTonight = (schedule: ScheduleitemRead[], now = Date.now()) => {
  const today = formatOsloDateISO(new Date(now));
  const tonight = schedule
    .filter((item) => {
      const start = new Date(item.starttime).getTime();
      const length = new Date(item.endtime).getTime() - start;
      return (
        start > now &&
        length >= SHORTEST_MS &&
        // The schedule comes with the items on either side of its day.
        formatOsloDateISO(new Date(start)) === today &&
        inOsloTime(item.starttime).getHours() >= EVENING_HOUR
      );
    })
    .sort((a, b) => new Date(a.starttime).getTime() - new Date(b.starttime).getTime());
  return tonight.length < ENOUGH ? [] : tonight.slice(0, SHOWN);
};

/** The newest video of each organization, so that one busy uploader doesn't fill the row. */
export const onePerOrganization = (newestFirst: Video[]) => {
  const seen = new Set<number>();
  return newestFirst
    .filter(({ organization: { id } }) => !seen.has(id) && seen.add(id))
    .slice(0, SHOWN);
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
