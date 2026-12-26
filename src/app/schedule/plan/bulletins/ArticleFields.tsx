"use client";
import { MarkdownField } from "@/app/video/[videoId]/edit/MDXEditorField";
import { FormInput } from "@/components/FormField";
import { SLUG_LENGTH } from "./bulletins";

/** The page has the heading as its h1, so the text starts at h2. */
const HEADING_LEVELS = [2, 3] as const;

/** The bulletin's full article on the website: the text, and its address. */
export const ArticleFields = ({
  article,
  onArticleChange,
  slug,
  onSlugChange,
  slugIsFixed,
  menus,
}: {
  article: string;
  onArticleChange: (_article: string) => void;
  slug: string;
  onSlugChange: (_slug: string) => void;
  /** Once published, the address stays: links to it are out there. */
  slugIsFixed: boolean;
  /** Where the editor's menus open. */
  menus: HTMLElement | null;
}) => (
  <section aria-label="Artikkel" className="space-y-4 border-t border-default-200 pt-4">
    <div>
      <h3 className="text-lg font-bold">Artikkel på nettsiden</h3>
      <p className="max-w-prose text-sm text-default-600">
        Valgfritt. Artikkelen får egen side under Nyheter, med samme overskrift. Teksten til
        skjermen over blir sammendraget i nyhetslista. Artikkelen blir liggende etter sluttiden, til
        meldingen tas ned.
      </p>
    </div>
    <MarkdownField
      editorProps={{ headingLevels: HEADING_LEVELS, overlayContainer: menus }}
      label="Artikkeltekst"
      name="article"
      value={article}
      onChange={onArticleChange}
    />
    {article.trim() ? (
      <FormInput
        className="max-w-xl"
        description={
          slugIsFixed
            ? "Adressen ligger fast etter at meldingen er publisert."
            : "Små bokstaver, tall og bindestrek. Ligger fast når meldingen er publisert."
        }
        disabled={slugIsFixed}
        errorMessage="Artikkelen trenger en adresse."
        isInvalid={slug === ""}
        label="Adresse: frikanalen.tv/news/"
        maxLength={SLUG_LENGTH}
        value={slug}
        onValueChange={(value) => onSlugChange(value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))}
      />
    ) : null}
  </section>
);
