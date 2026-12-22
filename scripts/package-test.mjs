// Loads the built package by its own name, as an installing app does, and renders the component on a server.
// Checks the entry point, the files the package ships and that a server render needs no window.
// Usage: npm run build && node scripts/package-test.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createSSRApp } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";

let failed = 0;
const check = (what, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${detail === "" ? "" : `: ${detail}`}`);
};

// Node resolves the package's own name through `exports` in package.json.
const figurehead = await import("@ordnary/figurehead");
const wanted = ["Figurehead", "useFigurehead", "createFigurehead", "expressTool", "FEELING_NAMES", "ACTIVITY_NAMES", "ACCENT_NAMES", "FIGURE_NAMES", "HEAD_NAMES", "BODY_NAMES"];
const missing = wanted.filter((name) => !(name in figurehead));
const extra = Object.keys(figurehead).filter((name) => !wanted.includes(name));
check("the package loads by name and exports these ten names and no others", missing.length === 0 && extra.length === 0, missing.length || extra.length ? `missing ${missing.join(", ") || "none"}, extra ${extra.join(", ") || "none"}` : wanted.join(", "));

const first = readFileSync(new URL("../dist/react/figurehead.js", import.meta.url), "utf8").split("\n")[0];
check("the component's file starts with the client directive", first === '"use client";', first);

// A server has no window and no canvas. The render gives the empty canvas and the browser draws on it.
const store = figurehead.createFigurehead({ figure: "visitor" });
store.feel("curious");
store.think();
check("the calls work with no window", store.state.activity === "thinking" && store.state.feeling !== null, store.state.activity);
const html = renderToString(createElement(figurehead.Figurehead, { figurehead: store, framing: "face", target: { current: null } }));
check("the component renders on a server", html.startsWith("<canvas") && html.includes('role="img"'), html.slice(0, 60));
check("view settings stay off the canvas attributes", !html.includes("framing=") && !html.includes("target="));

// The other entry points give the same store and names, each with its own component.
const shared = [...wanted.filter((name) => name !== "Figurehead" && name !== "useFigurehead"), "mountFigurehead"];
await import("@angular/compiler"); // An Angular app's build does this step. Node has no such build.
for (const [entry, names] of [["engine", shared], ["vue", [...shared, "Figurehead"]], ["angular", [...shared, "Figurehead"]]]) {
  const found = Object.keys(await import(`@ordnary/figurehead/${entry}`));
  check(`the ${entry} entry point exports its names and no others`, found.length === names.length && names.every((name) => found.includes(name)), found.join(", "));
}
const { Figurehead: VueFigurehead } = await import("@ordnary/figurehead/vue");
const vueHtml = await renderVue(createSSRApp(VueFigurehead, { figurehead: store, framing: "face" }));
check("the Vue component renders on a server", vueHtml.startsWith("<canvas") && vueHtml.includes('role="img"'), vueHtml.slice(0, 60));
const { Figurehead: AngularFigurehead } = await import("@ordnary/figurehead/angular");
check("the Angular component is compiled", AngularFigurehead.ɵcmp?.selectors[0][0] === "ordnary-figurehead");
const engineFiles = readFileSync(new URL("../dist/engine/index.js", import.meta.url), "utf8") + readFileSync(new URL("../dist/engine/mount.js", import.meta.url), "utf8");
check("the engine entry point needs no framework", !/from "(react|vue|@angular)/.test(engineFiles));

// What `npm pack` would put in the tarball.
const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }));
const paths = pack.files.map((file) => file.path);
const stray = paths.filter((path) => !/^dist\/(angular|engine|react|vue)\/.+\.(js|d\.ts)$/.test(path) && !["package.json", "LICENSE", "README.md"].includes(path));
check("the package holds the build, the readme and the package file", stray.length === 0, stray.length ? `also ${stray.join(", ")}` : `${paths.length} files, ${Math.round(pack.unpackedSize / 1024)} kB unpacked`);
check("the package holds the entry points and their types", ["react", "angular", "vue", "engine"].every((entry) => paths.includes(`dist/${entry}/index.js`) && paths.includes(`dist/${entry}/index.d.ts`)));
check("the package includes the licence and README", paths.includes("LICENSE") && paths.includes("README.md"));

// Badges come from the web. Every other image is a file in this repository.
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const images = [...readme.matchAll(/<img src="([^"]+)"/g)].map((match) => match[1]).filter((src) => !src.startsWith("https://"));
const gone = images.filter((src) => !existsSync(new URL(`../${src}`, import.meta.url)));
check("every README image exists", images.length > 0 && gone.length === 0, gone.join(", ") || images.length);

console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
