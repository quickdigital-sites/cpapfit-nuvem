/**
 * Build do CSS: núcleo (src/css/main.css → theme/static/css/tailwind.css) + um arquivo por página
 * (css-pages.mjs → theme/static/css/qd-<nome>.css). Mesmo CLI do Tailwind para todos (minificado).
 * Uso: node build-css.mjs [--watch]
 */
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CSS_PAGES, pageCssOut } from "./css-pages.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const bin = resolve(here, "node_modules/.bin/tailwindcss");
const watch = process.argv.includes("--watch");
const jobs = [
  ["src/css/main.css", "../theme/static/css/tailwind.css"],
  ...CSS_PAGES.map((p) => [p.src, pageCssOut(p.name)]),
];

const run = ([input, output]) =>
  new Promise((ok, fail) => {
    const args = ["-i", input, "-o", output, watch ? "--watch" : "--minify"];
    const child = spawn(bin, args, { stdio: "inherit", cwd: here });
    child.on("exit", (code) => (code === 0 ? ok() : fail(new Error(`${input}: tailwindcss saiu com ${code}`))));
  });

await Promise.all(jobs.map(run));
