import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveStills } from "@/components/stream/LiveStills";

const TEN_SECONDS = 10_000;
let decode: ReturnType<typeof vi.fn>;
let reducedMotion: boolean;

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const pictures = (container: HTMLElement) =>
  [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000 * TEN_SECONDS });
  reducedMotion = false;
  decode = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode = decode;
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("LiveStills", () => {
  it("lays each new still over the one before it, and keeps no more than those two", async () => {
    const { container } = render(<LiveStills />);
    await pass(0);
    expect(pictures(container)).toEqual(["/stream/poster.jpg?t=1000"]);
    await pass(2 * TEN_SECONDS);
    expect(pictures(container)).toEqual(["/stream/poster.jpg?t=1001", "/stream/poster.jpg?t=1002"]);
  });

  it("shows one still and leaves it there for reduced motion", async () => {
    reducedMotion = true;
    const { container } = render(<LiveStills />);
    await pass(5 * TEN_SECONDS);
    expect(pictures(container)).toEqual(["/stream/poster.jpg?t=1000"]);
    expect(decode).toHaveBeenCalledTimes(1);
  });

  it("rides out a missed still, but not a stream that is gone", async () => {
    const { container } = render(<LiveStills />);
    await pass(0);
    decode.mockRejectedValue(new Error("404"));
    await pass(2 * TEN_SECONDS);
    expect(pictures(container)).toHaveLength(1);
    await pass(TEN_SECONDS);
    expect(pictures(container)).toHaveLength(0);
  });

  it("stops asking once it is taken away", async () => {
    const { unmount } = render(<LiveStills />);
    await pass(0);
    unmount();
    await pass(5 * TEN_SECONDS);
    expect(decode).toHaveBeenCalledTimes(1);
  });
});
