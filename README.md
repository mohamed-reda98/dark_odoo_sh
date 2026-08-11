# Odoo.sh Dark

Chrome extension (MV3) that gives Odoo.sh a dark theme. Odoo.sh ships a dark navbar,
branch sidebar, tab strip, log viewer and shell — and leaves every content pane white.
This finishes the job in the palette the platform already uses.

**Status: themed, toggled from the toolbar button.**

## Install (unpacked)

1. `chrome://extensions` → enable **Developer mode**
2. **Load unpacked** → select this folder
3. Open any project on [odoo.sh](https://www.odoo.sh/project)

## The switch

Click the toolbar icon. There is no popup — the button *is* the switch. The crescent
is teal when the theme is on and grey when it is off, and the tooltip says which.

Toggling takes effect immediately in every open Odoo.sh tab, with no reload: the click
writes one flag to `chrome.storage.sync`, and each tab's content script is watching it.
That is the whole mechanism, which is why the button can never show a state the pages
disagree with — it paints itself from the stored value, not from the click. If a sync
write is ever refused, the button shows a red `!` until the next one succeeds.

Because the flag lives in `storage.sync`, the setting follows you to your other
signed-in Chrome profiles.

## What it covers

Everything under `https://www.odoo.sh/project…`: the projects list, branches (history,
backups, upgrade, tools, settings), builds, status, project settings, audit logs, the
mail viewer, dialogs and dropdowns. The Monitor tab is an embedded Grafana that is
already dark, and the Logs tab and Shell were dark to begin with.

Not covered, deliberately:

- **The marketing site** (`/`, `/pricing`, `/faq`) — a designed website with its own
  colour system that a blanket dark override would only damage. Widen `matches` in
  `manifest.json` if you disagree.
- **The Editor**, which opens on the build's own domain, not on `odoo.sh`.

## How it works

One CSS file, declared in the manifest, injected at `document_start`. No scripting API
and nothing for the theme itself to wait on — if the file is there, the page is dark on
the first frame. The service worker exists only to handle the toolbar click; the theme
does not depend on it having run.

The whole stylesheet is nested under `html:not([data-odoo-sh-dark="off"])`. That single
gate does two jobs:

- **It is the off switch.** `src/content/toggle.js` reads one setting and, when the
  theme is off, sets `data-odoo-sh-dark="off"` on `<html>` — the sheet stops matching
  and the page reverts.
- **It wins specificity.** Chrome inserts content-script CSS *before* the page's own
  stylesheets, so a rule of ours at equal specificity would lose. The gate adds enough
  to beat the site's rules; where Odoo used `!important`, so do we.

The cost of that design: a user who has turned the theme *off* sees one frame of dark
before the async storage read lands. The common case is flash-free, and "off" is not a
state you sit in.

### The palette is Odoo's own

Odoo.sh already paints its chrome with `sh-bg-blue-darker` `#22262C`,
`sh-bg-blue-dark` `#32373F` and `sh-bg-blue` `#3A404A`, with `#00bab7` teal and
`#714B67` purple as accents. The theme extends that scale down into the content panes
rather than inventing a competing one, so the parts Odoo already made dark and the
parts we made dark belong to the same design.

### Two bundles, two techniques

| Bundle | Pages | What it gives us |
|---|---|---|
| `paas_master.paas_app_assets` | the project app | Bootstrap 5.3 compiled with an **empty** variable prefix, so `--body-bg`, `--card-bg`, `--dropdown-bg`, `--table-*` are live knobs. Overriding ~40 of them recolours most of the app at once. |
| `web.assets_frontend` | the projects list | Bootstrap 4 with hard-coded colours. Every surface — `.card`, `.bg-white-25`, `.table td` borders — needs its own rule. |

Odoo compiles a `[data-bs-theme="dark"]` block into the app bundle, but it only carries
navbar variables, so it is no shortcut — the theme does not use it.

### The build cards keep their tint

Odoo colours a build card by painting the card its status colour and laying a
90%-opaque **white** over it in `.card-body`. Swapping that white for a dark of the same
opacity keeps the mechanism intact, so green, red and orange builds still read at a
glance — as tints on dark instead of tints on light.

## Tests

```
node test/theme.test.js
```

Almost no logic to unit-test, so the tests guard the seams instead — the places where
two files have to agree and nothing at runtime says otherwise when they don't:

- every rule stays inside the gate (one that escaped would keep painting after you
  switched the theme off);
- the gate's attribute value is exactly what the content script writes;
- the toolbar button and the content script name the same storage key, so the button
  cannot end up writing a flag nothing reads;
- both icon states and every manifest-referenced file exist.

## If Odoo.sh changes underneath it

The theme is written against class names read out of the live app. When a surface goes
white after an Odoo.sh deploy, find it with the same scan used to build this:

```js
// in the DevTools console on the page that regressed
[...document.querySelectorAll("*")]
  .map((e) => [e, getComputedStyle(e).backgroundColor])
  .filter(([, c]) => /^rgb\((2[0-9]{2}|1[89][0-9])/.test(c))
  .map(([e]) => e.className);
```
