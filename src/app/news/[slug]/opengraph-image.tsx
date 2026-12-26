import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { ArticleParams, parseParamsOr404 } from "@/lib/routeParams";
import { fetchArticle } from "../articles";

export const alt = "Nyhet fra Frikanalen";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link-preview card for an article: its heading in white on black.
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await parseParamsOr404(ArticleParams, params);
  const article = await fetchArticle(slug);
  if (!article) return notFound();
  return new ImageResponse(
    <LinkPreviewCard address={`frikanalen.tv/news/${slug}`} headline={article.heading} />,
    size,
  );
}
