#!/usr/bin/env python3
"""Tests for tools/changegate.py, built from real cases (run: python3 tools/test_changegate.py)."""
import copy, datetime as dt, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import changegate as g

NOW = dt.datetime.fromisoformat("2027-01-02T09:00+05:30")
OLD = {"market": {}, "listed": [{"name": "Carlsberg India", "issue": 425.0, "date": "2026-12-22", "lg": 20.0,
                                 "cmp": 511.25, "cmp_at": "2026-12-31"}],
       "upcoming": [], "pipeline": []}


def new_price(p, at):
    n = copy.deepcopy(OLD); n["listed"][0].update(cmp=p, cmp_at=at); return n


def rec(value, at, *sources, path="listed/Carlsberg India/cmp"):
    return {"records": [{"path": path, "value": value, "at": at, "sources": list(sources)}]}


SAMCO = dict(name="Samco", url="https://www.samco.in/stocks/carlsberg-india-limited-share-price",
             read_at="2027-01-01T17:30+05:30", shows="updated on 01-01-2027 at 4:38 PM", prev_close=511.25)
CASES = []


def case(name, new, prov, expect_ok):
    CASES.append((name, new, prov, expect_ok))


T = "2027-01-01T16:38+05:30"
case("one current page, small move, previous close matches", new_price(517.55, T), rec(517.55, T, SAMCO), True)
case("no evidence", new_price(517.55, T), {"records": []}, False)
case("page dated 1970 (the NSE case, 1 Jan)", new_price(517.55, T),
     rec(517.55, T, dict(SAMCO, shows="Updated on 01-01-1970"), ), False)
case("no previous close recorded", new_price(517.55, T), rec(517.55, T, {k: v for k, v in SAMCO.items() if k != "prev_close"}), False)
case("previous close differs (stale page or other exchange: the Zetwerk case)", new_price(517.55, T),
     rec(517.55, T, dict(SAMCO, prev_close=510.40)), False)
case("move over 10% on one page", new_price(570.0, T), rec(570.0, T, SAMCO), False)
case("move over 10% on two sites", new_price(570.0, T),
     rec(570.0, T, SAMCO, dict(name="INDmoney", url="https://www.indmoney.com/stocks/carlsberg", read_at="2027-01-01T17:31+05:30",
                               shows="as on 1 Jan 2027, 4:01 pm")), True)
case("close stored from a 3:54 pm reading (L22)", new_price(510.05, "2027-01-01"),
     rec(510.05, "2027-01-01", dict(SAMCO, read_at="2027-01-01T15:54+05:30", shows="01-01-2027 15:54")), False)
case("close stored from a 4:38 pm reading with no close label", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", SAMCO), False)
case("'market closed' is not a close label", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", dict(SAMCO, shows="Market closed, 01-01-2027 4:38 PM")), False)
case("close labelled as close", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", dict(SAMCO, shows="Close 01 Jan 2027")), True)
case("label dated after it was read (impossible: a copied or made-up label)", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", dict(SAMCO, read_at="2027-01-01T17:35+05:30", shows="Prev. close (as on 2 Jan 2027)")), False)
case("previous close read the next morning", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", dict(SAMCO, read_at="2027-01-02T08:20+05:30", shows="Prev. close (as on 2 Jan 2027, 8:15 am)")), True)
case("previous close read the same day (it is the day before's close)", new_price(517.55, "2027-01-01"),
     rec(517.55, "2027-01-01", dict(SAMCO, shows="Prev. close, 01-01-2027 4:38 PM")), False)
case("aggregator source", new_price(517.55, T), rec(517.55, T, dict(SAMCO, url="https://multibagg.ai/x")), False)
case("read 3 days ago", new_price(517.55, T), rec(517.55, T, dict(SAMCO, read_at="2026-12-29T10:00+05:30")), False)
case("record for a different time", new_price(517.55, T), rec(517.55, "2027-01-01T15:59+05:30", SAMCO), False)

P_OLD = copy.deepcopy(OLD)
P_NEW = copy.deepcopy(OLD); P_NEW["pipeline"] = [{"name": "Assetz", "stage": "SEBI approved", "date": "2026-11-17", "size": None, "fresh_pct": None}]
UP = dict(name="Upstox", url="https://upstox.com/news/assetz", read_at="2027-01-01T17:20+05:30", shows="Updated November 18, 2026")
GURU = dict(name="IPO Guru", url="https://www.ipoguru.in/news/assetz", read_at="2027-01-01T17:21+05:30", shows="November 19, 2026")
SEBI = dict(name="SEBI processing status", url="https://www.sebi.gov.in/filings/processing-status/x.html", read_at="2027-01-01T17:22+05:30", shows="As on 20 Nov 2026")
both = {"records": [{"path": "pipeline/Assetz/stage", "value": "SEBI approved", "sources": [UP, GURU]},
                    {"path": "pipeline/Assetz/date", "value": "2026-11-17", "sources": [UP, GURU]}]}
one = {"records": [{"path": "pipeline/Assetz/stage", "value": "SEBI approved", "sources": [UP]},
                   {"path": "pipeline/Assetz/date", "value": "2026-11-17", "sources": [UP]}]}
sebi = {"records": [{"path": "pipeline/Assetz/stage", "value": "SEBI approved", "sources": [SEBI]},
                    {"path": "pipeline/Assetz/date", "value": "2026-11-17", "sources": [SEBI]}]}
case("new approval, two outlets", P_NEW, both, True)
case("new approval, one outlet", P_NEW, one, False)
case("new approval, SEBI's own report", P_NEW, sebi, True)


def main():
    bad = 0
    for name, new, prov, expect in CASES:
        base = P_OLD if new.get("pipeline") else OLD
        items = g.check(base, new, prov, NOW)
        ok = not items
        flag = "ok " if ok == expect else "FAIL"
        if ok != expect:
            bad += 1
        print(f"{flag} {name}: {'passes' if ok else 'blocked'}" + ("" if ok else f" ({items[0][1]})"))
    print(f"test_changegate: {len(CASES)} cases, {bad} failed")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
