import { notFound } from "next/navigation";
import Markdown from "markdown-to-jsx";
import { Fragment } from "react";
import { Organization } from "@/generated/frikanalenDjangoAPI.schemas";
import { getCookiesFromRequest } from "@/lib/getCookiesFromRequest";
import { profileIsAdminOrMember } from "@/app/organization/[organizationId]/admin/profileIsAdminOrMember";
import { getUserOrNull } from "@/app/getUserOrNull";
import { RecentVideos } from "@/app/organization/[organizationId]/RecentVideos";
import { OrganizationSeries } from "@/app/organization/[organizationId]/OrganizationSeries";
import { EditorInfo } from "@/app/organization/[organizationId]/EditorInfo";
import { ArchiveSearch } from "@/app/video/ArchiveSearch";
import { Metadata } from "next";
import { loadOrganization } from "@/app/organization/[organizationId]/loadOrganization";
import { linkSummary, siteOpenGraph } from "@/lib/linkPreview";
import { OrganizationParams, parseParamsOr404 } from "@/lib/routeParams";
import { SuspendedNotice } from "@/components/suspended/SuspendedNotice";

// Per-visitor: rendered on request, without a static shell of its own.
export const instant = false;

type OrgPageProps = { params: Promise<{ organizationId: string }> };
export async function generateMetadata({ params }: OrgPageProps): Promise<Metadata> {
  const { organizationId } = await parseParamsOr404(OrganizationParams, params);

  const { data: organization, status } = await loadOrganization(organizationId);
  if (status !== 200)
    return {
      title: "Frikanalen",
    };

  if (organization.isRogue)
    return {
      title: `${organization.name} er suspendert - Frikanalen`,
      robots: { index: false },
    };

  const description =
    linkSummary(organization.description) || `Programmer fra ${organization.name} på Frikanalen.`;

  // The picture comes from opengraph-image.tsx next to this file.
  return {
    title: `${organization.name} - Frikanalen`,
    description,
    authors: {
      name: organization.name,
    },
    openGraph: {
      ...siteOpenGraph,
      title: organization.name,
      description,
      url: `https://frikanalen.tv/organization/${organization.id}`,
    },
  };
}

export default async function Page({ params }: OrgPageProps) {
  const { organizationId } = await parseParamsOr404(OrganizationParams, params);

  const headers = await getCookiesFromRequest();
  const [{ data: organization, status }, profile] = await Promise.all([
    loadOrganization(organizationId),
    getUserOrNull(headers),
  ]);
  if (status === 404) return notFound();
  if (status !== 200)
    throw new Error(
      `Unexpected status code ${status} when fetching organization ${organizationId}`,
    );

  const isAdmin = profileIsAdminOrMember(organizationId, profile);

  // Staff get the full payload and page; everyone else sees why it's gone.
  if (organization.isRogue && !profile?.isStaff)
    return (
      <div className="grow">
        <SuspendedNotice organization={organization} />
      </div>
    );

  if (!organization.fkmember && !isAdmin) return notFound();

  // No <main> of its own: organization/layout.tsx already provides the page's
  // one main landmark, and nesting a second inside it leaves the document
  // with two.
  return (
    <div className="grow space-y-6">
      <OrgBlurb organization={organization} />
      <OrganizationSeries organizationId={organization.id} />
      <ArchiveSearch scope={{ id: organization.id, name: organization.name }} />
      <RecentVideos organization={organization} />
      <EditorInfo organization={organization} />
    </div>
  );
}

const OrgBlurb = ({ organization }: { organization: Organization }) => (
  <div className={"prose dark:prose-invert max-w-2xl"}>
    <h1>{organization.name}</h1>
    <Markdown options={{ wrapper: Fragment }}>
      {organization.description || "*organisasjonen har ikke lagt opp en beskrivelse av seg selv*"}
    </Markdown>
  </div>
);
