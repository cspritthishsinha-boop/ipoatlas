"""Cross-checks each IPO's headline ratios against its own restated financials (financials.json).
Usage: python3 tools/factcheck.py <full data.json>   (the private master; never commit it)
Flags: P/E vs market cap / PAT, sales and PAT vs the latest full year, growth vs year-on-year PAT growth,
ROE vs PAT / net worth, retail minimum (lot x upper band) within SEBI's ₹15,000 lower limit band, missing pieces."""
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(sys.argv[1])); F = json.load(open(os.path.join(ROOT, "financials.json")))
out = []
def rel(a, b): return abs(a - b) / max(abs(b), 1e-9)
# Tolerances are display rounding only (tightened 30 Dec 2026 after LESSONS.md L1: loose tolerances let PAT 70 vs 70.28 through).
def dp(v): s = repr(float(v)); return 0 if float(v).is_integer() else len(s.split(".")[1])
def ok(shown, calc, d=None):
    d = dp(shown) if d is None else d; return abs(round(calc, d) - shown) <= 0.5 * 10 ** -d + 1e-9
import statistics as _st
for u in D.get("upcoming", []) + D.get("pipeline", []):
    n = u["name"]; f = F.get(n)
    if not f or not f.get("p"): continue
    labs = f["p"].split(","); full = [i for i, l in enumerate(labs) if l.strip().startswith("31-Mar")]
    if not full: continue
    up = u in D.get("upcoming", [])
    i = full[0]; R = (f.get("O") or f.get("R") or [None]*9)[i]; P = (f.get("P") or [None]*9)[i]; N = (f.get("N") or [None]*9)[i]
    pe, mcap, pat, sales = u.get("pe"), u.get("mcap"), u.get("pat"), u.get("sales")
    if pe and mcap and P and P > 0 and not ok(pe, mcap / P, 1): out.append((n, "P/E", f"shown {pe}, market cap {mcap} / PAT {P} = {mcap/P:.2f}"))
    if sales and R and abs(sales - R) > 0.5 + 1e-9: out.append((n, "sales", f"shown {sales} cr, financials {labs[i]} {R} cr (store the source figure)"))
    if pat is not None and P is not None and abs(pat - P) > 0.05 + 1e-9: out.append((n, "PAT", f"shown {pat} cr, financials {labs[i]} {P} cr (store the source figure, 2 decimals)"))
    if u.get("growth") is not None and len(full) > 1:
        P0 = f["P"][full[1]]
        if P0 and P0 > 0 and P is not None and not ok(u["growth"], (P / P0 - 1) * 100, 1): out.append((n, "growth", f"shown {u['growth']}%, ({P} / {P0} - 1) x 100 = {(P/P0-1)*100:.2f}%"))
    if u.get("roe") is not None and P is not None and N and N > 0 and not ok(u["roe"], P / N * 100, 1): out.append((n, "ROE", f"shown {u['roe']}%, PAT {P} / net worth {N} ({labs[i]}) = {P/N*100:.2f}%"))
    if u.get("lot") and u.get("upper") and up:
        m = u["lot"] * u["upper"]
        if not (10000 <= m <= 15000): out.append((n, "lot", f"lot {u['lot']} x ₹{u['upper']} = ₹{m:,}, outside the usual ₹10,000-15,000 retail minimum"))
    Bw = (f.get("B") or [None]*9)[i]
    if Bw is not None and N and N > 0 and up:
        if u.get("de") is None: out.append((n, "D/E", f"not shown, but borrowings/net worth ({labs[i]}) is {Bw/N:.2f}"))
        elif not ok(u["de"], Bw / N): out.append((n, "D/E", f"shown {u['de']}, borrowings {Bw} / net worth {N} = {Bw/N:.3f}"))
    if P is not None and P < 0 and u.get("pe") and u["pe"] > 0: out.append((n, "P/E", "loss-making in the latest full year but a positive P/E is shown"))
    # P/B = market cap / (latest net worth + fresh issue)  (L1)
    N0 = (f.get("N") or [None])[0]
    if up and u.get("pb") is not None and mcap and N0 and u.get("size") is not None and u.get("fresh_pct") is not None:
        fr = round(u["size"] * u["fresh_pct"] / 100)
        if not ok(u["pb"], mcap / (N0 + fr)): out.append((n, "P/B", f"shown {u['pb']}, {mcap} / ({N0} + fresh {fr}) = {mcap/(N0+fr):.2f}"))
    # Peer P/E must be the median of the offer document's peers, and the label must say so, generated from the data (L2)
    if up:
        pp = [float(x[1]) for x in f.get("pe", []) if str(x[1]).replace(".", "", 1).replace("-", "", 1).isdigit()]
        if u.get("peer_pe") is not None:
            if not pp: out.append((n, "peer", "peer P/E shown but no peer table in financials.json"))
            else:
                if not ok(u["peer_pe"], _st.median(pp), 1): out.append((n, "peer", f"peer P/E {u['peer_pe']} is not the median {_st.median(pp)} of {len(pp)} offer-document peers"))
                if not str(u.get("peer", "")).startswith(f"Median of {len(pp)} "): out.append((n, "peer", f"label must start 'Median of {len(pp)} RHP peers', got '{u.get('peer')}'"))
        elif pp and not any(w in str(u.get("peer", "")) for w in ("range", "No comparable")): out.append((n, "peer", f"no peer P/E but label '{u.get('peer')}' does not explain why"))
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
# Every external input carries a date and a freshness limit (L3): 10-year G-sec within 2 trading days, refreshed with the closing run
_gd = _mk.get("gsec_date")
if not _gd: out.append(("Market", "stale", "market.gsec_date missing: record the date of the 10-year G-sec yield"))
elif _gd < _trading_days_back(2).isoformat(): out.append(("Market", "stale", f"10-year G-sec yield is dated {_gd}, more than 2 trading days old: refresh it from a named source"))
# One freshness rule for every dated market read (manager, 30 Dec 2026, after stale-input mistakes L3, L6, L8 and L10):
# a read that names dates ("29 Dec") must name at least one within 2 trading days, so no read describes old data as current.
import re as _re
_MON = {m: i for i, m in enumerate(["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], 1)}
_today = _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=5, minutes=30))).date(); _lim = _trading_days_back(2)
for _r in _mk.get("manual", []):
    _ds = []
    for _d, _m in _re.findall(r"\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b", _r.get("read") or ""):
        try:
            _x = _dt.date(_today.year, _MON[_m], int(_d))
            if _x > _today: _x = _x.replace(year=_today.year - 1)
            _ds.append(_x)
        except ValueError: out.append(("Market", "date", f"{_r.get('k')} read names an impossible date {_d} {_m}"))
    if _ds and max(_ds) < _lim:
        out.append(("Market", "stale", f"{_r.get('k')} read's newest date is {max(_ds).isoformat()}, more than 2 trading days old: '{_r.get('read')}'"))
