import re,sys
src,dst=sys.argv[1],sys.argv[2]
h=open(src).read()
def rep(a,b,cnt=1):
    global h
    assert a in h,a[:70]; h=h.replace(a,b,cnt)
def cut_section(sid):
    global h
    i=h.index(f'<section id="{sid}"'); j=h.index('</div></section>',i)+len('</div></section>')
    h=h[:i]+h[j:]
# meta
h=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="Every Indian mainboard IPO in one place: IPO calendar, price bands, lot sizes, the pipeline from SEBI draft filing to listing, and how every recent listing has performed. Premium data: financials, valuation ratios beside listed peers and subscription detail.">',h,1)
h=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="IPO Atlas: free calendar, pipeline and listing tracker for Indian mainboard IPOs, with premium financial and valuation data. Information only; no ratings or recommendations.">',h,1)
# hero: replace gauge with plan card
i=h.index('<div class="gauge">');j=h.index('<div class="kpis"',i);k=h.rindex('</div>',i,j);k=h.rindex('</div>',i,k)
hero_card='''<div class="plan">
   <div class="small" style="color:#a9cdc1;letter-spacing:.06em;text-transform:uppercase">Two ways to use IPO Atlas</div>
   <div class="pl"><b>Free</b><span>Calendar, lot sizes, pipeline, listed-IPO tracker, sector returns, allotment links</span></div>
   <div class="pl"><b>Premium · ₹99/month</b><span>Financials, P/E and P/B beside listed peers, subscription by category, Excel downloads</span></div>
   <a class="btn" href="#pricing">See plans</a>
  </div>
 '''
