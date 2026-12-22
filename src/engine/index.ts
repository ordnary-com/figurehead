// The engine: everything that works without a framework. Nothing in this folder imports one.
// Only mount.ts and rendering/ need a browser.
export { mountFigurehead, type View, type ViewOptions } from "./mount.ts";
export { createFigurehead } from "./state/store.ts";
export { type AccentSettings, type Form, type Preset, type FigureheadOptions, type FigureheadState, type FigureheadStore } from "./state/types.ts";
export { expressTool, type ExpressTool } from "./agent/express-tool.ts";
export { ACCENT_NAMES, type AccentName } from "./motion/accent-library.ts";
export { ACTIVITY_NAMES, type Activity } from "./state/activities.ts";
export { FEELING_NAMES, type FeelingName } from "./feelings/presets.ts";
export { FIGURE_NAMES, type FigureName } from "./character/figures.ts";
export { HEAD_NAMES, type HeadName } from "./character/heads.ts";
export { BODY_NAMES, type BodyName } from "./character/bodies.ts";
export type { Colours } from "./feelings/palette.ts";
export type { Pad, Vec } from "./types.ts";
