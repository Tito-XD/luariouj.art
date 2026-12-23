# luariouj.art

[luarioujar（巨龙大路卡）](https://luariouj.art/) 的个人链接页，部署在 **Cloudflare Pages**。

单页 Linktree 风格站点 + 一个 Cloudflare Pages Function + D1 计数，包含一个「投喂大路卡」的像素小互动；另有 `/artwork/` 作品画廊。

## 功能

- 奶油纸色 × 像素颗粒风格，桌面端左侧信息栏 / 右侧 Hero 图，移动端 Hero 置顶 + 头像跨边界。
- 字体：西文 / 数字用 Space Grotesk，中文用未来荧黑 Glow Sans SC，日文用 Glow Sans JP（均自托管子集 WOFF2）。
- 两排共八个入口：X / DeviantArt / Pixiv / Bluesky，以及 微博 / 小红书 / Bilibili / 设定集（`/artwork/`）。
- 中 / 英 / 日三语自动切换：不提供切换按钮，根据浏览器语言自动展示（`zh*` → 中文，`ja*` → 日本語，其余 → English），同步更新页面文案、无障碍标签、`html lang` 和投喂动画文字。
- **投喂大路卡**：四个像素按钮（零食 / 卡车 / 小人 / 面包车）。点击后对应图标沿弧线飞向头像并被「嚼掉」，带头像咀嚼回弹、碎屑和「嚼!」字样；点击次数通过 `/api/feed` 写入 D1，全局累计。
- **投喂彩蛋**：1.6 秒内连续投喂触发连击（3 / 5 / 10 / 20），累计每跨过 50 次触发里程碑庆祝，普通投喂约 9% 概率出现金色特殊版。
- **今日投喂统计**：投喂区下方的小统计表按物件显示今日数量与累计数量，当天数据按 UTC+8 跨日清零（`feed_daily` 表按天保留记录），点击后实时更新。
- **Bilibili 直播状态**：GitHub Actions 在工作日晚上（北京时间 20:00–次日 02:00，每 5 分钟）和周末白天（08:00–次日 02:00，每 10 分钟）查询 UID `8256575` 的直播状态，只在开播 / 关播或标题变化时更新 `live-status.json` 并触发 Pages 自动部署；开播时首页 Bilibili 卡片右上角出现带呼吸圆点的 `LIVE` 小标，未开播时完全隐藏。由于 B 站会以 `412 request was banned` 拦截 Cloudflare 出口 IP，查询放在 GitHub Actions 执行，浏览器只读取同源静态状态文件。
- **`/artwork/` 作品画廊**：奶油纸本风格，按「自己画的 / 别人画的 / 兽装照片」分类展示 77 张去重后留存作品（17 / 39 / 21）；「别人画的」支持完全一致 31 / 略有不同 8 筛选；点击任意作品进入单张查看器，可键盘、按钮或手机左右滑动翻页，并带底部缩略图条。中 / 英 / 日自动切换，无手动切换按钮。

## 目录

```
index.html                 页面结构、样式与内联 SVG
i18n.js                    浏览器语言检测与中 / 英 / 日文案
feed.js                    投喂交互、飞行动画与 API 请求（会自注入动画样式）
live.js                    读取 /live-status.json，切换 Bilibili 卡片上的 LIVE 小标
live-status.json           当前 B 站直播状态（由 GitHub Actions 自动更新）
scripts/update_live_status.py  定时查询 B 站接口并更新 live-status.json
.github/workflows/live-status.yml  GitHub Actions：每 5 分钟检查直播状态
_headers                   Cloudflare Pages 响应头 / CSP
avatar.png                 像素头像与 favicon
assets/                    Hero 图（WebP）、OG 封面、自托管字体
functions/api/feed.js      Pages Function：GET / POST /api/feed
schema.sql                 D1 表结构
artwork/                   /artwork/ 作品画廊（index.html、gallery.css、gallery.js、gallery-data.js）
artwork/assets/full/       77 张带元数据与盲水印的保护版原图
artwork/assets/thumb/      画廊用 640px WebP 缩略图
```

## 部署

仓库已通过 **Cloudflare Pages Git 集成** 关联，向 `main` 分支推送后会自动构建并部署到 `https://luariouj.art/`（构建命令留空，输出目录 `/`，Functions 与 `_headers` 自动生效）。

首次创建环境需要：

1. 创建 D1 数据库并初始化表：

   ```bash
   npx wrangler d1 create luariouj-feed
   npx wrangler d1 execute luariouj-feed --remote --file=./schema.sql
   ```

2. 在 Cloudflare Pages 项目 `luariouj` 的 Settings → Bindings 里绑定 D1，变量名 `DB`，指向 `luariouj-feed`。

3. Cloudflare Pages 项目 Settings → Git 里连接 `Tito-XD/luariouj.art`，生产分支 `main`，框架预设选「无」，构建命令留空，构建输出目录 `/`。

需要绕过 Git 时也可以本地手动部署（在仓库根目录执行，`functions/` 会被自动打包）：

```bash
npx wrangler pages deploy . --project-name luariouj --branch main
```

自定义域名 `luariouj.art` 在 Pages 项目里绑定，DNS 添加 CNAME 指向 `luariouj.pages.dev`。

## API

- `GET /api/feed` → `{ "total": 533, "counts": { "snack": 153, "truck": 155, "person": 144, "van": 81 }, "today": { "date": "2026-12-22", "total": 12, "counts": { "snack": 4, "truck": 3, "person": 2, "van": 3 } } }`
- `POST /api/feed`，`Content-Type: application/json`，body `{ "type": "snack" | "truck" | "person" | "van" }` → 同一事务内累加累计数与当日数，返回最新计数（含 `today`）。
- `GET /live-status.json` → `{ "live": true, "title": "直播间标题", "roomId": 6317677, "url": "https://live.bilibili.com/6317677", "updatedAt": "2026-12-23T14:30:00Z" }`。由 GitHub Actions 在工作日晚上、周末白天定时检查；状态不变时不写入、不产生提交，开播或关播后需要等待下一次定时任务和 Pages 重新部署。

## 本地预览

```bash
python -m http.server 8788
```

纯静态预览没有 `/api/feed`，页面会保留投喂按钮可用、计数显示为 0 / 本地临时值；线上计数由 Pages Function + D1 提供。