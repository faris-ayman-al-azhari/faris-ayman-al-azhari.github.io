#!/usr/bin/env python3
# Normalizes photo file names to faris-ayman-al-azhari-N.ext and updates data/photos.json.
# Runs in CI before build_video_pages.py. Idempotent. Only touches files referenced in data/photos.json.
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "faris-ayman-al-azhari"
PAT = re.compile(r"^" + re.escape(BASE) + r"-\d+\.[A-Za-z0-9]+$")

def main():
    p = os.path.join(ROOT, "data", "photos.json")
    if not os.path.exists(p):
        return
    d = json.load(open(p, encoding="utf-8"))
    photos = d.get("photos") if isinstance(d, dict) else d
    if not photos:
        return
    pdir = os.path.join(ROOT, "photos")
    used = set()
    if os.path.isdir(pdir):
        for f in os.listdir(pdir):
            m = re.match(r"^" + re.escape(BASE) + r"-(\d+)\.[A-Za-z0-9]+$", f)
            if m:
                used.add(int(m.group(1)))
    changed = False
    for ph in photos:
        img = (ph.get("image") or "").lstrip("/")
        if not img.startswith("photos/"):
            continue
        name = os.path.basename(img)
        if PAT.match(name):
            continue
        ext = os.path.splitext(name)[1].lower() or ".jpg"
        n = 1
        while n in used or os.path.exists(os.path.join(pdir, "%s-%d%s" % (BASE, n, ext))):
            n += 1
        newname = "%s-%d%s" % (BASE, n, ext)
        src = os.path.join(ROOT, img)
        dst = os.path.join(pdir, newname)
        if not os.path.exists(src):
            print("missing file, entry left alone:", img)
            continue
        os.replace(src, dst)
        ph["image"] = "/photos/" + newname
        used.add(n)
        changed = True
        print("renamed", img, "->", "photos/" + newname)
    if changed:
        json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print("updated data/photos.json")
    else:
        print("nothing to rename")

main()
