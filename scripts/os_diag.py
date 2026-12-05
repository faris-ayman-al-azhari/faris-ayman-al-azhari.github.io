#!/usr/bin/env python3
"""OneSignal snapshot -> data/push-sent.json diag (temporary)."""
import json, os, time, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.environ.get("ONESIGNAL_API_KEY", "")
app = json.load(open(os.path.join(ROOT, "data/settings.json"), encoding="utf-8"))["notify"]["appId"]
def get(u):
    r = urllib.request.Request(u, headers={"Authorization": "Key " + KEY})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.load(f)
out = {"ran_at": time.strftime("%Y-%m-%d %H:%M"), "app_id": app}
try:
    s = get("https://api.onesignal.com/apps/" + app + "/subscriptions?limit=300")
    subs = s.get("subscriptions", [])
    out["total_count"] = s.get("total_count")
    rows = []
    for x in subs:
        rows.append({"id": x.get("id"), "type": x.get("type"), "enabled": x.get("enabled"), "notification_types": x.get("notification_types"), "device_model": x.get("device_model"), "device_os": x.get("device_os"), "language": x.get("language"), "created_at": x.get("created_at"), "last_active": x.get("last_active"), "invalid_identifier": x.get("invalid_identifier"), "session_count": x.get("session_count")})
    out["field_keys"] = sorted(subs[0].keys()) if subs else []
    out["subs"] = rows
    out["enabled_count"] = sum(1 for r in rows if r.get("enabled") is True)
    nt = {}
    for r in rows:
        k = str(r.get("notification_types"))
        nt[k] = nt.get(k, 0) + 1
    out["nt_counts"] = nt
    out["invalid_count"] = sum(1 for r in rows if r.get("invalid_identifier") is True)
except Exception as e:
    out["subs_error"] = repr(e)
p = os.path.join(ROOT, "data/push-sent.json")
d = json.load(open(p, encoding="utf-8"))
d["diag"] = out
json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(json.dumps({k: out[k] for k in out if k != "subs"}, ensure_ascii=False))
