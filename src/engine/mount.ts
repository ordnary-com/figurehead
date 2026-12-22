// What every framework's component does with a canvas. No framework here.
import { mount, type Mounted, type MountOptions } from "./rendering/renderer.ts";
import type { FigureheadStore } from "./state/types.ts";

export type ViewOptions = Pick<MountOptions, "framing" | "still"> & {
  /** An element to look at, a ref to one, or a fixed turn (−1 to 1, positive right and up). Overrides the pointer. */
  target?: MountOptions["target"] | Element;
};

export type View = {
  /** Replaces the options. */
  update: (options: ViewOptions) => void;
  /** Stops drawing and lets go of the pointer. */
  destroy: () => void;
};

/**
 * Draws a figurehead on a canvas until `destroy` is called. Reduced motion gets each state as a still.
 * Without WebGL the canvas stays clear and the reason goes to the console.
 */
export function mountFigurehead(canvas: HTMLCanvasElement, figurehead: FigureheadStore, options: ViewOptions = {}): View {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  let live = options;
  const settled = (): MountOptions => ({
    target: live.target instanceof Element ? { current: live.target } : live.target,
    framing: live.framing,
    still: live.still || media.matches,
  });
  let mounted: Mounted;
  try {
    mounted = mount(canvas, figurehead, settled());
  } catch (error) {
    // No WebGL, or a shader that failed.
    console.error(error);
    return { update() {}, destroy() {} };
  }
  const onMotion = () => mounted.update(settled());
  media.addEventListener("change", onMotion);
  return {
    update(next) {
      live = next;
      mounted.update(settled());
    },
    destroy() {
      media.removeEventListener("change", onMotion);
      mounted.destroy();
    },
  };
}
