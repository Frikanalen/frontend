import { ImageResponse } from "next/og";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";

export const alt = "Frikanalen i unntakstilstand";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link-preview card for /unntakstilstand: the headline in white on black.
export default function Image() {
  return new ImageResponse(
    <LinkPreviewCard address="frikanalen.tv/unntakstilstand" headline={alt} />,
    size,
  );
}
