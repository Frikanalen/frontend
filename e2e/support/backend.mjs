import { createServer } from "node:http";

const port = Number(process.env.PLAYWRIGHT_BACKEND_PORT ?? 3200);
const thumbnail =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const organization = {
  id: 3,
  name: "Havneforeningen",
  description: "",
  orgnr: "971526920",
  editorId: null,
  editorName: "",
  editorEmail: null,
  editorMsisdn: null,
  fkmember: true,
};

const series = {
  id: 9001,
  name: "Havna vår",
  synopsis: "Historier fra kaia.",
  imageUrl: "",
  organization,
  episodeCount: 3,
};

const member = {
  id: 42,
  email: "editor@example.test",
  isStaff: false,
  identityConfirmed: true,
  dateJoined: "2026-01-01T00:00:00Z",
  editorOf: [{ id: organization.id, name: organization.name }],
  memberOf: [],
  firstName: "Test",
  lastName: "Editor",
};

const video = (id, name, episodeNumber) => ({
  id,
  name,
  files: {
    largeThumb: {
      url: thumbnail,
      mimeType: "image/jpeg",
    },
  },
  creator: "editor@example.test",
  organization,
  series: {
    id: series.id,
    name: series.name,
    synopsis: series.synopsis,
    imageUrl: series.imageUrl,
  },
  episodeNumber,
  duration: "00:05:00",
  durationSec: 300,
  // Set so the series page can be checked for *not* printing it: every episode
  // of a series shares a category, so the list there leaves it out.
  categories: ["Kultur"],
  framerate: 25,
  createdTime: "2026-08-21T10:00:00Z",
  updatedTime: "2026-08-21T10:00:00Z",
  uploadedTime: null,
});

/**
 * The archive's facets. Beredskap carries no videos, so it also stands in for
 * the empty category the rail is expected to leave out.
 */
const categories = [
  { id: 114, name: "Kultur", desc: "", videocount: 243 },
  { id: 113, name: "Idrett", desc: "", videocount: 66 },
  { id: 112, name: "Beredskap", desc: "", videocount: 0 },
];

const newsArticle = {
  id: 9,
  heading: "Direkte fra havna",
  text: "Vi sender fra havna.\n\nFølg med fra klokka 11.",
  template: "standard",
  pages: ["Vi sender fra havna.", "Følg med fra klokka 11."],
  pageSeconds: [5, 5],
  readingSeconds: 10,
  createdTime: "2026-11-15T10:00:00Z",
  updatedTime: "2026-11-15T10:00:00Z",
  publishedTime: "2026-11-15T10:00:00Z",
  isPublished: true,
  isCurrent: true,
  startsAt: null,
  endsAt: "2099-01-01T00:00:00Z",
  priority: 0,
  onAir: true,
  onInfographics: true,
  article:
    "Havna er **åpen**.\n\n## Program\n\n- Båter\n\n<b>rå HTML</b>\n\nSe [sendeplanen](/schedule).",
  slug: "direkte-fra-havna",
};

/** More than four pages of them, so the archive has pagination to draw. */
const ARCHIVE_COUNT = 100;

/**
 * A row of the archive listing, numbered by its position so a test can tell
 * which page it is looking at. Everything the result row draws is filled in:
 * a running time, a date and a category.
 */
const archiveVideo = (index) => ({
  ...video(1000 + index, `Arkivvideo ${index + 1}`, null),
  duration: "00:26:06",
  durationSec: 1566,
  categories: ["Kultur"],
  createdTime: "2011-03-09T10:00:00Z",
});

