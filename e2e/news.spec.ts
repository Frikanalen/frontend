import { expect, test } from "@playwright/test";
import { stubApi } from "./support/api";

test.describe("news", () => {
  test.beforeEach(async ({ page }) => {
    await stubApi(page);
  });

  test("leads from the front page to the article", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("complementary", { name: "Fra Frikanalen" })
      .getByRole("link", { name: /Direkte fra havna/ })
      .click();

    await expect(page).toHaveURL("/news/direkte-fra-havna");
    const article = page.getByRole("article");
    await expect(article.getByRole("heading", { level: 1 })).toHaveText("Direkte fra havna");
    await expect(article.getByText("15. november 2026")).toBeVisible();
    await expect(article.getByRole("heading", { level: 2, name: "Program" })).toBeVisible();
    await expect(article.getByText("åpen", { exact: true })).toHaveCSS("font-weight", /[67]00/);
    await expect(article.getByRole("link", { name: "sendeplanen" })).toBeVisible();
    // HTML in the text is text.
    await expect(article).toContainText("<b>rå HTML</b>");
  });

  test("lists the articles with their screen text as the summary", async ({ page }) => {
    await page.goto("/news");
    await expect(page.getByRole("link", { name: "Direkte fra havna" })).toHaveAttribute(
      "href",
      "/news/direkte-fra-havna",
    );
    await expect(page.getByText("Vi sender fra havna. Følg med fra klokka 11.")).toBeVisible();
  });

  test("an address without an article is not found", async ({ page }) => {
    await page.goto("/news/finnes-ikke");
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(page.getByText("denne siden finnes ikke")).toBeVisible();
  });
});
