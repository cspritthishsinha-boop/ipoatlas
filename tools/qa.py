"""Full-site QA crawl. Serves nothing itself: run `python3 -m http.server 8765` in the repo first.
Opens every HTML page (desktop 1366 px and phone 390 px, signed-out, Supabase stubbed) and reports:
script errors, NaN/undefined/Infinity/[object]/"null" in visible text, empty data tables, horizontal overflow on phones,
links to local files that don't exist, broken images, missing title/description, emoji, and GMP figures.
Usage: python3 tools/qa.py [--quick] [page ...]   Exit code 1 if any problem is found."""
import asyncio, os, re, sys, json
from urllib.parse import urlparse, unquote
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = "http://localhost:8765"
SKIP_DIRS = {".git", "app", "node_modules", "admin"}
SKIP_FILES = re.compile(r"^google[0-9a-f]+\.html$")
def pages():
    out = []
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            if f.endswith(".html") and not SKIP_FILES.match(f):
                rel = os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/")
                out.append("/" + (rel[:-10] if rel.endswith("index.html") else rel))
    return sorted(out)
STUB = """Object.defineProperty(window,'supabase',{configurable:true,get(){return {createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signInWithOtp:async()=>({}),signOut:async()=>({})},from:()=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,in:()=>q,maybeSingle:async()=>({data:null}),single:async()=>({data:null}),insert:async()=>({}),upsert:async()=>({}),then:(r)=>r({data:[],error:null})};return q},rpc:async()=>({data:null}),functions:{invoke:async()=>({data:null})}})}},set(v){}});"""
TXT = r"""()=>{const t=document.body.innerText;const bad=[];
 const re=/(?:\bNaN\b|\bundefined\b|\bInfinity\b|\[object [A-Za-z]+\]|₹\s*null|\bnull\s*(?:%|cr|x)|\b(?:Invalid Date)\b)/g;let m;while((m=re.exec(t))&&bad.length<6)bad.push(t.slice(Math.max(0,m.index-40),m.index+30).replace(/\s+/g,' '));
 const emp=[...document.querySelectorAll('tbody')].filter(b=>b.offsetParent&&!b.children.length&&!b.closest('[hidden]')).map(b=>(b.id||b.parentElement.id||'tbody'));
 const imgs=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.offsetParent&&!/supabase|googletag|razorpay/.test(i.src)).map(i=>i.src);
 const links=[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>h&&h.startsWith('/')&&!h.startsWith('//'));
 const ov=document.documentElement.scrollWidth-innerWidth;
 const gmp=(t.match(/GMP[^\n]{0,25}₹\s?\d|grey market premium (?:of|is|at) ₹?\d/gi)||[]).slice(0,3);
 const emo=(t.match(/\p{Extended_Pictographic}/gu)||[]).filter(c=>!'✓✗✔✘★☆❚☰©®™↗→←↑↓▲▼'.includes(c)).slice(0,5);
 return {txt:t.slice(0,200000),bad,emp,imgs,links:[...new Set(links)],ov,title:document.title,desc:!!document.querySelector('meta[name=description]')||/noindex/.test((document.querySelector('meta[name=robots]')||{}).content||''),gmp,emo}}"""
def _slug(n): return re.sub(r"[^a-z0-9]+", "-", n.lower().replace("&", "and")).strip("-")
def loss_years():
    """slug -> (latest FY profit, previous FY profit) where either is a loss or zero (LESSONS L17)."""
    out = {}
    try: F = json.load(open(os.path.join(ROOT, "financials.json")))
    except Exception: return out
    for n, f in F.items():
        per = str(f.get("p") or "").split(","); P = f.get("P") or []
        fy = [i for i, p in enumerate(per) if "-Mar-" in p and i < len(P)]
        if len(fy) > 1 and P[fy[0]] is not None and P[fy[1]] is not None and (P[fy[0]] <= 0 or P[fy[1]] <= 0): out[_slug(n)] = (P[fy[0]], P[fy[1]])
    return out
LOSS = loss_years()
def pipeline_sales():
    """slug -> (latest revenue from operations or None, latest total income) for pipeline companies (LESSONS L33)."""
    try: F = json.load(open(os.path.join(ROOT, "financials.json"))); D = json.load(open(os.path.join(ROOT, "data.json")))
    except Exception: return {}
    out = {}
    for p in D.get("pipeline", []):
        f = F.get(p["name"]) or {}; o = (f.get("O") or [None])[0]; r = (f.get("R") or [None])[0]
        if o is not None or r is not None: out[_slug(p["name"])] = (o, r)
    return out
SALES = pipeline_sales()
def latest_losses():
    """slug -> newest profit figure, for pipeline companies whose newest period is a loss (LESSONS L39)."""
    try: F = json.load(open(os.path.join(ROOT, "financials.json"))); D = json.load(open(os.path.join(ROOT, "data.json")))
    except Exception: return {}
    return {_slug(p["name"]): F[p["name"]]["P"][0] for p in D.get("pipeline", []) if ((F.get(p["name"]) or {}).get("P") or [None])[0] is not None and F[p["name"]]["P"][0] < 0}
LATEST_LOSS = latest_losses()
def pipeline_notes():
    """slug -> first words of the stored note, which each pipeline page must show (LESSONS L41)."""
    try: D = json.load(open(os.path.join(ROOT, "data.json")))
    except Exception: return {}
    return {_slug(p["name"]): " ".join(re.sub(r"\bINR ?", "₹", p["note"]).split())[:60] for p in D.get("pipeline", []) if p.get("note")}
