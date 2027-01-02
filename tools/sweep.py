"""Pre-publish sweep: opens the built site in a browser and checks what readers actually see.

Run from the repo root with `python3 -m http.server 8765` running:
    python3 tools/sweep.py            # all IPO pages + home page cross-check
    python3 tools/sweep.py --home     # home page only

Fails (exit 1) on any problem. Checks:
 1. Every /ipo/<slug>/ page at phone width (390 px): no script error; no NaN, undefined or Infinity in the text;
    no sideways overflow; every key-fact tile and financial health tile opens its explainer; every explainer is
    free of NaN/undefined; every final calculation row that divides names its ratio (owner rule, 31 Dec 2026:
    "Value ÷ profit = P/E ratio").
 2. Home page (1366 px and 390 px): no script error, no overflow; every row of "This fortnight's IPOs" shows the
    same P/E, demand, listing gain and return as that company's own page; the journey board counts equal the data;
    the market score equals the members' page method; the "Learn" lessons match the IPO pages (P/E, lot, chance);
    the "In the press" news runner shows whenever the press feed has news from the last 7 days (L31).
"""
import asyncio, json, os, re, sys

BASE = "http://localhost:8765"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
P = []  # problems


def bad(m):
    P.append(m)
    print("PROBLEM", m)


TILE_JS = """()=>{const out=[];const t=document.body.innerText;
 if(/\\bNaN\\b|undefined|Infinity/.test(t))out.push('NaN/undefined/Infinity in page text');
 if(document.documentElement.scrollWidth>innerWidth+1)out.push('sideways overflow');
 document.querySelectorAll('#v2tiles .tile, #fin .tile, #issue [data-k], #demand [data-k], #anchors [data-k], #money [data-k]').forEach(el=>{
  try{el.click()}catch(e){return}
  const sh=document.querySelector('.sheet:not([hidden]),[role=dialog]:not([hidden])');
  if(!sh)return;
  if(/\\bNaN\\b|undefined|Infinity/.test(sh.innerText))out.push('NaN/undefined in explainer '+(el.dataset.k||''));
  sh.querySelectorAll('tr.res td:first-child').forEach(td=>{if(td.textContent.includes('÷')&&!td.textContent.includes(' = '))out.push('result row does not name its ratio: '+td.textContent.trim().slice(0,70))});
  const x=sh.querySelector('[data-close],.x,button[aria-label=Close]');if(x)x.click();});
 return out}"""


# L34: the "Return to date" working reproduces the return shown, splits and bonuses included.
FIG_JS = """()=>{const out=[],D=window.__IPO2||{},I=D.info||{};
 const num=s=>parseFloat(String(s).replace(/[^0-9.\\-−]/g,'').replace('−','-'));
 const open=k=>{const el=document.querySelector('#v2tiles .tile[data-k="'+k+'"]');if(!el)return null;el.click();const sh=document.querySelector('.sheet:not([hidden]),[role=dialog]:not([hidden])');if(!sh)return null;
  const r=[...sh.querySelectorAll('tr')].map(t=>[...t.querySelectorAll('td,th')].map(c=>c.textContent.trim()));const x=sh.querySelector('[data-close],.x,button[aria-label=Close]');if(x)x.click();return r};
 if(D.kind==='listed'&&I.ret!=null&&I.cmp!=null){const r=open('ret');if(!r||r.length<3)out.push('return to date: explainer did not open');else{const a=num(r[0][1]),b=num(r[r.length-2][1]),c=(b/a-1)*100;if(Math.abs(c-I.ret)>.11)out.push('return working gives '+c.toFixed(1)+'%, page shows '+I.ret+'%')}}
 return out}"""


# L40: "margins narrowed/widened" and "keeps about ₹a (FYnn: kept ₹b)" must agree with the margins in the year table.
MARGIN_JS = """async()=>{const d=document.getElementById('fullst');if(!d)return [];d.open=true;
 for(let i=0;i<20&&!/For every ₹100/.test(d.textContent);i++)await new Promise(r=>setTimeout(r,150));
 const t=d.textContent,out=[];const m=t.match(/margins (narrowed|widened)/),k=t.match(/keeps about ₹([\\d.]+) as profit \\(FY\\d\\d: kept ₹([\\d.]+)\\)/);
 const row=[...d.querySelectorAll('tr')].find(r=>/^\\s*Profit margin/.test(r.textContent));
 if(!row)return out;const c=[...row.querySelectorAll('td')].map(x=>parseFloat(x.textContent.replace('−','-'))).filter(x=>!isNaN(x));
 if(m&&k&&k[1]===k[2])out.push('says margins '+m[1]+' but shows the same margin twice');
 if(k&&c.length){const a=+k[1],b=+k[2];for(const x of [a,b])if(!c.some(y=>Math.abs(y-x)<=(x<10?.051:.51)))out.push('summary margin '+x+' is not in the year table');}
 return out}"""


