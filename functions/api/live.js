// Public Bilibili live status for luarioujar (UID 8256575).
// The browser only talks to this same-origin endpoint; Bilibili is queried
// server-side and cached at the edge so visitors never hit Bilibili directly.

const BILI_UID = "8256575";
const PROFILE_URL = `https://space.bilibili.com/${BILI_UID}`;
const FRESH_TTL = 60;
const ERROR_TTL = 30;
const STALE_TTL = 300;

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function json(data, cacheControl = "no-store", status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
    },
  });
}

function cacheRequest(name) {
  return new Request(`https://luariouj.art/__live_cache/${name}/${BILI_UID}`);
}

async function readCache(name) {
  if (typeof caches === "undefined" || !caches.default) return null;
  try {
    const res = await caches.default.match(cacheRequest(name));
    return res ? await res.json() : null;
  } catch (err) {
    return null;
  }
}

async function writeCache(name, data, ttl) {
  if (typeof caches === "undefined" || !caches.default) return;
  try {
    const res = new Response(JSON.stringify(data), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": `public, max-age=${ttl}`,
      },
    });
    await caches.default.put(cacheRequest(name), res);
  } catch (err) {
    // Cache API is best-effort; a cache failure must never break the endpoint.
  }
}

function normalize({ live, title, roomId }) {
  const id = Number(roomId) || 0;
  return {
    live: Boolean(live),
    title: typeof title === "string" ? title.slice(0, 120) : "",
    roomId: id,
    url: id ? `https://live.bilibili.com/${id}` : PROFILE_URL,
    checkedAt: new Date().toISOString(),
  };
}

function parseByUids(body) {
  if (!body || body.code !== 0 || !body.data) return null;
  const info = body.data[BILI_UID];
  if (!info) {
    return normalize({ live: false, title: "", roomId: 0 });
  }
  return normalize({
    live: Number(info.live_status) === 1,
    title: info.title,
    roomId: info.room_id,
  });
}

function parseOldInfo(body) {
  if (!body || body.code !== 0 || !body.data) return null;
  const data = body.data;
  if (Number(data.roomStatus) !== 1) {
    return normalize({ live: false, title: "", roomId: 0 });
  }
  return normalize({
    // roundStatus is only a replay loop; only liveStatus 1 counts as truly live.
    live: Number(data.liveStatus) === 1 && Number(data.roundStatus) !== 1,
    title: data.title,
    roomId: data.roomid,
  });
}

async function fetchUpstream() {
  const endpoints = [
    {
      url: `https://api.live.bilibili.com/room/v1/Room/get_status_info_by_uids?uids[]=${BILI_UID}`,
      parse: parseByUids,
    },
    {
      url: `https://api.live.bilibili.com/room/v1/Room/getRoomInfoOld?mid=${BILI_UID}`,
      parse: parseOldInfo,
    },
  ];

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(endpoint.url, {
        headers: {
          "user-agent": UA,
          "referer": PROFILE_URL,
          "accept": "application/json, text/plain, */*",
        },
        cf: { cacheTtl: 0, cacheEverything: false },
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const parsed = endpoint.parse(await res.json());
      if (parsed) return parsed;
    } catch (err) {
      // Try the fallback endpoint.
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

export async function onRequestGet() {
  const fresh = await readCache("fresh");
  if (fresh) {
    return json(fresh, "public, max-age=30, s-maxage=60, stale-while-revalidate=120");
  }

  const live = await fetchUpstream();
  if (live) {
    await Promise.all([
      writeCache("fresh", live, FRESH_TTL),
      writeCache("stale", live, STALE_TTL),
    ]);
    return json(live, "public, max-age=30, s-maxage=60, stale-while-revalidate=120");
  }

  // Upstream blocked or timed out: briefly reuse the last good answer, and
  // cache the failure for a short while so traffic does not hammer Bilibili.
  const stale = await readCache("stale");
  if (stale) {
    const data = { ...stale, stale: true };
    await writeCache("fresh", data, ERROR_TTL);
    return json(data, "public, max-age=15, s-maxage=30");
  }

  const fallback = {
    ...normalize({ live: false, title: "", roomId: 0 }),
    unavailable: true,
  };
  await writeCache("fresh", fallback, ERROR_TTL);
  return json(fallback, "public, max-age=15, s-maxage=30");
}