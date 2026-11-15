"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { mount, type MountOptions, type Mounted } from "../core/render.ts";
import type { FigureheadState, FigureheadStore } from "../core/state.ts";

const REDUCED = "(prefers-reduced-motion: reduce)";

function watchMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

type Props = Pick<MountOptions, "target" | "framing" | "still"> & {
  figurehead: FigureheadStore;
  className?: string;
  style?: CSSProperties;
  /** What a screen reader says the canvas is. */
  label?: string;
};

/** Shows a figurehead. The canvas fills its box and is clear where the figure is not. */
export function Figurehead({ figurehead, target, framing, still, className, style, label = "A figure with two glowing eyes" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mounted = useRef<Mounted | null>(null);
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  // Reduced motion gets each state as a still.
  const options: MountOptions = { target, framing, still: still || reduced };
  const live = useRef(options);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      mounted.current = mount(canvas, figurehead, live.current);
    } catch (error) {
      // No WebGL, or a shader that failed. The canvas stays clear.
      console.error(error);
      return;
    }
    return () => {
      mounted.current?.destroy();
      mounted.current = null;
    };
  }, [figurehead]);

  useEffect(() => {
    live.current = options;
    mounted.current?.update(options);
  });

  return <canvas ref={canvasRef} role="img" aria-label={label} className={className} style={{ display: "block", width: "100%", height: "100%", touchAction: "none", ...style }} />;
}

/** A figurehead's state, kept up to date. */
export function useFigurehead(figurehead: FigureheadStore): FigureheadState {
  return useSyncExternalStore(
    figurehead.subscribe,
    () => figurehead.state,
    () => figurehead.state,
  );
}
