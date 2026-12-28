import { notFound } from "next/navigation";
import { linkPreviewImage, linkPreviewSize } from "@/components/linkPreviewImage";
import { ArticleParams, parseParamsOr404 } from "@/lib/routeParams";
import { fetchArticle } from "../articles";

export const alt = "Nyhet fra Frikanalen";
export const size = linkPreviewSize;
export const contentType = "image/png";

/** Link-preview picture for an article: its heading. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await parseParamsOr404(ArticleParams, params);
  const article = await fetchArticle(slug);
  if (!article) return notFound();
  return linkPreviewImage({ headline: article.heading, address: `frikanalen.tv/news/${slug}` });
}
