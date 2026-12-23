(function () {
  "use strict";

  var root = document.querySelector(".feed");
  if (!root) return;

  var endpoint = "/api/feed";
  var types = ["snack", "truck", "person", "van"];
  var I18N = window.LUARIOU_I18N || {};
  var totalEl = root.querySelector("[data-feed-total]");
  var statsDateEl = root.querySelector("[data-feed-stats-date]");
  var todayCells = Array.prototype.slice.call(root.querySelectorAll("[data-feed-today]"));
  var cumulativeCells = Array.prototype.slice.call(root.querySelectorAll("[data-feed-cumulative]"));
  var buttons = Array.prototype.slice.call(root.querySelectorAll(".feed-btn"));
  var avatarTile = document.querySelector(".avatar-tile");
  var avatarImg = document.querySelector(".avatar");
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var supportsAnimate = typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
  var flyLayer = null;
  var reactionAnims = [];
  var reactionNodes = [];
  var STYLE_ID = "feed-fly-styles";
  var FLY_CSS = [
    ".feed-fly-layer{position:fixed;inset:0;z-index:60;overflow:hidden;pointer-events:none}",
    ".feed-fly{position:fixed;left:0;top:0;display:grid;place-items:center;width:26px;height:26px;color:var(--orange,#C85818);filter:drop-shadow(1px 2px 0 rgba(28,28,28,.22));will-change:transform,opacity}",
    ".feed-fly svg{display:block;width:26px;height:26px}",
    ".eat-ring{position:absolute;inset:-6px;z-index:3;border:2px solid var(--orange,#C85818);border-radius:28px;pointer-events:none;opacity:0}",
    ".eat-crumb{position:absolute;left:calc(50% - 4.5px);top:calc(50% - 4.5px);z-index:4;width:9px;height:9px;border:1.5px solid var(--ink,#1C1C1C);border-radius:1px;pointer-events:none;will-change:transform,opacity}",
    ".eat-word{position:absolute;left:calc(50% + 12px);top:-8px;z-index:5;color:var(--orange,#C85818);font-size:.78rem;font-weight:700;letter-spacing:.05em;line-height:1;white-space:nowrap;pointer-events:none;text-shadow:2px 2px 0 var(--paper,#F7EFD9),-1px -1px 0 var(--paper,#F7EFD9),1px -1px 0 var(--paper,#F7EFD9),-1px 1px 0 var(--paper,#F7EFD9);will-change:transform,opacity}",
    ".eat-ring--gold{border-color:var(--gold,#D89808)}",
    ".eat-spark{position:absolute;left:calc(50% - 4.5px);top:calc(50% - 4.5px);z-index:5;width:9px;height:9px;border:1.5px solid var(--ink,#1C1C1C);border-radius:2px;pointer-events:none;will-change:transform,opacity}",
    ".feed-fly--special{color:var(--gold,#D89808);filter:drop-shadow(1px 2px 0 rgba(28,28,28,.3)) drop-shadow(0 0 6px rgba(216,152,8,.65))}",
    ".combo-word{position:absolute;left:50%;top:-24px;z-index:7;padding:3px 7px;border:2px solid var(--ink,#1C1C1C);border-radius:6px;background:var(--orange,#C85818);color:var(--paper-light,#FFFCF2);font-size:.68rem;font-weight:700;letter-spacing:.03em;line-height:1;white-space:nowrap;pointer-events:none;box-shadow:2px 2px 0 var(--gold,#D89808);will-change:transform,opacity}",
    ".milestone-word{position:absolute;left:50%;bottom:-22px;z-index:8;padding:4px 8px;border:2px solid var(--ink,#1C1C1C);border-radius:7px;background:var(--gold,#D89808);color:var(--ink,#1C1C1C);font-size:.72rem;font-weight:700;letter-spacing:.02em;line-height:1;white-space:nowrap;pointer-events:none;box-shadow:3px 3px 0 var(--orange,#C85818);will-change:transform,opacity}",
  ].join("");

  var COMBO_WINDOW = 1600;
  var MILESTONE_STEP = 50;
  var COMBO_HITS = [3, 5, 10, 20];
  var lastFeedAt = 0;
  var comboCount = 0;

  // Self-inject the animation styles so the effect still works when a browser
  // pairs a cached (older) HTML document with this newer script.
  function ensureFlyStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = FLY_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  ensureFlyStyles();

  function emptyCounts() {
    return { snack: 0, truck: 0, person: 0, van: 0 };
  }

  // `server` holds confirmed numbers from the API; `pending` counts clicks still in flight.
  var server = { total: 0, counts: emptyCounts(), today: { date: "", counts: emptyCounts() } };
  var pending = { total: 0, counts: emptyCounts(), today: emptyCounts() };
  var hasServer = false;

  var numberFormatter = null;
  try {
    numberFormatter = new Intl.NumberFormat((I18N && I18N.numberLocale) || "en-US");
  } catch (err) {}

  function format(n) {
    if (numberFormatter) {
      try {
        return numberFormatter.format(n);
      } catch (err) {}
    }
    return String(n);
  }

  function comboText(n) {
    if (I18N && typeof I18N.comboText === "function") return I18N.comboText(n);
    return "连击 ×" + n;
  }

  function milestoneText(n) {
    var value = format(n);
    if (I18N && typeof I18N.milestoneText === "function") return I18N.milestoneText(value);
    return "投喂 " + value + " 次达成！";
  }

  function registerFeedPulse() {
    var now = Date.now();
    if (now - lastFeedAt <= COMBO_WINDOW) comboCount += 1;
    else comboCount = 1;
    lastFeedAt = now;
    if (COMBO_HITS.indexOf(comboCount) !== -1) showComboBadge(comboCount);
    return comboCount;
  }

  function showComboBadge(n) {
    if (reduceMotion || !supportsAnimate || !avatarTile) return;
    var olds = avatarTile.querySelectorAll(".combo-word");
    for (var i = 0; i < olds.length; i++) {
      if (olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
    }
    var node = document.createElement("span");
    node.className = "combo-word";
    node.textContent = comboText(n);
    node.setAttribute("aria-hidden", "true");
    avatarTile.appendChild(node);
    var anim = node.animate(
      [
        { transform: "translate(-50%, 8px) scale(.6) rotate(-8deg)", opacity: 0, offset: 0 },
        { transform: "translate(-50%, -5px) scale(1.1) rotate(-4deg)", opacity: 1, offset: 0.28 },
        { transform: "translate(-50%, -8px) scale(1) rotate(-2deg)", opacity: 1, offset: 0.68 },
        { transform: "translate(-50%, -16px) scale(1.02) rotate(1deg)", opacity: 0, offset: 1 },
      ],
      { duration: 820, easing: "linear" }
    );
    function remove() {
      if (node.parentNode) node.parentNode.removeChild(node);
    }
    if (anim && anim.finished && typeof anim.finished.then === "function") {
      anim.finished.then(remove, remove);
    }
    window.setTimeout(remove, 1000);
  }

  function showMilestone(n) {
    if (reduceMotion || !supportsAnimate || !avatarTile) return;
    var olds = avatarTile.querySelectorAll(".milestone-word");
    for (var i = 0; i < olds.length; i++) {
      if (olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
    }
    var node = document.createElement("span");
    node.className = "milestone-word";
    node.textContent = milestoneText(n);
    node.setAttribute("aria-hidden", "true");
    avatarTile.appendChild(node);
    var anim = node.animate(
      [
        { transform: "translate(-50%, 8px) scale(.65) rotate(4deg)", opacity: 0, offset: 0 },
        { transform: "translate(-50%, 0) scale(1.12) rotate(-3deg)", opacity: 1, offset: 0.2 },
        { transform: "translate(-50%, -2px) scale(1) rotate(0deg)", opacity: 1, offset: 0.72 },
        { transform: "translate(-50%, -8px) scale(1) rotate(1deg)", opacity: 0, offset: 1 },
      ],
      { duration: 1900, easing: "linear" }
    );
    function remove() {
      if (node.parentNode) node.parentNode.removeChild(node);
    }
    if (anim && anim.finished && typeof anim.finished.then === "function") {
      anim.finished.then(remove, remove);
    }
    window.setTimeout(remove, 2200);
    if (avatarImg) {
      reactionAnims.push(
        avatarImg.animate(
          [
            { transform: "translateY(0) scale(1) rotate(0deg)", offset: 0 },
            { transform: "translateY(-4px) scale(1.22) rotate(-2deg)", offset: 0.35 },
            { transform: "translateY(0) scale(.96) rotate(1.5deg)", offset: 0.65 },
            { transform: "translateY(0) scale(1) rotate(0deg)", offset: 1 },
          ],
          { duration: 760, easing: "linear" }
        )
      );
    }
    spawnBurst(16, "eat-crumb", 48, 0.02, 0.98);
    spawnBurst(8, "eat-spark", 60, 0.02, 0.98);
  }

  function shownTotal() {
    return server.total + pending.total;
  }

  function shownCount(type) {
    return server.counts[type] + pending.counts[type];
  }

  function shownToday(type) {
    return server.today.counts[type] + pending.today[type];
  }

  function render(bump) {
    if (!totalEl) return;
    totalEl.textContent = hasServer || pending.total > 0 ? format(shownTotal()) : "0";

    if (statsDateEl) {
      statsDateEl.textContent = server.today.date ? server.today.date.slice(5).replace("-", ".") : "";
    }
    todayCells.forEach(function (cell) {
      var type = cell.getAttribute("data-feed-today");
      if (Object.prototype.hasOwnProperty.call(server.counts, type)) {
        cell.textContent = format(shownToday(type));
      }
    });
    cumulativeCells.forEach(function (cell) {
      var type = cell.getAttribute("data-feed-cumulative");
      if (Object.prototype.hasOwnProperty.call(server.counts, type)) {
        cell.textContent = format(shownCount(type));
      }
    });

    buttons.forEach(function (btn) {
      var type = btn.getAttribute("data-feed");
      var name = btn.getAttribute("data-feed-name") || type;
      var count = shownCount(type);
      var aria;
      var title;
      if (typeof I18N.feedAriaLabel === "function") {
        aria = I18N.feedAriaLabel(type, name, count);
      } else {
        aria = "投喂" + name + "，已投喂 " + count + " 次";
      }
      if (typeof I18N.feedTitleAttr === "function") {
        title = I18N.feedTitleAttr(type, name, count);
      } else {
        title = "投喂" + name + "（已投喂 " + count + " 次）";
      }
      btn.setAttribute("aria-label", aria);
      btn.title = title;
    });

    if (bump && !reduceMotion) {
      totalEl.classList.remove("bump");
      void totalEl.offsetWidth;
      totalEl.classList.add("bump");
    }
  }

  function applyServer(data) {
    if (!data || typeof data.total !== "number" || !data.counts) return false;
    server.total = Math.max(server.total, Math.max(0, Math.floor(data.total)));
    types.forEach(function (type) {
      var value = Math.max(0, Math.floor(Number(data.counts[type]) || 0));
      server.counts[type] = Math.max(server.counts[type], value);
    });
    if (data.today && data.today.counts) {
      var incomingDate = typeof data.today.date === "string" ? data.today.date : "";
      if (incomingDate && (!server.today.date || incomingDate > server.today.date)) {
        server.today.date = incomingDate;
        server.today.counts = emptyCounts();
      }
      if (!server.today.date || incomingDate === server.today.date) {
        types.forEach(function (type) {
          var value = Math.max(0, Math.floor(Number(data.today.counts[type]) || 0));
          server.today.counts[type] = Math.max(server.today.counts[type], value);
        });
      }
    }
    hasServer = true;
    return true;
  }

  function loadCounts() {
    fetch(endpoint, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (applyServer(data)) render(false);
      })
      .catch(function () {
        // Leave the UI usable even if the counter is temporarily unreachable.
      });
  }

  function getFlyLayer() {
    if (!flyLayer) {
      flyLayer = document.createElement("div");
      flyLayer.className = "feed-fly-layer";
      flyLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(flyLayer);
    }
    return flyLayer;
  }

  function spawnBurst(count, className, distanceBase, angleStart, angleEnd) {
    if (!avatarTile || count <= 0) return;
    var colors = ["var(--orange)", "var(--gold)", "var(--cream)", "var(--brown)", "#FFFCF2", "var(--gold)"];
    for (var i = 0; i < count; i++) {
      var bit = document.createElement("span");
      bit.className = className || "eat-crumb";
      bit.style.background = colors[i % colors.length];
      var t = count === 1 ? 0.5 : i / (count - 1);
      var angle = -Math.PI * (angleStart + (angleEnd - angleStart) * t);
      var distance = distanceBase + Math.random() * 12;
      var ex = Math.cos(angle) * distance;
      var ey = Math.sin(angle) * distance + 10;
      var spin = i % 2 ? 1 : -1;
      avatarTile.appendChild(bit);
      reactionNodes.push(bit);

      var anim = bit.animate(
        [
          { transform: "translate(0, 0) rotate(0deg) scale(0.55)", opacity: 1, offset: 0 },
          {
            transform:
              "translate(" + (ex * 0.35).toFixed(1) + "px, " + (ey * 0.35 - 5).toFixed(1) + "px) rotate(" +
              spin * 50 + "deg) scale(1.08)",
            opacity: 1,
            offset: 0.16,
          },
          {
            transform:
              "translate(" + (ex * 0.96).toFixed(1) + "px, " + (ey * 0.8 - 8).toFixed(1) + "px) rotate(" +
              spin * 145 + "deg) scale(1)",
            opacity: 1,
            offset: 0.55,
          },
          {
            transform:
              "translate(" + (ex * 1.1).toFixed(1) + "px, " + (ey + 14).toFixed(1) + "px) rotate(" +
              spin * 225 + "deg) scale(0.7)",
            opacity: 0,
            offset: 1,
          },
        ],
        { duration: 660 + (i % 7) * 30 + (className === "eat-spark" ? 100 : 0), easing: "linear" }
      );
      reactionAnims.push(anim);
      (function (el, a) {
        function remove() {
          if (el.parentNode) el.parentNode.removeChild(el);
        }
        if (a && a.finished && typeof a.finished.then === "function") {
          a.finished.then(remove, remove);
        }
        window.setTimeout(remove, 1400);
      })(bit, anim);
    }
  }

  // Avatar chomp + crumb splash when the snack lands.
  function runEatReaction(comboLevel, special) {
    if (reduceMotion || !supportsAnimate || !avatarTile || !avatarImg) return;
    var boost = comboLevel >= 20 ? 4 : comboLevel >= 10 ? 3 : comboLevel >= 5 ? 2 : comboLevel >= 3 ? 1 : 0;
    var chompMs = boost >= 3 ? 390 : boost >= 2 ? 430 : 500;

    if (window.getComputedStyle && window.getComputedStyle(avatarTile).position === "static") {
      avatarTile.style.position = "relative";
    }

    reactionAnims.forEach(function (anim) {
      try {
        anim.cancel();
      } catch (err) {}
    });
    reactionAnims = [];
    reactionNodes.forEach(function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    reactionNodes = [];

    reactionAnims.push(
      avatarImg.animate(
        [
          { transform: "translateY(0) scale(1, 1)", offset: 0 },
          { transform: "translateY(2px) scale(" + (boost >= 2 ? "1.2, 0.8" : "1.17, 0.83") + ")", offset: 0.28 },
          { transform: "translateY(-2px) scale(0.93, 1.09)", offset: 0.6 },
          { transform: "translateY(0) scale(1, 1)", offset: 1 },
        ],
        { duration: chompMs, easing: "linear" }
      )
    );

    reactionAnims.push(
      avatarTile.animate(
        [
          { transform: "translateY(0) rotate(0deg)", offset: 0 },
          { transform: "translateY(4px) rotate(-2deg)", offset: 0.3 },
          { transform: "translateY(-2px) rotate(1.6deg)", offset: 0.66 },
          { transform: "translateY(0) rotate(0deg)", offset: 1 },
        ],
        { duration: chompMs + 20, easing: "linear" }
      )
    );

    // Expanding ring around the avatar tile
    var ring = document.createElement("span");
    ring.className = "eat-ring";
    avatarTile.appendChild(ring);
    reactionNodes.push(ring);
    var ringAnim = ring.animate(
      [
        { transform: "scale(0.98)", opacity: 0.9 },
        { transform: "scale(1.42)", opacity: 0 },
      ],
      { duration: 560, easing: "linear" }
    );
    reactionAnims.push(ringAnim);
    function removeRing() {
      if (ring.parentNode) ring.parentNode.removeChild(ring);
    }
    if (ringAnim && ringAnim.finished && typeof ringAnim.finished.then === "function") {
      ringAnim.finished.then(removeRing, removeRing);
    }
    window.setTimeout(removeRing, 900);

    if (special) {
      var ring2 = document.createElement("span");
      ring2.className = "eat-ring eat-ring--gold";
      avatarTile.appendChild(ring2);
      reactionNodes.push(ring2);
      var ring2Anim = ring2.animate(
        [
          { transform: "scale(0.94)", opacity: 0.95 },
          { transform: "scale(1.62)", opacity: 0 },
        ],
        { duration: 640, easing: "linear" }
      );
      reactionAnims.push(ring2Anim);
      function removeRing2() {
        if (ring2.parentNode) ring2.parentNode.removeChild(ring2);
      }
      if (ring2Anim && ring2Anim.finished && typeof ring2Anim.finished.then === "function") {
        ring2Anim.finished.then(removeRing2, removeRing2);
      }
      window.setTimeout(removeRing2, 1000);
    }

    // Tiny pixel "chew" caption
    var word = document.createElement("span");
    word.className = "eat-word";
    word.textContent = (I18N && I18N.eatWord) || "嚼!";
    word.setAttribute("aria-hidden", "true");
    avatarTile.appendChild(word);
    reactionNodes.push(word);
    var wordAnim = word.animate(
      [
        { transform: "translate(0, 6px) scale(0.7) rotate(-6deg)", opacity: 0, offset: 0 },
        { transform: "translate(0, -4px) scale(1.06) rotate(-2deg)", opacity: 1, offset: 0.3 },
        { transform: "translate(0, -10px) scale(1) rotate(0deg)", opacity: 1, offset: 0.62 },
        { transform: "translate(0, -20px) scale(1) rotate(2deg)", opacity: 0, offset: 1 },
      ],
      { duration: 700, easing: "linear" }
    );
    reactionAnims.push(wordAnim);
    function removeWord() {
      if (word.parentNode) word.parentNode.removeChild(word);
    }
    if (wordAnim && wordAnim.finished && typeof wordAnim.finished.then === "function") {
      wordAnim.finished.then(removeWord, removeWord);
    }
    window.setTimeout(removeWord, 1100);

    // Pixel crumbs popping out from the bite; combo / special bites add more.
    spawnBurst(7 + boost * 2, "eat-crumb", 36 + boost * 2, 0.08, 0.92);
    if (special) spawnBurst(5, "eat-spark", 50, 0.03, 0.97);
  }

  // Toss the clicked pixel icon in an arc onto the avatar, where it gets eaten.
  function flyToAvatar(btn, comboLevel, special) {
    if (reduceMotion || !supportsAnimate || !avatarImg || !avatarTile) return;

    var source = btn.querySelector(".feed-icon");
    var icon = source ? source.querySelector("svg") : null;
    if (!icon) return;

    var startRect = (source || btn).getBoundingClientRect();
    var targetRect = avatarImg.getBoundingClientRect();

    var sx = startRect.left + startRect.width / 2;
    var sy = startRect.top + startRect.height / 2;
    var tx = targetRect.left + targetRect.width / 2;
    var ty = targetRect.top + targetRect.height / 2;
    var dx = tx - sx;
    var dy = ty - sy;

    // Control point above the midpoint makes the icon arc up, then drop onto the avatar.
    var cx = sx + dx * 0.35;
    var cy = Math.min(ty, sy) - Math.max(48, Math.min(120, Math.abs(dy) * 0.26));

    function point(t) {
      var u = 1 - t;
      var x = u * u * sx + 2 * u * t * cx + t * t * tx;
      var y = u * u * sy + 2 * u * t * cy + t * t * ty;
      return { x: x - 13, y: y - 13 };
    }

    function frame(t, scale, rotate, opacity, offset) {
      var p = point(t);
      return {
        transform:
          "translate(" + p.x.toFixed(1) + "px, " + p.y.toFixed(1) + "px) rotate(" + rotate + "deg) scale(" + scale + ")",
        opacity: opacity,
        offset: offset,
      };
    }

    var fly = document.createElement("span");
    fly.className = "feed-fly";
    if (special) fly.classList.add("feed-fly--special");
    fly.appendChild(icon.cloneNode(true));
    getFlyLayer().appendChild(fly);

    var duration = comboLevel >= 20 ? 560 : comboLevel >= 10 ? 600 : comboLevel >= 5 ? 650 : 720;
    var anim = fly.animate(
      [
        frame(0, 0.62, -10, 0, 0),
        frame(0.08, 1.06, -4, 1, 0.08),
        frame(0.32, 1, 10, 1, 0.32),
        frame(0.58, 0.94, 22, 1, 0.58),
        frame(0.82, 0.72, 34, 1, 0.82),
        frame(0.94, 0.5, 44, 1, 0.94),
        frame(1, 0.12, 54, 0, 1),
      ],
      { duration: duration, easing: "linear", fill: "forwards" }
    );

    window.setTimeout(function () {
      runEatReaction(comboLevel, special);
    }, Math.round(duration * 0.86));

    function cleanup() {
      if (fly.parentNode) fly.parentNode.removeChild(fly);
    }
    if (anim && anim.finished && typeof anim.finished.then === "function") {
      anim.finished.then(cleanup, cleanup);
    }
    window.setTimeout(cleanup, duration + 500);
  }

  function feed(type, btn) {
    if (types.indexOf(type) === -1) return;

    var comboLevel = registerFeedPulse();
    var special = comboLevel < 3 && Math.random() < 0.09;
    pending.total += 1;
    pending.counts[type] += 1;
    pending.today[type] += 1;
    render(true);
    flyToAvatar(btn, comboLevel, special);

    function settle(ok, data) {
      pending.total = Math.max(0, pending.total - 1);
      pending.counts[type] = Math.max(0, pending.counts[type] - 1);
      pending.today[type] = Math.max(0, pending.today[type] - 1);
      var hadServer = hasServer;
      var prevTotal = server.total;
      if (ok) applyServer(data);
      if (ok && hadServer && hasServer) {
        var prevStep = Math.floor(prevTotal / MILESTONE_STEP);
        var nextStep = Math.floor(server.total / MILESTONE_STEP);
        if (nextStep > prevStep) {
          var milestone = nextStep * MILESTONE_STEP;
          window.setTimeout(function () {
            showMilestone(milestone);
          }, 640);
        }
      }
      render(false);
    }

    fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ type: type }),
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        settle(true, data);
      })
      .catch(function () {
        settle(false, null);
      });
  }

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      feed(btn.getAttribute("data-feed"), btn);
    });
  });

  render(false);
  loadCounts();
})();