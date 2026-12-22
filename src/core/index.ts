// Everything that works without a framework.
export { mountFigurehead, type View, type ViewOptions } from "./view.ts";
export { createFigurehead, type AccentSettings, type Form, type Preset, type FigureheadOptions, type FigureheadState, type FigureheadStore } from "./state.ts";
export { expressTool, type ExpressTool } from "./express.ts";
export { ACCENT_NAMES, type AccentName } from "./accents.ts";
export { ACTIVITY_NAMES, type Activity } from "./activities.ts";
export { FEELING_NAMES, type FeelingName } from "./feelings.ts";
export { FIGURE_NAMES, type FigureName } from "./parts/figure.ts";
export { HEAD_NAMES, type HeadName } from "./parts/heads.ts";
export { BODY_NAMES, type BodyName } from "./parts/bodies.ts";
export type { Colours } from "./colours.ts";
export type { Pad, Vec } from "./types.ts";
