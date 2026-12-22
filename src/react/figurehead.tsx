"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import type { MountOptions } from "../engine/rendering/renderer.ts";
import type { FigureheadState, FigureheadStore } from "../engine/state/types.ts";
import { mountFigurehead, type View } from "../engine/mount.ts";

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
  const mounted = useRef<View | null>(null);
  const options: MountOptions = { target, framing, still };
  const live = useRef(options);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    mounted.current = mountFigurehead(canvas, figurehead, live.current);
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