h=h[:i]+hero_card+h[k:]
# sign-in button in brand row
rep('<span class="live"><i></i><span id="stamp">Loading data…</span></span></div>','<span style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="live"><i></i><span id="stamp">Loading data…</span></span><button class="signin" id="signin" type="button">Sign in</button></span></div>')
# remove opinion sections
for s in ['picks','outlook','screen','ratios','news','mkt']: cut_section(s)
# sectors free + neutral
rep('<section id="sectors" class="lockwrap">','<section id="sectors">')
rep('<h2>Which industries are working</h2>','<h2>How each sector\'s IPOs have performed</h2>')
rep(" This feeds the first of the nine tests.","")
# nav
i=h.index('<nav class="nav"><div class="wrap">');j=h.index('</div></nav>',i)
h=h[:i]+'<nav class="nav"><div class="wrap">\n <a href="#calendar">Calendar</a><a href="#listed">Listed tracker</a><a href="#sectors">Sectors</a><a href="#premium">Premium data</a><a href="#pricing">Pricing</a><a href="#allot">Allotment</a><a href="#faq">FAQ</a><a href="#about">About</a>\n'+h[j:]
# premium preview + pricing before allotment section
cols=['Company','Revenue (Rs cr)','Net profit (Rs cr)','Profit margin','Return on equity','Debt to equity','P/E','Peer P/E','P/B','Peer P/B','QIB subscription']
prem=f'''<section id="premium"><div class="wrap">
 <h2>Premium data: the numbers behind every IPO</h2>
 <p class="lede">Everything you need to judge an issue yourself, in one table, refreshed through each market day. IPO Atlas shows the data; it does not rate or recommend.</p>
 <div class="feat">
  <div class="card"><b>Financials</b><span>Revenue, net profit, margins, three-year growth, debt and return on equity, from the offer document.</span></div>
  <div class="card"><b>Valuation beside peers</b><span>P/E, P/B and price-to-sales at the upper price band, shown next to the listed peers the company names.</span></div>
  <div class="card"><b>Subscription detail</b><span>Day-by-day subscription for institutions (QIB), HNIs and retail investors.</span></div>
  <div class="card"><b>Issue structure</b><span>Fresh issue versus offer for sale, market value at the price band, and objects of the issue.</span></div>
  <div class="card"><b>Excel downloads</b><span>Every table, plus the full listed-IPO history, as a spreadsheet.</span></div>
  <div class="card"><b>Pipeline alerts</b><span>A note when a company files a draft, gets SEBI approval or announces its price band.</span></div>
 </div>
 <div class="pwrap"><div class="card tbl preview" aria-hidden="true"><div class="scroll"><table><thead><tr>{''.join(f'<th>{c}</th>' for c in cols)}</tr></thead><tbody id="prevbody"></tbody></table></div></div>
  <div class="lock"><h3>Premium data</h3><p>Sign in and subscribe to unlock financials, valuation numbers and subscription detail for every issue.</p><div class="price">₹99<span class="small"> / month</span></div><button class="btn" type="button" data-open="signin">Sign in to subscribe</button></div></div>
</div></section>
<section id="pricing"><div class="wrap">
 <h2>Plans</h2>
 <div class="plans">
  <div class="card pcard"><div class="small">Free</div><div class="price">₹0</div><ul><li>IPO calendar with price band, lot size and minimum investment</li><li>Pipeline from SEBI draft filing to listing</li><li>Listed-IPO tracker: listing gain and return to date</li><li>Sector-wise IPO returns</li><li>A page for every IPO and allotment links</li></ul><a class="btn ghost" href="#calendar">Use free</a></div>
  <div class="card pcard pro"><div class="small">Premium</div><div class="price">₹99<span class="small"> / month</span></div><ul><li>Everything in Free</li><li>Financials for every open and upcoming IPO</li><li>P/E, P/B and price-to-sales beside listed peers</li><li>Subscription by investor category, day by day</li><li>Issue structure and use of funds</li><li>Excel downloads and pipeline alerts</li></ul><button class="btn" type="button" data-open="signin">Sign in to subscribe</button><p class="small" style="margin:8px 0 0">Cancel any time. Data and information only, not investment advice.</p></div>
 </div>
</div></section>
<div class="modal" id="mod" hidden><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><button class="x" type="button" aria-label="Close" data-close>×</button><h3 id="mt">Premium is launching soon</h3><p>Sign-in and subscriptions open shortly. Until then, everything free on IPO Atlas stays open to all, with no sign-in needed.</p><button class="btn" type="button" data-close>OK</button></div></div>
'''
rep('<section id="allot">',prem+'<section id="allot">')
css='''<style>
.plan{background:#11332e;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px}
.plan .pl{display:flex;flex-direction:column;gap:2px}.plan .pl b{color:#fff;font-size:16px}.plan .pl span{color:#cfe3dc;font-size:14px}
.btn{display:inline-block;background:var(--mint);color:#fff;border:0;border-radius:24px;padding:11px 20px;font:600 15px Inter,sans-serif;text-decoration:none;cursor:pointer;text-align:center;min-height:44px}
.btn:hover{filter:brightness(1.07)}.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line)}
.signin{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:20px;padding:7px 16px;font:600 14px Inter,sans-serif;cursor:pointer;min-height:36px}
.feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-bottom:18px}.feat .card{padding:16px;display:flex;flex-direction:column;gap:4px}.feat b{font-size:16px}.feat span{font-size:14px;color:var(--mute)}
.pwrap{position:relative}.preview{filter:blur(6px);pointer-events:none;user-select:none;max-height:420px;overflow:hidden}
.pwrap .lock{top:60px}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;max-width:820px}.pcard{padding:22px;display:flex;flex-direction:column;gap:10px}.pcard.pro{border-color:var(--mint);box-shadow:0 0 0 1px var(--mint)}
.pcard .price{font-family:"Source Serif 4",serif;font-size:34px;font-weight:700}.pcard ul{margin:0;padding-left:18px;line-height:1.8;font-size:14.5px;flex:1}
.modal{position:fixed;inset:0;background:rgba(8,26,23,.55);display:flex;align-items:center;justify-content:center;z-index:50;padding:16px}.modal[hidden]{display:none}
.mbox{background:var(--paper);border-radius:16px;padding:24px;max-width:420px;width:100%;position:relative}.mbox .x{position:absolute;right:10px;top:6px;border:0;background:none;font-size:26px;cursor:pointer;color:var(--mute);min-width:44px;min-height:44px}
</style>
'''
rep('<section id="calendar">',css+'<section id="calendar">')
# text fixes
rep('<div class="plain"><b>How IPO Atlas is updated:</b> data, news and analyst views are refreshed through each market day, and every update is reviewed before it goes live. The time of the last update is shown at the top of the page.</div>','<div class="plain"><b>How IPO Atlas is updated:</b> data is refreshed through each market day from offer documents, exchange data as reported and news. The time of the last update is shown at the top of the page.</div>')
h=re.sub(r'It collects public information \([^)]*\) and applies a transparent scoring method, which is set out on this page\.','It collects public information (offer documents, exchange data as reported and news) and presents it as data. IPO Atlas does not rate, rank or recommend any IPO.',h)
h=h.replace("Scores and assessments describe how an issue compares on the stated tests; they are not advice. ","")
h=re.sub(r'(<summary>What is free and what is premium\?</summary><p[^>]*>)[^<]*','\\1The calendar, pipeline, lot sizes, listed-IPO tracker, sector returns, IPO pages and allotment links are free. Premium (Rs 99 a month, launching soon) adds financials, valuation ratios beside listed peers, subscription by investor category, issue structure, Excel downloads and pipeline alerts. IPO Atlas does not rate or recommend IPOs.',h)
# script: keep helpers up to ratios, then new code
i=h.index('<script>\n{');j=h.index('</script>',i)
js=r'''<script>
{
const $=i=>document.getElementById(i);
const slugify=s=>String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const med=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const r1=v=>Math.round(v*10)/10;const sg1=v=>`${v>0?'+':''}${v}`;
const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const dm=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?`${+m[3]} ${MO[+m[2]-1]}`:esc(s)};
let D,look=183,SS;
const sectorStats=()=>{const asOf=new Date(D.as_of+'T00:00:00'),cut=new Date(asOf-look*864e5);const g={};D.listed.filter(r=>new Date(r.date+'T00:00:00')>=cut).forEach(r=>(g[r.sector]??=[]).push(r));
 return Object.entries(g).map(([s,v])=>({s,n:v.length,m:r1(med(v.map(x=>x.ret))),pos:Math.round(100*v.filter(x=>x.ret>0).length/v.length)})).sort((a,b)=>b.m-a.m)};
const sixStats=()=>{const asOf=new Date(D.as_of+'T00:00:00'),c6=new Date(asOf-183*864e5);const six=D.listed.filter(r=>new Date(r.date+'T00:00:00')>=c6);return{six,br:Math.round(100*six.filter(r=>r.ret>0).length/(six.length||1)),md:r1(med(six.map(r=>r.ret)))}};
const drawSectors=()=>{SS=sectorStats();const lo=Math.min(-20,...SS.map(x=>x.m)),hi=Math.max(40,...SS.map(x=>x.m)),sp=hi-lo,z=-lo/sp*100;
 $('secbars').innerHTML=SS.map(x=>{const a=Math.min(z,(x.m-lo)/sp*100),w=Math.abs(x.m)/sp*100,c=x.m>=0?'var(--mint)':'var(--red)';return `<div class="br"><span>${esc(x.s)} <span class="small">(${x.n})</span></span><div class="trk"><div class="f" style="left:${a}%;width:${w}%;background:${c}"></div><div class="z" style="left:${z}%"></div></div><b>${sg1(x.m)}%</b></div>`}).join('');
 $('sectab').innerHTML=SS.map(x=>`<tr><td>${esc(x.s)}</td><td>${x.n}</td><td class="num">${sg1(x.m)}%</td><td class="num">${x.pos}%</td></tr>`).join('')};
const drawHero=()=>{const {six,br,md}=sixStats();const P=D.pipeline||[];
 $('kpis').innerHTML=[[D.upcoming.length,'Issues on the calendar'],[P.length,'Companies in the pipeline'],[six.length,'Mainboard listings, last 6 months'],[sg1(md)+'%','Median return from issue price'],[br+'%','Trading above issue price'],[D.market.nifty?.toLocaleString('en-IN')||'–',`Nifty 50 · ${D.market.nifty_date||''}`]].map(([b,s])=>`<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
 const bins=[[-1e9,-20,'< −20%'],[-20,0,'−20–0%'],[0,20,'0–20%'],[20,50,'20–50%'],[50,100,'50–100%'],[100,1e9,'> 100%']];
 const cnt=bins.map(([a,b])=>six.filter(r=>r.ret>=a&&r.ret<b).length),mx=Math.max(...cnt,1);
 $('hist').innerHTML=cnt.map((c,i)=>`<div style="height:${100*c/mx}%;background:${i<2?'var(--red)':'var(--mint)'}"><span>${c}</span></div>`).join('');
 $('hlab').innerHTML=bins.map(b=>`<span>${b[2]}</span>`).join('');
 const srt=[...six].sort((a,b)=>b.ret-a.ret);
 const row=r=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px"><span>${esc(r.name)} <span class="small">· ${esc(r.sector)}</span></span><b class="${r.ret>=0?'pos':'neg'} num">${sg1(r.ret)}%</b></div>`;
 $('bw').innerHTML=`<div class="small" style="margin-bottom:2px">Highest return</div>${srt.slice(0,4).map(row).join('')}<div class="small" style="margin:12px 0 2px">Lowest return</div>${srt.slice(-4).reverse().map(row).join('')}`;
 $('lsub').textContent=`${D.listed.length} mainboard IPOs, with each one's listing-day move and return to date. ${br}% trade above their issue price.`};
let sk='date',sd=-1;
const fmt=v=>`<span class="${v>=0?'pos':'neg'}">${sg1(v)}%</span>`;
const drawListed=()=>{const q=$('fq').value.toLowerCase(),fs=$('fsec').value,fr=$('fret').value;
 const rows=D.listed.filter(r=>(!fs||r.sector===fs)&&r.name.toLowerCase().includes(q)&&(fr===''||(fr==='-0'?r.ret<0:(+fr<0?r.ret<=+fr:r.ret>=+fr)))).sort((a,b)=>(a[sk]>b[sk]?1:a[sk]<b[sk]?-1:0)*sd);
 $('lcount').textContent=`${rows.length} of ${D.listed.length} listings shown · tap a heading to sort`;
 $('allbody').innerHTML=rows.map(r=>`<tr><td><b><a href="ipo/${slugify(r.name)}/">${esc(r.name)}</a></b></td><td>${esc(r.sector)}</td><td>${esc(r.date)}</td><td class="num">${(+r.issue).toLocaleString('en-IN')}</td><td class="num">${fmt(r.lg)}</td><td class="num">${(+r.cmp).toLocaleString('en-IN')}</td><td class="num">${fmt(r.ret)}</td></tr>`).join('')};
const drawCalendar=()=>{const U=D.upcoming,P=D.pipeline||[];
 const cnt=k=>P.filter(p=>p.stage===k).length;
 const st=[['Draft filed',cnt('DRHP filed')],['SEBI approved',cnt('SEBI approved')],['Price band out',U.filter(u=>u.status==='Upcoming').length],['Bidding open',U.filter(u=>u.status==='Open').length],['Awaiting listing',U.filter(u=>/awaiting/i.test(u.status)).length]];
 $('stages').innerHTML=st.map(([l,n])=>`<div class="stg"><b>${n}</b><span>${l}</span></div>`).join('');
 const ord={'Open':0,'Upcoming':1,'Closed, awaiting listing':2};
 $('calbody').innerHTML=[...U].sort((a,b)=>(ord[a.status]??3)-(ord[b.status]??3)||String(a.open).localeCompare(String(b.open))).map(u=>`<tr><td><b><a href="ipo/${slugify(u.name)}/">${esc(u.name)}</a></b><br><span class="small">${esc(u.sector)}</span></td><td>${esc(u.status)}</td><td>${dm(u.open)} → ${dm(u.close)}${u.listing?`<br><span class="small">lists ${dm(u.listing)}</span>`:''}</td><td>${esc(u.band)}${u.lot?`<br><span class="small">Lot ${u.lot} shares · min Rs ${Math.round(u.lot*(u.upper||0)).toLocaleString('en-IN')}</span>`:''}${u.size?`<br><span class="small">Rs ${u.size.toLocaleString('en-IN')} cr</span>`:''}</td><td class="num">${u.sub!=null?u.sub+'x':'–'}</td></tr>`).join('');
 const po={'SEBI approved':0,'DRHP filed':1,'Pre-filing':2};
 $('pipebody').innerHTML=[...P].sort((a,b)=>(po[a.stage]??3)-(po[b.stage]??3)||(b.size||0)-(a.size||0)).map(p=>`<tr><td><b><a href="ipo/${slugify(p.name)}/">${esc(p.name)}</a></b><br><span class="small">${esc(p.sector)}</span></td><td>${esc(p.stage)}${p.date?`<br><span class="small">${dm(p.date)}</span>`:''}${p.expected?`<br><span class="small">expected ${esc(p.expected)}</span>`:''}</td><td class="num">${p.size?'Rs '+p.size.toLocaleString('en-IN')+' cr':'–'}</td><td class="small">${esc(p.note)}${p.source?`<br>Reported by ${esc(p.source)}`:''}</td></tr>`).join('');
 $('prevbody').innerHTML=U.map(u=>`<tr><td><b>${esc(u.name)}</b></td>${'<td class="num">•••</td>'.repeat(10)}</tr>`).join('')};
const boot=d=>{D=d;
 $('stamp').textContent=`Data as of ${D.as_of} · updated ${D.updated_at.replace('T',' ').replace('+05:30',' IST')}`;
 [...new Set(D.listed.map(r=>r.sector))].sort().forEach(s=>$('fsec').add(new Option(s,s)));
 drawCalendar();drawSectors();drawHero();drawListed();
 $('logl').innerHTML=[...D.log].reverse().slice(0,8).map(l=>`<li style="margin:4px 0"><b>${esc(l.date)}</b>: ${esc(l.text)}</li>`).join('');
 $('headline').textContent='Every Indian mainboard IPO, from draft filing to listing';
 $('sub').textContent='Free: the IPO calendar with lot sizes, the pipeline from SEBI filing to listing, and how every recent listing has performed. Premium adds the financials and valuation numbers behind each issue.'};
$('look').addEventListener('change',e=>{look=+e.target.value;drawSectors()});
['fsec','fret'].forEach(i=>$(i).addEventListener('change',drawListed));$('fq').addEventListener('input',drawListed);
document.querySelectorAll('#alltab th').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.k;sd=k===sk?-sd:(k==='name'||k==='sector'?1:-1);sk=k;drawListed()}));
const mod=$('mod');const openM=()=>{mod.hidden=false;mod.querySelector('.btn').focus()};const closeM=()=>{mod.hidden=true};
$('signin').addEventListener('click',openM);document.querySelectorAll('[data-open="signin"]').forEach(b=>b.addEventListener('click',openM));
mod.addEventListener('click',e=>{if(e.target===mod||e.target.closest('[data-close]'))closeM()});addEventListener('keydown',e=>{if(e.key==='Escape')closeM()});
addEventListener('claude:export',e=>{e.detail.setRows('#alltab',D.listed.map(r=>({Company:r.name,Sector:r.sector,Listed:r.date,'Issue Rs':r.issue,'Listing gain %':r.lg,'CMP Rs':r.cmp,'Return %':r.ret})))});
fetch('data.json',{cache:'no-store'}).then(r=>r.json()).then(boot).catch(err=>{$('stamp').textContent='Could not load data: '+err.message});
}
'''
# keep the trailing search IIFE
k=h.index('(function(){const q=document.getElementById(\'cq\')',i)
h=h[:i]+js+'\n'+h[k:]
open(dst,'w').write(h)
print('built',len(h))
