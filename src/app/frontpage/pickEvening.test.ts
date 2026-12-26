import { describe, expect, it, vi } from "vitest";
import type { ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";
import { dayAfter, pickEvening, withLead } from "./pickEvening";

/** A programme at an Oslo wall-clock time in winter (UTC+1). */
const at = (day: string, time: string, minutes = 45) => {
  const start = new Date(`${day}T${time}:00+01:00`);
  return {
    id: start.getTime(),
    defaultName: `${day.slice(8)} ${time}`,
    starttime: start.toISOString(),
    endtime: new Date(start.getTime() + minutes * 60_000).toISOString(),
    video: null,
  } as unknown as ScheduleitemRead;
};
const clock = (day: string, time: string) => new Date(`${day}T${time}:00+01:00`).getTime();

const TODAY = "2026-12-26";
const TOMORROW = "2026-12-27";
const days: Record<string, ScheduleitemRead[]> = {
  [TODAY]: [
    at("2026-12-25", "22:05"),
    at(TODAY, "12:00"),
    at(TODAY, "18:00"),
    at(TODAY, "19:00"),
    at(TODAY, "19:55", 3),
    at(TODAY, "21:00"),
    at(TODAY, "22:05"),
    at(TODAY, "23:00"),
    at(TOMORROW, "18:30"),
  ],
  [TOMORROW]: [
    at(TOMORROW, "08:00"),
    at(TOMORROW, "18:00"),
    at(TOMORROW, "19:00"),
    at(TOMORROW, "21:00"),
  ],
};
const pick = async (now: number, schedules = days) => {
  const scheduleFor = vi.fn((date: string) => Promise.resolve(schedules[date] ?? []));
  const { title, items } = await pickEvening(scheduleFor, now);
  return { title, names: items.map(({ defaultName }) => defaultName), scheduleFor };
};

describe("pickEvening", () => {
  it("shows the first four of tonight, without the daytime and the fillers", async () => {
    const { title, names, scheduleFor } = await pick(clock(TODAY, "13:00"));
    expect(title).toBe("I kveld");
    expect(names).toEqual(["26 18:00", "26 19:00", "26 21:00", "26 22:05"]);
    expect(scheduleFor).toHaveBeenCalledTimes(1);
  });

  it("leaves out what has already started", async () => {
    const { names } = await pick(clock(TODAY, "19:10"));
    expect(names).toEqual(["26 21:00", "26 22:05", "26 23:00"]);
  });

  it("turns to tomorrow evening when little is left of tonight", async () => {
    const { title, names } = await pick(clock(TODAY, "21:30"));
    expect(title).toBe("I morgen");
    expect(names).toEqual(["27 18:00", "27 19:00", "27 21:00"]);
  });

  it("stays with the rest of tonight when tomorrow is not known", async () => {
    const { title, names } = await pick(clock(TODAY, "21:30"), { [TODAY]: days[TODAY] });
    expect(title).toBe("I kveld");
    expect(names).toEqual(["26 22:05", "26 23:00"]);
  });

  it("shows nothing when there is no schedule", async () => {
    const { names } = await pick(clock(TODAY, "21:30"), {});
    expect(names).toEqual([]);
  });
});

describe("dayAfter", () => {
  it("crosses months, years and both clock changes", () => {
    expect(dayAfter("2026-12-31")).toBe("2027-01-01");
    expect(dayAfter("2027-03-27")).toBe("2027-03-28");
    expect(dayAfter("2027-03-28")).toBe("2027-03-29");
    expect(dayAfter("2027-10-31")).toBe("2027-11-01");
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
