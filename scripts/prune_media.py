#!/usr/bin/env python3
"""Delete media files in photos/ and video/ that no data file references.
Safe by design: touches only those two folders, keeps generated .html pages,
does nothing if any data file is unreadable, and refuses to delete when it
would remove every media file at once."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRY = "--dry-run" in sys.argv
MEDIA_DIRS = ("photos", "video")
KEEP_EXT = (".html",)
# Files to keep even when no data file references them (one path per line in keep-media.txt).
KEEP = set()
kp = os.path.join(ROOT, "scripts", "keep-media.txt")
if os.path.exists(kp):
    KEEP = {l.strip().lstrip("/") for l in open(kp, encoding="utf-8") if l.strip() and not l.startswith("#")}

def strings(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)

refs = set()
data_dir = os.path.join(ROOT, "data")
for name in sorted(os.listdir(data_dir)):
    if not name.endswith(".json"): continue
    try:
        with open(os.path.join(data_dir, name), encoding="utf-8") as f:
            d = json.load(f)
    except Exception as e:
        print("cannot read", name, e, "- nothing deleted"); sys.exit(0)
    for s in strings(d):
        s = s.strip()
        if s.lower().startswith(("http://", "https://")):
            continue  # external media (e.g. a GitHub Release asset) - nothing local to keep
        s = s.split("?")[0].split("#")[0].lstrip("/")
        if s: refs.add(s)

found, orphans = [], []
for d in MEDIA_DIRS:
    base = os.path.join(ROOT, d)
    if not os.path.isdir(base): continue
    for dp, _, fs in os.walk(base):
        for fn in fs:
            if fn.lower().endswith(KEEP_EXT): continue
            rel = os.path.relpath(os.path.join(dp, fn), ROOT).replace(os.sep, "/")
            found.append(rel)
            if rel not in refs and rel not in KEEP: orphans.append(rel)

print("media files:", len(found), "referenced:", len(found) - len(orphans), "unreferenced:", len(orphans))
if found and len(orphans) == len(found):
    print("every media file looks unreferenced - refusing to delete"); sys.exit(0)
for rel in sorted(orphans):
    print(("would delete " if DRY else "delete ") + rel)
    if not DRY: os.remove(os.path.join(ROOT, rel))
