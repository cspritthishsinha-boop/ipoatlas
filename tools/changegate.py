#!/usr/bin/env python3
"""Change gate (2 Jan 2027, owner's "ironclad" instruction; LESSONS L30).

Every figure a run changes must arrive with its evidence, or the run does not publish.

    python3 tools/changegate.py OLD_full.json NEW_full.json prov.json [--now 2027-01-02T18:30+05:30]

OLD  = the master data.json exactly as the run read it from the private artifact (its starting point)
NEW  = the master data.json the run is about to publish
prov = the provenance file kept next to data.json in the private artifact (see AUTOMATION.md, "Provenance")

Exit 0 = every changed figure is backed by evidence. Exit 1 = it prints each figure that is not, and the run
must fix the data or the evidence, never this script (LESSONS: never loosen a check).

What counts as evidence (one record per changed figure, path "list/Company name/field", e.g. "listed/Carlsberg India/cmp"):
  * value equal to the new figure;
  * sources: each {name, url, read_at, shows[, prev_close]}: url is http(s); read_at is ISO with a +05:30 offset and not
    in the future; shows is the date/time label exactly as the source printed it;
  * an OFFICIAL source (SEBI, NSE, BSE, RBI, FBIL, NSDL, CDSL, a registrar, or the offer document) is enough alone;
  * otherwise two sources from different sites that agree, with two exceptions for listed prices (cmp):
      - one dated quote page is enough when the move from the stored price is under 10% AND the page's previous
        close equals the stored close (prev_close), which proves the page is current and on the same exchange;
      - a closing price (cmp_at is a date with no time) needs every source to label it a close ("close",
        "closing" or "prev"); a price read after 16:00 without that label is stored with its reading time
        (UPDATE_RULES Prices rule, LESSONS L22). "Market closed" is not a close label;
  * time-sensitive figures (prices, subscription, market figures) must have been read within 36 hours of --now;
  * no source may be a known round-up or aggregator page (same list as factcheck.py);
  * a source's shows label must carry the date the figure is stored for (a page dated 01-01-1970 fails).
"""
import json, re, sys, datetime as dt
from urllib.parse import urlparse

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
WEAK = ("multibagg", "ipo360", "ceoreviewmagazine", "eletsonline", "whalesbook", "tulsian", "socialnews.xyz",
        "newkerala", "thereader.ai")
OFFICIAL = ("sebi.gov.in", "nseindia.com", "bseindia.com", "rbi.org.in", "fbil.org.in", "nsdl.co.in", "cdslindia.com",
            "kfintech.com", "in.mpms.mufg.com", "linkintime.co.in", "bigshareonline.com", "ipo.bigshareonline.com",
            "skylinerta.com", "purvashare.com", "cameoindia.com", "maashitla.com", "integratedregistry.in")
GATED = {
    "listed": ("issue", "date", "lg", "cmp", "cmp_at"),
    "upcoming": ("status", "open", "close", "listing", "band", "upper", "lot", "size", "mcap", "fresh_pct",
                 "sales", "pat", "sub", "qib", "peer_pe"),
    "pipeline": ("stage", "date", "size", "fresh_pct"),
}
MARKET = ("nifty", "nifty_date", "fii_mtd", "fii_ytd", "crude", "gsec", "gsec_date")
TIME_SENSITIVE = {"cmp", "cmp_at", "sub", "qib", "nifty", "nifty_date", "fii_mtd", "fii_ytd", "crude", "gsec",
                  "gsec_date"}
PAIRED = {"cmp_at": "cmp", "nifty_date": "nifty", "gsec_date": "gsec"}   # a date that travels with its figure
MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def domain(url):
    h = (urlparse(url or "").hostname or "").lower()
    return h[4:] if h.startswith("www.") else h


def official(url):
    d = domain(url)
    return any(d == o or d.endswith("." + o) for o in OFFICIAL)


def dates_in(text):
    """Every calendar date written in a label, in the common Indian and ISO formats."""
    t = (text or "").lower()
    out = set()
    for y, m, d in re.findall(r"(20\d\d|19\d\d)-(\d\d)-(\d\d)", t):
        out.add((int(y), int(m), int(d)))
    for d, m, y in re.findall(r"\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d|19\d\d)\b", t):
        out.add((int(y), int(m), int(d)))
    for d, mon, y in re.findall(r"\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*,?\s+(20\d\d|19\d\d)\b", t):
        if mon in MONTHS:
            out.add((int(y), MONTHS[mon], int(d)))
    for mon, d, y in re.findall(r"\b([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(20\d\d|19\d\d)\b", t):
        if mon in MONTHS:
            out.add((int(y), MONTHS[mon], int(d)))
    res = set()
    for y, m, d in out:
        try:
            res.add(dt.date(y, m, d))
        except ValueError:
            pass
    return res


def parse_ts(s):
    try:
        v = dt.datetime.fromisoformat(s)
        return v if v.tzinfo else None
    except Exception:
        return None


def same(a, b):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) < 1e-9
    return a == b


def changes(old, new):
    """Yield (path, field, old_value, new_value, old_record, new_record) for every gated figure that changed."""
    for lst, fields in GATED.items():
        o = {r.get("name"): r for r in old.get(lst, [])}
        for r in new.get(lst, []):
            prev = o.get(r.get("name"))
            for f in fields:
                nv = r.get(f)
                ov = (prev or {}).get(f) if prev else None
                if prev is None and nv is None:
                    continue
                if prev is not None and same(ov, nv):
                    continue
                if prev is None and lst == "listed":
                    # a company that just moved from upcoming to listed: its issue price was already gated there
                    pass
                yield f"{lst}/{r.get('name')}/{f}", f, ov, nv, prev, r
    om, nm = old.get("market", {}), new.get("market", {})
    for f in MARKET:
        if not same(om.get(f), nm.get(f)) and nm.get(f) is not None:
            yield f"market/{f}", f, om.get(f), nm.get(f), om, nm


