"""Builds the home page's main block (journey board, fortnight table, 6-month scoreboard, market score,
today's idea, tasks) into index.html between <!--home2--> and <!--/home2-->.

Run by tools/make_pages.py on every build, so the home page refreshes whenever the data does.
Uses only public data: data.json, financials.json, issues.json and the built IPO pages (company value).
Stages that depend on the date (bidding, allotment, listing) are worked out in the reader's browser
from the stored dates, in IST, so the page stays right between builds.
"""
import datetime, json, os, re, statistics as st

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)


def slug(s):
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", str(s).lower().replace("&", " and ")))


def ipo2(name):
    """The data block of a built IPO page (window.__IPO2), or {}."""
    try:
        h = open(P("ipo", slug(name), "index.html"), encoding="utf-8").read()
        i = h.index("window.__IPO2=") + len("window.__IPO2=")
        return json.loads(h[i:h.index("</script>", i)].rstrip().rstrip(";"))
    except Exception:
        return {}


def pe_of(D, price=None):
    """P/E exactly as the IPO page tile works it out: company value ÷ latest full-year profit."""
    F = D.get("fin") or {}; I = D.get("iss"); U = D.get("u") or {}; A = D.get("about") or {}
    up = price or U.get("upper") or (D.get("info") or {}).get("issue")
    mcap = I["post_sh"] * up / 1e7 if I and up else A.get("mcap")
    ps = (F.get("p") or "").split(",")
    fi = next((i for i, p in enumerate(ps) if "-Mar-" in p), None)
    if not mcap or fi is None or not F.get("P") or F["P"][fi] is None:
        return None
    PAT = F["P"][fi]
    return {"pe": round(mcap / PAT, 1) if PAT > 0 else -1, "fy": "FY" + ps[fi][-2:], "mcap": round(mcap), "pat": PAT, "price": up}


