import { describe, expect, it } from "vitest";
import type { ScheduleitemRead, Video } from "@/generated/frikanalenDjangoAPI.schemas";
import { onePerOrganization, pickTonight, withLead } from "./selection";

/** A programme at an Oslo wall-clock time in winter (UTC+1). */
const at = (day: number, time: string, minutes = 45) => {
  const start = new Date(`2026-12-${day}T${time}:00+01:00`);
  return {
    id: start.getTime(),
    defaultName: `${day} ${time}`,
    starttime: start.toISOString(),
    endtime: new Date(start.getTime() + minutes * 60_000).toISOString(),
    video: null,
  } as unknown as ScheduleitemRead;
};

const schedule = [
  at(25, "22:05"),
  at(26, "12:00"),
  at(26, "18:00"),
  at(26, "19:00"),
  at(26, "19:55", 3),
  at(26, "21:00"),
  at(26, "22:05"),
  at(26, "23:00"),
  at(27, "18:30"),
];
const tonightAt = (time: string) =>
  pickTonight(schedule, new Date(`2026-12-26T${time}:00+01:00`).getTime()).map(
    ({ defaultName }) => defaultName,
  );

describe("pickTonight", () => {
  it("picks the first four of the evening, without the daytime and the fillers", () => {
    expect(tonightAt("13:00")).toEqual(["26 18:00", "26 19:00", "26 21:00", "26 22:05"]);
  });

  it("leaves out what has already started", () => {
    expect(tonightAt("19:10")).toEqual(["26 21:00", "26 22:05", "26 23:00"]);
  });

  it("is empty once the list beside the player covers the rest", () => {
    expect(tonightAt("21:30")).toEqual([]);
  });

  it("is empty without a schedule", () => {
    expect(pickTonight([])).toEqual([]);
  });
});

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