# The market reads must agree with the stored market figures and their own scores (P2; LESSONS L24, manager 31 Dec 2026):
# Index trend names market.nifty; Macro risk names a Brent price within 2% of market.crude and its v follows the Brent bands.
for _r in _mk.get("manual", []):
    _t = (_r.get("read") or "").replace(",", "")
    if _r.get("k") == "Index trend" and _mk.get("nifty") is not None:
        _nums = [float(x) for x in _re.findall(r"\b\d{4,6}(?:\.\d+)?\b", _t)]
        if not any(abs(x - float(_mk["nifty"])) < 0.01 for x in _nums):
            out.append(("Market", "read", f"Index trend read does not name the stored Nifty close {_mk['nifty']}: '{_r.get('read')}'"))
    if _r.get("k") == "Macro risk" and _mk.get("crude") is not None:
        _c = float(_mk["crude"]); _usd = [float(x) for x in _re.findall(r"\$\s?(\d+(?:\.\d+)?)", _t)]
        _band = [x for x in _usd if x not in (75.0, 90.0)]
        if not any(abs(x - _c) / _c <= 0.02 for x in _band):
            out.append(("Market", "read", f"Macro risk read names no Brent price within 2% of market.crude {_c}: '{_r.get('read')}'"))
        _v = 1 if _c < 75 else (0.5 if _c <= 90 else 0)
        if _r.get("v") != _v:
            out.append(("Market", "score", f"Macro risk v={_r.get('v')} but Brent {_c} gives {_v} (1 below $75, 0.5 $75-90, 0 above $90)"))
