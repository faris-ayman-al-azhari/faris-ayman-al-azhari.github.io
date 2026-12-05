#!/usr/bin/env python3
import json, os, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.environ.get("ONESIGNAL_API_KEY", "")
app = json.load(open(os.path.join(ROOT, "data/settings.json"), encoding="utf-8"))["notify"]["appId"]
def get(u):
    r = urllib.request.Request(u, headers={"Authorization": "Key " + KEY})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.load(f)
out = {"app_id": app}
try:
    a = get("https://api.onesignal.com/apps/" + app)
    out["app"] = {k: a.get(k) for k in ("name", "players", "messageable_players", "created_at", "updated_at", "web_push_enabled", "chrome_web_origin")}
except Exception as e:
    out["app_error"] = repr(e)
try:
    s = get("https://api.onesignal.com/apps/" + app + "/subscriptions?limit=300")
    subs = s.get("subscriptions", [])
    out["count"] = len(subs)
    out["subs"] = subs
except Exception as e:
    out["subs_error"] = repr(e)
json.dump(out, open(os.path.join(ROOT, "data/_diag.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: out[k] for k in out if k != "subs"}, ensure_ascii=False)[:1500])
for x in out.get("subs", []):
    print(x.get("id"), x.get("type"), x.get("enabled"), x.get("notification_types"), x.get("device_model"), x.get("language"), x.get("created_at"), x.get("last_active"))