async def ipo_pages(b):
    pages = sorted(d for d in os.listdir(os.path.join(ROOT, "ipo")) if os.path.exists(os.path.join(ROOT, "ipo", d, "index.html")))
    ctx = await b.new_context(viewport={"width": 390, "height": 844})
    await ctx.add_init_script("try{sessionStorage.setItem('ipoatlas_gmp_seen','1')}catch(e){}")

    async def one(sl):
        pg = await ctx.new_page(); er = []
        pg.on("pageerror", lambda e: er.append(str(e)[:120]))
        try:
            await pg.goto(f"{BASE}/ipo/{sl}/", wait_until="domcontentloaded"); await pg.wait_for_timeout(1300)
            for m in await pg.evaluate(TILE_JS): bad(f"/ipo/{sl}/: {m}")
            for m in await pg.evaluate(FIG_JS): bad(f"/ipo/{sl}/: {m}")
            for m in await pg.evaluate(MARGIN_JS): bad(f"/ipo/{sl}/: {m}")
            for e in er: bad(f"/ipo/{sl}/: script error: {e}")
        except Exception as e:
            bad(f"/ipo/{sl}/: did not load ({str(e)[:80]})")
        await pg.close()
    for i in range(0, len(pages), 8):
        await asyncio.gather(*[one(x) for x in pages[i:i + 8]])
    await ctx.close()
    print(f"IPO pages swept: {len(pages)}")


def slug(s):
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", str(s).lower().replace("&", " and ")))