def build():
    d = json.load(open(P("data.json"), encoding="utf-8"))
    fin = json.load(open(P("financials.json"), encoding="utf-8"))
    hol = set(json.load(open(P("holidays.json")))["nse"]) if os.path.exists(P("holidays.json")) else set()
    asof = datetime.date.fromisoformat(d["as_of"])

    def add_wd(day, n):
        x = day
        while n > 0:
            x += datetime.timedelta(days=1)
            if x.weekday() < 5 and x.isoformat() not in hol:
                n -= 1
        return x

    def tdate(s):
        try:
            return datetime.datetime.strptime(s, "%b %d, %Y").date().isoformat()
        except Exception:
            return None

    rows = []
    for u in d.get("upcoming", []):
        D = ipo2(u["name"]); F = fin.get(u["name"], {}); T = F.get("t") or {}
        allot = tdate(T.get("A", "")) or (add_wd(datetime.date.fromisoformat(u["close"]), 1).isoformat() if u.get("close") else None)
        dd = F.get("d")
        pe = pe_of(D) if D else None
        rows.append({"name": u["name"], "kind": "cur", "sector": u.get("sector"), "ind": u.get("ind"), "open": u.get("open"), "close": u.get("close"),
                     "allot": allot, "listing": u.get("listing"), "band": (u.get("band") or "").replace("Rs ", "₹").replace("Rs", "₹"), "upper": u.get("upper"),
                     "lot": u.get("lot"), "size": u.get("size"), "sub": dd[3] if isinstance(dd, list) and len(dd) > 3 else u.get("sub"),
                     "final": bool(isinstance(dd, list) and len(dd) > 3), "retail": dd[2] if isinstance(dd, list) and len(dd) > 3 else None,
                     "pe": pe, "page": os.path.exists(P("ipo", slug(u["name"]), "index.html"))})
    for x in d.get("listed", []):
        if (asof - datetime.date.fromisoformat(x["date"])).days <= 14:
            D = ipo2(x["name"]); dd = (fin.get(x["name"]) or {}).get("d")
            rows.append({"name": x["name"], "kind": "listed", "sector": x.get("sector"), "listing": x["date"], "issue": x.get("issue"), "lg": x.get("lg"),
                         "ret": x.get("ret"), "cmp": x.get("cmp"), "cmp_at": x.get("cmp_at"), "pe": pe_of(D) if D else None, "pre_on": x.get("pre_on"),
                         "sub": dd[3] if isinstance(dd, list) and len(dd) > 3 else None, "final": bool(dd), "retail": dd[2] if isinstance(dd, list) and len(dd) > 3 else None,
                         "page": os.path.exists(P("ipo", slug(x["name"]), "index.html"))})

    # last 6 months of listings, same window as the members' page (183 days back from as_of)
    six = [x for x in d.get("listed", []) if (asof - datetime.date.fromisoformat(x["date"])).days <= 183 and x.get("lg") is not None and x.get("ret") is not None]
    r1 = lambda v: round(v + 1e-9, 1)
    sb = None
    if six:
        sb = {"n": len(six), "gain": round(100 * sum(x["lg"] > 0 for x in six) / len(six)), "mlg": r1(st.median(x["lg"] for x in six)),
              "above": round(100 * sum(x["ret"] > 0 for x in six) / len(six)), "mret": r1(st.median(x["ret"] for x in six)),
              "from": (asof - datetime.timedelta(days=183)).isoformat(), "to": d["as_of"]}
        g = {}
        for x in six:
            g.setdefault(x["sector"], []).append(x["ret"])
        sb["secs"] = sorted([[k, r1(st.median(v)), len(v)] for k, v in g.items() if len(v) >= 3 and k != "Other"], key=lambda t: -t[1])

    # market score: the members' page method (premium.html market()), on the public data
    T = []
    if six:
        br = sb["above"]; md = sb["mret"]
        rec = [x["ret"] for x in d["listed"] if datetime.date.fromisoformat(x["date"]) >= asof - datetime.timedelta(days=60) and x.get("ret") is not None]
        rm = r1(st.median(rec)) if rec else 0
        S = sb["secs"]; lead = S[0][1] - S[-1][1] if S else 0
        sg = lambda v: ("+" if v > 0 else "") + f"{v:g}"
        T = [["Breadth of returns", f"{br}% of 6-month IPOs above issue", 1 if br >= 60 else .5 if br >= 45 else 0],
             ["Median return", f"{sg(md)}% from issue (6 months)", 1 if md >= 10 else .5 if md >= 0 else 0],
             ["Sector leadership", f"{S[0][0]} leads at {sg(S[0][1])}%" if S else "n/a", 1 if (lead >= 30 and S and S[0][1] >= 20) else .5 if lead >= 15 else 0],
             ["Recent cohort", f"Last 60 days median {sg(rm)}% ({len(rec)} IPOs)", 1 if rm >= 10 else .5 if rm >= 0 else 0]]
        man = ((d.get("free_sample") or {}).get("market") or {}).get("manual") or (d.get("market") or {}).get("manual") or []
        T += [[m["k"], m["read"], m["v"]] for m in man]

    pipe = {}
    for p in d.get("pipeline", []):
        pipe.setdefault(p.get("stage") or "", []).append([p["name"], os.path.exists(P("ipo", slug(p["name"]), "index.html"))])

    H = {"as_of": d["as_of"], "upd": d.get("updated_at"), "rows": rows, "sb": sb, "mkt": T, "pipe": pipe,
         "fs": (d.get("free_sample") or {}).get("name"), "hol": sorted(h for h in hol if h >= d["as_of"])[:30]}

    body = open(P("tools", "home_body.tpl"), encoding="utf-8").read().replace("__HOME__", json.dumps(H, ensure_ascii=False).replace("</", "<\\/"))
    p = P("index.html"); h = open(p, encoding="utf-8").read()
    h2 = re.sub(r"<!--home2-->.*?<!--/home2-->", lambda m: "<!--home2-->" + body + "<!--/home2-->", h, count=1, flags=re.S)
    assert h2 != h or "<!--home2-->" + body + "<!--/home2-->" in h, "index.html has no <!--home2--> block"
    open(p, "w", encoding="utf-8").write(h2)
    return H


if __name__ == "__main__":
    H = build()
    print("home: %d rows, %s listings in 6 months, market %s of 9" % (len(H["rows"]), H["sb"]["n"] if H["sb"] else 0, sum(t[2] for t in H["mkt"])))
