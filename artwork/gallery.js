/* luariouj.art / artwork — auto language (zh / ja / en), no language switcher. */
(function () {
  "use strict";

  var DATA = window.GALLERY_DATA || { counts: {}, items: [] };
  var ITEMS = Array.isArray(DATA.items) ? DATA.items : [];
  var SECTION_ORDER = ["own", "others", "fursuit"];

  var COPY = {
    zh: {
      htmlLang: "zh-CN",
      title: "大路卡设定集 · luariouj.art",
      heading: "大路卡设定集",
      desc: "大路卡设定集 — 自己画的、别人画的与兽装照片，共 86 张留存作品。",
      skip: "跳到作品列表",
      back: "← 回到 luariouj.art",
      openHint: "点击任意图片进入单张浏览 →",
      footHint: "点开后可一张张翻看",
      navLabel: "作品分类",
      filterLabel: "筛选别人画的作品",
      viewerStrip: "作品缩略图",
      totalWorks: function (n) { return "共 " + n + " 张留存作品"; },
      sections: {
        own: { label: "自己画的" },
        others: { label: "别人画的" },
        fursuit: { label: "兽装照片" }
      },
      filters: { all: "全部", identical: "完全一致", different: "略有不同" },
      kinds: { identical: "完全一致", different: "略有不同" },
      close: "关闭",
      prev: "← 上一张",
      next: "下一张 →",
      prevShort: "上一张",
      nextShort: "下一张",
      position: function (i, n) { return "第 " + i + " / " + n + " 张"; },
      loading: "载入中…",
      loadError: "这张图片暂时打不开，试试下一张。",
      openImage: function (id, label) { return "查看 " + id + "，" + label; },
      viewerThumb: function (id) { return "跳到 " + id; },
      imageAlt: function (id, label) { return id + "，" + label; }
    },
    en: {
      htmlLang: "en",
      title: "Daluka Collection · luariouj.art",
      heading: "Daluka Collection",
      desc: "Daluka Collection — my own art, art by others, and fursuit photos. 86 kept works.",
      skip: "Skip to artwork list",
      back: "← Back to luariouj.art",
      openHint: "Click any image to open the viewer →",
      footHint: "Open any piece and browse one by one",
      navLabel: "Gallery sections",
      filterLabel: "Filter art by others",
      viewerStrip: "Artwork thumbnails",
      totalWorks: function (n) { return n + " kept works"; },
      sections: {
        own: { label: "My Art" },
        others: { label: "Art by Others" },
        fursuit: { label: "Fursuit Photos" }
      },
      filters: { all: "All", identical: "Exact match", different: "Slightly different" },
      kinds: { identical: "Exact match", different: "Slightly different" },
      close: "Close",
      prev: "← Previous",
      next: "Next →",
      prevShort: "Previous",
      nextShort: "Next",
      position: function (i, n) { return i + " / " + n; },
      loading: "Loading…",
      loadError: "This image could not load. Try the next one.",
      openImage: function (id, label) { return "Open " + id + ", " + label; },
      viewerThumb: function (id) { return "Jump to " + id; },
      imageAlt: function (id, label) { return id + ", " + label; }
    },
    ja: {
      htmlLang: "ja",
      title: "大路卡コレクション · luariouj.art",
      heading: "大路卡コレクション",
      desc: "大路卡コレクション — 自分で描いた作品、他の人が描いた作品、着ぐるみ写真。保存作品 86 点。",
      skip: "作品一覧へ移動",
      back: "← luariouj.art に戻る",
      openHint: "画像をクリックして1枚ずつ表示 →",
      footHint: "開いて1枚ずつ見る",
      navLabel: "作品カテゴリ",
      filterLabel: "他の人の作品を絞り込む",
      viewerStrip: "作品のサムネイル",
      totalWorks: function (n) { return "保存作品 " + n + " 点"; },
      sections: {
        own: { label: "自分で描いた" },
        others: { label: "他の人が描いた" },
        fursuit: { label: "着ぐるみ写真" }
      },
      filters: { all: "すべて", identical: "完全一致", different: "少し違う" },
      kinds: { identical: "完全一致", different: "少し違う" },
      close: "閉じる",
      prev: "← 前へ",
      next: "次へ →",
      prevShort: "前へ",
      nextShort: "次へ",
      position: function (i, n) { return i + " / " + n + " 枚"; },
      loading: "読み込み中…",
      loadError: "この画像は読み込めませんでした。次の画像をお試しください。",
      openImage: function (id, label) { return id + " を開く（" + label + "）"; },
      viewerThumb: function (id) { return id + " に移動"; },
      imageAlt: function (id, label) { return id + "、" + label; }
    }
  };

  function detectLocale() {
    var languages = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        languages = Array.prototype.slice.call(navigator.languages);
      }
    } catch (err) {}
    if (!languages.length) {
      languages = [navigator.language || navigator.userLanguage || "en"];
    }
    for (var i = 0; i < languages.length; i++) {
      var lang = String(languages[i] || "").toLowerCase();
      if (lang.indexOf("zh") === 0) return "zh";
      if (lang.indexOf("ja") === 0) return "ja";
      if (lang.indexOf("en") === 0) return "en";
    }
    return "en";
  }

  function setMeta(selector, value) {
    var el = document.querySelector(selector);
    if (el) el.setAttribute("content", value);
  }

  function pillLabel(item) {
    var section = t.sections[item.section] ? t.sections[item.section].label : item.section;
    if (item.kind && t.kinds[item.kind]) return section + " · " + t.kinds[item.kind];
    return section;
  }

  var locale = detectLocale();
  var t = COPY[locale] || COPY.en;

  var grid = document.getElementById("galleryGrid");
  var panel = document.getElementById("galleryPanel");
  var filters = document.getElementById("filters");
  var footCount = document.getElementById("footCount");
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  var viewerRoot = document.getElementById("viewer");
  var viewerShell = document.getElementById("viewerShell");
  var viewerStage = document.getElementById("viewerStage");
  var viewerImg = document.getElementById("viewerImg");
  var viewerLoader = document.getElementById("viewerLoader");
  var loaderText = document.getElementById("loaderText");
  var viewerClose = document.getElementById("viewerClose");
  var viewerId = document.getElementById("viewerId");
  var viewerPos = document.getElementById("viewerPos");
  var viewerPill = document.getElementById("viewerPill");
  var viewerTitle = document.getElementById("viewerTitle");
  var viewerMeta = document.getElementById("viewerMeta");
  var viewerStrip = document.getElementById("viewerStrip");
  var viewerPrev = document.getElementById("viewerPrev");
  var viewerNext = document.getElementById("viewerNext");
  var viewerPrevArrow = document.getElementById("viewerPrevArrow");
  var viewerNextArrow = document.getElementById("viewerNextArrow");

  var state = {
    section: "own",
    filter: "all",
    list: [],
    viewerOpen: false,
    viewerList: [],
    viewerIndex: 0,
    lastTrigger: null
  };
  var preloadCache = {};
  var touchStartX = null;
  var touchStartY = null;

  /* ---------- static language ---------- */

  document.documentElement.lang = t.htmlLang;
  document.title = t.title;

  var heading = document.querySelector("h1");
  if (heading) heading.textContent = t.heading;

  setMeta('meta[name="description"]', t.desc);
  setMeta('meta[property="og:title"]', t.heading);
  setMeta('meta[property="og:description"]', t.desc);
  setMeta('meta[name="twitter:title"]', t.heading);
  setMeta('meta[name="twitter:description"]', t.desc);

  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
    var key = el.getAttribute("data-i18n");
    if (key && t[key]) el.textContent = t[key];
  });

  var nav = document.querySelector(".tabs");
  if (nav) nav.setAttribute("aria-label", t.navLabel);
  viewerStrip.setAttribute("aria-label", t.viewerStrip);
  viewerClose.setAttribute("aria-label", t.close);
  viewerPrevArrow.setAttribute("aria-label", t.prevShort);
  viewerNextArrow.setAttribute("aria-label", t.nextShort);
  viewerPrev.textContent = t.prev;
  viewerNext.textContent = t.next;
  footCount.textContent = t.totalWorks(ITEMS.length);

  tabButtons.forEach(function (btn) {
    var key = btn.getAttribute("data-section");
    var labelEl = btn.querySelector(".tab-label");
    var countEl = btn.querySelector(".tab-count");
    if (labelEl && t.sections[key]) labelEl.textContent = t.sections[key].label;
    if (countEl) countEl.textContent = String(DATA.counts[key] || 0);
  });

  /* ---------- gallery ---------- */

  function getItems() {
    return ITEMS.filter(function (item) {
      if (item.section !== state.section) return false;
      if (state.section === "others" && state.filter !== "all" && item.kind !== state.filter) return false;
      return true;
    });
  }

  function renderTabs() {
    tabButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-section") === state.section;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", "tab-" + state.section);
  }

  function renderFilters() {
    if (state.section !== "others") {
      filters.hidden = true;
      return;
    }
    filters.hidden = false;
    if (filters.getAttribute("data-ready") !== "1") {
      var others = ITEMS.filter(function (item) { return item.section === "others"; });
      var counts = {
        all: others.length,
        identical: others.filter(function (item) { return item.kind === "identical"; }).length,
        different: others.filter(function (item) { return item.kind === "different"; }).length
      };
      ["all", "identical", "different"].forEach(function (key) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.setAttribute("data-filter", key);
        chip.textContent = t.filters[key] + " " + counts[key];
        chip.addEventListener("click", function () { setFilter(key); });
        filters.appendChild(chip);
      });
      filters.setAttribute("data-ready", "1");
      filters.setAttribute("aria-label", t.filterLabel);
    }
    Array.prototype.forEach.call(filters.children, function (chip) {
      var on = chip.getAttribute("data-filter") === state.filter;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function setFilter(key) {
    if (state.filter === key) return;
    state.filter = key;
    Array.prototype.forEach.call(filters.children, function (chip) {
      var on = chip.getAttribute("data-filter") === key;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderGrid();
  }

  function renderGrid() {
    var list = getItems();
    state.list = list;
    grid.innerHTML = "";
    var frag = document.createDocumentFragment();

    list.forEach(function (item, index) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "card";
      card.setAttribute("data-id", item.id);
      card.setAttribute("aria-label", t.openImage(item.id, pillLabel(item)));

      var img = document.createElement("img");
      img.src = item.thumb;
      img.alt = "";
      img.width = item.tw;
      img.height = item.th;
      img.decoding = "async";
      img.loading = index < 8 ? "eager" : "lazy";

      var cap = document.createElement("span");
      cap.className = "card-cap";
      var idEl = document.createElement("b");
      idEl.textContent = item.id;
      var kindEl = document.createElement("span");
      kindEl.textContent = item.kind && t.kinds[item.kind] ? t.kinds[item.kind] : t.sections[item.section].label;
      cap.appendChild(idEl);
      cap.appendChild(kindEl);

      card.appendChild(img);
      card.appendChild(cap);
      card.addEventListener("click", function () { openViewer(index, card); });

      frag.appendChild(card);
    });

    grid.appendChild(frag);
  }

  function setSection(section) {
    if (SECTION_ORDER.indexOf(section) === -1 || state.section === section) return;
    state.section = section;
    renderTabs();
    renderFilters();
    renderGrid();
  }

  tabButtons.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      setSection(btn.getAttribute("data-section"));
    });
    btn.addEventListener("keydown", function (event) {
      var nextIndex = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabButtons.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabButtons.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      var nextBtn = tabButtons[nextIndex];
      setSection(nextBtn.getAttribute("data-section"));
      nextBtn.focus();
    });
  });

  /* ---------- single-image viewer ---------- */

  function buildStrip() {
    viewerStrip.innerHTML = "";
    var frag = document.createDocumentFragment();
    state.viewerList.forEach(function (item, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "viewer-thumb";
      btn.setAttribute("aria-label", t.viewerThumb(item.id));
      var img = document.createElement("img");
      img.src = item.thumb;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      btn.appendChild(img);
      btn.addEventListener("click", function () { goTo(index); });
      frag.appendChild(btn);
    });
    viewerStrip.appendChild(frag);
  }

  function updateStrip() {
    var thumbs = viewerStrip.children;
    for (var i = 0; i < thumbs.length; i++) {
      var on = i === state.viewerIndex;
      thumbs[i].classList.toggle("on", on);
      if (on) {
        thumbs[i].setAttribute("aria-current", "true");
        if (thumbs[i].scrollIntoView) {
          try {
            thumbs[i].scrollIntoView({ block: "nearest", inline: "center" });
          } catch (err) {
            thumbs[i].scrollIntoView();
          }
        }
      } else {
        thumbs[i].removeAttribute("aria-current");
      }
    }
  }

  function preloadNeighbors() {
    var list = state.viewerList;
    var i = state.viewerIndex;
    [i - 1, i + 1].forEach(function (n) {
      if (n < 0 || n >= list.length) return;
      var url = list[n].src;
      if (preloadCache[url]) return;
      var im = new Image();
      preloadCache[url] = im;
      im.src = url;
    });
  }

  function showViewerItem() {
    var list = state.viewerList;
    var i = state.viewerIndex;
    var item = list[i];
    if (!item) return;

    var label = pillLabel(item);
    var hasPrev = i > 0;
    var hasNext = i < list.length - 1;

    viewerId.textContent = item.id;
    viewerPos.textContent = "/ " + list.length;
    viewerPill.textContent = label;
    viewerTitle.textContent = item.id;
    viewerMeta.textContent = t.position(i + 1, list.length);

    viewerPrev.disabled = !hasPrev;
    viewerNext.disabled = !hasNext;
    viewerPrevArrow.disabled = !hasPrev;
    viewerNextArrow.disabled = !hasNext;

    viewerImg.classList.remove("ready");
    viewerImg.setAttribute("data-id", item.id);
    viewerImg.alt = t.imageAlt(item.id, label);
    viewerImg.width = item.w;
    viewerImg.height = item.h;
    loaderText.textContent = t.loading;
    viewerLoader.hidden = false;
    viewerImg.src = item.src;

    updateStrip();
  }

  function openViewer(index, trigger) {
    if (index < 0 || index >= state.list.length) return;
    state.viewerList = state.list.slice();
    state.viewerIndex = index;
    state.lastTrigger = trigger || null;
    state.viewerOpen = true;

    viewerRoot.classList.add("open");
    viewerRoot.setAttribute("aria-hidden", "false");
    document.body.classList.add("locked");

    buildStrip();
    showViewerItem();

    window.requestAnimationFrame(function () {
      viewerClose.focus();
    });
  }

  function goTo(index) {
    if (!state.viewerOpen) return;
    if (index < 0 || index >= state.viewerList.length || index === state.viewerIndex) return;
    state.viewerIndex = index;
    showViewerItem();
  }

  function closeViewer() {
    if (!state.viewerOpen) return;
    state.viewerOpen = false;
    viewerRoot.classList.remove("open");
    viewerRoot.setAttribute("aria-hidden", "true");
    document.body.classList.remove("locked");
    viewerImg.classList.remove("ready");
    if (state.lastTrigger && typeof state.lastTrigger.focus === "function") {
      state.lastTrigger.focus();
    }
  }

  viewerImg.addEventListener("load", function () {
    if (!state.viewerOpen) return;
    var item = state.viewerList[state.viewerIndex];
    if (!item || viewerImg.getAttribute("data-id") !== item.id) return;
    viewerImg.classList.add("ready");
    viewerLoader.hidden = true;
    preloadNeighbors();
  });

  viewerImg.addEventListener("error", function () {
    if (!state.viewerOpen) return;
    viewerImg.classList.remove("ready");
    viewerLoader.hidden = false;
    loaderText.textContent = t.loadError;
  });

  viewerClose.addEventListener("click", closeViewer);
  viewerPrev.addEventListener("click", function () { goTo(state.viewerIndex - 1); });
  viewerNext.addEventListener("click", function () { goTo(state.viewerIndex + 1); });
  viewerPrevArrow.addEventListener("click", function () { goTo(state.viewerIndex - 1); });
  viewerNextArrow.addEventListener("click", function () { goTo(state.viewerIndex + 1); });

  viewerRoot.addEventListener("click", function (event) {
    if (event.target === viewerRoot) closeViewer();
  });

  viewerStage.addEventListener("touchstart", function (event) {
    if (event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  viewerStage.addEventListener("touchend", function (event) {
    if (touchStartX === null) return;
    var touch = event.changedTouches[0];
    var dx = touch.clientX - touchStartX;
    var dy = touch.clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
    if (dx < 0) goTo(state.viewerIndex + 1);
    else goTo(state.viewerIndex - 1);
  }, { passive: true });

  function getFocusable() {
    var nodes = viewerShell.querySelectorAll(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.slice.call(nodes).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!state.viewerOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeViewer();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(state.viewerIndex - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(state.viewerIndex + 1);
      return;
    }
    if (event.key === "Tab") {
      var focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === viewerShell)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- init ---------- */

  renderTabs();
  renderFilters();
  renderGrid();
})();