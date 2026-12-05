#!/usr/bin/env python3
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
        return {"__http_error": e.code, "__body": e.read().decode("utf-8", "replace")[:200]}
out = {"ran_at": time.strftime("%Y-%m-%d %H:%M")}
a = get("https://api.onesignal.com/apps/" + app)
out["app_keys"] = sorted(a.keys()) if isinstance(a, dict) else None
out["players"] = a.get("players") if isinstance(a, dict) else None
out["messageable_players"] = a.get("messageable_players") if isinstance(a, dict) else None
out["welcome_like"] = {k: v for k, v in a.items() if isinstance(k, str) and ("welcome" in k.lower() or "onboard" in k.lower())} if isinstance(a, dict) else None
p = get("https://onesignal.com/api/v1/players?app_id=" + app + "&limit=300&offset=0")
rows = p.get("players") if isinstance(p, dict) else None
if rows is None:
    out["players_error"] = p
else:
    out["total_count"] = p.get("total_count")
    out["invalid_count"] = sum(1 for x in rows if x.get("invalid_identifier"))
    out["rows"] = [{"id": x.get("id"), "dm": x.get("device_model"), "os": x.get("device_os"), "lang": x.get("language"), "created": x.get("created_at"), "active": x.get("last_active"), "invalid": x.get("invalid_identifier"), "sessions": x.get("session_count"), "tz": x.get("timezone"), "ver": x.get("device_type")} for x in rows]
q = os.path.join(ROOT, "data/push-sent.json")
d = json.load(open(q, encoding="utf-8"))
d["diag"] = out
json.dump(d, open(q, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(json.dumps({k: out[k] for k in out if k != "rows"}, ensure_ascii=False)[:1200])
