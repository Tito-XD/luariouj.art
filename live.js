/* Shows a small LIVE badge on the Bilibili card while luarioujar is streaming.
   live-status.json is refreshed by GitHub Actions because Bilibili blocks
   Cloudflare's egress IPs; the browser only reads this same-origin file. */
(function () {
  "use strict";

  var card = document.querySelector('.link-card[data-link="bilibili"]');
  if (!card) return;

  var badge = card.querySelector(".live-badge");
  if (!badge) return;

  var baseAria = card.getAttribute("aria-label") || "Bilibili";
  var current = null;

  function i18n() {
    return window.LUARIOU_I18N || {};
  }

  function liveAria(title) {
    var copy = i18n();
    if (typeof copy.liveAria === "function") return copy.liveAria("Bilibili", title || "");
    return "Bilibili (LIVE" + (title ? ": " + title : "") + ", opens in a new tab)";
  }

  function liveTooltip(title) {
    var copy = i18n();
    if (typeof copy.liveTooltip === "function") return copy.liveTooltip(title || "");
    return title ? "LIVE now: " + title : "LIVE now";
  }

  function render(data) {
    current = data;
    var isLive = Boolean(data && data.live === true);
    card.classList.toggle("is-live", isLive);
    if (isLive) {
      var title = typeof data.title === "string" ? data.title : "";
      card.setAttribute("title", liveTooltip(title));
      card.setAttribute("aria-label", liveAria(title));
    } else {
      card.removeAttribute("title");
      card.setAttribute("aria-label", baseAria);
    }
  }

  function refresh() {
    if (document.visibilityState === "hidden") return;
    fetch("/live-status.json?t=" + Date.now(), {
      cache: "no-store",
      credentials: "omit",
      headers: { "Accept": "application/json" },
    })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.live === "boolean") render(data);
      })
      .catch(function () {
        // Keep the badge hidden; the status file already degrades gracefully.
      });
  }

  document.addEventListener("luariouj:i18n", function () {
    baseAria = card.getAttribute("aria-label") || baseAria;
    if (current && current.live) render(current);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") refresh();
  });

  refresh();
  setInterval(refresh, 60000);
})();