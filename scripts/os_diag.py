#!/usr/bin/env python3
"""OneSignal snapshot -> data/push-sent.json diag (temporary)."""
import json, os, time, urllib.request, urllib.error
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.environ.get("ONESIGNAL_API_KEY", "")
app = json.load(open(os.path.join(ROOT, "data/settings.json"), encoding="utf-8"))["notify"]["appId"]
def get(u):
    r = urllib.request.Request(u, headers={"Authorization": "Key " + KEY})
    try:
        with urllib.request.urlopen(r, timeout=30) as f:
            return json.load(f)
    except urllib.error.HTTPError as e:
        return {"__http_error": e.code, "__body": e.read().decode("utf-8", "replace")[:300]}
out = {"ran_at": time.strftime("%Y-%m-%d %H:%M"), "app_id": app}
out["app"] = get("https://api.onesignal.com/apps/" + app)
p = get("https://onesignal.com/api/v1/players?app_id=" + app + "&limit=300&offset=0")
players = p.get("players") if isinstance(p, dict) else None
if players is None:
    out["players_error"] = p
else:
    out["total_count"] = p.get("total_count")
    out["offset"] = p.get("offset")
    nt = {}
    dm = {}
    for x in players:
        k = str(x.get("notification_types"))
        nt[k] = nt.get(k, 0) + 1
        m = str(x.get("device_model"))
        dm[m] = dm.get(m, 0) + 1
    out["nt_counts"] = nt
    out["device_counts"] = dm
    out["invalid_count"] = sum(1 for x in players if x.get("invalid_identifier"))
    out["rows"] = [{"id": x.get("id"), "nt": x.get("notification_types"), "dm": x.get("device_model"), "os": x.get("device_os"), "lang": x.get("language"), "created": x.get("created_at"), "active": x.get("last_active"), "invalid": x.get("invalid_identifier"), "sessions": x.get("session_count")} for x in players]
q = os.path.join(ROOT, "data/push-sent.json")
d = json.load(open(q, encoding="utf-8"))
d["diag"] = out
json.dump(d, open(q, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(json.dumps({k: out[k] for k in out if k not in ("rows", "app")}, ensure_ascii=False))
