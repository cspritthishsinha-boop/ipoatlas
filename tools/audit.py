#!/usr/bin/env python3
"""IPO Atlas data audit. Independent re-checks of data.json / financials.json / lead-managers.json.
Prints ERROR (must fix) and WARN (needs a human look). Exit code 1 if any ERROR.
Run: python3 tools/audit.py   (from the repo root)"""
import json, re, sys, datetime as dt

D = json.load(open("data.json")); F = json.load(open("financials.json"))
try: LM = json.load(open("lead-managers.json"))
except Exception: LM = {}
E, W = [], []
err = lambda m: E.append(m); warn = lambda m: W.append(m)
MO = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
VERIFIED_OK = {"Annu Projects", "Alpine Texworld", "Turtlemint Fintech", "Acevector", "Avaada Electro", "Navi"}  # checked 23 Dec 2026
# NSE trading holidays the audit knows about (extend each year from the NSE circular)
HOL = {dt.date.fromisoformat(x) for x in json.load(open("holidays.json"))["nse"]}

try: _UPD = json.load(open("updates.json")).get("items", [])
except Exception: _UPD = []
def _sub_readings(name, lab):
    """Subscription readings (times) published in updates.json for one company and category (L14)."""
    out = []
    for it in _UPD:
        if it.get("name") != name or it.get("kind") != "Subscription": continue
        txt = (it.get("text") or "") + " | " + (it.get("src") or "")
        if lab == "overall":
            pats = [r"subscribed (\d+(?:\.\d+)?) times", r"(?<!not )(?<!anchors )(?<!mployees )(?<!QIBs )(?<!QIB )(?<!NII )(?<!etail )(?<!\d)(\d+\.\d+)x"]
        else:
            pats = [(r"QIB" if lab == "QIB" else r"(?<![bs])NII" if lab == "NII" else r"[Rr]etail") + r"(?: at| portion at)? (\d+\.\d+)(?:x| times)"]
        for p in pats:
            out += [float(x) for x in re.findall(p, txt)]
    return out

def iso(s):
    if not s: return None
    s = str(s)
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m: return dt.date(int(m[1]), int(m[2]), int(m[3]))
    m = re.match(r"([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})", s)
    if m: return dt.date(int(m[3]), MO[m[1]], int(m[2]))
    m = re.match(r"(\d{2})-([A-Z][a-z]{2})-(\d{2})", s)
    if m: return dt.date(2000 + int(m[3]), MO[m[2]], int(m[1]))
    return None
def wd_between(a, b):  # working days from a to b (exclusive a, inclusive b)
    n, d = 0, a
    while d < b:
        d += dt.timedelta(days=1)
        if d.weekday() < 5 and d not in HOL: n += 1
    return n
def band(s):
    nums = [float(x.replace(",", "")) for x in re.findall(r"[\d,]+(?:\.\d+)?", str(s or ""))]
    return nums

import os
_now = dt.datetime.fromisoformat(os.environ["AUDIT_NOW"]) if os.environ.get("AUDIT_NOW") else dt.datetime.now(dt.timezone(dt.timedelta(hours=5, minutes=30)))  # IST; AUDIT_NOW lets a check be proved on old data
today = _now.date()
_ist_hour = _now.hour  # bidding closes at 5 pm IST
names = [u["name"] for u in D.get("upcoming", [])] + [u["name"] for u in D.get("listed", [])] + [u["name"] for u in D.get("pipeline", [])]
for n in set(names):
    if names.count(n) > 1 and not (n in [u["name"] for u in D.get("upcoming", [])] and n in [u["name"] for u in D.get("listed", [])]):
        warn(f"{n}: appears more than once across lists")

