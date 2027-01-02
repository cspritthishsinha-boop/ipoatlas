#!/usr/bin/env python3
"""Freeze each IPO's Atlas score at the moment it moves from upcoming to listed (owner, 2 Jan 2027).

The home page shows a listed IPO's score "before listing" next to how it actually did, so students can compare the
two over time. The score is worked out ONCE, from the last full pre-listing row (OLD data) with the same
js/score2.js the IPO pages use, and stored on the listed row as
    "pre": {"score": 62, "band": "Mixed", "on": "2027-01-02", "m": "14pp"}
It is never recomputed later: later changes to financials or the method must not rewrite history.

Usage, from the repo root, after the new full data is built and BEFORE the publish gate:
    python3 tools/freeze_score.py --old OLD_full.json --new NEW_full.json          # writes into NEW
    python3 tools/freeze_score.py --old OLD_full.json --new NEW_full.json --check  # exit 1 if a score is missing
Needs playwright (pip install playwright --break-system-packages; playwright install chromium).
"""
import asyncio, json, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def arg(n, d=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d


def movers(old, new):
    """Names in OLD upcoming that are now in NEW listed."""
    up = {u["name"]: u for u in old.get("upcoming", [])}
    return [(r, up[r["name"]]) for r in new.get("listed", []) if r["name"] in up]


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


async def scores(old, rows):
    from playwright.async_api import async_playwright
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.2)
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page()
            await pg.goto(f"http://127.0.0.1:{port}/", wait_until="domcontentloaded")
            await pg.wait_for_function("window.__ipoScore && window.IAS", timeout=30000)
            out = await pg.evaluate("""async ([D, us]) => { await IAS.load();
                const band = s => s>=80?'Strong':s>=65?'Sound':s>=50?'Mixed':s>=35?'Weak':'Fragile';
                return us.map(u => { try { const x = window.__ipoScore(D, u); if (!x || !isFinite(x.score)) return null;
                  const s = Math.round(x.score); return {score: s, band: band(s)}; } catch (e) { return null; } }); }""",
                                    [old, [u for _, u in rows]])
            await b.close()
            return out
    finally:
        srv.send_signal(2); srv.wait(timeout=10)


def main():
    oldp, newp = arg("--old"), arg("--new")
    if not oldp or not newp:
        print(__doc__); sys.exit(2)
    old, new = json.load(open(oldp, encoding="utf-8")), json.load(open(newp, encoding="utf-8"))
    mv = movers(old, new)
    need = [(r, u) for r, u in mv if not r.get("pre") and not u.get("limited")]
    if "--check" in sys.argv:
        if need:
            print("FREEZE: missing pre-listing score for", ", ".join(r["name"] for r, _ in need)); sys.exit(1)
        print(f"FREEZE: ok ({len(mv)} moved to listed this run)"); return
    if not need:
        print(f"FREEZE: nothing to freeze ({len(mv)} moved to listed this run)"); return
    res = asyncio.run(scores(old, need))
    on = (old.get("as_of") or old.get("updated_at", ""))[:10]
    bad = []
    for (r, u), s in zip(need, res):
        if not s:
            bad.append(r["name"]); continue
        r["pre"] = {"score": s["score"], "band": s["band"], "on": on, "m": "14pp"}
        print(f"FREEZE: {r['name']}: {s['score']} · {s['band']} (from data of {on})")
    json.dump(new, open(newp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if bad:
        print("FREEZE: could not score", ", ".join(bad)); sys.exit(1)


if __name__ == "__main__":
    main()
