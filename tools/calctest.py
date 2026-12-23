# Independent calculation test for ipoatlas.in calculators and the /app/ tools.
# Run from the repo root with a local server:  (python3 -m http.server 8765 &) ; python3 tools/calctest.py
import asyncio, re, math, json
from playwright.async_api import async_playwright
fails=[]; ok=0
def chk(name, got, want, tol=0.5):
    global ok
    if abs(got-want)>tol: fails.append(f"{name}: got {got} want {want}")
    else: ok+=1
num=lambda s: [float(x.replace(",","")) for x in re.findall(r"-?\d[\d,]*(?:\.\d+)?", s)]
async def main():
    global ok
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(); await ctx.add_init_script("localStorage.setItem('sb-test-auth-token', JSON.stringify({refresh_token:'t',expires_at:9999999999}))"); pg=await ctx.new_page()  # signed-in view: calculators are for members
        await pg.goto("http://localhost:8765/calculators/"); await pg.wait_for_timeout(300)
        async def setv(i,v): await pg.fill('#'+i,str(v)); await pg.dispatch_event('#'+i,'input')
        # application amount: many lot/price pairs incl. exact-boundary cases
        for price,lot in [(539,27),(98,153),(425,35),(20000,10),(250000,1),(142,105),(1,200000)]:
            await setv('app_p',price); await setv('app_l',lot); t=await pg.inner_text('#app_out')
            lv=price*lot; mx=math.floor(200000/lv); sm=mx+1 if mx*lv<=200000 else mx; sm=math.floor(200000/lv)+1; bm=math.floor(1000000/lv)+1
            n=num(t); chk(f"app lot {price}x{lot}", n[0], round(lv))
            if mx>=1: chk(f"app rmax {price}x{lot}", n[1], mx)
            if f"Small NII starts at {sm} lots" not in t: fails.append(f"app sNII {price}x{lot}: {t}")
            else: ok+=1
            if f"big NII at {bm} lots" not in t: fails.append(f"app bNII {price}x{lot}: {t}")
            else: ok+=1
        # odds
        for s,n_ in [(25.2,1),(25.2,3),(0.8,1),(150,4)]:
            await setv('odds_s',s); await setv('odds_n',n_); t=await pg.inner_text('#odds_out')
            if s<=1:
                ok+=1 if "not fully subscribed" in t else 0; continue
            pp=1/s; anyp=1-(1-pp)**n_; v=num(t); chk(f"odds p {s}", v[0], round(pp*100,1),0.051)
            chk(f"odds any {s},{n_}", v[-1], round(anyp*100,1),0.051)
        # gain & tax
        for i,s,q,m,c in [(136,130,110,0,20),(100,150,1000,6,0),(100,400,1000,13,100),(100,150,1000,13,0)]:
            for k,v in zip("isqmc",(i,s,q,m,c)): await setv('gain_'+k,v)
            t=await pg.inner_text('#gain_out'); gross=(s-i)*q; net=gross-c
            tax=max(0,net-125000)*0.125 if m>12 else max(0,net)*0.20
            v=num(t); chk(f"gain gross {i},{s}", v[0], round(gross)); chk(f"gain tax {i},{s},{m}", v[3], round(tax),1)
        # SIP: monthly r, annuity due; lumpsum same monthly compounding
        for m,l,r,y in [(5000,0,12,10),(0,100000,12,10),(10000,50000,10,5)]:
            for k,v in zip("mlry",(m,l,r,y)): await setv('sip_'+k,v)
            t=await pg.inner_text('#sip_out'); rm=r/1200; n=y*12
            fv=m*((1+rm)**n-1)/rm*(1+rm) if rm else m*n; lf=l*(1+rm)**n
            v=num(t); chk(f"sip {m},{l}", v[1], round(fv+lf),1)
        # CAGR
        await setv('cagr_s',100); await setv('cagr_e',200); await setv('cagr_d',730); t=await pg.inner_text('#cagr_out'); chk("cagr", num(t)[-1], round((2**(365/730)-1)*100,1),0.051)
        # rights
        for k,v in zip(['h','b','a','r','p'],[100,500,1,4,400]): await setv('rt_'+k,v)
        t=await pg.inner_text('#rt_out'); chk("rights n", num(t)[0], 25); chk("rights avg", num(t)[-1], round((100*500+25*400)/125,2),0.01)
        # ---- app tools ----
        await pg.goto("http://localhost:8765/app/#/tool/amount"); await pg.wait_for_selector('#lot')
        for price,lot in [(539,27),(98,153),(20000,10),(250000,1)]:
            await pg.fill('#lot',str(lot)); await pg.fill('#pr',str(price)); await pg.dispatch_event('#pr','input'); t=await pg.inner_text('#out')
            lv=price*lot; mx=math.floor(200000/lv); sm=mx+1; smax=math.floor(1000000/lv); bm=smax+1
            if mx>=1:
                if f"1 – {mx}" not in t: fails.append(f"app-tool rmax {price}x{lot}: {t[:200]}")
                else: ok+=1
            elif "Not possible" in t: ok+=1
            else: fails.append(f"app-tool no-retail {price}x{lot}")
            if f"{sm} – {smax}" not in t: fails.append(f"app-tool sNII {price}x{lot}: {t[:300]}")
            else: ok+=1
            if f"{bm}+" not in t: fails.append(f"app-tool bNII {price}x{lot}")
            else: ok+=1
        await pg.goto("http://localhost:8765/app/#/tool/odds"); await pg.wait_for_selector('#rs')
        await pg.fill('#rs','25.2'); await pg.fill('#fam','3'); await pg.dispatch_event('#fam','input'); t=await pg.inner_text('#out')
        v=num(t); chk("app odds p", v[0], round(100/25.2,2),0.006); 
        if f"{(1-(1-1/25.2)**3)*100:.1f}%" not in t: fails.append(f"app odds any: {t}")
        else: ok+=1
        await pg.click('[data-m=exact]'); await pg.fill('#sh','945000'); await pg.fill('#ml','27'); await pg.fill('#ap','800000'); await pg.dispatch_event('#ap','input'); t=await pg.inner_text('#out')
        chk("app odds exact", num(t)[0], round(35000/800000*100,2),0.006)
        await pg.goto("http://localhost:8765/app/#/tool/gain"); await pg.wait_for_selector('#ip')
        for k,v in (('ip',539),('sh',27),('sp',600),('ch',20)): await pg.fill('#'+k,str(v))
        await pg.dispatch_event('#ch','input'); t=await pg.inner_text('#out'); v=num(t)
        chk("app gain profit", v[0], (600-539)*27-20, 0.01); chk("app gain pct", v[1], round(((600-539)*27-20)/(539*27)*100,1),0.051)
        # app detail page table for every current IPO
        D=json.load(open('data.json'))
        for u in D['upcoming']:
            if not u.get('lot'): continue
            sl=re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',u['name'].lower().replace('&',' and ')))
            await pg.goto(f"http://localhost:8765/app/#/ipo/{sl}"); await pg.wait_for_timeout(150)
            t=await pg.inner_text('main'); lv=u['lot']*u['upper']; mx=math.floor(200000/lv)
            want=f"₹{lv:,.0f}".replace(",","X")
            if f"{mx*lv:,.0f}".replace(',','') not in t.replace(',',''): fails.append(f"app page {u['name']} retail max amount {mx*lv}")
            else: ok+=1
        await b.close()
asyncio.run(main())
print("passed",ok,"failed",len(fails)); [print(" -",f) for f in fails]
