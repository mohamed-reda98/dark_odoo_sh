/**
 * Odoo.sh Dark
 *
 * Author: Mohamed Reda Mahfouz <mohamed.reda741@gmail.com>
 *         Python / Odoo developer
 */

"use strict";

/**
 * Structural tests for the theme:
 *   node test/theme.test.js
 *
 * The theme is CSS, so there is no logic to unit-test — but two structural
 * properties are load-bearing and silent when broken:
 *
 *   1. Every rule lives inside `html:not([data-odoo-sh-dark="off"])`. A rule that
 *      escaped the gate would keep painting after the user switched the theme off,
 *      and would do it with the wrong specificity besides.
 *   2. The manifest points at files that exist. A typo there fails by doing nothing
 *      at all, on a page you may not reload for days.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const cssPath = path.join(root, "src/theme/odoo-sh-dark.css");
const css = fs.readFileSync(cssPath, "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

let failures = 0;
function t(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) {
    console.log(`pass  ${name}`);
  } else {
    failures++;
    console.log(`FAIL  ${name}\n        got  ${JSON.stringify(got)}\n        want ${JSON.stringify(want)}`);
  }
}

/** Strip comments and strings so brace counting sees only structure. */
function structure(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"]*"/g, '""');
}

const body = structure(css);

t("braces balance", (body.match(/{/g) || []).length === (body.match(/}/g) || []).length, true);

// Walk the top level: everything must sit inside exactly one block, and that block
// must be the gate.
const topLevel = [];
let depth = 0;
let start = 0;
for (let i = 0; i < body.length; i++) {
  if (body[i] === "{") {
    if (depth === 0) topLevel.push(body.slice(start, i).trim());
    depth++;
  } else if (body[i] === "}") {
    depth--;
    if (depth === 0) start = i + 1;
  }
}

t("exactly one top-level rule", topLevel.length, 1);
t("nothing trails the gate", body.slice(start).trim(), "");

// The gate has to be checked against the *unstripped* source: `structure()` blanks
// quoted strings, which is exactly where the attribute value lives. Assert on the
// literal, and on both halves of the contract — a CSS gate spelled one way and a
// content script writing another leaves a theme that cannot be turned off.
const toggle = fs.readFileSync(path.join(root, "src/content/toggle.js"), "utf8");
const gateValue = /html:not\(\[data-odoo-sh-dark="([^"]+)"\]\)/.exec(css);
const writtenValue = /setAttribute\(ATTR, "([^"]+)"\)/.exec(toggle);

t("the gate is an attribute selector on <html>", !!gateValue, true);
t("content script names the same attribute", /const ATTR = "data-odoo-sh-dark"/.test(toggle), true);
t(
  "and writes the value the gate switches off",
  writtenValue && gateValue && writtenValue[1] === gateValue[1],
  true
);

// Every nested selector must start with `&` — a bare `.card { … }` inside a nesting
// block still works, but only in Chrome 120+, and it is easy to write by accident
// with the wrong specificity in mind.
// `;` has to be in the prefix class too: the rule that follows the gate's own
// declaration block is preceded by one, and without it that rule — whichever it
// happens to be after a refactor — is never checked.
const nested = [...body.matchAll(/(?:^|[{};])\s*([^{}@;]+)\{/g)]
  .map((m) => m[1].trim())
  .filter((sel) => sel && !sel.startsWith("html:not("));
const noAmpersand = nested.filter((sel) =>
  sel.split(",").some((part) => !part.trim().startsWith("&"))
);
t("every nested selector is anchored with &", noAmpersand, []);

// …and prove the matcher saw every rule, so a capture miss fails loudly instead of
// quietly exempting a rule from the check above.
t("every rule was reached", nested.length, (body.match(/{/g) || []).length - 1);

// --- the toolbar button is the switch ---------------------------------------
//
// With no popup, the click handler and the content script only meet through one
// storage key. If they ever disagree about its name the button goes quietly inert:
// it writes a flag nothing reads.
const worker = fs.readFileSync(path.join(root, "src/background/service-worker.js"), "utf8");
const workerKey = /const KEY = "([^"]+)"/.exec(worker);
const toggleKey = /const KEY = "([^"]+)"/.exec(toggle);

t("no popup — clicking the icon is the toggle", manifest.action.default_popup, undefined);
t("so the click is handled in the worker", /chrome\.action\.onClicked\.addListener/.test(worker), true);
t("button and page agree on the setting", workerKey && toggleKey && workerKey[1] === toggleKey[1], true);
t("the page follows storage rather than a message", /chrome\.storage\.onChanged/.test(toggle), true);

// Both icon states have to exist: setIcon rejects at runtime on a missing file, and
// the button is then stuck showing the wrong state.
const workerIcons = [...worker.matchAll(/"(\/?icons\/[^"]+)"/g)].map((m) => m[1]);
const iconRefs = new Set([
  ...Object.values(manifest.icons),
  ...Object.values(manifest.action.default_icon),
  ...workerIcons,
]);
for (const file of iconRefs) {
  t(`icon exists: ${file}`, fs.existsSync(path.join(root, file.replace(/^\//, ""))), true);
}
t("worker paints an off state too", workerIcons.some((f) => f.includes("icon-off")), true);

// The one that bites: setIcon resolves its paths against the *worker's* URL, not the
// extension root, so a path without a leading slash is fetched from src/background/
// and throws on the first click — an error the manifest's own root-relative icons give
// no hint of, because install and startup look perfectly fine.
t(
  "worker icon paths are rooted, not worker-relative",
  workerIcons.filter((f) => !f.startsWith("/")),
  []
);

// Manifest wiring — a typo here fails by doing nothing at all.
const [contentScript] = manifest.content_scripts;
for (const file of [...contentScript.css, ...contentScript.js, manifest.background.service_worker]) {
  t(`manifest file exists: ${file}`, fs.existsSync(path.join(root, file)), true);
}
t("theme is injected before first paint", contentScript.run_at, "document_start");
t("scoped to the platform, not the marketing site", contentScript.matches, [
  "https://www.odoo.sh/project*",
  "https://odoo.sh/project*",
]);
t("storage is the only permission", manifest.permissions, ["storage"]);

process.exit(failures ? 1 : 0);
