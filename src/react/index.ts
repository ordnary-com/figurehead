// Everything an installing app can import.
export { Figurehead, useFigurehead } from "./figurehead.tsx";
export { createFigurehead } from "../engine/state/store.ts";
export { type AccentSettings, type Form, type Preset, type FigureheadOptions, type FigureheadState, type FigureheadStore } from "../engine/state/types.ts";
export { expressTool, type ExpressTool } from "../engine/agent/express-tool.ts";
export { ACCENT_NAMES, type AccentName } from "../engine/motion/accent-library.ts";
export { ACTIVITY_NAMES, type Activity } from "../engine/state/activities.ts";
export { FEELING_NAMES, type FeelingName } from "../engine/feelings/presets.ts";
export { FIGURE_NAMES, type FigureName } from "../engine/character/figures.ts";
export { HEAD_NAMES, type HeadName } from "../engine/character/heads.ts";
export { BODY_NAMES, type BodyName } from "../engine/character/bodies.ts";
export type { Colours } from "../engine/feelings/palette.ts";
export type { Pad, Vec } from "../engine/types.ts";
