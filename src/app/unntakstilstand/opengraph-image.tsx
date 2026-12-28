import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";

export const alt = "Frikanalen i unntakstilstand";
export const size = linkPreviewSize;
export const contentType = "image/png";

/** Link-preview picture for /unntakstilstand: its headline. */
export default function Image() {
  return linkPreviewImage({ headline: alt, address: "frikanalen.tv/unntakstilstand" });
}
