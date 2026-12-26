import Link from "next/link";

/** A front page section's title, with the way to the rest of it on the right. */
export const SectionHeading = ({
  id,
  title,
  href,
  more,
}: {
  id: string;
  title: string;
  href: string;
  more: string;
}) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
    <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl" id={id}>
      {title}
    </h2>
    <Link
      className="py-1 font-semibold text-primary-700 underline-offset-4 hover:underline"
      href={href}
    >
      {more} →
    </Link>
  </div>
);
