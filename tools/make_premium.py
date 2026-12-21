"""Build the premium (data-only) payload from the full screener data.
Usage: python3 tools/make_premium.py FULL_DATA.json OUT.json
Numbers and facts only: no scores, verdicts, takes, views, news effects, GMP or rankings.
The output is uploaded to Supabase table premium_data (id='current'); never commit it to this repository."""
import json, sys
d = json.load(open(sys.argv[1]))
F = ["name", "sector", "ind", "status", "open", "close", "listing", "band", "upper", "lot", "size", "mcap", "fresh_pct",
     "sales", "pat", "roe", "growth", "de", "pe", "peer_pe", "peer", "pb", "peer_pb", "sub", "qib"]
rows = []
for u in d.get("upcoming", []):
    r = {k: u.get(k) for k in F}
    s, p, m = u.get("sales"), u.get("pat"), u.get("mcap")
    r["margin"] = round(100 * p / s, 1) if s and p is not None else None
    r["ps"] = round(m / s, 2) if s and m else None
    rows.append(r)
out = {"updated_at": d.get("updated_at"), "as_of": d.get("as_of"), "issues": rows}
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
print("premium issues:", len(rows))
