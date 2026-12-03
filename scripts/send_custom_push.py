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
        "included_segments": ["Subscribed Users"],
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

    # --- مؤقت: تشخيص حالة الاشتراكات (بيتشال بعد الاستخدام) ---
    if os.path.exists(os.path.join(ROOT, "data/os-diag.flag")):
        import gzip
        import io
        import csv
        import time as _t
        diag = {}
        try:
            req = urllib.request.Request("https://api.onesignal.com/apps/" + app_id,
                                         headers={"Authorization": "Key " + api_key})
            with urllib.request.urlopen(req, timeout=30) as r:
                app = json.loads(r.read().decode("utf-8", "replace"))
            diag["app"] = {k: app.get(k) for k in ("players", "messageable_players", "chrome_web_origin",
                                                  "safari_site_origin", "channels", "site_name")}
        except Exception as e:
            diag["app_error"] = type(e).__name__ + ": " + str(e)
        try:
            req = urllib.request.Request("https://api.onesignal.com/apps/" + app_id + "/segments?limit=50",
                                         headers={"Authorization": "Key " + api_key})
            with urllib.request.urlopen(req, timeout=30) as r:
                seg = json.loads(r.read().decode("utf-8", "replace"))
            lst = seg.get("segments") if isinstance(seg, dict) else seg
            diag["segments"] = [{"name": (s or {}).get("name"), "size": (s or {}).get("size")} for s in (lst or [])]
        except Exception as e:
            diag["segments_error"] = type(e).__name__ + ": " + str(e)
        try:
            req = urllib.request.Request("https://api.onesignal.com/apps/" + app_id + "/subscriptions/export",
                                         data=b"{}",
                                         headers={"Content-Type": "application/json",
                                                  "Authorization": "Key " + api_key},
                                         method="POST")
            with urllib.request.urlopen(req, timeout=60) as r:
                ex = json.loads(r.read().decode("utf-8", "replace"))
            url = ex.get("csv_file_url")
            diag["export_has_url"] = bool(url)
            raw = None
            if url:
                for _ in range(6):
                    try:
                        with urllib.request.urlopen(url, timeout=60) as r2:
                            raw = r2.read()
                        break
                    except Exception:
                        _t.sleep(3)
            if raw:
                txt = gzip.decompress(raw).decode("utf-8", "replace")
                rows = list(csv.DictReader(io.StringIO(txt)))
                diag["sub_count"] = len(rows)
                diag["columns"] = list(rows[0].keys()) if rows else []
                keep = []
                for row in rows[:40]:
                    keep.append({k: v for k, v in row.items() if k in ("id", "type", "notification_types", "invalid_identifier", "device_type", "external_user_id", "unsubscribed_at", "last_active", "created_at")})
                diag["subs"] = keep
            else:
                diag["export_no_file"] = True
        except Exception as e:
            diag["export_error"] = type(e).__name__ + ": " + str(e)
        sent_log["diag"] = diag
        save("data/push-sent.json", sent_log)
        print("DIAG", json.dumps(diag, ensure_ascii=False)[:4000])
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