# Market news (premium page) is shown as current news: nothing older than 7 days (Quality standard "Current"; LESSONS L12)
for _n in _mk.get("news", []):
    if (_n.get("date") or "") < (_today - _dt.timedelta(days=7)).isoformat():
        out.append(("Market", "stale", f"market.news item dated {_n.get('date')} is older than 7 days: replace it with a newer item ('{(_n.get('gist') or '')[:60]}…')"))
# SEBI approval is valid for 12 months from SEBI's observations (ICDR Reg. 44), 18 months on the confidential pre-filing route
# (ICDR Chapter IIA). A "SEBI approved" pipeline entry must carry its approval date, and a lapsed approval must not be shown (LESSONS L21).
for _p in D.get("pipeline", []):
    if _p.get("stage") != "SEBI approved": continue
    _pd = _p.get("date") or ""
    if not _re.fullmatch(r"\d{4}-\d{2}-\d{2}", _pd):
        out.append((_p.get("name"), "pipeline", "SEBI approved but no approval date: add the date of SEBI's observations from two sources")); continue
    _a = _dt.date.fromisoformat(_pd); _mo = 18 if "confidential" in (_p.get("note") or "").lower() else 12
    _y, _m = divmod(_a.month - 1 + _mo, 12); _end = _a.replace(year=_a.year + _y, month=_m + 1, day=min(_a.day, 28))
    if _end <= _today:
        out.append((_p.get("name"), "pipeline", f"SEBI approval of {_pd} lapsed on about {_end.isoformat()} ({_mo} months): drop it unless an updated filing or open date is confirmed"))
# Pipeline and calendar sources must be Coverage-list outlets, brokers or official pages, not round-up, AI-summary or
# aggregator pages, which repeat news without the filing's details (LESSONS L21, L25).
_WEAK = ("multibagg", "ipo360", "ceoreviewmagazine", "eletsonline", "whalesbook", "tulsian", "socialnews.xyz", "newkerala", "thereader.ai")
# A draft filed through the confidential route is not public: its stage is "Pre-filing" until an updated DRHP is out (LESSONS L34).
for _p in D.get("pipeline", []):
    _n = _p.get("note") or ""
    if _p.get("stage") == "DRHP filed" and _re.search(r"confidential|pre-fil|pre-DRHP", _n, _re.I) and not _re.search(r"updated (?:draft|DRHP)", _n, _re.I):
        out.append((_p.get("name"), "pipeline", "stage says DRHP filed but the note says confidential pre-filing: use stage 'Pre-filing'"))
for _p in D.get("pipeline", []) + D.get("upcoming", []):
    _s = str(_p.get("source") or "").lower()
    _w = [w for w in _WEAK if w in _s]
    if _w:
        out.append((_p.get("name"), "source", f"source is a round-up or aggregator page ({_w[0]}): replace it with a Coverage-list outlet, broker page or the filing"))
# A price stored as a day's close (cmp_at = date only) must have been read at or after 16:00 IST that day from a page that
# shows the close. A "CMP" read before then is the last traded price, not NSE's closing price (LESSONS L22).
_cl = sorted({str(_l.get("cmp_at")) for _l in D.get("listed", []) if _re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(_l.get("cmp_at")))})
if _cl:
    _pr = str(_mk.get("px_read") or "")
    if not _re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}\+05:30", _pr):
        out.append(("Market", "prices", f"listed prices are stored as the {_cl[-1]} close but market.px_read (when they were read) is missing"))
    elif _pr[:10] == _cl[-1] and _pr[11:16] < "16:00":
        out.append(("Market", "prices", f"listed prices are stored as the {_cl[-1]} close but were read at {_pr[11:16]} IST, before 16:00: store them with that time, or re-read the close"))
# Every mainboard approval SEBI lists in its weekly processing status report must be in the data, with SEBI's date, and the
# register of those reports must be kept up to date, so a missed approval fails a check instead of waiting for a review (LESSONS L28).
_rp = os.path.join(ROOT, "content", "sebi_register.json")
if not os.path.exists(_rp):
    out.append(("Pipeline", "sebi", "content/sebi_register.json is missing: read SEBI's weekly processing status reports into it"))