NOTES = pipeline_notes()
def sales_problem(slug, txt):
    """The 'Latest sales' tile must show revenue from operations; total income must be called total income (L33)."""
    if slug not in SALES: return None
    o, r = SALES[slug]; m = re.search(r"Latest (sales|total income)\s*\??\s*₹([\d,.]+)", txt, re.I)
    if not m: return "no 'Latest sales' or 'Latest total income' tile, though the figure is stored"
    w, v = m.group(1).lower(), float(m.group(2).replace(",", "").rstrip(".")); want = o if o is not None else r
    if w == "sales" and o is None: return f"total income {r} is called sales"
    if abs(v - want) > max(0.51, 0.006 * abs(want)) or (o is not None and r is not None and o != r and abs(v - r) < abs(v - o)): return f"tile says '{w}' {v}; revenue from operations is {o}, total income {r}"
    return None
def local_exists(h):
    p = unquote(urlparse(h).path)
    if p in ("/", ""): return True
    f = os.path.join(ROOT, p.lstrip("/"))
    return os.path.isfile(f) or os.path.isfile(os.path.join(f, "index.html")) or os.path.isfile(f.rstrip("/") + ".html")
async def run(sel):
    probs = []; checked = 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for vw, mob in ((1366, False), (390, True)):
            ctx = await b.new_context(viewport={"width": vw, "height": 900}, is_mobile=mob, has_touch=mob)
            await ctx.add_init_script(STUB)
            await ctx.route(re.compile(r"https://(?!localhost).*"), lambda r: r.abort() if not r.request.url.startswith(("https://cdn.jsdelivr.net", "https://fonts.")) else r.continue_())
            pg = await ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            for u in sel:
                errs.clear()
                try:
                    await pg.goto(B + u, wait_until="load", timeout=20000); await pg.wait_for_timeout(1600)
                    r = await pg.evaluate(TXT)
                except Exception as e:
                    probs.append((u, vw, "load", str(e)[:150])); continue
                checked += 1
                tag = f"{vw}px"
                for e in errs: probs.append((u, tag, "script error", e))
                for x in r["bad"]: probs.append((u, tag, "bad text", x))
                for x in r["emp"]: probs.append((u, tag, "empty table", x))
                for x in r["imgs"]: probs.append((u, tag, "broken image", x))
                for x in r["gmp"]: probs.append((u, tag, "GMP figure", x))
                _sl = u.strip("/").split("/")[-1] if u.startswith("/ipo/") else None
                _sp = sales_problem(_sl, r["txt"]) if u.startswith("/ipo/") else None
                if _sp: probs.append((u, tag, "sales label", _sp))
                if u.startswith("/ipo/") and _sl in NOTES and NOTES[_sl] not in " ".join(r["txt"].split()): probs.append((u, tag, "note missing", "the page does not say what the company does (L41)"))
                if re.search(r"\d+ recent other IPOs", r["txt"]): probs.append((u, tag, "other as sector", "'Other' companies are unrelated, so they have no sector record (L41)"))
                _mn = re.search(r"₹\s*[-−]\s*\d[\d,.]*", r["txt"])
                if _mn: probs.append((u, tag, "minus sign", f"'{_mn.group(0)}': write a loss as −₹N or 'Loss ₹N' (L39)"))
                if _sl in LATEST_LOSS and re.search(r"Latest profit\b|\bProfit −?₹[\d,.]+ cr in the ", r["txt"]): probs.append((u, tag, "loss called profit", f"latest result is a loss of {LATEST_LOSS[_sl]} cr (L39)"))
                if _sl in LOSS and re.search(r"profit (up|down) \d", r["txt"]): probs.append((u, tag, "loss as growth", f"page says 'profit up/down N%' but FY profits are {LOSS[_sl]} (a loss is not a % rise or fall)"))
                if r["emo"] and not u.startswith("/my"): probs.append((u, tag, "emoji", " ".join(r["emo"])))
                if mob and r["ov"] > 2: probs.append((u, tag, "phone overflow", f"{r['ov']}px wider than screen"))
                if not mob:
                    if not r["title"]: probs.append((u, tag, "no title", ""))
                    if not r["desc"] and u not in ("/404.html",): probs.append((u, tag, "no description", ""))
                    for h in r["links"]:
                        if not local_exists(h): probs.append((u, tag, "broken link", h))
            await ctx.close()
        await b.close()
    return probs, checked
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    sel = args or pages()
    if "--quick" in sys.argv: sel = [u for u in sel if not u.startswith("/ipo/")] + [u for u in sel if u.startswith("/ipo/")][:12] + [u for u in sel if u.startswith("/ipo/") and u.strip("/").split("/")[-1] in LOSS][:40] + [u for u in sel if u.startswith("/ipo/") and u.strip("/").split("/")[-1] in SALES]
    sel = list(dict.fromkeys(sel))
    probs, n = asyncio.run(run(sel))
    seen = set()
    for u, vw, kind, msg in probs:
        k = (u, kind, msg)
        if k in seen: continue
        seen.add(k); print(f"{kind:15} {u}  [{vw}]  {msg}")
    print(f"QA: {len(sel)} pages x 2 widths checked ({n} loads), {len(seen)} problems")
    sys.exit(1 if seen else 0)
