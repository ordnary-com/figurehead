import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from "@angular/core";
import type { FigureheadStore } from "../engine/state/types.ts";
import { mountFigurehead, type View, type ViewOptions } from "../engine/mount.ts";

/** Shows a figurehead. The canvas fills its box and is clear where the figure is not. */
@Component({
  selector: "ordnary-figurehead",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas role="img" [attr.aria-label]="label()"></canvas>`,
  styles: `
    :host { display: block; width: 100%; height: 100%; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  `,
})
export class Figurehead {
  readonly figurehead = input.required<FigureheadStore>();
  readonly target = input<ViewOptions["target"]>();
  readonly framing = input<ViewOptions["framing"]>();
  readonly still = input<boolean>();
  /** What a screen reader says the canvas is. */
  readonly label = input("A figure with two glowing eyes");

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private view: View | undefined;

  constructor() {
    // These run in the browser only, in this order.
    afterRenderEffect((onCleanup) => {
      const view = mountFigurehead(this.canvas().nativeElement, this.figurehead());
      this.view = view;
      onCleanup(() => view.destroy());
    });
    afterRenderEffect(() => {
      this.figurehead(); // a new figurehead has a new view, which needs the options too
      this.view?.update({ target: this.target(), framing: this.framing(), still: this.still() });
    });
  }
}
