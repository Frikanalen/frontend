import Link from "next/link";
import { ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";
import { formatOsloTime } from "@/lib/osloTime";
import { hasStill, withLead } from "@/app/frontpage/selection";
import { SectionHeading } from "@/app/frontpage/SectionHeading";

const nameOf = (item: ScheduleitemRead) =>
  item.video?.name || item.defaultName || "Uten programnavn";

/** The programme's title. Its link covers the whole entry (a `relative` parent). */
const Title = ({ item }: { item: ScheduleitemRead }) =>
  item.video ? (
    <Link
      className="group-hover:underline after:absolute after:inset-0"
      href={`/video/${item.video.id}`}
    >
      {nameOf(item)}
    </Link>
  ) : (
    nameOf(item)
  );

const Sender = ({ item }: { item: ScheduleitemRead }) => (
  <>
    {item.video ? (
      <Link
        className="relative z-10 hover:text-foreground hover:underline"
        href={`/organization/${item.video.organization.id}`}
      >
        {item.video.organization.name}
      </Link>
    ) : null}
    {item.isLive ? (
      <span className="font-semibold text-danger-700">{item.video ? " · " : ""}Direkte</span>
    ) : null}
  </>
);

/** This evening's programmes: one large with its picture, the others as a list beside it. */
export const Evening = ({
  items,
  still,
}: {
  items: ScheduleitemRead[];
  /** The picture of the leading programme, if it could be had. */
  still?: string;
}) => {
  if (items.length === 0) return null;
  const { lead, rest } = withLead(items, hasStill);

  return (
    <section aria-labelledby="evening-heading" className="flex flex-col gap-6">
      <SectionHeading
        href="/schedule"
        id="evening-heading"
        more="Hele sendeplanen"
        title="I kveld"
      />
      <div className="grid grid-cols-1 gap-x-11 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <article className="group relative flex min-w-0 flex-col gap-4">
          {still ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="aspect-video w-full object-cover" loading="lazy" src={still} />
          ) : null}
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-default-600">{formatOsloTime(lead.starttime)}</p>
            <h3 className="text-2xl leading-tight font-bold tracking-tight wrap-break-word sm:text-3xl">
              <Title item={lead} />
            </h3>
            <p className="text-default-600">
              <Sender item={lead} />
            </p>
          </div>
        </article>
        <ol className="flex flex-col">
          {rest.map((item) => (
            <li
              className="group relative grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-t border-default-300 py-5 lg:flex-1"
              key={item.id}
            >
              <span className="leading-7 text-default-600">{formatOsloTime(item.starttime)}</span>
              <div className="min-w-0">
                <h3 className="line-clamp-3 text-lg leading-7 font-semibold wrap-break-word sm:text-xl">
                  <Title item={item} />
                </h3>
                <p className="text-default-600">
                  <Sender item={item} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
