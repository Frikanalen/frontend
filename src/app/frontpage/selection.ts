import type { Video } from "@/generated/frikanalenDjangoAPI.schemas";

/** One large programme and three smaller ones. */
const SHOWN = 4;

/** The newest video of each organization, so that one busy uploader doesn't fill the row. */
export const onePerOrganization = (newestFirst: Video[]) => {
  const seen = new Set<number>();
  return newestFirst
    .filter(({ organization: { id } }) => !seen.has(id) && seen.add(id))
    .slice(0, SHOWN);
};

/**
 * The first entry with a picture leads, and the rest keep their order. A rule
 * rather than a choice, so that nobody is favoured.
 */
export const withLead = <T>(entries: T[], hasPicture: (_entry: T) => boolean) => {
  const lead = entries.find(hasPicture) ?? entries[0];
  return { lead, rest: entries.filter((entry) => entry !== lead) };
};
