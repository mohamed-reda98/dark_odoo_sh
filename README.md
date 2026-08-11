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

## Author

**Mohamed Reda Mahfouz**
Python / Odoo developer
[mohamed.reda741@gmail.com](mailto:mohamed.reda741@gmail.com)
