/**
 * Odoo.sh Dark
 *
 * Author: Mohamed Reda Mahfouz <mohamed.reda741@gmail.com>
 *         Python / Odoo developer
 */

"use strict";

/**
 * The toolbar button *is* the switch — there is no popup to open.
 *
 * One click flips a single stored flag. Everything else follows from that write:
 * every open Odoo.sh tab repaints (src/content/toggle.js watches chrome.storage), and
 * the icon repaints here. Writing is the only thing the click handler does, so the
 * button can never end up showing a state the pages disagree with.
 */

const KEY = "enabled";

// Leading slashes are load-bearing. Manifest paths are resolved against the extension
// root, but `chrome.action.setIcon` fetches them against *this file's* URL — without
// the slash it looks for src/background/icons/… and throws "Failed to fetch" on the
// first click, long after install has gone fine.
const ICONS = {
  on: {
    16: "/icons/icon16.png",
    32: "/icons/icon32.png",
    48: "/icons/icon48.png",
    128: "/icons/icon128.png",
  },
  off: {
    16: "/icons/icon-off16.png",
    32: "/icons/icon-off32.png",
    48: "/icons/icon-off48.png",
    128: "/icons/icon-off128.png",
  },
};

async function isEnabled() {
  const stored = await chrome.storage.sync.get({ [KEY]: true });
  return stored[KEY] !== false;
}

/** Teal crescent when on, grey when off, with the state spelled out in the tooltip. */
async function paint(enabled) {
  await chrome.action.setIcon({ path: enabled ? ICONS.on : ICONS.off });
  await chrome.action.setTitle({ title: `Odoo.sh Dark — ${enabled ? "on" : "off"}` });
  await chrome.action.setBadgeText({ text: "" });
}

chrome.action.onClicked.addListener(async () => {
  const next = !(await isEnabled());
  try {
    await chrome.storage.sync.set({ [KEY]: next });
  } catch (err) {
    // Sync can refuse a write (quota, throttling, sync turned off). The icon still
    // shows the state that is actually stored, so the badge is the only thing that
    // has to say the click did not take. It clears on the next successful toggle.
    await chrome.action.setBadgeText({ text: "!" });
    await chrome.action.setBadgeBackgroundColor({ color: "#d44c59" });
  }
});

// The single place the icon is decided — reached by our own click, and by a sync
// change arriving from another machine.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes[KEY]) paint(changes[KEY].newValue !== false);
});

// The worker is not persistent: it is torn down when idle and woken by these events.
// The icon is not, so it only needs repainting when the browser or extension restarts.
chrome.runtime.onInstalled.addListener(async () => paint(await isEnabled()));
chrome.runtime.onStartup.addListener(async () => paint(await isEnabled()));
