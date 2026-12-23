const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const URLS = [
  "https://api.live.bilibili.com/room/v1/Room/get_status_info_by_uids?uids[]=8256575",
  "https://api.live.bilibili.com/room/v1/Room/getRoomInfoOld?mid=8256575",
  "https://api.live.bilibili.com/room/v1/Room/get_info?room_id=6317677",
  "https://api.live.bilibili.com/room/v1/Room/room_init?id=6317677",
  "https://api.live.bilibili.com/xlive/web-room/v1/index/getInfoByRoom?room_id=6317677",
  "https://api.live.bilibili.com/xlive/web-room/v1/index/getH5InfoByRoom?room_id=6317677",
  "https://live.bilibili.com/6317677",
  "https://api.bilibili.com/x/space/acc/info?mid=8256575",
];

export async function onRequestGet() {
  const out = [];
  for (const url of URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent": UA,
          "referer": "https://space.bilibili.com/8256575",
          "accept": "application/json, text/plain, */*",
        },
        signal: controller.signal,
      });
      const text = await res.text();
      out.push({
        url,
        status: res.status,
        type: res.headers.get("content-type"),
        body: text.slice(0, 180),
      });
    } catch (err) {
      out.push({ url, error: String((err && err.message) || err) });
    } finally {
      clearTimeout(timer);
    }
  }
  return new Response(JSON.stringify(out, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}