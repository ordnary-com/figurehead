// Runs the figurehead's calls and the render loop in Node, with a stand-in for WebGL that records what the shader is told.
// Checks accent(), voice(), feel()'s `over`, the tool's gesture, the resting mood left out, and what each does on the canvas.
// Usage: node scripts/calls-test.mjs
const dir = new URL("../src/engine/", import.meta.url);
const { createFigurehead, madeOf } = await import(new URL("state/store.ts", dir));
const { mount } = await import(new URL("rendering/renderer.ts", dir));
const { expressTool } = await import(new URL("agent/express-tool.ts", dir));
const { ACCENT_NAMES, ACCENTS, ACCENT } = await import(new URL("motion/accent-library.ts", dir));
const { PAD_POINTS } = await import(new URL("feelings/affect-space.ts", dir));
const { EASED } = await import(new URL("feelings/easing.ts", dir));
const { FEELING_NAMES } = await import(new URL("feelings/presets.ts", dir));
const { HEAD_NAMES } = await import(new URL("character/heads.ts", dir));
const { FIGURES, PAIRS } = await import(new URL("character/figures.ts", dir));

let failed = 0;
const check = (what, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${detail === "" ? "" : `: ${detail}`}`);
};
const thrown = (run) => {
  try {
    run();
    return null;
  } catch (error) {
    return error.message;
  }
};
const fixed = (value, places = 3) => Number(value.toFixed(places));

// What the render loop needs of a page. The loop asks for its next frame, and the test keeps that call and makes it on a clock of its own.
globalThis.window = { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
globalThis.document = { documentElement: { addEventListener() {}, removeEventListener() {} } };
let nextFrame = null;
globalThis.requestAnimationFrame = (callback) => {
  nextFrame = callback;
  return 1;
};
globalThis.cancelAnimationFrame = () => {
  nextFrame = null;
};
/** Who watches whether each canvas is on screen. */
const watching = new Map();
globalThis.IntersectionObserver = class {
  constructor(told) {
    this.told = told;
  }
  observe(canvas) {
    this.canvas = canvas;
    watching.set(canvas, this.told);
  }
  disconnect() {
    watching.delete(this.canvas);
  }
};
/** A source of chances that repeats. */
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** A canvas whose WebGL takes every call and keeps the last value of every uniform, and how many frames were drawn. */
function fakeCanvas() {
  const uniforms = {};
  const seen = { uniforms, draws: 0, programs: 0, lost: false, deleted: [] };
  const set = (name, ...values) => {
    uniforms[name] = values.flat().map(Number);
  };
  const gl = new Proxy(
    {
      getShaderParameter: () => true,
      getProgramParameter: () => true,
      createShader: () => ({}),
      createProgram: () => {
        seen.programs++;
        return {};
      },
      isContextLost: () => seen.lost,
      deleteProgram: () => seen.deleted.push("deleteProgram"),
      deleteBuffer: () => seen.deleted.push("deleteBuffer"),
      deleteTexture: () => seen.deleted.push("deleteTexture"),
      createBuffer: () => ({}),
      createTexture: () => ({}),
      getAttribLocation: () => 0,
      getUniformLocation: (_program, name) => name,
      uniform1f: set,
      uniform2f: set,
      uniform3f: set,
      uniform4f: set,
      uniform1i: set,
      uniform2fv: (name, values) => set(name, [...values]),
      uniform3fv: (name, values) => set(name, [...values]),
      uniform4fv: (name, values) => set(name, [...values]),
      drawArrays: () => {
        seen.draws++;
      },
    },
    { get: (target, key) => target[key] ?? (typeof key === "string" && /^[A-Z_0-9]+$/.test(key) ? 0 : () => {}) },
  );
  const listeners = {};
  const events = {
    listeners,
    addEventListener: (type, listener) => {
      listeners[type] = listener;
    },
    removeEventListener: (type) => {
      delete listeners[type];
    },
  };
  return { canvas: { ...events, getContext: () => gl, clientWidth: 800, clientHeight: 880, width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0 }) }, seen };
}

// The resting mood left out, and the eleven feelings.
{
  const figurehead = createFigurehead({ figure: "visitor" });
  check("createFigurehead with no restingMood rests in neutral", JSON.stringify(figurehead.state.restingMood) === JSON.stringify(PAD_POINTS.neutral));
  check("eleven feelings, each with a point", FEELING_NAMES.length === 11 && FEELING_NAMES.every((name) => PAD_POINTS[name]), FEELING_NAMES.join(", "));
  const { sharesAt } = await import(new URL("feelings/affect-space.ts", dir));
  const quiet = sharesAt({ pleasure: 0.6, arousal: -0.6, dominance: 0.2 });
  const corner = sharesAt({ pleasure: 1, arousal: -1, dominance: 1 });
  check("numbers that are pleasant and quiet land on calm, and so does calm's old corner", quiet.calm > 0.6 && corner.calm > 0.8 && sharesAt(PAD_POINTS.warm).warm === 1, `${Math.round(quiet.calm * 100)}% and ${Math.round(corner.calm * 100)}%`);
  check("eighteen heads without Tall, seven named figures, and every pair may be shown", HEAD_NAMES.length === 18 && !HEAD_NAMES.includes("tall") && Object.keys(FIGURES).length === 7 && PAIRS.length === 234, `${HEAD_NAMES.join(", ")} | ${Object.keys(FIGURES).join(", ")}`);
  check("the old name of a head is refused", thrown(() => createFigurehead({ head: "tall", body: "slight" }))?.includes('no head named "tall"') ?? false);
}

// accent(): what is asked for, and when nothing is.
const IDLE_ACCENTS_WANTED = "soft-nod,shake,tilt,look-away,glance,look-around,look-up,look-down,double-take,double-nod,bow,wiggle,hop,sigh,doze";
{
  const figurehead = createFigurehead({ figure: "visitor" });
  const live = madeOf(figurehead).live;
  const asks = [];
  live.asked.add((ask) => asks.push(ask));
  let calls = 0;
  figurehead.subscribe(() => calls++);
  figurehead.accent("hard-nod");
  figurehead.accent();
  check("a word beat or accent() without a name does nothing while idle and throws no error", asks.length === 0 && calls === 0 && figurehead.state.activity === "idle");
  for (const name of ACCENT_NAMES) figurehead.accent(name);
  check("idle accepts the gestures that stand on their own", asks.map((ask) => ask.which).join(",") === IDLE_ACCENTS_WANTED && calls === 0, asks.map((ask) => ask.which).join(", "));
  asks.length = 0;
  for (const activity of ["think", "work"]) {
    figurehead[activity]();
    figurehead.accent("shake");
  }
  check("accent() while thinking or working does nothing", asks.length === 0);
  check("an unknown kind throws in any activity", (thrown(() => figurehead.accent("wink")) ?? "").includes('no accent named "wink"'), thrown(() => figurehead.accent("wink")));
  figurehead.listen();
  calls = 0;
  figurehead.accent();
  for (const name of ACCENT_NAMES) figurehead.accent(name);
  check("listening accepts exactly five named gestures and ignores accent() without a name", asks.map((ask) => ask.which).sort().join(",") === "double-nod,glance,shake,soft-nod,tilt");
  check("listening gestures leave the activity and voice alone", figurehead.state.activity === "listening" && live.voice === null && calls === 0);
  check("listening validates settings before dropping a word beat", thrown(() => figurehead.accent("hard-nod", { speed: 0 }))?.includes("speed is 0"));
  asks.length = 0;
  figurehead.speak();
  calls = 0;
  figurehead.accent("hard-nod");
  figurehead.accent();
  figurehead.accent("glance", { side: "left", size: 2, speed: 0.5 });
  figurehead.accent("glance", { side: "right", size: 50 });
  check("accent() while speaking asks for the kind, or for any", asks.length === 4 && asks[0].which === "hard-nod" && asks[1].which === "any" && Object.keys(asks[0].options).length === 0);
  check("side is left or right from the viewer, and size and speed are passed on", asks[2].options.side === -1 && asks[3].options.side === 1 && asks[2].options.size === 2 && asks[2].options.speed === 0.5, JSON.stringify(asks[2].options));
  check("a size above 3 is 3", asks[3].options.size === 3);
  figurehead.accent("hard-nod", { lead: 0.3 });
  figurehead.accent("hard-nod", { lead: 9 });
  check("lead is passed on in seconds, 2 at most, and is left off an accent that gives none", asks[4].lead === 0.3 && asks[5].lead === 2 && asks[0].lead === undefined, `${asks[4].lead}, ${asks[5].lead}`);
  let threw = "";
  try {
    figurehead.accent("hard-nod", { lead: -1 });
  } catch (error) {
    threw = String(error.message);
  }
  check("a lead below 0 throws and names the setting", threw.includes("lead is -1"), threw);
  check("accent() changes no state and calls no listener", calls === 0);
  const bad = [
    ["a kind with capitals", () => figurehead.accent("Hard nod"), "no accent named"],
    ["settings that are not an object", () => figurehead.accent("tilt", 2), "the settings must be an object"],
    ["an unknown setting", () => figurehead.accent("tilt", { strength: 2 }), 'no setting named "strength"'],
    ["a size below 0", () => figurehead.accent("tilt", { size: -1 }), "size is -1"],
    ["a speed of 0", () => figurehead.accent("tilt", { speed: 0 }), "speed is 0"],
    ["a side that is a number", () => figurehead.accent("tilt", { side: 1 }), "side is 1"],
  ];
  for (const [name, run, expected] of bad) check(`accent() throws for ${name}`, (thrown(run) ?? "").includes(expected), thrown(run) ?? "nothing was thrown");
  check("a refused call asks for nothing", asks.length === 6);
  asks.length = 0;
  for (const name of ACCENT_NAMES) figurehead.accent(name);
  check("speaking still accepts every accent", asks.map((ask) => ask.which).join(",") === ACCENT_NAMES.join(","));
  check("twenty-five kinds, in lowercase with hyphens", ACCENT_NAMES.length === 25 && ACCENT_NAMES.every((name) => /^[a-z]+(-[a-z]+)*$/.test(name) && ACCENTS[name]), ACCENT_NAMES.join(", "));
}

// voice(): beside the state.
{
  const figurehead = createFigurehead({ figure: "visitor" });
  const live = madeOf(figurehead).live;
  let calls = 0;
  figurehead.subscribe(() => calls++);
  const before = figurehead.state;
  figurehead.voice(0.4);
  const set = live.voice;
  figurehead.voice(2);
  const high = live.voice;
  figurehead.voice(-3);
  const low = live.voice;
  check("voice() keeps the loudness beside the state: no new state and no listener called", set === 0.4 && figurehead.state === before && calls === 0);
  check("voice() keeps a level between 0 and 1", high === 1 && low === 0, `2 gives ${high}, -3 gives ${low}`);
  figurehead.voice(null);
  check("voice(null) hands the voice back to the figure", live.voice === null);
  for (const [name, level] of [["a string", "loud"], ["NaN", NaN], ["nothing", undefined]]) check(`voice() throws for ${name}`, (thrown(() => figurehead.voice(level)) ?? "").includes("It takes a number from 0 to 1, or null"));
  figurehead.speak();
  figurehead.voice(0.7);
  figurehead.listen();
  check("a change of activity hands the voice back to the figure", live.voice === null);
}

// feel(): how long the change takes.
{
  const figurehead = createFigurehead({ figure: "visitor" });
  const live = madeOf(figurehead).live;
  check("a change of feeling takes 0.7 seconds unless the call says", live.over === 0.7 && EASED.over === 0.7);
  figurehead.feel("angry", { over: 1.2 });
  const asked = live.over;
  figurehead.feel("calm", { over: 9 });
  const long = live.over;
  figurehead.feel("calm", { over: 0.01 });
  const short = live.over;
  figurehead.feel("warm");
  check("feel() with over sets the seconds, kept between 0.2 and 2, and the next call without it is 0.7 again", asked === 1.2 && long === 2 && short === 0.2 && live.over === 0.7, `1.2 gives ${asked}, 9 gives ${long}, 0.01 gives ${short}`);
  figurehead.feel("angry", { over: 1.5 });
  figurehead.think();
  figurehead.setSpikiness(0.6);
  figurehead.setRestingMood("calm");
  figurehead.load({ activity: "listening" });
  check("other updates preserve the duration of the active feeling", live.over === 1.5);
  figurehead.feel(null, { over: 0.3 });
  figurehead.idle();
  check("returning to the resting mood keeps its own duration", live.over === 0.3);
  figurehead.setRestingMood("warm");
  check("a new resting mood shown immediately uses the default duration", live.over === EASED.over);
  check("feel() throws for an over that is not a number", (thrown(() => figurehead.feel("angry", { over: "slow" })) ?? "").includes('over is "slow"'));
  check("settleMotion takes a boolean", thrown(() => figurehead.feel("angry", { settleMotion: 1 }))?.includes("settleMotion"));
  figurehead.feel("delighted", { settleMotion: true });
  const settles = live.settleAt;
  figurehead.listen();
  figurehead.setRestingMood("calm");
  check("the settling clock belongs to this call and stays out of JSON", typeof settles === "number" && live.settleAt === settles && !JSON.stringify(figurehead.state).includes("settle"));
  figurehead.feel("delighted");
  check("the next call defaults to full motion even at the same point", live.settleAt === null);
  figurehead.feel("unsure", { settleMotion: true });
  figurehead.load({ feeling: "delighted" });
  check("loading a feeling resets settling", live.settleAt === null);
}

// The tool: three numbers for the feeling, and a gesture beside it.
{
  const figurehead = createFigurehead({ figure: "visitor" });
  const asks = [];
  madeOf(figurehead).live.asked.add((ask) => asks.push(ask));
  const tool = expressTool(figurehead);
  const warm = { pleasure: 0.5, arousal: 0, dominance: 0.25 };
  check("the tool's schema needs pleasure, arousal and dominance and takes no named feeling", tool.schema.required.join(",") === "pleasure,arousal,dominance" && !("feeling" in tool.schema.properties) && tool.schema.properties.gesture.enum.length === 25);
  check("the tool's description gives each of the eleven feelings with its point", FEELING_NAMES.every((name) => tool.description.includes(`${name} (`)) && tool.description.includes("delighted (very pleased) at 1, 1, 1"));
  const idle = tool.run({ ...warm, gesture: "hard-nod" });
  check("the three numbers are shown as given, and the line back names the nearest feeling", figurehead.state.feeling.pleasure === 0.5 && figurehead.state.feeling.arousal === 0 && figurehead.state.feeling.dominance === 0.25 && idle.includes("Showing pleasure 0.5, arousal 0, dominance 0.25, nearest to warm."), idle);
  check("a word beat while idle leaves the feeling shown and names the available gestures", asks.length === 0 && idle.includes("While idle, choose from") && idle.includes("look-around"), idle);
  figurehead.listen();
  const choices = "While listening, choose from soft-nod, tilt, shake, glance, double-nod.";
  check("the tool lists the listening gestures", tool.schema.properties.gesture.description.includes(choices));
  const skipped = tool.run({ ...warm, gesture: "hard-nod" });
  check("a word beat while listening leaves the feeling shown and names the available gestures", asks.length === 0 && skipped.includes("nearest to warm") && skipped.includes(choices), skipped);
  const unknown = tool.run({ ...warm, gesture: "wave" });
  check("a wrong gesture while listening lists only listening choices", unknown.includes("soft-nod, tilt, shake, glance") && !unknown.includes("hard-nod"), unknown);
  figurehead.form("ball");
  const ball = tool.run({ ...warm, gesture: "glance" });
  check("the tool skips a gesture on the ball", asks.length === 0 && ball.includes("No gesture was made."), ball);
  figurehead.form("figure");
  const nodded = tool.run({ ...warm, gesture: "Soft nod" });
  check("a listening gesture reaches the figure", asks.length === 1 && asks[0].which === "soft-nod" && nodded.includes("Made the gesture soft-nod."), nodded);
  asks.length = 0;
  figurehead.speak();
  const made = tool.run({ pleasure: 0.8, arousal: 0.7, dominance: -0.6, gesture: "Look away" });
  check("a gesture while speaking is made, written in any case with spaces or hyphens", asks.length === 1 && asks[0].which === "look-away" && made.includes("nearest to curious") && made.includes("Made the gesture look-away."), made);
  const wrong = tool.run(JSON.stringify({ pleasure: -1, arousal: 1, dominance: 1, gesture: "wave" }));
  check("a wrong gesture leaves the feeling shown and names the gestures", asks.length === 1 && wrong.includes("nearest to angry") && wrong.includes('"gesture" must be one of'), wrong.slice(0, 80));
  const between = tool.run({ pleasure: 0.2, arousal: -0.4, dominance: 0.1, hold: 3 });
  check("a point between the named feelings is kept as it is and held", figurehead.state.feeling.pleasure === 0.2 && figurehead.state.feeling.arousal === -0.4 && figurehead.state.feeling.until !== null && between.includes("for 3 seconds") && asks.length === 1, between);
  const past = tool.run({ pleasure: 4, arousal: "-2", dominance: "0.5" });
  check("a number past either end is brought back to it, and a number sent as text is read", figurehead.state.feeling.pleasure === 1 && figurehead.state.feeling.arousal === -1 && figurehead.state.feeling.dominance === 0.5, past);
  const before = figurehead.state;
  const missing = tool.run({ pleasure: 0.5, arousal: 0 });
  const named = tool.run({ feeling: "warm" });
  const junk = tool.run("warm");
  check("a call with a number missing, with a name alone or with plain text shows nothing and says what is needed", figurehead.state === before && [missing, named, junk].every((line) => line.startsWith("No feeling was shown.") && line.includes('"pleasure", "arousal" and "dominance"')), missing);
}

/**
 * Runs the render loop for `seconds` at 60 frames a second, with the calls in `script` made at their moments.
 * The chances the figure takes are drawn from `seed`. Returns what the shader was told on every frame.
 */
function played(script, seconds, seed = 7) {
  const chance = Math.random;
  const now = Date.now;
  let time = 0;
  Date.now = () => time;
  Math.random = seeded(seed);
  const figurehead = createFigurehead({ figure: "sentinel" });
  const { canvas, seen } = fakeCanvas();
  const mounted = mount(canvas, figurehead);
  const frames = [];
  const due = [...script].sort((a, b) => a.at - b.at);
  let ran = 0;
  // The loop's first frame takes no time. Each one after it takes a sixtieth of a second.
  for (let i = 0; i <= Math.round(seconds * 60); i++) {
    time = (1000 * i) / 60;
    while (ran < due.length && due[ran].at <= (i - 1) / 60 + 1e-9) due[ran++].run(figurehead);
    nextFrame(1000 + (1000 * i) / 60);
    if (i > 0) frames.push(JSON.stringify(seen.uniforms));
  }
  mounted.destroy();
  Date.now = now;
  Math.random = chance;
  return { frames, seen, figurehead };
}

// A ref can be empty on mount. Its element may move without a React render.
{
  const { canvas, seen } = fakeCanvas();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 100, width: 400, height: 440 });
  const ref = { current: null };
  let left = 520;
  const button = { isConnected: true, getBoundingClientRect: () => ({ left, top: 140, width: 40, height: 40 }) };
  const figurehead = createFigurehead({ figure: "visitor", followPointer: false });
  const view = mount(canvas, figurehead, { target: ref });
  let index = 0;
  function draw(count = 1) {
    for (let i = 0; i < count; i++) nextFrame(1000 + 1000 * index++ / 60);
    return { ...seen.uniforms };
  }
  const front = draw();
  ref.current = button;
  const first = draw(4);
  const right = draw(80);
  check("a ref leads with the eyes, followed by the head and shoulders", front.uTurn[0] === 0
    && first.uGaze[0] > right.uGaze[0] && first.uTurn[0] > 0 && first.uTurn[0] < right.uTurn[0] * 0.5
    && first.uTurn[0] / right.uTurn[0] > first.uSway[0] / right.uSway[0]);
  left = -120;
  const leftward = draw(80);
  check("a moving element stays in view with pointer following disabled", right.uTurn[0] > 0 && leftward.uTurn[0] < 0 && leftward.uTurn[1] > 0);
  button.isConnected = false;
  const away = draw(150);
  check("a disconnected element releases the turn", Math.abs(away.uTurn[0]) < 0.001);
  button.isConnected = true;
  view.update({ target: ref, still: true });
  const still = draw();
  view.update({ target: { x: -1, y: 0 } });
  const fixed = draw();
  check("a still aims immediately and agrees with an exact turn", still.uTurn[0] === fixed.uTurn[0] && fixed.uTurn[0] < 0);
  view.update({ target: { x: 0.5, y: 1 } });
  const half = draw();
  check("exact targets go right and up with positive values", half.uTurn[0] === -fixed.uTurn[0] / 2 && half.uTurn[1] > 0);
  button.checkVisibility = () => false;
  view.update({ target: ref, still: true });
  check("a hidden target gives up control", draw().uTurn[0] === 0);
  ref.current = null;
  check("a detached ref leaves the figure facing forward", draw().uTurn[0] === 0);
  view.destroy();
}

// Out of sight nothing is drawn, a lost context comes back, and a removed view hands everything back.
{
  const { canvas, seen } = fakeCanvas();
  const figurehead = createFigurehead({ figure: "visitor" });
  const view = mount(canvas, figurehead);
  let index = 0;
  const drawn = () => {
    const before = seen.draws;
    nextFrame(1000 + (1000 * index++) / 60);
    return seen.draws - before;
  };
  check("a figure draws before the browser has said whether it is on screen", drawn() === 1);
  watching.get(canvas)([{ isIntersecting: false }]);
  figurehead.speak();
  figurehead.accent("hard-nod");
  check("a figure out of sight is not drawn", drawn() === 0);
  watching.get(canvas)([{ isIntersecting: true }]);
  check("a figure back on screen is drawn again", drawn() === 1);
  let kept = false;
  seen.lost = true;
  canvas.listeners.webglcontextlost({ preventDefault: () => (kept = true) });
  check("a lost context is asked back and not drawn on", kept && drawn() === 0);
  seen.lost = false;
  const programs = seen.programs;
  canvas.listeners.webglcontextrestored();
  check("a restored context gets a new shader and draws", seen.programs === programs + 1 && drawn() === 1);
  view.destroy();
  check("a removed view deletes its shader, buffer and texture and stops listening", ["deleteProgram", "deleteBuffer", "deleteTexture"].every((call) => seen.deleted.includes(call)) && !watching.has(canvas) && Object.keys(canvas.listeners).length === 0);
}

// Switching framing updates a view in place, even at inline sizes.
{
  const { canvas, seen } = fakeCanvas();
  canvas.clientWidth = canvas.clientHeight = 32;
  const figurehead = createFigurehead({ figure: "visitor", restingMood: "curious" });
  const view = mount(canvas, figurehead, { still: true });
  nextFrame(1000);
  const bust = { ...seen.uniforms };
  view.update({ still: true, framing: "face" });
  nextFrame(1016);
  const face = { ...seen.uniforms };
  check("the default bust and the face crop differ at 32 px", bust.uFace[0] === 0 && face.uFace[0] === 1 && face.uUnit[0] > 2 * bust.uUnit[0]);
  check("framing preserves the expression and texture", ["uLids", "uEyeForm", "uFur", "uRamp"].every(key => face[key].every((n, i) => n === bust[key][i])));
  view.update({ still: true, framing: "bust" });
  nextFrame(1032);
  check("explicit bust restores the default framing", seen.uniforms.uUnit[0] === bust.uUnit[0] && seen.uniforms.uLift[0] === bust.uLift[0]);
  view.destroy();
}

// Measure repeated movement well after the entrance. Keep the shader's feeling channels intact.
{
  for (const [name, channel, axis] of [["delighted", "uReach", 1], ["angry", "uReach", 0], ["unsure", "uGaze", 0]]) {
    const run = (options, point = name) => played([
      { at: 0, run: (figurehead) => figurehead.feel(point, { over: 0.45, ...options }) },
      { at: 1, run: (figurehead) => figurehead.listen() },
    ], 5).frames.map(frame => JSON.parse(frame));
    const full = run({});
    const quiet = run({ settleMotion: true }, PAD_POINTS[name]);
    const spread = (frames) => {
      const values = frames.slice(-60).map(frame => frame[channel][axis]);
      return Math.max(...values) - Math.min(...values);
    };
    const ratio = spread(quiet) / spread(full);
    check(`${name} starts at full strength then settles`, quiet.slice(0, 27).every((frame, i) => frame[channel][axis] === full[i][channel][axis]) && ratio > 0 && ratio < 0.12, fixed(ratio));
    check(`${name} keeps its expression, colours and spikes`, ["uEyeForm", "uLids", "uRamp", "uFur", "uSpike"].every(key =>
      quiet.every((frame, i) => frame[key].every((n, j) => n === full[i][key][j]))));
  }
}

// The narrowest body. Patches of colour smaller than Column's left black gaps on it.
{
  const patch = (body) => {
    const { canvas, seen } = fakeCanvas();
    const mounted = mount(canvas, createFigurehead({ head: "cube", body }));
    nextFrame(0);
    mounted.destroy();
    return (seen.uniforms.uPatch ?? seen.uniforms["uPatch[0]"])[2];
  };
  check("a narrow body's patches of colour stay large enough to meet", patch("peg") > 0.035, fixed(patch("peg"), 4));
}

// The loop on a canvas.
{
  const script = [
    { at: 0.2, run: (figurehead) => figurehead.speak() },
    { at: 0.5, run: (figurehead) => figurehead.accent("hard-nod") },
    { at: 0.9, run: (figurehead) => figurehead.accent() },
    { at: 1.2, run: (figurehead) => figurehead.feel("angry", { over: 0.4 }) },
    { at: 1.5, run: (figurehead) => figurehead.accent("reverse") },
    { at: 1.8, run: (figurehead) => figurehead.accent() },
    { at: 2.4, run: (figurehead) => figurehead.voice(0.8) },
    { at: 2.6, run: (figurehead) => figurehead.voice(0) },
    { at: 3, run: (figurehead) => figurehead.form("ball") },
    { at: 5.5, run: (figurehead) => figurehead.form("figure") },
    { at: 7.5, run: (figurehead) => figurehead.accent("take") },
    { at: 8, run: (figurehead) => figurehead.character({ figure: "flame" }) },
    { at: 9, run: (figurehead) => figurehead.idle() },
  ];
  const one = played(script, 12);
  const bad = one.frames.findIndex((frame) => /null|NaN/.test(frame));
  check("every number the shader is told is a number, on every frame of twelve seconds of calls", bad < 0 && one.frames.length === 720 && one.seen.draws === 721, bad < 0 ? `${Object.keys(one.seen.uniforms).length} uniforms a frame` : `frame ${bad}`);
  const figurehead = createFigurehead({ figure: "sentinel" });
  const live = madeOf(figurehead).live;
  const first = mount(fakeCanvas().canvas, figurehead);
  const second = mount(fakeCanvas().canvas, figurehead);
  const told = live.asked.size;
  first.destroy();
  second.destroy();
  check("every canvas that shows a figurehead is told of its accents, and is told no more once it is destroyed", told === 2 && live.asked.size === 0);
}

// An accent through the public call: the head's stroke starts as the call is made, with no move the other way first.
{
  /** The head's tip forward on each frame, in radians, from the moment `kind` is asked for. */
  const tips = (kind, settings) => {
    const still = played([{ at: 0, run: (figurehead) => figurehead.speak() }], 3.5);
    const fired = played([{ at: 0, run: (figurehead) => figurehead.speak() }, { at: 2, run: (figurehead) => figurehead.accent(kind, settings) }], 3.5);
    // The voice moves the head too, and both runs draw the same chances. What the accent adds is the difference between the two.
    return fired.frames.slice(120).map((frame, index) => -(JSON.parse(frame).uTurn[1] - JSON.parse(still.frames[120 + index]).uTurn[1]));
  };
  const nod = tips("hard-nod");
  const lagged = ACCENTS["hard-nod"].lag.head / ACCENT.fps;
  const first = nod.findIndex((value) => Math.abs(value) > 1e-4);
  const low = Math.max(...nod);
  check("a hard nod asked for on a word tips the head forward at once: no lift first", Math.min(...nod.slice(0, 12)) > -1e-4 && low > 0.03, `the head first moves ${Math.round((1000 * (first + 1)) / 60)} ms after the call and tips ${fixed((low * 180) / Math.PI, 1)} degrees`);
  check("the head's stroke starts within a frame of the head's own wait after the call", (first + 1) / 60 <= lagged + 2 / 60, `${Math.round((1000 * (first + 1)) / 60)} ms, and the head waits ${Math.round(1000 * lagged)} ms`);
  const big = Math.max(...tips("hard-nod", { size: 2 }));
  check("size 2 tips it about twice as far", big / low > 1.6 && big / low < 2.4, fixed(big / low, 2));
  const none = tips("hard-nod", { size: 0 });
  check("size 0 moves nothing", none.every((value) => Math.abs(value) < 1e-9));

  // While idle the same call moves nothing on the canvas.
  const quiet = played([{ at: 2, run: (figurehead) => figurehead.accent("hard-nod") }], 3.5);
  const rest = played([], 3.5);
  check("an accent asked for while idle draws the same frames as none", quiet.frames.every((frame, index) => frame === rest.frames[index]));

  const listen = { at: 0, run: (figurehead) => figurehead.listen() };
  const listening = played([listen], 2).frames;
  const sameFrames = (frames, other) => frames.every((frame, i) => frame === other[i]);
  const lateSpeech = (figurehead) => {
    figurehead.voice(1);
    figurehead.accent();
    figurehead.accent("hard-nod");
  };
  const ignored = played([listen, { at: 0.5, run: lateSpeech }], 2);
  check("a late voice level and speech beats do not change a listening frame", sameFrames(ignored.frames, listening));
  for (const [kind, uniform, axis] of [["soft-nod", "uTurn", 1], ["tilt", "uTurn", 2], ["shake", "uTurn", 0], ["glance", "uGaze", 0]]) {
    const gesture = { at: 0.5, run: (figurehead) => figurehead.accent(kind, { side: "right" }) };
    const frames = played([listen, gesture], 2).frames;
    const moved = frames.slice(30, 60).some((frame, i) => Math.abs(JSON.parse(frame)[uniform][axis] - JSON.parse(listening[30 + i])[uniform][axis]) > 0.001);
    check(`${kind} moves the listening figure`, moved);
  }

  const speak = { at: 0, run: (figurehead) => figurehead.speak() };
  const switchToListening = { at: 0.5, run: (figurehead) => figurehead.listen() };
  const queued = { at: 0.25, run: (figurehead) => figurehead.accent("hard-nod", { lead: 1 }) };
  const immediate = { at: 0.5, run: (figurehead) => figurehead.accent("glance") };
  const listenerNod = { at: 0.5, run: (figurehead) => figurehead.accent("soft-nod") };
  const interrupted = played([speak, queued, immediate, switchToListening, listenerNod], 2);
  const fresh = played([speak, switchToListening, listenerNod], 2);
  const noNod = played([speak, switchToListening], 2);
  check("listening drops queued and same-frame speech gestures and keeps the new nod", sameFrames(interrupted.frames, fresh.frames) && !sameFrames(fresh.frames, noNod.frames));
  const resume = { at: 0.5, run: (figurehead) => figurehead.speak() };
  check("a brief interruption between frames cancels pending speech gestures", sameFrames(played([speak, queued, immediate, switchToListening, resume], 2).frames, played([speak], 2).frames));
  const later = { at: 0.25, run: (figurehead) => figurehead.accent("glance", { lead: 1 }) };
  const delayed = played([listen, later, switchToListening], 2).frames;
  check("repeating listen() keeps a scheduled glance", sameFrames(delayed.slice(0, 60), listening) && !sameFrames(delayed, listening));
  check("speaking cancels a scheduled listening gesture", sameFrames(played([listen, later, resume], 2).frames, played([listen, resume], 2).frames));

  // The voice: a level passed in moves the spikes with it, and silence passed in keeps them down.
  const loud = played([{ at: 0, run: (figurehead) => figurehead.speak() }, { at: 1, run: (figurehead) => figurehead.voice(1) }], 2.5);
  const silent = played([{ at: 0, run: (figurehead) => figurehead.speak() }, { at: 1, run: (figurehead) => figurehead.voice(0) }], 2.5);
  const fur = (run) => JSON.parse(run.frames.at(-1)).uFur[0];
  check("a loud voice stands the fine spikes taller than a silent one", fur(loud) > 1.05 * fur(silent), `${fixed(fur(loud) / fur(silent), 3)} times`);
}

// A change of feeling on the canvas takes about the seconds asked for.
{
  const reach = (over) => {
    const run = played([{ at: 0.5, run: (figurehead) => figurehead.feel("delighted", over === undefined ? undefined : { over }) }], 4);
    const pace = run.frames.map((frame) => JSON.parse(frame).uSpike[2]);
    const from = pace[29];
    const to = pace.at(-1);
    return (pace.findIndex((value, index) => index > 30 && Math.abs(value - from) >= 0.95 * Math.abs(to - from)) - 30) / 60;
  };
  const plain = reach(undefined);
  const slow = reach(1.4);
  check("a wave setting is within a twentieth of its new value about 0.7 seconds after feel(), and about 1.4 with over: 1.4", Math.abs(plain - 0.7) < 0.08 && Math.abs(slow - 1.4) < 0.12, `${fixed(plain, 2)} s and ${fixed(slow, 2)} s`);
}

// Angry lowers the eyelids. Thinking rolls the head. Each change should take
// the same path as it did alone, including when the other one starts mid-turn.
{
  const feel = { at: 0, run: (figurehead) => figurehead.feel("angry", { over: 1.6 }) };
  const frames = (...calls) => played(calls, 2).frames.map((frame) => JSON.parse(frame));
  const angry = frames(feel);
  for (const at of [0, 0.25, 1.7]) {
    const activity = { at, run: (figurehead) => figurehead.think() };
    const thinking = frames(activity);
    const both = frames(feel, activity);
    check(`thinking at ${at}s keeps the 1.6s feeling change`, both.every((frame, i) => frame.uLids[0] === angry[i].uLids[0]));
    check(`thinking at ${at}s keeps the usual activity timing`, both.every((frame, i) => frame.uTurn[2] === thinking[i].uTurn[2]));
  }
  const startle = { at: 0, run: (figurehead) => figurehead.feel(PAD_POINTS.startled, { over: 0.3 }) };
  const listen = { at: 0, run: (figurehead) => figurehead.listen() };
  const first = played([startle, listen], 1);
  const last = played([listen, startle], 1);
  check("the order of feel() and listen() makes no difference to the frames", first.frames.every((frame, i) => frame === last.frames[i]));
  // Listening multiplies the feeling's spike height. Both can change on the same frame.
  const spikes = (...calls) => frames(...calls).map((frame) => frame.uFur[0]);
  const neutral = spikes()[0];
  const startled = spikes(startle);
  const listening = spikes(listen);
  check("listening scales the spikes as the feeling changes", spikes(startle, listen).every((fur, i) => Math.abs(fur - startled[i] * listening[i] / neutral) < 1e-9));
}

console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
