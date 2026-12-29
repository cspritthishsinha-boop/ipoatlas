"""Contrast check: lists text below WCAG AA (4.5:1, or 3:1 for large text) on the main pages. Needs the site served on localhost:8765 and playwright."""
import asyncio,sys,json
from playwright.async_api import async_playwright
PAGES=sys.argv[1:] or ["/","/about/","/join/","/reports/","/premium.html","/calculators/","/subscription/","/guides/","/learn/","/ipo-news/","/ipo/anjali-labtech/","/ipo/transline-technologies/","/compare/","/reviews/","/brokers/","/registrars/","/anchor-investors/","/upcoming-ipo/","/ipo-allotment-status/","/ipo-listing-performance/","/buyback/","/services/","/user-reviews/","/my/","/podcast/","/lead-managers/","/disclaimer/","/terms/","/privacy/","/refund/","/contact/","/ipos-this-week/","/rights-issue/","/ncd/","/ofs/","/404.html"]
JS=r"""()=>{
const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(',').map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
const bgOf=el=>{let layers=[];for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'&&/gradient/.test(cs.backgroundImage)){const m=cs.backgroundImage.match(/rgba?\([^)]+\)/g);if(m){layers.push(parse(m[0]));return {c:layers,grad:true}}}const b=parse(cs.backgroundColor);if(b&&b.a>0){layers.push(b);if(b.a>=1)break}}
 let c={r:255,g:255,b:255};for(let i=layers.length-1;i>=0;i--){const l=layers[i];c={r:l.r*l.a+c.r*(1-l.a),g:l.g*l.a+c.g*(1-l.a),b:l.b*l.a+c.b*(1-l.a)}}return {c,grad:false}};
const out=[];const seen=new Set();
const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
while(n=w.nextNode()){const t=n.textContent.trim();if(t.length<3)continue;const el=n.parentElement;if(!el||seen.has(el))continue;seen.add(el);
 const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)continue;
 if(el.closest('[hidden],.gsr,.ttrack,[aria-hidden=true],svg,.modal:not(.show)'))continue;
 let fg=parse(cs.color);if(!fg)continue;const bg=bgOf(el);let b=Array.isArray(bg.c)?bg.c[0]:bg.c;
 const fgc={r:fg.r*fg.a+b.r*(1-fg.a),g:fg.g*fg.a+b.g*(1-fg.a),b:fg.b*fg.a+b.b*(1-fg.a)};
 const L1=lum(fgc),L2=lum(b),ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
 const big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.6&&+cs.fontWeight>=700);
 if(ratio<(big?3:4.5))out.push([ratio.toFixed(2),t.slice(0,50),cs.color,`rgb(${b.r|0},${b.g|0},${b.b|0})`,el.className||el.tagName])}
return out}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":1366,"height":900})
        tot=0
        for u in PAGES:
            try:
                await pg.goto("http://localhost:8765"+u); await pg.wait_for_timeout(1800)
                await pg.evaluate("()=>{document.querySelectorAll('.gmpm,#gmpm,[class*=modal],[id*=modal]').forEach(x=>{if(getComputedStyle(x).position==='fixed')x.remove()})}")
                r=await pg.evaluate(JS)
            except Exception as e: print(u,"ERR",e); continue
            r=[x for x in r if float(x[0])<4.5]
            if r:
                print(f"== {u} ({len(r)})"); tot+=len(r)
                for x in r[:12]: print("  ",x)
        print("TOTAL",tot); await b.close()
asyncio.run(main())
