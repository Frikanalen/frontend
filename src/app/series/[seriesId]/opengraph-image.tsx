import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";
import { ssrSeriesRetrieve } from "@/generated/ssr/series/series";
import { SeriesParams, parseParamsOr404 } from "@/lib/routeParams";

export const alt = "Serie på Frikanalen";
export const size = linkPreviewSize;
export const contentType = "image/png";

/** Link-preview picture for a series without an image of its own: its name. */
export default async function Image({ params }: { params: Promise<{ seriesId: string }> }) {
  const { seriesId } = await parseParamsOr404(SeriesParams, params);
  const { data: series, status } = await ssrSeriesRetrieve(seriesId);
  if (status !== 200 || !series.organization.fkmember) return linkPreviewImage();
  return linkPreviewImage({ headline: series.name, address: series.organization.name });
}
