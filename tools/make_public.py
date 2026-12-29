"""Build the public (free-tier) data.json from the full screener data.
Usage: python3 tools/make_public.py FULL_DATA.json data.json
Free tier = IPO calendar, pipeline, listed-IPO tracker and headline market figures.
Everything else (scores inputs, ratios, analyst views, takes, news, listing outlook, change feed) is premium and is NOT written here."""
import json, sys
full = json.load(open(sys.argv[1]))
BASIC = ["name", "sector", "ind", "status", "open", "close", "listing", "band", "upper", "lot", "size", "sub", "limited"]
m = full.get("market", {})
pub = {
    "as_of": full.get("as_of"), "updated_at": full.get("updated_at"),
    "market": {"nifty": m.get("nifty"), "nifty_date": m.get("nifty_date"), "gsec": m.get("gsec"), "gsec_date": m.get("gsec_date"),
               "manual": [{"k": x.get("k"), "read": "Premium", "v": 0.5} for x in m.get("manual", [])], "news": []},
    "listed": full.get("listed", []),
    "upcoming": [{k: u.get(k) for k in BASIC} for u in full.get("upcoming", [])],
    "pipeline": full.get("pipeline", []),
    "changes": [], "prev_rank": {},
    "log": [{"date": l.get("date"), "text": "Data updated."} for l in sorted(full.get("log", []), key=lambda x: x.get("date") or "", reverse=True)[:10]],
}
json.dump(pub, open(sys.argv[2], "w"), indent=0, ensure_ascii=False)
print("public data written:", len(pub["upcoming"]), "issues,", len(pub["pipeline"]), "pipeline,", len(pub["listed"]), "listed")
