"""Checks issues.json (offer-document issue facts) by arithmetic. Used by audit.py; can also run alone.
Every rule here is a fact that must hold in a correct offer document; a failure means a typo or a wrong source."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def near(a, b, rel=0.0005, ab=0.0):
    return abs(a - b) <= max(ab, rel * max(abs(a), abs(b), 1))


def check(I, F=None, D=None):
    """Return a list of error strings. F = financials.json, D = public data.json (both optional)."""
    errs = []
    up = {u["name"]: u for u in (D or {}).get("upcoming", [])}
    for n, x in I.items():
        if n.startswith("_"):
            continue
        e = lambda m: errs.append(f"{n}: {m}")
        p = x.get("price")
        if not p: e("price missing"); continue
        fr, of = x.get("fresh") or {"sh": 0, "cr": 0}, x.get("ofs") or {"sh": 0, "cr": 0, "sellers": []}
        for lab, b in (("fresh issue", fr), ("offer for sale", of)):
            if b["sh"] and not near(b["sh"] * p / 1e7, b["cr"], 0.002, 0.02):
                e(f"{lab} {b['sh']:,} shares x Rs {p} = Rs {b['sh'] * p / 1e7:.2f} cr, not Rs {b['cr']} cr")
        if of.get("sellers"):
            if sum(s[2] for s in of["sellers"]) != of["sh"]: e("OFS sellers' shares do not add up to the offer for sale")
            if not near(sum(s[3] for s in of["sellers"]), of["cr"], 0.001, 0.03): e("OFS sellers' amounts do not add up")
        if x.get("post_sh") != x.get("pre_sh", 0) + fr["sh"]: e("shares after the issue are not shares before + fresh shares")
        issue = fr["sh"] + of["sh"]
        res = x.get("res") or []
        if res and not near(sum(r[1] for r in res), issue, 0.0001, 5): e(f"reservation adds up to {sum(r[1] for r in res):,} shares, not the issue's {issue:,}")
        rd = dict(res)
        an = x.get("anchor")
        if an:
            if an["sh"] != rd.get("anchor"): e("anchor shares differ from the reservation table")
            if not near(an["sh"] * p / 1e7, an["cr"], 0.001, 0.02): e("anchor shares x price is not the anchor amount")
            if an.get("list") and sum(a[1] for a in an["list"]) != an["sh"]: e("anchor investors' shares do not add up to the anchor book")
            if an.get("list") and not near(sum(a[2] for a in an["list"]), an["cr"], 0.001, 0.03): e("anchor investors' amounts do not add up")
            if an.get("cat") and not near(sum(c[1] for c in an["cat"]), an["cr"], 0.001, 0.03): e("anchor categories do not add up")
        s = x.get("sub")
        if s:
            for k, t, off, bid in s["cat"]:
                if off != rd.get(k): e(f"subscription: {k} shares offered {off:,} differ from the reservation table")
                if not near(bid / off, t, 0, 0.006): e(f"subscription: {k} {bid:,} / {off:,} = {bid / off:.2f}x, not {t}x")
            tt, toff, tbid = s["total"]
            if toff != sum(c[2] for c in s["cat"]) or tbid != sum(c[3] for c in s["cat"]): e("subscription total does not add up from the categories")
            if not near(tbid / toff, tt, 0, 0.006): e(f"total subscription {tbid / toff:.2f}x, not {tt}x")
            nt, noff, nbid = s["nii"]
            cat = {c[0]: c for c in s["cat"]}
            if noff != cat["bnii"][2] + cat["snii"][2] or nbid != cat["bnii"][3] + cat["snii"][3] or not near(nbid / noff, nt, 0, 0.006): e("NII is not big NII + small NII")
            last = s["days"][-1]
            if not (near(last[1], cat["qib"][1], 0, 0.005) and near(last[2], nt, 0, 0.005) and near(last[3], cat["retail"][1], 0, 0.005) and near(last[4], tt, 0, 0.005)):
                e("the last day in the day-wise table is not the final subscription")
            for a, b in zip(s["days"], s["days"][1:]):
                if any(b[i] + 0.005 < a[i] for i in range(1, 5)): e(f"day-wise subscription falls from {a[0]} to {b[0]} (bids only add up)")
            fd = (F or {}).get(n, {}).get("d")
            if fd and not (near(fd[0], cat["qib"][1], 0, 0.005) and near(fd[1], nt, 0, 0.005) and near(fd[2], cat["retail"][1], 0, 0.005) and near(fd[3], tt, 0, 0.005)):
                e(f"final subscription {cat['qib'][1]}/{nt}/{cat['retail'][1]}/{tt} differs from financials.json d {fd}")
            u = up.get(n)
            if u and u.get("sub") is not None and not near(u["sub"], tt, 0, 0.005): e(f"data.json sub {u['sub']}x differs from the final {tt}x")
            if not s.get("at") or s["at"][11:16] < "17:45": e("final subscription time missing or before 17:45 IST")
        pr = x.get("prom")
        if pr and x.get("pre_sh"):
            psold = sum(sl[2] for sl in of.get("sellers", []) if sl[1] == "Promoter")
            want = (pr["pre"] / 100 * x["pre_sh"] - psold) / x["post_sh"] * 100
            if abs(want - pr["post"]) > 0.15: e(f"promoter holding after the issue should be about {want:.2f}% (before {pr['pre']}% less shares sold), not {pr['post']}%")
        obj = [o[1] for o in x.get("obj") or [] if o[1] is not None]
        if obj and sum(obj) > fr["cr"] + 0.01: e("objects of the issue add up to more than the fresh issue")
        if x.get("obj") and not fr["sh"]: e("objects listed for an issue with no fresh shares")
        k = x.get("kpi")
        if k and any(len(k[f]) != len(k["p"]) for f in ("roce", "ebitda_m")): e("KPI periods and values differ in length")
        for v in x.get("views_ext") or []:
            if v[1] not in ("Apply", "Neutral", "Avoid", "Not rated", "May apply"): e(f"brokerage view '{v[1]}' is not one of Apply / May apply / Neutral / Avoid / Not rated")
    return errs


if __name__ == "__main__":
    I = json.load(open(os.path.join(ROOT, "issues.json")))
    F = json.load(open(os.path.join(ROOT, "financials.json")))
    D = json.load(open(os.path.join(ROOT, "data.json")))
    er = check(I, F, D)
    print(f"issuecheck: {len(er)} problem(s)")
    for x in er: print("  -", x)
    sys.exit(1 if er else 0)
