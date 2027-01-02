"""Build the public (free-tier) data.json from the full screener data.
Usage: python3 tools/make_public.py FULL_DATA.json data.json
Free tier = IPO calendar, pipeline, listed-IPO tracker and headline market figures.
Everything else (scores inputs, ratios, analyst views, takes, news, listing outlook, change feed) is premium and is NOT written here,
except "free_sample": the full analysis of one issue a day, shown free to visitors (owner decision, 29 Dec 2026)."""
import json, sys
full = json.load(open(sys.argv[1]))
BASIC = ["name", "sector", "ind", "status", "open", "close", "listing", "band", "upper", "lot", "size", "sub", "limited"]
m = full.get("market", {})
pub = {
    "as_of": full.get("as_of"), "updated_at": full.get("updated_at"),
    "market": {"nifty": m.get("nifty"), "nifty_date": m.get("nifty_date"), "gsec": m.get("gsec"), "gsec_date": m.get("gsec_date"),
               "manual": [{"k": x.get("k"), "read": "Premium", "v": 0.5} for x in m.get("manual", [])], "news": []},
    # the frozen pre-listing score (tools/freeze_score.py) is members' data: the public file keeps only the date it was taken
    "listed": [dict({k: v for k, v in r.items() if k != "pre"}, **({"pre_on": r["pre"].get("on")} if r.get("pre") else {})) for r in full.get("listed", [])],
    "upcoming": [{k: u.get(k) for k in BASIC} for u in full.get("upcoming", [])],
    "pipeline": full.get("pipeline", []),
    "changes": [], "prev_rank": {},
    "log": [{"date": l.get("date"), "text": "Data updated."} for l in sorted(full.get("log", []), key=lambda x: x.get("date") or "", reverse=True)[:10]],
}
# ---- one free score a day (owner decision, 29 Dec 2026): the full analysis of ONE issue is public so visitors can judge the value.
# Rotates daily among issues open for bidding (else upcoming, else awaiting listing) that have enough data. No GMP, ever.
import re, datetime
def _nogmp(t):
    return " ".join(x for x in re.split(r"(?<=[.!?])\s+", str(t or "")) if not re.search(r"\bgmp\b|grey market", x, re.I)) or None
_pool = [u for u in full.get("upcoming", []) if not u.get("limited")]
_pool = ([u for u in _pool if u.get("status") == "Open"] or [u for u in _pool if u.get("status") == "Upcoming"] or _pool)
_pool = sorted(_pool, key=lambda u: u.get("name") or "")
if _pool:
    _day = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)).date()
    _u = dict(_pool[_day.toordinal() % len(_pool)])
    _u["gmp"] = None
    for k in ("take", "note", "news_note"): _u[k] = _nogmp(_u.get(k))
    _u["views"] = [dict(v, gist=_nogmp(v.get("gist"))) for v in (_u.get("views") or []) if not re.search(r"\bgmp\b|grey market", str(v.get("gist") or ""), re.I)]
    pub["free_sample"] = {"name": _u["name"], "date": _day.isoformat(), "row": _u,
                          "market": {"gsec": m.get("gsec"), "manual": m.get("manual", [])},
                          "others": len([u for u in full.get("upcoming", []) if not u.get("limited")]) - 1}
json.dump(pub, open(sys.argv[2], "w"), indent=0, ensure_ascii=False)
print("public data written:", len(pub["upcoming"]), "issues,", len(pub["pipeline"]), "pipeline,", len(pub["listed"]), "listed")
