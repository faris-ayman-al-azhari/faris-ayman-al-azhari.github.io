#!/usr/bin/env python3
"""Sends a OneSignal push when a new video, photo or post is added.

Reads the message wording from data/notify-texts.json (edited in /admin) and the
app id from data/settings.json. Compares the data files with the commit that came
before, so only items added in this push are announced. Every announced item is
remembered in data/notify-sent.json so a rerun never sends it twice.

Usage:
    python3 scripts/notify_new.py            # real run
    python3 scripts/notify_new.py --dry-run  # print what would be sent
"""
import json
import os
import re
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://faris-ayman-al-azhari.github.io"
API = "https://api.onesignal.com/notifications"
BEFORE = os.environ.get("BEFORE_SHA", "").strip()
DRY = "--dry-run" in sys.argv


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
    json.dump(data, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(p, "a", encoding="utf-8").write("\n")


def previous(path):
    """The same data file as it was before this push, or None when it is new."""
    if not BEFORE or set(BEFORE) == {"0"}:
        return None
    try:
        out = subprocess.run(["git", "show", f"{BEFORE}:{path}"], capture_output=True, text=True, cwd=ROOT)
        if out.returncode != 0:
            return None
        return json.loads(out.stdout)
    except Exception:
        return None


def items(data, key):
    if isinstance(data, dict):
        data = data.get(key) or []
    return data if isinstance(data, list) else []


def slugify(path):
    b = os.path.splitext(os.path.basename(path or ""))[0]
    return re.sub(r"[^A-Za-z0-9_-]+", "-", b).strip("-").lower() or None


def first_words(text, n=3):
    """The opening words of a title, with hashtags dropped."""
    t = re.sub(r"#\S+", " ", (text or "").strip())
    t = re.sub(r"\s+", " ", t).strip()
    words = [w for w in t.split(" ") if w]
    if not words:
        return ""
    head = " ".join(words[:n]).strip(" .،,:-–—")
    return head + "…" if len(words) > n else head


def key_of(kind, item):
    if kind == "video":
        return (item.get("file") or item.get("poster") or item.get("title") or "").strip()
    if kind == "photo":
        return (item.get("image") or "").strip()
    return (item.get("title") or (item.get("body") or "")[:80] or "").strip()


def build(kind, item, index, texts):
    """Message text and link for one new item."""
    if kind == "video":
        title = (item.get("home_title") or item.get("title") or "").strip()
        slug = slugify(item.get("file"))
        url = f"{SITE}/videos/{slug}.html" if slug else SITE + "/"
        poster = (item.get("poster") or "").lstrip("/")
        image = f"{SITE}/{poster}" if poster else None
    elif kind == "photo":
        title = (item.get("caption") or "").strip().split("\n")[0]
        slug = slugify(item.get("image"))
        url = f"{SITE}/photos/{slug}.html" if slug else SITE + "/"
        image = None
    else:
        title = (item.get("title") or (item.get("body") or "").strip().split("\n")[0]).strip()
        date = (item.get("date") or "").strip()[:10]
        url = f"{SITE}/posts/{date or 'post'}-{index}.html"
        image = None

    short = first_words(title)
    ar = (texts.get(kind + "_ar") or "").replace("{title}", short)
    en = (texts.get(kind + "_en") or "").replace("{title}", short)
    if not re.search(r"[A-Za-z]", short):
        en = ar  # an Arabic-only title reads better inside the Arabic sentence
    return {"kind": kind, "url": url, "image": image, "ar": ar.strip(), "en": en.strip()}


def send(app_id, api_key, icon, msg):
    body = {
        "app_id": app_id,
        "included_segments": ["Active Subscriptions"],
        "headings": {"en": msg["ar"], "ar": msg["ar"]},
        "contents": {"en": msg["ar"], "ar": msg["ar"]},
        "url": msg["url"],
    }
    if icon:
        body["chrome_web_icon"] = icon if icon.startswith("http") else SITE + icon
    if msg["image"]:
        body["big_picture"] = msg["image"]
        body["chrome_web_image"] = msg["image"]
    req = urllib.request.Request(
        API,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Key {api_key}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            out = json.loads(r.read().decode("utf-8"))
            return True, out.get("id", "sent")
    except Exception as e:
        detail = ""
        if hasattr(e, "read"):
            try:
                detail = e.read().decode("utf-8")[:300]
            except Exception:
                pass
        return False, f"{e} {detail}".strip()


def main():
    settings = load("data/settings.json", {}) or {}
    notify = settings.get("notify") or {}
    app_id = str(notify.get("appId") or "").strip()
    api_key = os.environ.get("ONESIGNAL_API_KEY", "").strip()
    texts = load("data/notify-texts.json", {}) or {}
    icon = str(texts.get("icon") or "").strip()

    if notify.get("enabled") is False:
        print("notifications are switched off in data/settings.json")
        return 0
    if not app_id:
        print("no app id in data/settings.json - nothing to send")
        return 0
    if not api_key and not DRY:
        print("ONESIGNAL_API_KEY is missing")
        return 1

    sent = load("data/notify-sent.json", {}) or {}
    sent_keys = set(sent.get("sent") or [])
    pending = []

    for kind, path, listkey in (
        ("video", "data/videos.json", "videos"),
        ("photo", "data/photos.json", "photos"),
        ("post", "data/posts.json", "posts"),
    ):
        now = items(load(path, {}), listkey)
        was = items(previous(path), listkey)
        old_keys = {key_of(kind, i) for i in was}
        need = len(now) - len(was)          # renamed or reordered entries are not new content
        if need <= 0:
            continue
        for idx, item in enumerate(now, 1):
            if need <= 0:
                break
            k = key_of(kind, item)
            if not k or k in old_keys:
                continue
            need -= 1
            tag = f"{kind}:{k}"
            if tag in sent_keys:
                continue
            msg = build(kind, item, idx, texts)
            if not msg["ar"]:
                print("no wording for", tag, "- skipped")
                continue
            msg["tag"] = tag
            pending.append(msg)

    if not pending:
        print("nothing new to announce")
        return 0

    ok_all = True
    for msg in pending:
        if DRY:
            print(json.dumps(msg, ensure_ascii=False))
            continue
        ok, info = send(app_id, api_key, icon, msg)
        print(("sent" if ok else "FAILED"), msg["tag"], info)
        if ok:
            sent_keys.add(msg["tag"])
        else:
            ok_all = False

    if not DRY:
        save("data/notify-sent.json", {"sent": sorted(sent_keys)})
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())
