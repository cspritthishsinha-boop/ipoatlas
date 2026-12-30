"""Cross-checks each IPO's headline ratios against its own restated financials (financials.json).
Usage: python3 tools/factcheck.py <full data.json>   (the private master; never commit it)
Flags: P/E vs market cap / PAT, sales and PAT vs the latest full year, growth vs year-on-year PAT growth,
ROE vs PAT / net worth, retail minimum (lot x upper band) within SEBI's ₹15,000 lower limit band, missing pieces."""
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(sys.argv[1])); F = json.load(open(os.path.join(ROOT, "financials.json")))
out = []
def rel(a, b): return abs(a - b) / max(abs(b), 1e-9)
for u in D.get("upcoming", []) + D.get("pipeline", []):
    n = u["name"]; f = F.get(n)
    if not f or not f.get("p"): continue
    labs = f["p"].split(","); full = [i for i, l in enumerate(labs) if l.strip().startswith("31-Mar")]
    if not full: continue
    i = full[0]; R = (f.get("O") or f.get("R") or [None]*9)[i]; P = (f.get("P") or [None]*9)[i]; N = (f.get("N") or [None]*9)[i]
    pe, mcap, pat, sales = u.get("pe"), u.get("mcap"), u.get("pat"), u.get("sales")
    if pe and mcap and P and P > 0 and rel(pe, mcap / P) > 0.06: out.append((n, "P/E", f"shown {pe}, market cap/PAT gives {mcap/P:.1f}"))
    if sales and R and rel(sales, R) > 0.05: out.append((n, "sales", f"shown {sales} cr, financials {labs[i]} {R} cr"))
    if pat is not None and P is not None and abs(pat - P) > max(1, abs(P) * 0.05): out.append((n, "PAT", f"shown {pat} cr, financials {labs[i]} {P} cr"))
    if u.get("growth") is not None and len(full) > 1:
        P0 = f["P"][full[1]]
        if P0 and P0 > 0 and P is not None:
            g = (P / P0 - 1) * 100
            if abs(g - u["growth"]) > 3: out.append((n, "growth", f"shown {u['growth']}%, year-on-year PAT growth is {g:.1f}%"))
    if u.get("roe") and P and N and N > 0:
        r = P / N * 100
        if abs(r - u["roe"]) > max(4, r * 0.25): out.append((n, "ROE", f"shown {u['roe']}%, PAT/net worth ({labs[i]}) is {r:.1f}% (check the RHP's RoNW)"))
    if u.get("lot") and u.get("upper") and u in D.get("upcoming", []):
        m = u["lot"] * u["upper"]
        if not (10000 <= m <= 15000): out.append((n, "lot", f"lot {u['lot']} x ₹{u['upper']} = ₹{m:,}, outside the usual ₹10,000-15,000 retail minimum"))
    Bw = (f.get("B") or [None]*9)[i]
    if Bw is not None and N and N > 0 and u in D.get("upcoming", []):
        de = Bw / N
        if u.get("de") is None: out.append((n, "D/E", f"not shown, but borrowings/net worth ({labs[i]}) is {de:.2f}"))
        elif abs(de - u["de"]) > max(0.05, de * 0.1): out.append((n, "D/E", f"shown {u['de']}, borrowings/net worth ({labs[i]}) is {de:.2f}"))
    if P is not None and P < 0 and u.get("pe") and u["pe"] > 0: out.append((n, "P/E", "loss-making in the latest full year but a positive P/E is shown"))
# Market reads must be current (added by Dobbie's manager, 30 Dec 2026: the reads said 24 Dec while nifty_date was 29 Dec).
import datetime as _dt
_H = set(json.load(open(os.path.join(ROOT, "holidays.json"))).get("nse", []))
def _trading_days_back(n):
    d = _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=5, minutes=30))).date(); k = 0
    while k < n:
        d -= _dt.timedelta(days=1)
        if d.weekday() < 5 and d.isoformat() not in _H: k += 1
    return d
_mk = D.get("market", {}); _nd = _mk.get("nifty_date")
if _nd:
    if _nd < _trading_days_back(2).isoformat(): out.append(("Market", "stale", f"nifty_date {_nd} is more than 2 trading days old"))
    _day = _dt.date.fromisoformat(_nd); _lab = f"{_day.day} {_day.strftime('%b')}"
    for _r in _mk.get("manual", []):
        if _r.get("k") == "Index trend" and _lab not in (_r.get("read") or ""):
            out.append(("Market", "stale", f"Index trend read does not mention the Nifty date {_lab}: '{_r.get('read')}'"))
for x in out: print(f"{x[1]:7} {x[0]}: {x[2]}")
print(f"factcheck: {len(out)} items")
