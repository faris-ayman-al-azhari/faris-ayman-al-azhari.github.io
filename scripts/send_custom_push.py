#!/usr/bin/env python3
"""Sends a notification the owner writes himself in /admin.

The message lives in data/push-outbox.json. Nothing is sent until its status is
"send" (the admin calls it «أرسل الآن لكل المشتركين»). Every sent message is
remembered by its id in data/push-sent.json, so saving the same entry again can
never send it twice. After a successful send the entry is marked "sent" with the
time, and the workflow commits both files back.

Usage:
    python3 scripts/send_custom_push.py            # real run
    python3 scripts/send_custom_push.py --dry-run  # print what would be sent
"""
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://faris-ayman-al-azhari.github.io"
API = "https://api.onesignal.com/notifications"
DRY = "--dry-run" in sys.argv
CAIRO = timezone(timedelta(hours=2))


def load(path, default=None):
    p = os.path.join(ROOT, path)
    if not os.path.exists(p):
        return default
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception as e:
        print("could not read", path, e)
        return default


def save(path, data):
    p = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def send(app_id, api_key, icon, title, message, url):
    body = {
        "app_id": app_id,
        "target_channel": "push",
        "included_segments": ["Active Subscriptions"],
        "contents": {"en": message, "ar": message},
    }
    if title:
        body["headings"] = {"en": title, "ar": title}
    if icon:
        body["chrome_web_icon"] = icon if icon.startswith("http") else SITE + icon
    body["url"] = url or SITE + "/"
    req = urllib.request.Request(
        API,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Key {api_key}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode("utf-8", "replace")
            status = r.status
    except urllib.error.HTTPError as e:
        # say exactly what OneSignal answered; never print the key
        detail = ""
        try:
            detail = e.read().decode("utf-8", "replace")
        except Exception:
            pass
        return False, f"HTTP {e.code} {e.reason} :: {detail.strip()[:400]}"
    except Exception as e:
        return False, f"{type(e).__name__}: {e}"
    try:
        out = json.loads(raw)
    except Exception:
        return False, f"HTTP {status} but the answer was not JSON :: {raw.strip()[:300]}"
    if isinstance(out, dict) and out.get("errors"):
        return False, f"HTTP {status} errors :: {json.dumps(out['errors'], ensure_ascii=False)[:400]}"
    if isinstance(out, dict) and out.get("id"):
        rc = out.get("recipients")
        return True, f"id {out['id']} recipients {rc if rc is not None else 'unknown'}"
    return False, f"HTTP {status} unexpected answer :: {raw.strip()[:300]}"


def main():
    settings = load("data/settings.json", {}) or {}
    notify = settings.get("notify") or {}
    app_id = str(notify.get("appId") or "").strip()
    api_key = os.environ.get("ONESIGNAL_API_KEY", "").strip()
    texts = load("data/notify-texts.json", {}) or {}
    icon = str(texts.get("icon") or "").strip()

    outbox = load("data/push-outbox.json", {}) or {}
    messages = outbox.get("messages") or []
    sent_log = load("data/push-sent.json", {}) or {}
    already = [str(x) for x in (sent_log.get("sent") or [])]

    if not app_id:
        print("no app id in data/settings.json - nothing to send")
        return 0
    if not api_key and not DRY:
        print("ONESIGNAL_API_KEY is missing")
        return 1

    if os.path.exists(os.path.join(ROOT, "data/os-diag.flag")):
        import time as _t
        diag = {}
        def get(u):
            req = urllib.request.Request(u, headers={"Authorization": "Key " + api_key})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        players = []
        try:
            pj = get("https://api.onesignal.com/players?app_id=" + app_id + "&limit=300&offset=0")
            for p in (pj.get("players") or []):
                players.append({k: p.get(k) for k in ("id", "device_model", "language", "created_at", "last_active", "notification_types", "invalid_identifier")})
        except Exception as e:
            diag["players_error"] = type(e).__name__ + ": " + str(e)[:200]
        diag["players"] = players
        ar = [p for p in players if p.get("language") == "ar" and not p.get("invalid_identifier")]
        ar.sort(key=lambda p: p.get("created_at") or 0, reverse=True)
        target = ar[0] if ar else None
        diag["target"] = {"id": target.get("id"), "created_at": target.get("created_at"), "last_active": target.get("last_active")} if target else None
        if target and (target.get("created_at") or 0) > 1796365000:
            body = {"app_id": app_id, "target_channel": "push",
                    "include_player_ids": [target["id"]],
                    "contents": {"en": "مبروك الموقع", "ar": "مبروك الموقع"},
                    "headings": {"en": "حبيبااااي", "ar": "حبيبااااي"},
                    "url": SITE + "/"}
            if icon:
                body["chrome_web_icon"] = icon if icon.startswith("http") else SITE + icon
            req = urllib.request.Request(API, data=json.dumps(body).encode("utf-8"),
                                         headers={"Content-Type": "application/json", "Authorization": "Key " + api_key})
            nid = None
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    out = json.loads(r.read().decode("utf-8", "replace"))
                nid = out.get("id")
                diag["send"] = {"ok": True, "id": nid, "recipients": out.get("recipients"), "errors": out.get("errors")}
            except urllib.error.HTTPError as e:
                d = ""
                try:
                    d = e.read().decode("utf-8", "replace")
                except Exception:
                    pass
                diag["send"] = {"ok": False, "code": e.code, "detail": d.strip()[:400]}
            except Exception as e:
                diag["send"] = {"ok": False, "err": type(e).__name__ + ": " + str(e)[:200]}
            if nid:
                _t.sleep(25)
                try:
                    n = get("https://api.onesignal.com/notifications/" + nid + "?app_id=" + app_id)
                    diag["notif"] = {k: n.get(k) for k in ("successful", "failed", "errored", "remaining", "platform_delivery_stats")}
                except Exception as e:
                    diag["notif_error"] = type(e).__name__ + ": " + str(e)[:200]
        sent_log["diag"] = diag
        save("data/push-sent.json", sent_log)
        print("DIAG", json.dumps(diag, ensure_ascii=False)[:6000])
        return 0

    sent_any = False
    failed = 0
    last_error = ""
    for entry in messages:
        mid = str(entry.get("id") or "").strip()
        status = str(entry.get("status") or "").strip()
        if status != "send":
            continue
        if not mid:
            print("an entry has status send but no id - skipped, nothing sent")
            failed += 1
            continue
        if mid in already:
            print("already sent:", mid, "- skipped")
            if not DRY:
                entry["status"] = "sent"
            continue
        message = str(entry.get("message") or "").strip()
        title = str(entry.get("title") or "").strip()
        if not message:
            print("entry", mid, "has no message - skipped, nothing sent")
            failed += 1
            continue
        if DRY:
            print("[dry-run] would send:", json.dumps(
                {"id": mid, "title": title, "message": message,
                 "url": entry.get("url") or SITE + "/"}, ensure_ascii=False))
            continue
        ok, info = send(app_id, api_key, icon, title, message, str(entry.get("url") or "").strip())
        if ok:
            print("sent:", mid, info)
            entry["status"] = "sent"
            entry["sent_at"] = datetime.now(CAIRO).strftime("%Y-%m-%d %H:%M")
            already.append(mid)
            sent_any = True
        else:
            print("failed:", mid, info)
            failed += 1
            last_error = info

    if DRY:
        return 0
    # النتيجة والخطأ بيتكتبوا في الملفات عشان تبان من غير ما حد يفتح سجلات Actions
    sent_log["sent"] = already
    sent_log["last_attempt"] = datetime.now(CAIRO).strftime("%Y-%m-%d %H:%M")
    sent_log["last_result"] = "sent" if sent_any else ("failed" if failed else "nothing to send")
    if failed and last_error:
        sent_log["last_error"] = last_error
    elif sent_any:
        sent_log.pop("last_error", None)
    if sent_any or failed or any(e.get("status") == "sent" for e in messages):
        save("data/push-outbox.json", outbox)
        save("data/push-sent.json", sent_log)
    if failed:
        print("SEND FAILED:", last_error)
        return 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
