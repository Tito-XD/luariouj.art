/* Auto-detects the visitor's browser language (zh / ja / en) and applies it.
   No language switcher: just set it and forget it. */
(function () {
  "use strict";

  var COPY = {
    zh: {
      htmlLang: "zh-CN",
      numberLocale: "zh-CN",
      metaDesc: "luarioujar / 巨龙大路卡 · 中文 / ENG / JP · 我是一头巨大的混血龙，数字艺术家。创作工具：ps / procreate / zfold。",
      bio: [
        "luarioujar / 巨龙大路卡",
        "中文 / ENG / JP",
        "我是一头巨大的混血龙，",
        "数字艺术家。",
        "创作工具：ps / procreate / zfold。"
      ],
      feedTitle: "投喂大路卡",
      feedTotalUnit: "次投喂",
      feedGroupLabel: "选择要投喂的东西",
      statsTitle: "今日投喂统计",
      statsItem: "物件",
      statsToday: "今日",
      statsTotal: "累计",
      items: { snack: "零食", truck: "卡车", person: "小人", van: "面包车" },
      eatWord: "嚼!",
      comboText: function (n) { return "连击 ×" + n; },
      milestoneText: function (n) { return "投喂 " + n + " 次达成！"; },
      socialLabel: "社交链接",
      socialNavLabel: "社交链接",
      linkNames: { x: "X", deviantart: "DeviantArt", pixiv: "Pixiv", bluesky: "Bluesky", weibo: "微博", xiaohongshu: "小红书", bilibili: "Bilibili", artwork: "设定集" },
      linkAria: function (name) {
        return name + "（在新标签页打开）";
      },
      liveAria: function (name, title) {
        return name + "（直播中" + (title ? "：" + title : "") + "，在新标签页打开）";
      },
      liveTooltip: function (title) {
        return title ? "正在直播：" + title : "正在直播";
      },
      avatarAlt: "luarioujar 的像素风头像",
      heroAlt: "luarioujar 的橘白色巨龙兽装在圣诞树前举起双爪",
      feedAriaLabel: function (type, name, count) {
        return "投喂" + name + "，已投喂 " + count + " 次";
      },
      feedTitleAttr: function (type, name, count) {
        return "投喂" + name + "（已投喂 " + count + " 次）";
      }
    },
    en: {
      htmlLang: "en",
      numberLocale: "en-US",
      metaDesc: "luarioujar / 巨龙大路卡 · 中文 / ENG / JP · I'm a giant hybrid dragon, digital artist. Art by ps / procreate / zfold.",
      bio: [
        "luarioujar / 巨龙大路卡",
        "中文 / ENG / JP",
        "I'm a giant hybrid dragon,",
        "digital artist.",
        "Art by ps / procreate / zfold."
      ],
      feedTitle: "FEED LUARIOUJAR",
      feedTotalUnit: "feeds",
      feedGroupLabel: "Choose something to feed",
      statsTitle: "Today's feed stats",
      statsItem: "Item",
      statsToday: "Today",
      statsTotal: "Total",
      items: { snack: "Snack", truck: "Truck", person: "Person", van: "Van" },
      eatWord: "NOM!",
      comboText: function (n) { return "COMBO ×" + n; },
      milestoneText: function (n) { return n + " FEEDS!"; },
      socialLabel: "Social links",
      socialNavLabel: "Social links",
      linkNames: { x: "X", deviantart: "DeviantArt", pixiv: "Pixiv", bluesky: "Bluesky", weibo: "Weibo", xiaohongshu: "Xiaohongshu", bilibili: "Bilibili", artwork: "Artwork" },
      linkAria: function (name) {
        return name + " (opens in a new tab)";
      },
      liveAria: function (name, title) {
        return name + " (LIVE" + (title ? ": " + title : "") + ", opens in a new tab)";
      },
      liveTooltip: function (title) {
        return title ? "LIVE now: " + title : "LIVE now";
      },
      avatarAlt: "Pixel-art avatar of luarioujar",
      heroAlt: "luarioujar's orange and white dragon fursuit posing with raised paws in front of a festive tree",
      feedAriaLabel: function (type, name, count) {
        return "Feed " + name + ", fed " + count + (count === 1 ? " time" : " times");
      },
      feedTitleAttr: function (type, name, count) {
        return "Feed " + name + " (fed " + count + (count === 1 ? " time" : " times") + ")";
      }
    },
    ja: {
      htmlLang: "ja",
      numberLocale: "ja-JP",
      metaDesc: "luarioujar / 巨龙大路卡 · 中文 / ENG / JP · 巨大なハイブリッドドラゴンであり、デジタルアーティスト。制作：ps / procreate / zfold。",
      bio: [
        "luarioujar / 巨龙大路卡",
        "中文 / ENG / JP",
        "巨大なハイブリッドドラゴン、",
        "デジタルアーティスト。",
        "制作：ps / procreate / zfold。"
      ],
      feedTitle: "大路卡にエサ",
      feedTotalUnit: "回",
      feedGroupLabel: "あげるものを選ぶ",
      statsTitle: "今日のエサ集計",
      statsItem: "項目",
      statsToday: "今日",
      statsTotal: "合計",
      items: { snack: "おやつ", truck: "トラック", person: "人間", van: "バン" },
      eatWord: "モグ!",
      comboText: function (n) { return "コンボ ×" + n; },
      milestoneText: function (n) { return n + " 回達成！"; },
      socialLabel: "ソーシャルリンク",
      socialNavLabel: "ソーシャルリンク",
      linkNames: { x: "X", deviantart: "DeviantArt", pixiv: "Pixiv", bluesky: "Bluesky", weibo: "Weibo", xiaohongshu: "小紅書", bilibili: "Bilibili", artwork: "作品集" },
      linkAria: function (name) {
        return name + "（新しいタブで開く）";
      },
      liveAria: function (name, title) {
        return name + "（ライブ配信中" + (title ? "：" + title : "") + "、新しいタブで開く）";
      },
      liveTooltip: function (title) {
        return title ? "ライブ配信中：" + title : "ライブ配信中";
      },
      avatarAlt: "luarioujar のピクセルアート風アバター",
      heroAlt: "クリスマスツリーの前で両手を上げる、オレンジと白のドラゴン着ぐるみ",
      feedAriaLabel: function (type, name, count) {
        return name + "をあげる、これまで " + count + " 回";
      },
      feedTitleAttr: function (type, name, count) {
        return name + "をあげる（" + count + " 回）";
      }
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

  function apply(locale) {
    var copy = COPY[locale];
    if (!copy) return;

    document.documentElement.lang = copy.htmlLang;

    setMeta('meta[name="description"]', copy.metaDesc);
    setMeta('meta[property="og:description"]', copy.metaDesc);
    setMeta('meta[name="twitter:description"]', copy.metaDesc);
    setMeta('meta[property="og:image:alt"]', copy.heroAlt);

    var bioLines = document.querySelectorAll(".bio .bio-line");
    for (var i = 0; i < bioLines.length && i < copy.bio.length; i++) {
      bioLines[i].textContent = copy.bio[i];
    }

    var feedTitle = document.getElementById("feed-title");
    if (feedTitle) feedTitle.textContent = copy.feedTitle;

    var totalLabel = document.querySelector("[data-feed-total-label]");
    if (totalLabel) totalLabel.textContent = copy.feedTotalUnit;

    var feedActions = document.querySelector(".feed-actions");
    if (feedActions) feedActions.setAttribute("aria-label", copy.feedGroupLabel);

    var statsTitle = document.getElementById("feed-stats-title");
    if (statsTitle) statsTitle.textContent = copy.statsTitle;

    var statsItem = document.querySelector("[data-feed-stats-item]");
    if (statsItem) statsItem.textContent = copy.statsItem;

    var statsToday = document.querySelector("[data-feed-stats-today]");
    if (statsToday) statsToday.textContent = copy.statsToday;

    var statsTotal = document.querySelector("[data-feed-stats-total]");
    if (statsTotal) statsTotal.textContent = copy.statsTotal;

    var buttons = document.querySelectorAll(".feed-btn[data-feed]");
    for (var j = 0; j < buttons.length; j++) {
      var btn = buttons[j];
      var type = btn.getAttribute("data-feed");
      var name = copy.items[type];
      if (!name) continue;
      btn.setAttribute("data-feed-name", name);
      var nameEl = btn.querySelector(".feed-name");
      if (nameEl) nameEl.textContent = name;
    }

    var statHeads = document.querySelectorAll("[data-feed-stat-head]");
    for (var s = 0; s < statHeads.length; s++) {
      var headType = statHeads[s].getAttribute("data-feed-stat-head");
      if (copy.items[headType]) statHeads[s].textContent = copy.items[headType];
    }

    var linksWrap = document.querySelector(".links-wrap");
    if (linksWrap) linksWrap.setAttribute("aria-label", copy.socialNavLabel);

    var sectionLabel = document.querySelector(".section-label");
    if (sectionLabel) sectionLabel.textContent = copy.socialLabel;

    var linkCards = document.querySelectorAll(".link-card");
    for (var k = 0; k < linkCards.length; k++) {
      var card = linkCards[k];
      var linkKey = card.getAttribute("data-link");
      var linkName = (linkKey && copy.linkNames[linkKey]) || "";
      if (!linkName) continue;
      var linkNameEl = card.querySelector(".link-name");
      if (linkNameEl) linkNameEl.textContent = linkName;
      card.setAttribute("aria-label", copy.linkAria(linkName));
    }

    // Two rows of social icons: 4 international + 3 Chinese platforms.
    // Chinese visitors see the domestic row first; everyone else sees the
    // international row first.
    var links = document.querySelector(".links");
    if (links) {
      var intlRow = links.querySelector('[data-links-group="intl"]');
      var cnRow = links.querySelector('[data-links-group="cn"]');
      if (intlRow && cnRow) {
        if (locale === "zh") {
          links.appendChild(cnRow);
          links.appendChild(intlRow);
        } else {
          links.appendChild(intlRow);
          links.appendChild(cnRow);
        }
      }
    }

    var avatar = document.querySelector(".avatar");
    if (avatar) avatar.setAttribute("alt", copy.avatarAlt);

    var heroImg = document.querySelector(".hero-img");
    if (heroImg) heroImg.setAttribute("alt", copy.heroAlt);

    window.LUARIOU_I18N = {
      locale: locale,
      numberLocale: copy.numberLocale,
      eatWord: copy.eatWord,
      comboText: copy.comboText,
      milestoneText: copy.milestoneText,
      items: copy.items,
      linkAria: copy.linkAria,
      liveAria: copy.liveAria,
      liveTooltip: copy.liveTooltip,
      feedAriaLabel: copy.feedAriaLabel,
      feedTitleAttr: copy.feedTitleAttr
    };

    // feed.js loads next (defer order); tell it to refresh labels if it already ran.
    document.dispatchEvent(new CustomEvent("luariouj:i18n", { detail: { locale: locale } }));
  }

  apply(detectLocale());
})();