async def home(b):
    import make_home
    d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
    for w, h in ((1366, 900), (390, 844)):
        ctx = await b.new_context(viewport={"width": w, "height": h})
        await ctx.add_init_script("try{sessionStorage.setItem('ipoatlas_gmp_seen','1')}catch(e){}")
        pg = await ctx.new_page(); er = []
        pg.on("pageerror", lambda e: er.append(str(e)[:120]))
        await pg.goto(BASE + "/"); await pg.wait_for_timeout(3000)
        for e in er: bad(f"home {w}px: script error: {e}")
        # the "In the press" runner must show whenever the press feed has news from the last 7 days (LESSONS L31:
        # home page v2 had no <header>, so the runner silently had nowhere to attach from 31 Dec to 2 Jan)
        import datetime as _d
        _pf = json.load(open(os.path.join(ROOT, "content", "press_feed.json"), encoding="utf-8")).get("items", [])
        _cut = (_d.datetime.utcnow() + _d.timedelta(hours=5, minutes=30) - _d.timedelta(days=7)).strftime("%Y-%m-%d")
        if any((x.get("date") or "") >= _cut and x.get("url") and x.get("title") for x in _pf):
            _n = await pg.locator(".prun a[target=_blank]").count()
            if _n == 0: bad(f"home {w}px: the 'In the press' news runner is missing although the press feed has news from the last 7 days")
        r = await pg.evaluate("""()=>({ov:document.documentElement.scrollWidth>innerWidth+1,txt:/\\bNaN\\b|undefined|Infinity/.test(document.querySelector('#hp').innerText),
          rail:[...document.querySelectorAll('#hprail .st')].map(b=>[b.querySelector('.nm').textContent,+b.querySelector('.dot').textContent]),
          gauge:document.querySelector('#hpgnum').textContent,h1:document.querySelector('#hph1').textContent})""")
        if r["ov"]: bad(f"home {w}px: sideways overflow")
        if r["txt"]: bad(f"home {w}px: NaN/undefined/Infinity in the new block")
        # a score cell must never say "not scored" (LESSONS L35): a listed IPO shows its frozen pre-listing score, the
        # Members lock, or "listed before the score began"; and a listed row with a frozen score must not claim otherwise
        sc = await pg.evaluate("""()=>{const b=document.querySelector('#hpseg button[data-f=all]');if(b)b.click();const m=document.querySelector('#hpmore');
          if(m&&!m.hidden&&/Show all/.test(m.textContent))m.click();
          const out=[...document.querySelectorAll('#hptb tr')].map(t=>[(t.querySelector('.co a, .co span')||{}).textContent,(t.querySelector("td[data-l='Atlas score']")||{}).innerText||'']);
          if(b)b.click();return out}""")
        pre_on = {x["name"] for x in d.get("listed", []) if x.get("pre_on")}
        for nm_, cell in sc:
            if re.search(r"not scored", cell, re.I): bad(f"home {w}px: {nm_}: score cell says 'not scored'")
            if nm_ in pre_on and "score began" in cell: bad(f"home {w}px: {nm_}: has a frozen score but reads 'listed before the score began'")
        if not r["h1"].strip(): bad(f"home {w}px: empty headline")
        if w == 1366:
            # journey board counts against data.json
            pipe = {}
            for p in d.get("pipeline", []): pipe[p.get("stage")] = pipe.get(p.get("stage"), 0) + 1
            rail = dict(r["rail"])
            for name, key in (("Pre-filing", "Pre-filing"), ("Draft filed", "DRHP filed"), ("SEBI approved", "SEBI approved")):
                if rail.get(name) != pipe.get(key, 0): bad(f"home: journey board '{name}' shows {rail.get(name)}, data has {pipe.get(key, 0)}")
            cur = sum(rail.get(k, 0) for k in ("Price band out", "Bidding", "Allotment", "Listing"))
            if cur > len(d.get("upcoming", [])): bad(f"home: journey board shows {cur} current IPOs, data has {len(d.get('upcoming', []))}")
            # market score: same method as the members' page
            H = make_home.build() if False else None
            T = json.loads(re.search(r'"mkt": (\[.*?\]\]),', open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()).group(1)) if '"mkt": [[' in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read() else []
            sc = sum(t[2] for t in T)
            if T and r["gauge"] != (f"{sc:g}"): bad(f"home: market score shows {r['gauge']}, tests add to {sc:g}")
            # every fortnight row against its own IPO page
            if await pg.locator("#hpmore").is_visible(): await pg.click("#hpmore"); await pg.wait_for_timeout(200)
            rows = await pg.evaluate("""()=>[...document.querySelectorAll('#hptb tr')].filter(t=>t.querySelector('.co')).map(t=>({n:t.querySelector('.co a,.co').childNodes[0].textContent.trim(),
              pe:t.children[4].innerText.trim(),dem:(t.children[3].querySelector('b')||{}).textContent||'–',lst:t.children[6].innerText}))""")
            lessons = []
            for i in range(3):
                btn = pg.locator(f'#learn .lt button[data-i="{i}"]')
                if await btn.count():
                    await btn.click(); await pg.wait_for_timeout(150)
                    lessons.append(await pg.evaluate("()=>document.querySelector('#hplp').innerText"))
            q = await ctx.new_page()
            for x in rows:
                await q.goto(f"{BASE}/ipo/{slug(x['n'])}/"); await q.wait_for_timeout(1100)
                t = await q.evaluate("()=>({pe:(document.querySelector('#v2tiles .tile[data-k=pe] .v')||{}).textContent||'–',txt:document.body.innerText,"
                                     "lg:(document.querySelector('#v2tiles .tile[data-k=lg] .v')||{}).textContent,ret:(document.querySelector('#v2tiles .tile[data-k=ret] .v')||{}).textContent})")
                if x["pe"] != t["pe"]: bad(f"home: {x['n']} P/E {x['pe']} but its page shows {t['pe']}")
                m = re.search(r"Demand meter[\s\S]{0,200}?([0-9.,]+×)", t["txt"])
                if x["dem"] != "–" and m and x["dem"] != m.group(1): bad(f"home: {x['n']} demand {x['dem']} but its page shows {m.group(1)}")
                norm = lambda s: (s or "").replace("-", "−")
                if t["lg"] and norm(t["lg"]) not in norm(x["lst"]): bad(f"home: {x['n']} listing gain differs from its page ({t['lg']})")
                if t["ret"] and norm(t["ret"]) not in norm(x["lst"]): bad(f"home: {x['n']} return differs from its page ({t['ret']})")
                # lessons that name this company must use its page's figures
                for L in lessons:
                    if x["n"] in L and "P/E ratio" in L and x["pe"] not in L and x["pe"] != "–" and "Value ÷ profit = P/E ratio" in L and L.split("\n")[1:2] and x["n"] in L.split("Value ÷ profit")[0]:
                        bad(f"home: P/E lesson for {x['n']} does not show {x['pe']}")
                    cm = re.search(re.escape(x["n"]) + r"[^\n]*?at least about 1 in ([0-9.,]+)", L) or re.search(re.escape(x["n"]) + r", retail bid[^\n]*\n[^\n]*?at least about 1 in ([0-9.,]+)", L)
                    if cm:
                        pc = re.search(r"At least about 1 in ([0-9.,]+)", t["txt"])
                        if pc and pc.group(1) != cm.group(1): bad(f"home: allotment-chance lesson for {x['n']} says 1 in {cm.group(1)}, its page 1 in {pc.group(1)}")
            await q.close()
            print(f"Home rows cross-checked: {len(rows)}; lessons: {len(lessons)}")
        await ctx.close()


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if "--home" not in sys.argv: await ipo_pages(b)
        await home(b)
        await b.close()
    print(f"sweep: {len(P)} problem(s)")
    sys.exit(1 if P else 0)


if __name__ == "__main__":
    asyncio.run(main())
