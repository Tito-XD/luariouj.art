const TYPES = {
  snack: "snack",
  truck: "truck",
  person: "person",
  van: "van",
};

// Feed days roll over at midnight in China Standard Time (UTC+8, no DST).
function dayKey() {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function emptyCounts() {
  return { snack: 0, truck: 0, person: 0, van: 0 };
}

function normalize(row) {
  return {
    total: Number(row.total) || 0,
    counts: {
      snack: Number(row.snack) || 0,
      truck: Number(row.truck) || 0,
      person: Number(row.person) || 0,
      van: Number(row.van) || 0,
    },
  };
}

function normalizeToday(day, rows) {
  const counts = emptyCounts();
  let total = 0;
  for (const row of rows || []) {
    if (!Object.prototype.hasOwnProperty.call(TYPES, row.type)) continue;
    const count = Math.max(0, Number(row.count) || 0);
    counts[row.type] = count;
    total += count;
  }
  return { date: day, total, counts };
}

export async function onRequestGet({ env }) {
  try {
    const row = await env.DB
      .prepare("SELECT total, snack, truck, person, van FROM feed WHERE id = 1")
      .first();
    if (!row) return json({ error: "not_initialized" }, 500);
    const day = dayKey();
    const daily = await env.DB
      .prepare("SELECT type, count FROM feed_daily WHERE day = ?")
      .bind(day)
      .all();
    return json({
      ...normalize(row),
      today: normalizeToday(day, daily.results),
    });
  } catch (err) {
    return json({ error: "lookup_failed" }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "bad_content_type" }, 415);
  }

  let body = null;
  try {
    body = await request.json();
  } catch (err) {
    return json({ error: "bad_json" }, 400);
  }

  const type = body && typeof body.type === "string" ? body.type : "";
  const column = Object.prototype.hasOwnProperty.call(TYPES, type) ? TYPES[type] : null;
  if (!column) return json({ error: "invalid_type" }, 400);

  try {
    const day = dayKey();
    // `column` comes from the fixed allow-list above, never from raw input.
    // Batch runs in one transaction so the all-time total and today's table
    // can never drift apart.
    const results = await env.DB.batch([
      env.DB
        .prepare(
          `UPDATE feed
           SET total = total + 1, ${column} = ${column} + 1
           WHERE id = 1
           RETURNING total, snack, truck, person, van`
        ),
      env.DB
        .prepare(
          `INSERT INTO feed_daily (day, type, count)
           VALUES (?, ?, 1)
           ON CONFLICT(day, type) DO UPDATE SET count = feed_daily.count + 1`
        )
        .bind(day, type),
      env.DB
        .prepare("SELECT type, count FROM feed_daily WHERE day = ?")
        .bind(day),
    ]);

    const row = results[0] && results[0].results && results[0].results[0];
    if (!row) return json({ error: "not_initialized" }, 500);
    const dailyRows = results[2] && results[2].results;
    return json({
      ...normalize(row),
      today: normalizeToday(day, dailyRows),
    });
  } catch (err) {
    return json({ error: "update_failed" }, 500);
  }
}