# ---------- one sector list (the sector record, scoreboard and hubs group by exact label; Bug #43, 31 Dec 2026) ----------
SECTORS = {"Capital goods & electricals", "Tech & internet", "Financial services", "Consumer & retail", "Real estate & construction", "Metals, mining & energy", "Jewellery", "Chemicals & materials", "Healthcare & pharma", "Other", "Auto & auto components", "Defence & precision", "Textiles"}
for _k in ("upcoming", "listed", "pipeline"):
    for _r in D.get(_k, []):
        if _r.get("sector") and _r["sector"] not in SECTORS: err(f"{_r.get('name')}: sector '{_r['sector']}' is not one of the site's sector labels")

# ---------- one plan list: Join page and homepage must agree with content/plans.json ----------
try:
    _PL = json.load(open("content/plans.json"))
    _jn = re.sub(r"<[^>]+>", " ", open("join/index.html", encoding="utf-8").read()); _ix = open("index.html", encoding="utf-8").read()
    for _p in _PL["plans"]:
        if _p["id"] == "founding" and ("₹49" not in _jn or "₹69" not in _jn): err("Join page Founding Pass prices differ from content/plans.json")
    if _PL["offer_end"] not in _jn: err("Join page launch-offer end date differs from content/plans.json")
    if "Full analysis free until " + _PL["offer_end"] not in _ix: err("Homepage plan cards are not built from content/plans.json (run tools/apply_menu.py)")
except FileNotFoundError: pass
# ---------- trading-day dates (NSE holiday calendar, holidays.json) ----------
_td = lambda d: d.weekday() < 5 and d not in HOL
for n, f in F.items():
    if n.startswith("_") or not isinstance(f, dict): continue
    t = f.get("t") or {}
    for k, lab in (("anc", "anchor bidding"), ("O", "open"), ("C", "close"), ("A", "allotment"), ("L", "listing")):
        d = iso(t.get(k))
        if d and not _td(d): err(f"{n}: {lab} date {d} is not an NSE trading day (weekend or holiday)")
for u in D.get("listed", []):
    d = iso(u.get("date"))
    if d and not _td(d): err(f"{u['name']}: listing date {d} is not an NSE trading day")
# ---------- price freshness: every price carries its own date ----------
_lc = today if _ist_hour >= 16 else today - dt.timedelta(days=1)  # last NSE close: today's from 4 pm IST (LESSONS L8)
while not _td(_lc): _lc -= dt.timedelta(days=1)
_stale = [u["name"] for u in D.get("listed", []) if not u.get("cmp_at") or iso(u["cmp_at"]) < _lc]
if _stale: warn(f"{len(_stale)} listed prices are undated or older than the last NSE close {_lc} (shown as delayed): " + ", ".join(_stale[:8]) + ("…" if len(_stale) > 8 else ""))
# A price with a reading time on or before the last close day is older than that close (L22, L27): it stays flagged
# the next morning too, until the close (or a newer intraday price) is read.
_intra = [u["name"] for u in D.get("listed", []) if len(str(u.get("cmp_at") or "")) > 10 and iso(u["cmp_at"]) <= _lc]
if _intra: warn(f"{len(_intra)} listed prices carry a reading time on or before the last close ({_lc}), so they are older than that close: read the {_lc} close (or today's intraday price) and store it (LESSONS L22, L27)")
# Deadline (manager review 1 Jan 2027, third stale-price case after L22 and L27): a reading time from an earlier
# day still standing at 12:00 IST means the 08:07-11:07 runs did not finish it, so it fails rather than warns.
_late = [u["name"] for u in D.get("listed", []) if len(str(u.get("cmp_at") or "")) > 10 and iso(u["cmp_at"]) <= _lc and iso(u["cmp_at"]) < today]
if _late and _ist_hour >= 12: err(f"{len(_late)} listed prices still carry a reading time from {min(iso(u['cmp_at']) for u in D['listed'] if u['name'] in _late)} or earlier after 12:00 IST: store the close from a dated quote page's previous close (UPDATE_RULES Prices rule, LESSONS L27): " + ", ".join(_late[:6]) + ("…" if len(_late) > 6 else ""))
# Same deadline for a whole close missed (LESSONS L29, manager review 2 Jan 2027): a price dated before the last
# close is still standing at 12:00 IST on a later day means no run read that close (ArMee Infotech, Milky Mist and
# NSE kept the 31 Dec close all of 1 Jan and into 2 Jan, because the ipoguru list does not carry them).
_missed = [u["name"] for u in D.get("listed", []) if u.get("cmp_at") and iso(u["cmp_at"]) < _lc]
if _missed and _lc < today and _ist_hour >= 12: err(f"{len(_missed)} listed prices are still dated before the last close ({_lc}) after 12:00 IST: read the {_lc} close for each from two dated quote pages (UPDATE_RULES Prices rule, LESSONS L29): " + ", ".join(_missed[:6]) + ("…" if len(_missed) > 6 else ""))
# Every listed IPO has its NSE symbol (or BSE code) from listing day, so its page links the live price (L27).
try:
    _SYM = json.load(open("symbols.json", encoding="utf-8"))
    _nosym = [u["name"] for u in D.get("listed", []) if u["name"] not in _SYM]
    if _nosym: err(f"{len(_nosym)} listed IPOs have no NSE symbol or BSE code in symbols.json (add it on listing day): " + ", ".join(_nosym[:8]))
