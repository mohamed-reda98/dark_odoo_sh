/**
 * Odoo.sh Dark
 *
 * Author: Mohamed Reda Mahfouz <mohamed.reda741@gmail.com>
 *         Python / Odoo developer
 */

"use strict";

/**
 * The on/off switch, and nothing else.
 *
 * The theme is a plain CSS file declared in the manifest, so it is applied by Chrome
 * at document_start with no flash and no way for it to silently fail to load. That
 * leaves this script one job: when the user has turned the theme off, mark the page
 * so the whole stylesheet — which is nested under `html:not([data-odoo-sh-dark="off"])`
 * — stops matching.
 *
 * Storage reads are async, so a user who has turned the theme *off* sees one frame of
 * dark before the attribute lands. That is the deliberate trade: the common case (on)
 * is flash-free, and being off is not a state you sit in.
 */
(function () {
  const ATTR = "data-odoo-sh-dark";
  const KEY = "enabled";

  // `document.documentElement` is already there at document_start — Chrome creates it
  // before it runs content scripts.
  function apply(enabled) {
    if (enabled) document.documentElement.removeAttribute(ATTR);
    else document.documentElement.setAttribute(ATTR, "off");
  }

  chrome.storage.sync.get({ [KEY]: true }, (stored) => {
    // A failed read must not leave the page half-themed; default to on.
    if (chrome.runtime.lastError) return;
    apply(stored[KEY] !== false);
  });

  // The toolbar button writes storage; every open Odoo.sh tab follows immediately.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes[KEY]) apply(changes[KEY].newValue !== false);
  });
})();
