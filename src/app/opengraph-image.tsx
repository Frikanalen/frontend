import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";

export const alt = "Frikanalen, sivilsamfunnets egen TV-kanal";
export const size = linkPreviewSize;
export const contentType = "image/png";

/** The link-preview picture of every page that has none of its own. */
export default function Image() {
  return linkPreviewImage();
}