except FileNotFoundError: err("symbols.json is missing")
_old = [u["name"] for u in D.get("listed", []) if u.get("cmp_at") and iso(u["cmp_at"]) < _lc - dt.timedelta(days=4)]
if _old: err(f"{len(_old)} listed prices are more than 4 days older than the last close: " + ", ".join(_old[:8]))

# ---------- current issues ----------
for u in D.get("upcoming", []):
    n = u["name"]; t = (F.get(n) or {}).get("t") or {}
    o, c, l = iso(u.get("open")), iso(u.get("close")), iso(u.get("listing"))
    to, tc, ta, tl = iso(t.get("O")), iso(t.get("C")), iso(t.get("A")), iso(t.get("L"))
    if o and c and not o <= c: err(f"{n}: opens {o} after it closes {c}")
    if o and c and wd_between(o, c) < 2: warn(f"{n}: bidding window under 3 working days ({o}→{c}); SEBI minimum is 3")
    if o and c and wd_between(o, c) > 9: warn(f"{n}: bidding window over 10 working days ({o}→{c})")
    for lab, a, b in (("open", o, to), ("close", c, tc), ("listing", l, tl)):
        if a and b and a != b: err(f"{n}: {lab} date differs: data.json {a} vs prospectus timeline {b}")
    if c and l:
        k = wd_between(c, l)
        if k != 3: warn(f"{n}: listing {l} is T+{k} working days after close {c} (expected T+3; check holidays)")
    if c and ta and wd_between(c, ta) != 1: warn(f"{n}: allotment {ta} is not T+1 after close {c}")
    b = band(u.get("band"))
    up = u.get("upper")
    if b and up and abs(max(b) - up) > 0.001: err(f"{n}: upper price {up} doesn't match band '{u.get('band')}'")
    if len(b) == 2 and b[0] > b[1]: err(f"{n}: band low above high '{u.get('band')}'")
    if len(b) == 2 and b[1] > b[0] * 1.2 + 1e-9: err(f"{n}: band cap more than 120% of floor (SEBI limit) '{u.get('band')}'")
    lot = u.get("lot")
    if lot and up:
        mv = lot * up
        if mv > 200000: err(f"{n}: one lot ₹{mv:,.0f} is above the ₹2 lakh retail cap")
        elif not (10000 <= mv <= 15000): warn(f"{n}: one lot costs ₹{mv:,.0f}; SEBI mainboard minimum application is ₹10,000–15,000")
    elif u.get("status") in ("Open", "Upcoming") or (o and o <= today + dt.timedelta(days=7)):
        warn(f"{n}: lot size missing")
    s = u.get("sub")
    if s is not None and s < 0: err(f"{n}: negative subscription")
    d = (F.get(n) or {}).get("d")
    if d and len(d) == 4 and s is not None and c and today > c and abs(d[3] - s) > 0.02 * max(1, s):
        warn(f"{n}: final overall subscription {d[3]}x (financials) differs from data.json {s}x")
    # L10 (30 Dec 2026): closing-day figures must be filled the same evening. From 7 pm IST on the closing day,
    # financials.json d (final QIB, NII, retail, total) must be stored and data.json sub must equal its total.
    if c and (today > c or (today == c and _ist_hour >= 19)):
        if not (d and len(d) == 4 and all(x is not None for x in d)):
            err(f"{n}: bidding closed {c} but the closing subscription (financials.json d) is not filled; take it from two trackers or the exchange")
        elif s is None or abs(d[3] - s) > 0.005:
            err(f"{n}: data.json sub {s}x is not the closing figure {d[3]}x (financials.json d)")
        elif u.get("qib") is not None and abs(d[0] - u["qib"]) > 0.005:
            err(f"{n}: data.json qib {u['qib']}x is not the closing QIB figure {d[0]}x (financials.json d)")
    # L15 (31 Dec 2026): the closing figure must be the exchanges' final count, which lands at about 5:45 pm IST,
    # not a tracker's reading at 5:03 pm (Shriram Food stored 12.51x at 5:03 pm; the final was 12.53x at 5:54 pm).
    # financials.json d_at records when the stored closing figure was taken; it must be on the closing day at or after 17:45 IST.
    if d and len(d) == 4 and c and (today > c or (today == c and _ist_hour >= 19)):
        da = (F.get(n) or {}).get("d_at") or ""
        if not da:
            err(f"{n}: closing subscription has no d_at time (financials.json); store when the final count was read (17:45 IST or later)")
        elif da[:10] == c.isoformat() and da[11:16] < "17:45":
            err(f"{n}: closing subscription was read at {da[11:16]} IST, before the exchanges' final count (17:45 or later); recheck the close")
    if d and len(d) == 4:
        lo, hi = min(d[:3]), max(d[:3])
        if not (lo - 0.01 <= d[3] <= hi + 0.01): err(f"{n}: overall subscription {d[3]}x is outside its category range {d[:3]}")
        # L14 (31 Dec 2026): bids only add up during bidding, so the closing figure can never be below a reading
        # published earlier (in updates.json text or its named second sources). Oswal Cables was stored at 5.89x
        # while HDFC Sky had shown 6.08x at 4:59 pm; the true close was 6.09x.
        for i, lab in ((3, "overall"), (0, "QIB"), (1, "NII"), (2, "retail")):
            seen = _sub_readings(n, lab)
            if seen and d[i] is not None and max(seen) > d[i] + 0.01:
                err(f"{n}: closing {lab} subscription {d[i]}x is below an earlier published reading {max(seen)}x (updates.json); recheck the close")
    st = u.get("status", "")
    want = "Upcoming" if o and today < o else "Open" if c and (today < c or (today == c and _ist_hour < 17)) else "Listed" if l and today >= l else "Closed"
    if want == "Open" and "Open" not in st or want == "Upcoming" and "Upcoming" not in st:
        warn(f"{n}: status text '{st}' but dates say {want} (site/app compute status from dates)")
    if u.get("size") and u["size"] <= 0: err(f"{n}: bad issue size")
    if not (LM.get(n) or {}).get("reg") and (c and today >= c - dt.timedelta(days=3)): warn(f"{n}: registrar unknown (allotment link missing)")