else:
    _rg = json.load(open(_rp, encoding="utf-8"))
    _ason = max((r.get("as_on") or "" for r in _rg.get("reports", [])), default="")
    if not _ason or _dt.date.fromisoformat(_ason) < _today - _dt.timedelta(days=11):
        out.append(("Pipeline", "sebi", f"newest SEBI processing status report read is as on {_ason or 'none'}, more than 11 days ago: read the newer weekly reports into content/sebi_register.json"))
    _pl = {p.get("name"): p for p in D.get("pipeline", [])}
    _all = set(_pl) | {u.get("name") for u in D.get("upcoming", [])} | {l.get("name") for l in D.get("listed", [])}
    for _it in _rg.get("items", []):
        if _it.get("status") == "excluded":
            if not _it.get("reason"):
                out.append((_it.get("sebi"), "sebi", "register item excluded without a reason"))
            continue
        _sn = _it.get("site")
        if _sn not in _all:
            out.append((_it.get("sebi"), "sebi", f"SEBI {_it.get('action')} on {_it.get('date')} (report as on {_it.get('report')}) but the company is not in the data: add it to the pipeline (or mark the register item excluded with a reason)"))
            continue
        _p = _pl.get(_sn)
        if _p and _it.get("action") == "observations" and _p.get("stage") == "SEBI approved":
            if _p.get("date") != _it.get("date"):
                out.append((_sn, "sebi", f"pipeline date {_p.get('date')} differs from SEBI's observation date {_it.get('date')}"))
            if _it.get("route") == "pre-filing" and "confidential" not in (_p.get("note") or "").lower():
                out.append((_sn, "sebi", "SEBI lists it on the pre-filing (confidential) route, but the note does not say 'confidential' (approval runs 18 months)"))
# L32: a sentence that says an approval lapsed must fit the dates. Chartered Speed's draft of 31 Dec 2026 was described as filed
# "after its earlier approval lapsed", but that approval ran to 2 Jan 2027.
import re as _re
_lp = {x["site"]: x for x in (json.load(open(_rp, encoding="utf-8")).get("lapsed", []) if os.path.exists(_rp) else [])}
_dates = {p.get("name"): (p.get("date") or "") for p in D.get("pipeline", [])}
_txt = [(p.get("name"), "pipeline note", p.get("note") or "", "") for p in D.get("pipeline", [])]
_txt += [(c.get("name"), "changes", c.get("text") or "", (c.get("time") or "")[:10]) for c in D.get("changes", [])]
_txt += [("Market", "market news", n.get("gist") or "", n.get("date") or "") for n in D.get("market", {}).get("news", [])]
_up = os.path.join(ROOT, "updates.json")
if os.path.exists(_up):
    _txt += [(i.get("name"), "updates.json", i.get("text") or "", "") for i in json.load(open(_up, encoding="utf-8")).get("items", []) if i.get("kind") != "Correction"]
for _n, _w, _t, _d in _txt:
    for _s in _re.split(r"(?<=[.;])\s+", _t):
        if not _re.search(r"\b(lapsed|expired)\b", _s, _re.I) or not _re.search(r"approval|observation", _s, _re.I):
            continue
        _cos = [c for c in _lp if c in _t] or ([_n] if _n in _lp else [])
        if not _cos:
            if _n in _dates:
                out.append((_n, "lapse", f"{_w} says an approval lapsed, but content/sebi_register.json 'lapsed' has no dates for it"))
            continue
        for _c in _cos:
            _e = _lp[_c]["ends"]
            if _re.search(r"\bafter\b.*\b(lapsed|expired)\b", _s, _re.I) and _dates.get(_c) and _dates[_c] <= _e:
                out.append((_c, "lapse", f"{_w} says it filed after its approval lapsed, but it filed on {_dates[_c]} and the approval ran to {_e}"))
for x in out: print(f"{x[1]:7} {x[0]}: {x[2]}")
print(f"factcheck: {len(out)} items")
