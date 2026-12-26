"use client";
import { useEffect, useState } from "react";

/** A recent frame of the live stream, renewed by the packager every ten seconds. */
const STILL_URL = "/stream/poster.jpg";
const EVERY_MS = 10_000;
/** After this many misses in a row the picture shown is no longer "live". */
const MISSES_BEFORE_BLANK = 3;

const loadStill = async () => {
  // The query gets past the picture already in memory; the packager's own
  // cache header decides what caches on the way may reuse.
  const src = `${STILL_URL}?t=${Math.floor(Date.now() / EVERY_MS)}`;
  const image = new Image();
  image.src = src;
  // Decoded first, so that the fade is between two finished pictures.
  await image.decode();
  return src;
};

/**
 * What is on air right now, as still pictures fading into each other, in the
 * player before anyone has pressed play. About 60 kB a picture, against
 * roughly 5 MB for ten seconds of the stream itself.
 *
 * It keeps still for visitors who ask for reduced motion or reduced data
 * (they get one picture), and fetches nothing while the tab is hidden. With no
 * picture to be had, the player is the plain dark screen it was.
 */
export const LiveStills = () => {
  // The picture shown and the one it covers; keyed by URL, so that the newer
  // one mounts on top and fades in while the older stays put beneath it.
  const [stills, setStills] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    let misses = 0;
    let shown = false;
    const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
    const once =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!connection?.saveData;

    const renew = async () => {
      if (document.hidden || (once && shown)) return;
      try {
        const src = await loadStill();
        if (cancelled) return;
        misses = 0;
        shown = true;
        setStills((previous) =>
          previous.at(-1) === src ? previous : [...previous.slice(-1), src],
        );
      } catch {
        misses += 1;
        if (!cancelled && misses >= MISSES_BEFORE_BLANK) setStills([]);
      }
    };

    void renew();
    const timer = window.setInterval(() => void renew(), EVERY_MS);
    const onVisible = () => void renew();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]">
      {stills.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          className="absolute inset-0 size-full animate-still-in object-contain motion-reduce:animate-none"
          key={src}
          src={src}
        />
      ))}
    </div>
  );
};