# ---------- listed ----------
for r in D.get("listed", []):
    n = r["name"]; i, cmp_, lg, ret = r.get("issue"), r.get("cmp"), r.get("lg"), r.get("ret")
    if not i or i <= 0: err(f"{n}: listed with no issue price"); continue
    if cmp_ is not None and ret is not None:
        calc = (cmp_ * (r.get('adj') or 1) / i - 1) * 100
        if abs(calc - ret) > 0.15: err(f"{n}: return {ret}% but ({cmp_}/{i}−1) = {calc:.2f}%")
    if ret is not None and (ret < -60 or ret > 300) and not r.get('adj') and n not in VERIFIED_OK: warn(f"{n}: return {ret}% is extreme; check for a split or bonus (set adj/adj_note)")
    if lg is not None and not (-60 < lg < 400): warn(f"{n}: unusual listing gain {lg}%")
    d0 = iso(r.get("date"))
    if d0 and d0 > today: err(f"{n}: listing date {d0} is in the future")
    if d0 and d0.weekday() >= 5: err(f"{n}: listing date {d0} is a weekend")

# ---------- financials ----------
for n, f in F.items():
    per = [iso(p) for p in str(f.get("p", "")).split(",") if p.strip()]
    if None in per: err(f"{n}: unreadable period label '{f.get('p')}'"); continue
    if per != sorted(per, reverse=True): err(f"{n}: periods not newest-first {f.get('p')}")
    for k in "RPANB":
        if k in f and len(f[k]) != len(per): err(f"{n}: {k} has {len(f[k])} values for {len(per)} periods")
    for idx, p in enumerate(per):
        R = (f.get("R") or [None] * 9)[idx]; P = (f.get("P") or [None] * 9)[idx]; A = (f.get("A") or [None] * 9)[idx]
        N = (f.get("N") or [None] * 9)[idx] if "N" in f else None; B = (f.get("B") or [None] * 9)[idx] if "B" in f else None
        if R is not None and R < 0: err(f"{n}: negative revenue {p}")
        if R and P is not None and P > R * 1.05: warn(f"{n}: profit {P} above revenue {R} in {p} (check units / other income)")
        if A and N is not None and N > A * 1.01: err(f"{n}: net worth {N} above total assets {A} in {p}")
        if A and B is not None and B > (A - min(N or 0, 0)) * 1.01: err(f"{n}: borrowings {B} above total assets {A} in {p}")
        if B is not None and B < 0: err(f"{n}: negative borrowings {p}")
    # sales vs other income split
    O, I, R0 = f.get("O"), f.get("I"), f.get("R") or []
    for key, arr in (("O", O), ("I", I)):
        if arr is not None and len(arr) != len(per): err(f"{n}: {key} has {len(arr)} values for {len(per)} periods")
    if O and len(O) == len(per):
        for idx, p in enumerate(per):
            o = O[idx]; t = I[idx] if I and len(I) == len(per) and I[idx] is not None else None
            r = R0[idx] if idx < len(R0) else None
            if t is None and r is not None and o is not None and r != o: t = r
            if o is not None and t is not None:
                if o > t + 0.6: err(f"{n}: sales {o} above total income {t} in {p}")
                if t > 0 and (t - o) / t > 0.25 and n not in VERIFIED_OK: warn(f"{n}: other income is {(t-o)/t*100:.0f}% of total income in {p} (check it, then explain it in 'oi')")
            if r is not None and o is not None and t is not None and abs(r - o) > 0.6 and abs(r - t) > 0.6:
                err(f"{n}: R {r} matches neither sales {o} nor total income {t} in {p}")
    R = f.get("R") or []
    for a, b in zip(R, R[1:]):
        if a and b and (a / b > 20 or b / a > 20) and n not in VERIFIED_OK: warn(f"{n}: revenue jumps 20x between periods {R} (unit slip?)"); break
    for k, lab in ((0, "QIB"), (1, "NII"), (2, "Retail"), (3, "Total")):
        d = f.get("d")
        if d and d[k] is not None and d[k] < 0: err(f"{n}: negative {lab} subscription")

