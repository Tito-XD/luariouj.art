const TYPES = {
  snack: "snack",
  truck: "truck",
  person: "person",
  van: "van",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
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

export async function onRequestGet({ env }) {
  try {
    const row = await env.DB
      .prepare("SELECT total, snack, truck, person, van FROM feed WHERE id = 1")
      .first();
    if (!row) return json({ error: "not_initialized" }, 500);
    return json(normalize(row));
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
    // `column` comes from the fixed allow-list above, never from raw input.
    const row = await env.DB
      .prepare(
        `UPDATE feed
         SET total = total + 1, ${column} = ${column} + 1
         WHERE id = 1
         RETURNING total, snack, truck, person, van`
      )
      .first();
    if (!row) return json({ error: "not_initialized" }, 500);
    return json(normalize(row));
  } catch (err) {
    return json({ error: "update_failed" }, 500);
  }
}