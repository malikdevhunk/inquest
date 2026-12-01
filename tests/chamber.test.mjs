import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

test("every element the chamber script looks up exists in the page", () => {
  const html = read("public/index.html");
  const ids = [...read("public/app.js").matchAll(/\$\("([\w-]+)"\)/g)].map((m) => m[1]);
  assert.ok(ids.length >= 10);
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
});

test("the GitHub Pages build matches the chamber source", () => {
  for (const name of ["index.html", "styles.css", "app.js", "favicon.svg"]) {
    assert.equal(read(`docs/${name}`), read(`public/${name}`), `docs/${name} is stale, run npm run build:pages`);
  }
  for (const font of ["fraunces.woff2", "hanken.woff2", "geist-mono.woff2"]) {
    assert.ok(existsSync(join(root, "docs/fonts", font)), `docs/fonts/${font} missing`);
  }
});

test("the page loads no third-party scripts or fonts", () => {
  const html = read("public/index.html");
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = m[1];
    if (/^https?:/.test(url)) assert.ok(/^https:\/\/(github\.com|saddammalik\.com|malikdevhunk\.github\.io)/.test(url), `unexpected external ${url}`);
  }
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
});