def check(old, new, prov, now):
    recs = {}
    for r in prov.get("records", []):
        recs.setdefault(r.get("path"), []).append(r)
    out = []
    for path, f, ov, nv, prev, row in changes(old, new):
        if f in PAIRED:
            # the date is proved by the record of the figure it belongs to (below)
            continue
        cand = [r for r in recs.get(path, []) if same(r.get("value"), nv)]
        if not cand:
            out.append((path, f"changed {ov!r} -> {nv!r} with no provenance record for the new value"))
            continue
        errs_all = []
        for rec in cand:
            errs = verify(path, f, ov, nv, prev, row, rec, now)
            if not errs:
                break
            errs_all.append(errs)
        else:
            for e in errs_all[-1]:
                out.append((path, e))
    return out


def verify(path, f, ov, nv, prev, row, rec, now):
    errs = []
    src = rec.get("sources") or []
    if not src:
        return ["record has no sources"]
    stored_for = None
    if f == "cmp":
        at = row.get("cmp_at") or ""
        stored_for = dt.date.fromisoformat(at[:10]) if re.match(r"\d{4}-\d\d-\d\d", at) else None
        if rec.get("at") != at:
            return [f"record is for cmp_at {rec.get('at')!r} but the data says {at!r}"]
    elif f in ("nifty", "gsec"):
        d = (row.get(f + "_date") or "")[:10]
        stored_for = dt.date.fromisoformat(d) if d else None
    good = []
    for s in src:
        url, ts, shows = s.get("url", ""), parse_ts(s.get("read_at", "")), s.get("shows", "")
        if not re.match(r"https?://", url or ""):
            errs.append(f"source {s.get('name')!r} has no web address"); continue
        if any(w in url.lower() for w in WEAK):
            errs.append(f"source {domain(url)} is a round-up or aggregator page (LESSONS L25)"); continue
        if ts is None:
            errs.append(f"source {domain(url)} has no read_at time with a time zone"); continue
        if ts > now + dt.timedelta(minutes=5):
            errs.append(f"source {domain(url)} read_at {s.get('read_at')} is in the future"); continue
        if f in TIME_SENSITIVE and now - ts > dt.timedelta(hours=36):
            errs.append(f"source {domain(url)} was read {s.get('read_at')}, more than 36 hours ago"); continue
        if not shows:
            errs.append(f"source {domain(url)} has no 'shows' label (the date/time the page printed)"); continue
        ds = dates_in(shows)
        if any(d > ts.astimezone(IST).date() for d in ds):
            errs.append(f"source {domain(url)} shows {shows!r}, dated after it was read ({s.get('read_at')})"); continue
        if stored_for is not None:
            if f == "cmp" and "prev" in shows.lower():
                # a previous close read the next trading morning is dated the following day
                ok = any(0 < (d - stored_for).days <= 5 for d in ds) or stored_for in ds
            else:
                ok = stored_for in ds
            if not ok:
                errs.append(f"source {domain(url)} shows {shows!r}, which does not carry the stored date {stored_for}")
                continue
        if f == "cmp" and stored_for is not None and len(row.get("cmp_at") or "") == 10:
            if not re.search(r"\b(close|closing|prev|previous)\b", shows.lower()):
                errs.append(f"source {domain(url)} does not label the price a close; store it with its reading time (LESSONS L22)")
                continue
            rest = re.sub(r"\bprev(ious)?\b\.?\s*(close|closing)?\b", " ", shows.lower())
            if not re.search(r"\b(close|closing)\b", rest) and ts.astimezone(IST).date() <= stored_for:
                errs.append(f"source {domain(url)} shows a previous close read on {stored_for} itself, which is the day before's close; read it the next morning")
                continue
        good.append(s)
    if not good:
        return errs or ["no usable source"]
    doms = {domain(s["url"]) for s in good}
    if any(official(s["url"]) for s in good):
        return []
    if len(doms) >= 2:
        return []
    # one usable non-official source
    if f == "cmp" and isinstance(ov, (int, float)) and ov:
        move = abs(nv / ov - 1)
        pc = good[0].get("prev_close")
        if move < 0.10 and isinstance(pc, (int, float)) and abs(pc - ov) < 0.011:
            return []
        why = []
        if move >= 0.10:
            why.append(f"a {move*100:.1f}% move needs a second site")
        if not isinstance(pc, (int, float)):
            why.append("the page's previous close was not recorded (prev_close), so it cannot be shown to be current")
        elif abs(pc - ov) >= 0.011:
            why.append(f"the page's previous close {pc} differs from the stored close {ov} (stale page or another exchange)")
        return [f"one source only ({', '.join(doms)}): " + "; ".join(why)]
    return errs + [f"one source only ({', '.join(doms)}); this figure needs an official source or two sites that agree"]


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    now = dt.datetime.now(IST)
    if "--now" in argv:
        now = dt.datetime.fromisoformat(argv[argv.index("--now") + 1])
        args = [a for a in args if a != argv[argv.index("--now") + 1]]
    if len(args) != 3:
        print(__doc__); return 2
    old, new, prov = (json.load(open(p, encoding="utf-8")) for p in args)
    items = check(old, new, prov, now)
    n = sum(1 for _ in changes(old, new))
    for path, msg in items:
        print(f"GATE  {path}: {msg}")
    print(f"changegate: {n} changed figure(s), {len(items)} without sufficient evidence")
    return 1 if items else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