const json = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);

  if (url.pathname === "/health") return json(response, 200, { ok: true });
  if (
    url.pathname === "/api/user" &&
    request.headers.cookie?.includes("e2e-member=1")
  )
    return json(response, 200, member);
  if (
    url.pathname === "/api/user" &&
    request.headers.cookie?.includes("e2e-staff=1")
  )
    return json(response, 200, { ...member, isStaff: true });
  if (url.pathname === "/api/organization")
    return json(response, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [organization],
    });
  // `e2e-applicant=1`: the organization is not a member yet and the logged-in
  // user is its editor. `e2e-affidavit=pending|rejected` sets its latest scan.
  const applicant = request.headers.cookie?.includes("e2e-applicant=1");
  if (url.pathname === `/api/organization/${organization.id}`)
    return json(
      response,
      200,
      applicant
        ? {
            ...organization,
            fkmember: false,
            editorId: member.id,
            editorName: "Ada Lovelace",
          }
        : organization,
    );
  if (url.pathname === `/api/organization/${organization.id}/affidavit`) {
    const state = /e2e-affidavit=(\w+)/.exec(request.headers.cookie ?? "")?.[1];
    return json(
      response,
      200,
      state
        ? [
            {
              id: 1,
              submittedAt: "2026-11-19T20:00:00Z",
              fileName: "erklaering.pdf",
              status: state,
              reviewedAt: state === "pending" ? null : "2026-11-19T21:00:00Z",
              reviewNote: state === "rejected" ? "Signaturen mangler." : "",
            },
          ]
        : [],
    );
  }
  // The Organisasjon tab's member list: the editor and one member whose
  // identity Frikanalen has not confirmed yet.
  if (url.pathname === `/api/organization/${organization.id}/members`)
    return json(response, 200, [
      {
        id: member.id,
        name: "Test Editor",
        email: member.email,
        isEditor: true,
        identityConfirmed: true,
      },
      {
        id: 43,
        name: "Bo Berg",
        email: "bo@example.test",
        isEditor: false,
        identityConfirmed: false,
      },
    ]);
  // An invitation link: one good token, anything else is used or expired.
  if (url.pathname === "/api/invitations/good-token")
    return json(response, 200, {
      organizationId: organization.id,
      organizationName: organization.name,
      invitedBy: "Ada Lovelace",
      email: "ny@example.test",
      expiresAt: "2026-12-04T12:00:00Z",
    });
  // A link handed over in person: no address of its own.
  if (url.pathname === "/api/invitations/link-token")
    return json(response, 200, {
      organizationId: organization.id,
      organizationName: organization.name,
      invitedBy: "Ada Lovelace",
      email: "",
      expiresAt: "2026-12-04T12:00:00Z",
    });
  if (url.pathname.startsWith("/api/invitations/"))
    return json(response, 404, {
      type: "client_error",
      errors: [{ code: "not_found", detail: "Ikke funnet.", attr: null }],
    });
  if (url.pathname === `/api/organization/${organization.id}/invitations`)
    return json(response, 200, []);
  if (url.pathname === `/api/organization/${organization.id}/live-sources`) {
    // A test sets the state of the sources with dot-separated words in the
    // `e2e-live` cookie, and changes it as its story moves on.
    const words = (
      /e2e-live=([\w.]*)/.exec(request.headers.cookie ?? "")?.[1] ?? ""
    ).split(".");
    const has = (word) => words.includes(word);
    const start = Date.now() + 5 * 3_600_000;
    const studio = {
      id: 9,
      name: "Studio",
      enabled: true,
      isPulled: false,
      pullTarget: "",
      encoderCount: has("noencoder") ? 0 : 1,
      canDelete: !has("used"),
      streamId: "cc1367cd-020e-456d-9d4c-b395eab6aa9c",
      contributionPath: "contrib/live/cc1367cd-020e-456d-9d4c-b395eab6aa9c",
      previewPath: "contrib/preview/cc1367cd-020e-456d-9d4c-b395eab6aa9c",
      upcomingTransmissions: has("booked")
        ? [
            {
              id: 501,
              name: "Høstkonsert",
              starttime: new Date(start).toISOString(),
              endtime: new Date(start + 3_600_000).toISOString(),
            },
          ]
        : [],
    };
    const retired = {
      ...studio,
      id: 12,
      name: "Gammel sal",
      enabled: false,
      canDelete: false,
      upcomingTransmissions: [],
    };
    return json(response, 200, [
      ...(has("gone") ? [] : [studio]),
      ...(has("old") ? [retired] : []),
    ]);
  }
  // A video's own page in Studio: the record, its pictures and where to
  // upload. Any id is a fresh, file-less upload, which is what a video just
  // created on "Ny video" is.
  const videoPath = /^\/api\/videos\/(\d+)(?:\/(images|upload))?$/.exec(
    url.pathname,
  );
  if (videoPath && request.method === "GET") {
    const [, id, part] = videoPath;
    if (part === "images")
      return json(response, 200, {
        count: 0,
        next: null,
        previous: null,
        results: [],
      });
    if (part === "upload")
      return json(response, 200, {
        uploadUrl: "/uploads",
      });
    return json(response, 200, {
      ...video(Number(id), "Ny episode fra kaia", null),
      files: {},
      series: null,
      description: "",
      properImport: false,
      publishOnWeb: true,
      liveSource: null,
      liveAirings: [],
    });
  }

  if (url.pathname === `/api/series/${series.id}`)
    return json(response, 200, series);

  if (
    url.pathname === "/api/series" &&
    url.searchParams.get("organization") === String(organization.id)
  ) {
    return json(response, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [series],
    });
  }

  if (
    url.pathname === "/api/videos" &&
    url.searchParams.get("series") === String(series.id) &&
    url.searchParams.get("publish_on_web") === "true"
  ) {
    return json(response, 200, {
      count: 3,
      next: null,
      previous: null,
      results: [
        video(30, "Uten nummer", null),
        video(20, "Tredje episode", 3),
        video(10, "Første episode", 1),
      ],
    });
  }

  // One news article, for the news pages and the front page's link to it.
  if (url.pathname === "/api/news/bulletins") {
    const slug = url.searchParams.get("slug");
    const results =
      url.searchParams.get("placement") === "web" &&
      (slug === null || slug === newsArticle.slug)
        ? [newsArticle]
        : [];
    return json(response, 200, {
      count: results.length,
      next: null,
      previous: null,
      results,
    });
  }

  if (url.pathname === "/api/categories")
    return json(response, 200, {
      count: categories.length,
      next: null,
      previous: null,
      results: categories,
    });

  // The archive listing. The narrowings are not applied - which slice comes
  // back is not what these tests are about - but the window is, so a page
  // number in the URL produces the rows that page should hold.
  if (url.pathname === "/api/videos") {
    const limit = Number(url.searchParams.get("limit") ?? 24);
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const size = Math.max(0, Math.min(limit, ARCHIVE_COUNT - offset));

    return json(response, 200, {
      count: ARCHIVE_COUNT,
      next: null,
      previous: null,
      results: Array.from({ length: size }, (_, index) =>
        archiveVideo(offset + index),
      ),
    });
  }

  return json(response, 500, { detail: `No test fixture for ${url.pathname}` });
}).listen(port, "127.0.0.1");