# Press feed: every article has a valid Learn-page topic, a dated or help-article source, and no duplicates (30 Dec 2026)
try:
    _pf = json.load(open("content/press_feed.json"))
    _tp = {t[0] for t in _pf.get("topics", [])}; _seen = set()
    if not _tp: err("press_feed.json: 'topics' list missing")
    for _x in _pf.get("items", []):
        if _x.get("topic") not in _tp: err(f"press_feed.json: '{_x.get('title','')[:60]}' has topic {_x.get('topic')!r}, must be one of {sorted(_tp)}")
        if _x.get("url") in _seen: err(f"press_feed.json: duplicate link {_x.get('url')}")
        _seen.add(_x.get("url"))
        for _k in ("title", "outlet", "url", "why"):
            if not _x.get(_k): err(f"press_feed.json: item missing {_k}: {_x.get('title','')[:60]}")
except FileNotFoundError: pass
# Offer-document issue facts (issues.json): sums, shares x price, promoter dilution, final = day 3 (added 31 Dec 2026).
try:
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
    import issuecheck as _ic
    _I = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "issues.json")))
    for _m in _ic.check(_I, F, D): err("issues.json " + _m)
except FileNotFoundError:
    pass
# Retired score wording anywhere on the site (Change 6, 31 Dec 2026): the score is 14 power points, not "nine tests".
_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_rx = re.compile(r"nine[\s\u2011\-]*(?:(?:IPO Atlas|Atlas|IPO|scoring|score)[\s\u2011\-]+)?(?:tests?|checks?|checkpoints?)\b|\b9[\s\u2011\-]*(?:tests?|checks?)\b", re.I)
for _dp, _dn, _fn in os.walk(_root):
    _dn[:] = [d for d in _dn if d not in (".git", "app", "tools", "node_modules", "work")]
    for _f in _fn:
        if not _f.endswith((".html", ".js", ".json")): continue
        _t = open(os.path.join(_dp, _f), encoding="utf-8", errors="ignore").read()
        for _m in _rx.finditer(_t):
            _ctx = _t[max(0, _m.start() - 12):_m.end() + 12]
            if re.search(r"nine market tests", _ctx, re.I): continue
            err(f"retired wording '{_m.group(0)}' in {os.path.relpath(os.path.join(_dp, _f), _root)}")
