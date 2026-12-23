#!/usr/bin/env python3
"""Poll luarioujar's Bilibili live status and update live-status.json.

Run by GitHub Actions on a schedule because Bilibili blocks Cloudflare's
egress IPs with HTTP 412. Only rewrites live-status.json when live / title /
roomId / url actually change, so there are no noisy commits while offline.
"""

from __future__ import annotations

import json
import pathlib
import sys
import urllib.request
from datetime import datetime, timezone

UID = "8256575"
PROFILE_URL = f"https://space.bilibili.com/{UID}"
PRIMARY_URL = (
    f"https://api.live.bilibili.com/room/v1/Room/get_status_info_by_uids?uids[]={UID}"
)
FALLBACK_URL = f"https://api.live.bilibili.com/room/v1/Room/getRoomInfoOld?mid={UID}"
OUT = pathlib.Path(__file__).resolve().parent.parent / "live-status.json"
COMPARE_KEYS = ("live", "title", "roomId", "url")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": PROFILE_URL,
    "Accept": "application/json, text/plain, */*",
}


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as res:
        return json.loads(res.read().decode("utf-8"))


def room_url(room_id: int) -> str:
    return f"https://live.bilibili.com/{room_id}" if room_id else PROFILE_URL


def fetch_status() -> dict:
    errors = []

    try:
        body = fetch_json(PRIMARY_URL)
        if body.get("code") == 0 and isinstance(body.get("data"), dict):
            info = body["data"].get(UID)
            if info:
                room_id = int(info.get("room_id") or 0)
                return {
                    "live": int(info.get("live_status") or 0) == 1,
                    "title": str(info.get("title") or "")[:120],
                    "roomId": room_id,
                    "url": room_url(room_id),
                }
            # A valid response without that UID means there is no live room.
            return {"live": False, "title": "", "roomId": 0, "url": PROFILE_URL}
        errors.append(f"primary code={body.get('code')} msg={body.get('message')}")
    except Exception as exc:  # noqa: BLE001 - report and try the fallback
        errors.append(f"primary error={exc}")

    try:
        body = fetch_json(FALLBACK_URL)
        if body.get("code") == 0 and isinstance(body.get("data"), dict):
            data = body["data"]
            room_id = int(data.get("roomid") or 0)
            has_room = int(data.get("roomStatus") or 0) == 1
            return {
                # roundStatus is only a replay loop; liveStatus 1 is a real stream.
                "live": (
                    has_room
                    and int(data.get("liveStatus") or 0) == 1
                    and int(data.get("roundStatus") or 0) != 1
                ),
                "title": str(data.get("title") or "")[:120] if has_room else "",
                "roomId": room_id if has_room else 0,
                "url": room_url(room_id) if has_room else PROFILE_URL,
            }
        errors.append(f"fallback code={body.get('code')} message={body.get('message')}")
    except Exception as exc:  # noqa: BLE001
        errors.append(f"fallback error={exc}")

    raise RuntimeError("; ".join(errors) or "unknown Bilibili error")


def main() -> int:
    current = {}
    if OUT.exists():
        try:
            current = json.loads(OUT.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            current = {}

    status = fetch_status()
    if all(current.get(key) == status[key] for key in COMPARE_KEYS):
        print(f"No change: live={status['live']} title={status['title']!r}")
        return 0

    status["updatedAt"] = (
        datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    )
    OUT.write_text(
        json.dumps(status, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Updated: {json.dumps(status, ensure_ascii=False)}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        print(f"Failed to update live status: {exc}", file=sys.stderr)
        sys.exit(1)