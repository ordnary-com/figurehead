import { defineComponent, h, ref, toRaw, watch, type PropType } from "vue";
import type { FigureheadStore } from "../engine/state/types.ts";
import { mountFigurehead, type View, type ViewOptions } from "../engine/mount.ts";

/** Shows a figurehead. The canvas fills its box and is clear where the figure is not. */
export const Figurehead = defineComponent({
  name: "Figurehead",
  props: {
    figurehead: { type: Object as PropType<FigureheadStore>, required: true },
    target: { type: Object as PropType<ViewOptions["target"]>, default: null },
    framing: String as PropType<"bust" | "face">,
    still: Boolean,
    /** What a screen reader says the canvas is. */
    label: { type: String, default: "A figure with two glowing eyes" },
  },
  setup(props) {
    const canvas = ref<HTMLCanvasElement | null>(null);
    let view: View | undefined;
    const options = (): ViewOptions => ({ target: toRaw(props.target), framing: props.framing, still: props.still });
    // The canvas is there once mounted, and gone again on unmount. A reactive wrapper would hide the store from the drawing.
    watch([canvas, () => toRaw(props.figurehead)] as const, ([element, figurehead], _, onCleanup) => {
      if (!element) return;
      const mounted = mountFigurehead(element, figurehead, options());
      view = mounted;
      onCleanup(() => mounted.destroy());
    }, { flush: "post" });
    watch(options, (next) => view?.update(next), { flush: "post" });
    return () => h("canvas", { ref: canvas, role: "img", "aria-label": props.label, style: { display: "block", width: "100%", height: "100%", touchAction: "none" } });
  },
});