# Listing gain `lg` is worked from the NSE opening (listing) price, never the day's close (LESSONS L18; Bug #20 in study.js, again in ipo2.js).
_lgrx = re.compile(r"close on listing day vs issue|Listing-day close\"|measured at the day's close", re.I)
for _f in sorted(os.listdir(os.path.join(_root, "js"))):
    if not _f.endswith(".js"): continue
    _t = open(os.path.join(_root, "js", _f), encoding="utf-8", errors="ignore").read()
    for _m in _lgrx.finditer(_t):
        err(f"js/{_f}: listing gain described as a closing-price figure ('{_m.group(0)}'); lg uses the NSE opening price")
# Owner rule (31 Dec 2026): a worked calculation's final row names the ratio, e.g. "Value ÷ profit = P/E ratio".
for _f in ("js/ipo2.js", "js/analysis.js"):
    _t = open(os.path.join(_root, _f), encoding="utf-8").read()
    for _m in re.finditer(r'\["([^"\[\]]*[÷][^"\[\]]*)"\s*(?:\+[^,]*)?,[^\[\]]*?,\s*1\]', _t):
        if " = " not in _m.group(1): err(f"{_f}: result row '{_m.group(1)[:60]}' does not name its ratio (add ' = <ratio name>')")
# a loss year's "profit" cannot lean on other income: the summary line must check the sign first (LESSONS L17, L37)
if "so that year's profit leaned on it" in open(os.path.join(_root, "js/study.js"), encoding="utf-8").read(): err("js/study.js says 'that year's profit leaned on it' without checking that the year made a profit")
# LESSONS L37 (PhonePe stopped at Sep 2025 after a Dec 2026 addendum; AGS Health at Mar 2025 after an Aug 2026 updated draft):
# a pipeline company whose newest accounts are over 12 months old may have filed an updated draft or addendum since
_old = []
for _p in D.get("pipeline", []):
    _per = [iso(x) for x in str((F.get(_p.get("name")) or {}).get("p", "")).split(",") if x.strip()]
    if _per and _per[0] and (today - _per[0]).days > 365: _old.append(f"{_p['name']} ({_per[0]})")
