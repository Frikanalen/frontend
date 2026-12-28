import { expect, test, type APIRequestContext } from "@playwright/test";

/** The page's meta tags, as a crawler that runs no JavaScript gets them. */
const metaTags = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path, {
    headers: { "user-agent": "facebookexternalhit/1.1" },
  });
  expect(response.status()).toBe(200);
  const html = await response.text();
  return new Map(
    [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)].map(
      ([, name, content]) => [name, content] as const,
    ),
  );
};

/** The picture lives on the production address; fetch the same path from here. */
const expectPicture = async (request: APIRequestContext, tags: Map<string, string>) => {
  const { pathname, search } = new URL(tags.get("og:image") ?? "");
  const picture = await request.get(pathname + search);
  expect(picture.status()).toBe(200);
  expect(picture.headers()["content-type"]).toBe(tags.get("og:image:type"));
};

test.describe("link previews", () => {
  for (const path of ["/", "/about", "/about/join", "/news", "/video", "/schedule/2026/12/28"])
    test(`${path} has the channel's picture and its own words`, async ({ request }) => {
      const tags = await metaTags(request, path);
      expect(new URL(tags.get("og:image") ?? "").pathname).toBe("/opengraph-image");
      expect(tags.get("og:site_name")).toBe("Frikanalen");
      expect(tags.get("og:title")).toBeTruthy();
      expect(tags.get("og:description")).toBe(tags.get("description"));
      expect(tags.get("twitter:card")).toBe("summary_large_image");
      await expectPicture(request, tags);
    });

  test("a schedule day says which day", async ({ request }) => {
    const tags = await metaTags(request, "/schedule/2026/12/28");
    expect(tags.get("og:title")).toBe("Sendeplan for mandag 28. desember 2026 - Frikanalen");
  });

  test("an organization and a series without pictures get one with their name", async ({
    request,
  }) => {
    const organization = await metaTags(request, "/organization/3");
    expect(organization.get("og:title")).toBe("Havneforeningen");
    expect(organization.get("og:description")).toBe(
      "Programmer fra Havneforeningen på Frikanalen.",
    );
    expect(organization.get("og:image")).toContain("/organization/3/opengraph-image");
    await expectPicture(request, organization);

    const series = await metaTags(request, "/series/9001");
    expect(series.get("og:title")).toBe("Havna vår");
    expect(series.get("og:image")).toContain("/series/9001/opengraph-image");
    await expectPicture(request, series);
  });

  test("a video without a still gets a picture with its title", async ({ request }) => {
    const tags = await metaTags(request, "/video/50");
    expect(tags.get("og:title")).toBe("Ny episode fra kaia");
    expect(tags.get("og:description")).toBe("Video av Havneforeningen.");
    expect(tags.get("og:image")).toContain("/video/50/opengraph-image");
    await expectPicture(request, tags);
  });
});
