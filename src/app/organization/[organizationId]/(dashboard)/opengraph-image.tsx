import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";
import { ssrOrganizationRetrieve } from "@/generated/ssr/organization/organization";
import { OrganizationParams, parseParamsOr404 } from "@/lib/routeParams";

export const alt = "Organisasjon på Frikanalen";
export const size = linkPreviewSize;
export const contentType = "image/png";

/**
 * Link-preview picture for an organization: its name. Asked anonymously, and
 * an organization without a public page gets the channel's own picture.
 */
export default async function Image({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await parseParamsOr404(OrganizationParams, params);
  const { data: organization, status } = await ssrOrganizationRetrieve(organizationId);
  if (status !== 200 || organization.isRogue || !organization.fkmember) return linkPreviewImage();
  return linkPreviewImage({
    headline: organization.name,
    address: `frikanalen.tv/organization/${organizationId}`,
  });
}
