import type {
  AirtimeGrant,
  GrantItem,
  GrantItemGraphic,
  GrantItemPoster,
  GrantItemVideo,
  GrantItemWriteRequest,
} from "@/generated/frikanalenDjangoAPI.schemas";
import { durationMilliseconds } from "./duration";

/**
 * An item in a list being edited: what a GrantItem is before the server
 * numbers it. A video, a text poster or (staff only) a graphic with its
 * `duration`; the others are null.
 */
export type DraftItem = Pick<GrantItem, "video" | "poster" | "graphic" | "duration">;

const NONE = { video: null, poster: null, graphic: null, duration: null };
export const videoItem = (video: GrantItemVideo): DraftItem => ({ ...NONE, video });
export const posterItem = (poster: GrantItemPoster): DraftItem => ({ ...NONE, poster });
export const graphicItem = (graphic: GrantItemGraphic, milliseconds: number): DraftItem => ({
  ...NONE,
  graphic,
  duration: apiDuration(milliseconds),
});

/** A length as Django's DurationField takes it: "HH:MM:SS", whole seconds. */
export const apiDuration = (milliseconds: number) => {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

/** Whether the entry fills time rather than being a programme: a poster or a graphic. */
const isFiller = (item: Pick<DraftItem, "poster" | "graphic">) => !!(item.poster || item.graphic);

export const windowMilliseconds = (grant: Pick<AirtimeGrant, "starttime" | "endtime">) =>
  new Date(grant.endtime).getTime() - new Date(grant.starttime).getTime();

/** How long one entry is on air. No usable length counts as zero; the editor flags it. */
export const itemMilliseconds = (item: DraftItem) =>
  durationMilliseconds(
    item.video?.duration ?? item.poster?.duration ?? (item.graphic ? item.duration : null) ?? "",
  ) ?? 0;

export const itemName = (item: DraftItem) =>
  item.video?.name ?? item.poster?.heading ?? item.graphic?.name ?? "";

export const sameEntry = (a: DraftItem, b: DraftItem) => {
  if (a.video) return a.video.id === b.video?.id;
  if (a.poster) return a.poster.id === b.poster?.id;
  return a.graphic?.id === b.graphic?.id && a.duration === b.duration;
};

/**
 * The body PUT /grants/{id}/items takes: the whole list, in order, no
 * positions.
 */
export const itemsPayload = (items: readonly DraftItem[]): GrantItemWriteRequest[] =>
  items.map((item) => {
    if (item.video) return { video: item.video.id };
    if (item.poster) return { poster: item.poster.id };
    return { graphic: item.graphic!.id, duration: item.duration! };
  });

/**
 * A grant's list as the editor holds it. While the grant fills itself, the
 * member edits only what they pinned; the rule's own picks follow and are
 * replaced on every run. A hand-made grant is one list, all of it theirs.
 */
export const splitItems = <T extends Pick<GrantItem, "pinned">>(
  grant: Pick<AirtimeGrant, "recipe">,
  items: readonly T[],
) =>
  isAutomatic(grant)
    ? { chosen: items.filter((item) => item.pinned), filled: items.filter((item) => !item.pinned) }
    : { chosen: [...items], filled: [] as T[] };

/** A list entry with a key of its own, since the same video can be listed twice. */
export type KeyedItem = DraftItem & { key: string };

/**
 * Puts `incoming` before or after the entry `targetKey`, after taking out any
 * entries with the same keys first: one function serves both a reorder within
 * the list and a drop from the video library.
 */
export const placeItems = (
  items: readonly KeyedItem[],
  incoming: readonly KeyedItem[],
  targetKey: string | null,
  position: "before" | "after",
) => {
  const moving = new Set(incoming.map(({ key }) => key));
  const rest = items.filter(({ key }) => !moving.has(key));
  const target = targetKey === null ? -1 : rest.findIndex(({ key }) => key === targetKey);
  if (target === -1) return [...rest, ...incoming];
  const at = position === "before" ? target : target + 1;
  return [...rest.slice(0, at), ...incoming, ...rest.slice(at)];
};

// Programmes start on the five-minute grid, at least BREATHER after the
// programme before; a poster or graphic plays right after whatever is before it. The
// first entry starts with the grant. Jukebox grants are not padded. The
// server lays lists out the same way (scheduling/layout.py in django-api).
export const GRID_MILLISECONDS = 5 * 60 * 1000;
export const BREATHER_MILLISECONDS = 30 * 1000;

// Epoch milliseconds: Oslo is a whole number of hours off UTC, so the UTC
// grid is Oslo's too.
const upToGrid = (instant: number) => Math.ceil(instant / GRID_MILLISECONDS) * GRID_MILLISECONDS;

/** Where an entry starts when what came before it ended at `cursor`. */
const nextStart = (
  cursor: number,
  previous: DraftItem | undefined,
  entry: Pick<DraftItem, "poster" | "graphic">,
  padded: boolean,
) => {
  if (!padded || previous === undefined || isFiller(entry)) return cursor;
  return upToGrid(isFiller(previous) ? cursor : cursor + BREATHER_MILLISECONDS);
};

export type TimelineRow<T extends DraftItem> = {
  item: T;
  start: Date;
  end: Date;
  /** Graphics before this entry: the gap after the programme before it. */
  gapBefore: { start: Date; end: Date } | null;
  /** Runs past the end of the window, so the list can't be saved as it is. */
  overruns: boolean;
};

type Layout = Pick<AirtimeGrant, "starttime" | "endtime"> & {
  padded?: boolean;
  /** On air: how many entries at the head have aired or are on air. */
  startedItems?: number;
};

/** What starts this soon counts as on air (ON_AIR_MARGIN in django-api). */
export const ON_AIR_MARGIN_MILLISECONDS = 30 * 1000;

/** Whether the grant is on air: started, or starting within the margin, and not over. */
export const isOnAir = (grant: Pick<AirtimeGrant, "starttime" | "endtime">, now: number) =>
  Date.parse(grant.starttime) <= now + ON_AIR_MARGIN_MILLISECONDS &&
  Date.parse(grant.endtime) > now;

/**
 * When each entry would play, as the compiler lays them out, plus whatever is
 * left over at the end, which airs graphics. `end` is when the list ends.
 */
export const timeline = <T extends DraftItem>(
  items: readonly T[],
  grant: Layout,
  now: number = Date.now(),
) => {
  const windowEnd = new Date(grant.endtime).getTime();
  const padded = grant.padded ?? true;
  let cursor = new Date(grant.starttime).getTime();
  let previous: T | undefined;
  // On air, what comes after the started entries can't begin in the past:
  // the server lays it out from now (on the grid) if graphics are showing.
  const startedItems = grant.startedItems;
  const onAir = startedItems !== undefined && isOnAir(grant, now);
  const rows: TimelineRow<T>[] = items.map((item, index) => {
    if (onAir && index === startedItems) {
      const earliest = now + ON_AIR_MARGIN_MILLISECONDS;
      if (cursor < earliest) {
        cursor = padded ? upToGrid(earliest) : earliest;
        previous = undefined;
      }
    }
    const start = nextStart(cursor, previous, item, padded);
    const gapBefore = start > cursor ? { start: new Date(cursor), end: new Date(start) } : null;
    cursor = start + itemMilliseconds(item);
    previous = item;
    return {
      item,
      start: new Date(start),
      end: new Date(cursor),
      gapBefore,
      overruns: cursor > windowEnd,
    };
  });
  const graphics =
    cursor < windowEnd ? { start: new Date(cursor), end: new Date(windowEnd) } : null;
  return { rows, graphics, end: new Date(cursor) };
};

/** How much of the window the list takes, gaps between programmes included. */
export const listMilliseconds = (items: readonly DraftItem[], grant: Layout) =>
  timeline(items, grant).end.getTime() - new Date(grant.starttime).getTime();

/**
 * How long a programme added after `items` could be: from where it would
 * start to the end of the window.
 */
export const roomForProgramme = (items: readonly DraftItem[], grant: Layout) => {
  const end = timeline(items, grant).end.getTime();
  const start = nextStart(end, items.at(-1), { poster: null, graphic: null }, grant.padded ?? true);
  return new Date(grant.endtime).getTime() - start;
};

/** How long a poster or graphic added after `items` could be. */
export const roomForPoster = (items: readonly DraftItem[], grant: Layout) =>
  new Date(grant.endtime).getTime() - timeline(items, grant).end.getTime();

/** What a self-filling grant draws on, in words. */
export const fillSourceLabel = ({ recipe }: Pick<AirtimeGrant, "recipe">) => {
  if (recipe?.kind === "series") return `serien «${recipe.seriesName}»`;
  if (recipe?.kind === "playlist") return "en spilleliste Frikanalen har satt opp";
  if (recipe?.kind === "jukebox")
    return recipe.name ? `videojukeboksen «${recipe.name}»` : "videojukeboksen";
  return "alt dere laster opp";
};

/**
 * Whether what the grant fills from is the owner's to choose: everything
 * they upload, or one of their series. A playlist or the jukebox is set up
 * by staff and left alone here.
 */
export const ownerChoosesSource = ({ recipe }: Pick<AirtimeGrant, "recipe">) =>
  recipe === null || recipe.kind === "uploads" || recipe.kind === "series";

export const isAutomatic = (grant: Pick<AirtimeGrant, "recipe">) => grant.recipe !== null;

export const STATE_LABELS: Record<AirtimeGrant["state"], string> = {
  open: "Åpen",
  locked: "Låst",
  compiled: "Klar for sending",
  cancelled: "Avlyst",
};

/**
 * Whether the list is closed to members: locked or compiled, or past its
 * deadline before the night job has caught up. A lock-exempt grant never is.
 */
export const isLocked = (
  grant: Pick<AirtimeGrant, "state" | "lockExempt" | "locksAt">,
  now: number = Date.now(),
) =>
  !grant.lockExempt &&
  (grant.state === "locked" ||
    grant.state === "compiled" ||
    (grant.state === "open" && Date.parse(grant.locksAt) <= now));

/** What a member sees about the grant's deadline. */
export const deadlineText = (
  grant: Pick<AirtimeGrant, "state" | "lockExempt" | "starttime" | "endtime">,
  formattedLocksAt: string,
  now: number = Date.now(),
) => {
  if (grant.state === "cancelled") return "Sendetiden er trukket tilbake.";
  if (Date.parse(grant.endtime) <= now) return "Sendetiden er over.";
  if (Date.parse(grant.starttime) <= now) return "Sendes nå.";
  if (grant.lockExempt) return "Unntatt fra låsing: listen kan endres helt frem til sending.";
  if (grant.state === "open") return `Listen kan endres til ${formattedLocksAt}.`;
  return `Listen ble låst ${formattedLocksAt}.`;
};

/**
 * Why a grant the server says the user can't edit is read-only, so the
 * editor never just leaves the tools out. Mirrors the server's rule:
 * members until the deadline, staff until compiled, lock-exempt grants
 * until air, and only for someone who may act for the organization.
 */
export const readOnlyReason = (
  grant: Pick<AirtimeGrant, "state" | "lockExempt" | "starttime" | "endtime" | "locksAt">,
  now: number = Date.now(),
) => {
  if (grant.state === "cancelled")
    return "Sendetiden er trukket tilbake, så listen kan ikke endres.";
  if (Date.parse(grant.endtime) <= now)
    return "Denne sendetiden er over, så listen kan ikke endres lenger. Gå tilbake for å sette opp en sendetid som kommer.";
  if (Date.parse(grant.starttime) <= now)
    return "Denne sendetiden er på lufta nå, så listen kan ikke endres.";
  const stillOpen = grant.lockExempt || (grant.state === "open" && Date.parse(grant.locksAt) > now);
  if (stillOpen)
    return "Du har ikke tilgang til å sette opp program for denne organisasjonen. Det krever at du er medlem eller redaktør i en godkjent medlemsorganisasjon, og at identiteten din er bekreftet.";
  return LOCKED;
};

const LOCKED = "Listen er låst fordi sendeplanen for uken er ferdig.";

/** Whether the list is read-only only because its deadline passed, which a
 * late-change request can undo. */
export const lockedByDeadline = (
  grant: Pick<AirtimeGrant, "state" | "lockExempt" | "starttime" | "endtime" | "locksAt">,
  now: number = Date.now(),
) => readOnlyReason(grant, now) === LOCKED;

/** Whether two lists play the same entries in the same order. */
export const sameList = (a: readonly DraftItem[], b: readonly DraftItem[]) =>
  a.length === b.length && a.every((item, index) => sameEntry(item, b[index]));

/** The source a listed video airs from live, while it has no file. */
export const liveSourceName = (video: GrantItemVideo | null) =>
  video?.liveSource != null && video.pendingUpload ? video.liveSource.name : undefined;

/** What a listed entry is still waiting for, or where it airs from. */
export const itemStatus = ({ video, poster, graphic }: DraftItem) => {
  if (poster) return "tekstplakat";
  if (graphic) return "grafikk";
  if (!video) return undefined;
  const source = liveSourceName(video);
  if (source) return `direkte fra ${source}`;
  return video.pendingUpload ? "venter på fil" : undefined;
};
