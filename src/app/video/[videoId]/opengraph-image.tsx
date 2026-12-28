import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";
import { ssrVideosRetrieve } from "@/generated/ssr/videos/videos";
import { VideoParams, parseParamsOr404 } from "@/lib/routeParams";

export const alt = "Video på Frikanalen";
export const size = linkPreviewSize;
export const contentType = "image/png";

/**
 * Link-preview picture for a video without a still: its title. The page's
 * metadata points at the still itself when there is one. A video that can't
 * be shown gets the channel's own picture, without its title.
 */
export default async function Image({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await parseParamsOr404(VideoParams, params);
  const { data: video, status } = await ssrVideosRetrieve(videoId);
  if (status !== 200) return linkPreviewImage();
  return linkPreviewImage({ headline: video.name, address: video.organization.name });
}
