import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ScheduleItemList } from "./ScheduleItemView";
import { ScheduleitemRead } from "@/generated/frikanalenDjangoAPI.schemas";

// Oslo start times, read somewhere else on purpose: the labels must be Oslo
// time whatever the viewer's clock says. Pinned to Oslo this file would pass
// either way.
const ORIGINAL_TZ = process.env.TZ;

beforeAll(() => {
  process.env.TZ = "America/New_York";
});

afterAll(() => {
  process.env.TZ = ORIGINAL_TZ;
});

const program = (id: number, name: string, from: string) =>
  ({
    id,
    defaultName: "",
    starttime: `2026-08-21T${from}:00+02:00`,
    endtime: `2026-08-21T${from}:00+02:00`,
    duration: "01:00:00",
    schedulereason: 3,
    grant: null,
    isLive: false,
    liveSource: null,
    video: {
      id: id * 10,
      name,
      description: `${name} — programbeskrivelse`,
      organization: { id, name: "Norsk Presse", description: "" },
      categories: [],
      files: [],
    },
  }) as ScheduleitemRead;

const evening = program(1, "Kveldens konsert", "20:00");
const smallHours = program(2, "Nattsending", "00:30");

afterEach(cleanup);

describe("ScheduleItemList", () => {
  it("runs in a timezone that would give a different answer", () => {
    expect(new Date("2026-08-21T20:00:00+02:00").getHours()).not.toBe(20);
  });

  it("labels a program with its Oslo start time", () => {
    render(<ScheduleItemList items={[evening]} />);

    expect(screen.getByText("20:00")).toBeDefined();
    expect(screen.getByText("Kveldens konsert")).toBeDefined();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Kveldens konsert — programbeskrivelse")).toBeDefined();
  });

  it("lists the whole day in start order, small hours first", () => {
    // 00:30 Oslo is 18:30 the previous evening in New York: read locally this
    // row would say 18:30.
    render(<ScheduleItemList items={[evening, smallHours]} />);

    expect(screen.getByText("00:30")).toBeDefined();
    const names = screen.getAllByRole("link", { name: /Kveldens konsert|Nattsending/ });
    expect(names.map((a) => a.textContent)).toEqual(["Nattsending", "Kveldens konsert"]);
  });

  it("renders a named programme without a video", () => {
    render(
      <ScheduleItemList
        items={[
          {
            ...evening,
            id: 3,
            defaultName: "Direktesending",
            video: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("Direktesending")).toBeDefined();
    expect(screen.queryByText("Presentert av")).toBeNull();
  });

  it("names the maker on every row, and the holder only when it is another", () => {
    const grant = {
      id: 7,
      organization: { id: 1, name: "Norsk Presse", fkmember: true },
      starttime: "2026-08-21T20:00:00+02:00",
      endtime: "2026-08-21T21:00:00+02:00",
      station: false,
    };
    const guest = program(4, "Gjestespill", "20:30");
    const visitors = { ...guest.video!.organization, name: "Havneforeningen" };
    render(
      <ScheduleItemList
        items={[
          { ...evening, grant: 7 },
          { ...guest, grant: 7, video: { ...guest.video!, organization: visitors } },
        ]}
        grants={[grant]}
      />,
    );

    expect(screen.queryAllByRole("heading", { name: /Sendetid/ })).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Norsk Presse" })).toBeDefined();
    const guestLine = screen.getByRole("link", { name: "Havneforeningen" }).parentElement!;
    expect(guestLine.textContent).toBe("Havneforeningen, i sendetiden til Norsk Presse");
  });

  it("lists airtime without a programme only while it is to come, on the day it starts", () => {
    const airtime = (id: number, name: string, from: string, to: string) => ({
      id,
      organization: { id, name, fkmember: true },
      starttime: from,
      endtime: to,
      station: false,
    });
    render(
      <ScheduleItemList
        items={[]}
        date="2126-08-21"
        grants={[
          airtime(1, "Sjakklubben", "2126-08-21T20:00:00+02:00", "2126-08-21T21:00:00+02:00"),
          airtime(2, "Natteravnene", "2126-08-20T23:45:00+02:00", "2126-08-21T00:25:00+02:00"),
          airtime(3, "Fortidslaget", "2026-01-21T20:00:00+01:00", "2026-01-21T21:00:00+01:00"),
        ]}
      />,
    );

    expect(screen.getAllByText("Programmet er ikke klart ennå")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Sjakklubben" })).toBeDefined();
  });
});
