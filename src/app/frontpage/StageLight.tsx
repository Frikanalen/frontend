"use client";
import { useLayoutEffect, useRef } from "react";
import { useNow } from "@/app/frontpage/useNow";
import { stageLightAt } from "@/lib/stageLight";

/**
 * Lights the channel bar and the stage as one surface, in the colour the
 * on-air graphics have right now. It only hands the light to globals.css
 * ([data-stage-light]); while it is missing - before it has streamed in, or on
 * every other page - the stage is the plain charcoal.
 */
export const StageLight = () => {
  const ref = useRef<HTMLStyleElement>(null);
  const { stops, x, y } = stageLightAt(useNow(60_000));

  // On navigation Next keeps the page it leaves in the document, hidden, and
  // globals.css would go on finding the light there. Effects are undone when a
  // page is hidden and run again when it is shown.
  useLayoutEffect(() => {
    const element = ref.current;
    element?.setAttribute("data-stage-light", "");
    return () => element?.removeAttribute("data-stage-light");
  }, []);

  return (
    <style ref={ref} data-stage-light="" suppressHydrationWarning>
      {`:root{--light-glow:${stops[0]};--light-mid:${stops[1]};--light-edge:${stops[2]};--light-x:${x.toFixed(1)};--light-y:${y.toFixed(1)}}`}
    </style>
  );
};