if _old: warn(f"{len(_old)} pipeline companies show accounts more than 12 months old; look for an updated draft or addendum on SEBI's Filings > Public issues list: " + ", ".join(_old))
# Buyback / rights / NCD / OFS (others.json): refreshed on every 5:23 pm run; rows closed more than 60 days ago are dropped (LESSONS L23)
_oth = json.load(open(os.path.join(_root, "others.json")))
_ou = str(_oth.get("updated_at") or "")[:10]
if not _ou or dt.date.fromisoformat(_ou) < today - dt.timedelta(days=2):
    warn(f"others.json last refreshed {_ou or 'never'}: the 5:23 pm full refresh must research new buybacks, rights issues, NCDs and OFS every day")
for _k, _keys in (("buyback", ("close",)), ("rights", ("close",)), ("ncd", ("close",)), ("ofs", ("retail", "nonretail"))):
    for _r in _oth.get(_k, []):
        _c = next((_r.get(x) for x in _keys if _r.get(x)), None)
        if _c and dt.date.fromisoformat(str(_c)[:10]) < today - dt.timedelta(days=60):
            err(f"others.json {_k}: {_r.get('name')} closed {_c}, more than 60 days ago: drop the row")
# LESSONS L36 (five buyback rows, one source each, showed the size as the price): every row names two sources or the
# company's own filing, and price x shares equals the size
for _k in ("buyback", "rights", "ncd", "ofs"):
    for _r in _oth.get(_k, []):
        _sr = re.sub(r"\([^)]*\)", "", str(_r.get("source") or ""))
        _nm = {x.strip().lower() for x in re.split(r"[;,]", _sr) if re.search(r"[a-z]{3}", x, re.I) and not re.match(r"^\s*\d", x)}
        for _w in ("multibagg", "ipo360", "ceoreviewmagazine", "eletsonline", "whalesbook", "tulsian", "socialnews.xyz", "newkerala", "thereader.ai", "gmpipowatch"):
            if _w in str(_r.get("source") or "").lower().replace(" ", ""):
                err(f"others.json {_k}: {_r.get('name')} cites {_w}, an aggregator or grey-market site (LESSONS L25, L39); name an outlet, a broker page or the filing")
        if len(_nm) < 2:
            err(f"others.json {_k}: {_r.get('name')} rests on one source ('{_r.get('source')}'); confirm price, size and dates in a second")
# LESSONS L38: an open-market buyback has no record date (so never "TBA"), and share counts use Indian commas
for _k in ("buyback", "rights", "ncd", "ofs"):
    for _r in _oth.get(_k, []):
        if re.search(r"\b\d{1,3},\d{3},\d{3}\b", str(_r.get("note") or "")):
            err(f"others.json {_k}: {_r['name']}: note uses Western commas; write 68,96,551, not 6,896,551")
_bb = open(os.path.join(_root, "buyback", "index.html")).read()
for _tr in re.findall(r"<tr>.*?</tr>", _bb, re.S):
    if "<td>Open market</td>" in _tr and re.search(r'<td class="num">TBA</td>\s*<td class="num">\d', _tr):
        err("buyback page: an open-market row shows its record date as TBA; open-market buybacks have none")
