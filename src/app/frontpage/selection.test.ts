import { describe, expect, it } from "vitest";
import type { Video } from "@/generated/frikanalenDjangoAPI.schemas";
import { onePerOrganization, withLead } from "./selection";

describe("onePerOrganization", () => {
  const video = (id: number, organization: number) =>
    ({ id, organization: { id: organization } }) as Video;
  const ids = (videos: Video[]) => onePerOrganization(videos).map(({ id }) => id);

  it("keeps the newest of each organization, up to four", () => {
    const videos = [
      video(9, 1),
      video(8, 1),
      video(7, 2),
      video(6, 1),
      video(5, 3),
      video(4, 2),
      video(3, 4),
      video(2, 5),
    ];
    expect(ids(videos)).toEqual([9, 7, 5, 3]);
  });

  it("shows fewer rather than repeating an organization", () => {
    expect(ids([video(3, 1), video(2, 1), video(1, 2)])).toEqual([3, 1]);
  });
});

describe("withLead", () => {
  it("leads with the first that has a picture and keeps the others in order", () => {
    expect(withLead(["a", "B", "c", "D"], (x) => x === x.toUpperCase())).toEqual({
      lead: "B",
      rest: ["a", "c", "D"],
    });
  });

  it("leads with the first when none has one", () => {
    expect(withLead(["a", "b"], () => false)).toEqual({ lead: "a", rest: ["b"] });
  });
});
