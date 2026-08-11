# Odoo.sh Dark

A Chrome extension (Manifest V3) that gives [Odoo.sh](https://www.odoo.sh) a dark theme.

**By [Mohamed Reda Mahfouz](mailto:mohamed.reda741@gmail.com)** — Python / Odoo developer

## What it does

Odoo.sh is already half dark. The top navbar, the branch sidebar, the tab strip, the
log viewer and the shell all ship dark from Odoo — and then every content pane in
between stays white: the branch right panel, build cards, settings, status, history,
the projects list, dialogs.

The result is a UI that flips between `#22262C` and `#FFFFFF` as you move around it.
This extension finishes the job, extending the palette Odoo.sh already uses down into
the panes it left light, so the whole app is one consistent dark surface.

It does **not** invent a new colour scheme. It reuses Odoo's own `sh-bg-blue-*` scale
(`#22262C`, `#32373F`, `#3A404A`) with the existing teal `#00bab7` and Odoo purple
`#714B67` accents — so the parts Odoo made dark and the parts this makes dark belong
to the same design.

## Browser support

This is a Manifest V3 extension built against the Chrome extension APIs
(`chrome.storage.sync`, `chrome.action`, a background service worker).

| Browser | Supported | Notes |
|---|---|---|
| **Google Chrome** | ✅ **120+** | The primary target. The floor is declared as `minimum_chrome_version` in the manifest. |
| **Microsoft Edge** | ✅ 120+ | Chromium-based; install via `edge://extensions`. |
| **Brave** | ✅ | Chromium-based; install via `brave://extensions`. |
| **Opera / Vivaldi / Arc** | ✅ | Any Chromium build 120 or newer. |
| **Firefox** | ❌ Not as-is | Would need porting — see below. |
| **Safari** | ❌ Not as-is | Safari cannot load unpacked extensions; it needs conversion and signing through Xcode. |

**Why Chrome 120?** The stylesheet uses native CSS nesting (193 `&`-anchored
selectors). That is the version the manifest commits to as a safe floor — on anything
older the sheet will not parse and the app simply stays light.

**On Firefox:** the manifest declares `background.service_worker`, which Firefox's MV3
implementation does not accept — it expects an event page (`background.scripts`), and
also wants a `browser_specific_settings.gecko.id`. The CSS and the toggle logic are
portable; the manifest and the background entry point are what would need rewriting.
I have not tested a Firefox port.

## Install (manually, in developer mode)

The extension is not on the Chrome Web Store, so it is loaded unpacked from a folder on
disk. Takes about a minute.

### 1. Get the code

```bash
git clone git@github.com:mohamed-reda98/dark_odoo_sh.git
```

Or download the ZIP from GitHub (**Code → Download ZIP**) and extract it.

> **Keep the folder somewhere permanent.** Chrome loads an unpacked extension from its
> path on disk and re-reads it on every browser start — it does not copy the files in.
> If you move, rename or delete this folder later, the extension breaks. Don't run it
> out of `Downloads` or `/tmp`.

### 2. Open the extensions page

Go to **`chrome://extensions`** — type it in the address bar, or **⋮ menu → Extensions
→ Manage Extensions**.

(Edge: `edge://extensions`. Brave: `brave://extensions`.)

### 3. Turn on Developer mode

Flip the **Developer mode** toggle in the **top-right corner** of that page. Three
buttons appear below the header — *Load unpacked*, *Pack extension*, *Update*. If you
don't see them, the toggle isn't on.

### 4. Load unpacked

Click **Load unpacked** and select the **`dark_odoo_sh` folder itself** — the one that
contains `manifest.json` directly.

> Select the folder, not a file inside it, and not a parent folder. If Chrome says
> *"Manifest file is missing or unreadable"*, you picked the wrong level.

### 5. Check it loaded

An **Odoo.sh Dark** card appears on the extensions page with no errors, and a crescent
icon appears in the toolbar. Click the puzzle-piece icon and **pin** it — you'll want
the button reachable, since it *is* the on/off switch.

### 6. Try it

Open any project on [odoo.sh](https://www.odoo.sh/project). It should be dark
immediately, on the first frame, with no flash of white.

### Updating

```bash
git pull
```

Then return to `chrome://extensions` and click the **reload** ↻ icon on the extension's
card. Chrome does not pick up file changes on its own.

### Uninstalling

**Remove** on the extension's card. Deleting the folder alone leaves a broken entry
behind.

### If something goes wrong

| Symptom | Cause |
|---|---|
| "Manifest file is missing or unreadable" | Wrong folder selected in step 4 — pick the one containing `manifest.json`. |
| Card loads, but odoo.sh is still white | Check the URL is under `https://www.odoo.sh/project…`; the marketing pages are deliberately excluded. |
| Extension greyed out after a reboot | The folder was moved or deleted — re-add it with **Load unpacked**. |
| Nothing happens on click | Open the card's **service worker** link and check the console. |

## Using it — the switch

Click the toolbar icon. **There is no popup — the button is the switch.** The crescent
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

```
manifest.json              declares the CSS + content script for odoo.sh/project*
src/theme/odoo-sh-dark.css the theme — one gated, nested stylesheet
src/content/toggle.js      reads storage, flips the gate attribute on <html>
src/background/            the toolbar click handler and icon state
```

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

## Permissions

`storage` — the only one. It holds a single boolean: whether the theme is on. There is
no host permission beyond the `odoo.sh/project*` match needed to inject the stylesheet,
no network access, and nothing is collected or sent anywhere.

## Tests

```
node test/theme.test.js
```

No build step and no dependencies — plain Node.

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

## Author

**Mohamed Reda Mahfouz**
Python / Odoo developer
[mohamed.reda741@gmail.com](mailto:mohamed.reda741@gmail.com)