# LESSONS L41: page titles name the years their rows cover; no "TBA" for a date no source gives; closed rights issues are
# listed after open ones and are not counted as money "being raised"
for _k, _pg in (("buyback", "buyback"), ("rights", "rights-issue"), ("ncd", "ncd"), ("ofs", "ofs")):
    _t = open(os.path.join(_root, _pg, "index.html"), encoding="utf-8").read(); _ti = re.search(r"<title>([^<]*)", _t).group(1)
    for _y in sorted({str(_r[x])[:4] for _r in _oth.get(_k, []) for x in ("open", "close", "nonretail", "retail") if _r.get(x)}):
        if _y not in _ti: err(f"/{_pg}/: title '{_ti[:60]}' leaves out {_y}, though a row has {_y} dates")
_rt = open(os.path.join(_root, "rights-issue", "index.html"), encoding="utf-8").read()
if '<td class="num">TBA</td>' in _rt: err("/rights-issue/: a date reads TBA; write 'Not confirmed' when no two sources give it")
if "total being raised" in _rt: err("/rights-issue/: the total counts closed issues as money being raised")
for _pg in ("rights-issue", "ncd"):
    _cl = [bool(x) and x < str(today) for x in re.findall(r'class="spill up" data-open="[^"]*" data-close="([^"]*)"', open(os.path.join(_root, _pg, "index.html"), encoding="utf-8").read())]
    if _cl != sorted(_cl): warn(f"/{_pg}/: a closed issue is listed above an open one; run tools/make_others.py")
# LESSONS L42: a price a share shows whole rupees or two decimals on the buyback, rights and OFS pages too (Bug #57 fixed the IPO pages only)
for _pg in ("buyback", "rights-issue", "ofs"):
    for _v in re.findall(r'<td class="num">(₹[\d,]+\.\d)</td>', open(os.path.join(_root, _pg, "index.html"), encoding="utf-8").read()):
        err(f"/{_pg}/: price {_v} has one decimal; write two (tools/make_others.py rs())")
def _shares(note):
    _m = re.search(r"([\d][\d,]*(?:\.\d+)?)\s*(lakh|crore|cr)?\s+shares\b", str(note or ""), re.I)
    if not _m: return None
    return float(_m.group(1).replace(",", "")) * {"lakh": 1e5, "crore": 1e7, "cr": 1e7}.get((_m.group(2) or "").lower(), 1)
for _k in ("buyback", "rights"):
    for _r in _oth.get(_k, []):
        _n = _shares(_r.get("note"))
        if str(_r.get("note") or "").startswith("Completed early"): continue   # shares actually bought, not the offer
        if _n and _r.get("price") and _r.get("size") and abs(_r["price"] * _n / 1e7 / _r["size"] - 1) > 0.02:
            err(f"others.json {_k}: {_r['name']}: price {_r['price']} x {_n:,.0f} shares = Rs {_r['price']*_n/1e7:,.2f} cr, but size says {_r['size']}")
# Doubled word in visible page text, e.g. "IPO Atlas uses uses" on /upcoming-ipo/ (QA sweep 1 Jan 2027, LESSONS L26)
import html as _html
for _dp, _dn, _fn in os.walk(_root):
    _dn[:] = [d for d in _dn if d not in ("app", ".git", "node_modules", "supabase")]
    for _f in _fn:
        if not _f.endswith(".html"): continue
        _t = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", open(os.path.join(_dp, _f), encoding="utf-8", errors="ignore").read(), flags=re.S | re.I)
        for _seg in re.findall(r">([^<]+)<", _t):
            for _m in re.finditer(r"\b([A-Za-z]{2,}) \1\b", _html.unescape(_seg), re.I):
                err(f"doubled word '{_m.group(0)}' in {os.path.relpath(os.path.join(_dp, _f), _root)}")
print(f"Audit {dt.datetime.now():%Y-%m-%d %H:%M}: {len(E)} errors, {len(W)} warnings")
for m in E: print("ERROR", m)
for m in W: print("WARN ", m)
sys.exit(1 if E else 0)
