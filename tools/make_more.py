import re
"""Builds /calculators/, /reports/, /reviews/, /brokers/, /registrars/, /anchor-investors/, /podcast/."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from chrome import page, themed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def write(rel, html):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w").write(themed(re.sub(r"(?<![A-Za-z])Rs\.? ?(?=\d)", "₹", html)))


INP = 'style="width:100%;padding:9px;border:1px solid #d9e4e0;border-radius:8px;font:inherit"'
EXTRA = """<style>.cgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}.calc{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px}
.calc h3{margin:0 0 4px;font:700 19px "Source Serif 4",serif}.calc .f{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.calc label{font-size:13px;color:var(--mute)}
.calc .out{background:var(--mintS);border-radius:10px;padding:12px 14px;font-size:15px;line-height:1.6}.calc .out b{font-size:17px}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.chips a{background:#fff;border:1px solid var(--line);border-radius:20px;padding:6px 12px;text-decoration:none;color:var(--ink);font-size:14px}.chips a:hover{border-color:var(--mint)}
.bars .r{display:grid;grid-template-columns:110px 1fr 70px;gap:10px;align-items:center;margin:6px 0;font-size:14px}.bars .t{background:#eef1f0;border-radius:6px;height:14px;position:relative}.bars .t i{position:absolute;top:0;height:14px;border-radius:6px}
.rv{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.rv .card{margin:0}.btn{display:inline-block;background:var(--mint);color:#fff;text-decoration:none;padding:8px 14px;border-radius:20px;font-weight:600;font-size:14px}.btn.o{background:#fff;color:#1f7a63;border:1px solid var(--mint)}</style>"""

FMT = r"""<script>const INR=v=>'₹'+Math.round(v).toLocaleString('en-IN'),INR2=v=>'₹'+(+v).toLocaleString('en-IN',{maximumFractionDigits:2}),$=i=>document.getElementById(i),V=i=>+$(i).value||0;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SL=s=>String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function bind(ids,fn){ids.forEach(i=>$(i).addEventListener('input',fn));fn()}</script>"""


def calc(cid, title, sub, fields, js):
    f = "".join(f'<label>{lab}<br><input id="{cid}_{k}" type="number" step="any" value="{v}" {INP}></label>' for k, lab, v in fields)
    ids = ",".join(f"'{cid}_{k}'" for k, _, _ in fields)
    return f"""<div class="calc" id="{cid}"><h3>{title}</h3><div class="small">{sub}</div><div class="f">{f}</div><div class="out" id="{cid}_out"></div></div>
<script>bind([{ids}],()=>{{const g=k=>V('{cid}_'+k);{js}}});</script>"""


# ---------------- Calculators ----------------
C = [
 calc("app", "IPO application amount", "How much each lot costs, and the most a retail investor can apply for (₹2 lakh).",
  [("p", "Upper price band (₹)", 425), ("l", "Shares per lot", 35)],
  """const p=g('p'),l=g('l');if(!p||!l)return;const lot=p*l,max=Math.floor(200000/lot),sm=Math.ceil(200000.01/lot),bm=Math.ceil(1000000.01/lot);
$('app_out').innerHTML=`One lot costs <b>${INR(lot)}</b>. ${max>=1?`Retail maximum: <b>${max} lots</b> (${INR(max*lot)}).`:`One lot is above ₹2 lakh, so there is <b>no retail slot</b>.`}<br>Small NII starts at ${sm} lots (${INR(sm*lot)}); big NII at ${bm} lots (${INR(bm*lot)}).`"""),
 calc("odds", "Chance of retail allotment", "When retail is oversubscribed, a lottery gives one lot each to as many applicants as the shares allow.",
  [("s", "Retail subscription (times)", 8), ("n", "Applications from your family (separate PANs)", 1)],
  """const s=g('s'),n=Math.max(1,Math.round(g('n')));if(!s)return;const p=Math.min(1,1/s),any=1-Math.pow(1-p,n);
$('odds_out').innerHTML=s<=1?`Retail is not fully subscribed: every valid application should get <b>at least one lot</b>.`:`Each application has roughly a <b>${(p*100).toFixed(1)}%</b> chance (1 in ${s.toFixed(1)}).<br>With ${n} application${n>1?'s':''}, the chance at least one is allotted: <b>${(any*100).toFixed(1)}%</b>.<br><span class="small">Applying for more lots on one PAN doesn't raise your odds. This is an estimate: the real ratio uses applications, not shares, and is set by the registrar.</span>`"""),
 calc("gain", "Listing gain after tax", "Profit on selling allotted shares, after short-term (20%) or long-term (12.5% above ₹1.25 lakh) capital gains tax.",
  [("i", "Issue price (₹)", 425), ("s", "Selling price (₹)", 480), ("q", "Shares", 35), ("m", "Months held", 1), ("c", "Brokerage and charges (₹)", 50)],
  """const i=g('i'),s=g('s'),q=g('q'),m=g('m'),c=g('c');const gross=(s-i)*q,net=gross-c;let tax=0,kind;
if(m>12){kind='long-term';tax=Math.max(0,net-125000)*0.125}else{kind='short-term';tax=Math.max(0,net)*0.20}
$('gain_out').innerHTML=`Gross gain <b>${INR(gross)}</b> (${i?((s/i-1)*100).toFixed(1):0}%). After charges ${INR(net)}.<br>Estimated ${kind} tax: <b>${INR(tax)}</b>. You keep <b>${INR(net-tax)}</b>.<br><span class="small">Before 4% cess and any surcharge. The ₹1.25 lakh exemption is per year across all your equity gains. Losses can be set off against gains. Rates as per Budget 2026.</span>`"""),
 calc("bb", "Buyback: what you could make", "In a tender offer, only part of what you tender may be accepted. This shows the return at your expected acceptance ratio.",
  [("bp", "Buyback price (₹)", 250), ("mp", "Market price you buy at (₹)", 200), ("q", "Shares you hold", 100), ("ar", "Expected acceptance ratio (%)", 30), ("ex", "Price after buyback, for the rest (₹)", 190)],
  """const bp=g('bp'),mp=g('mp'),q=g('q'),ar=Math.min(100,g('ar'))/100,ex=g('ex');const acc=Math.floor(q*ar),rest=q-acc,pl=acc*(bp-mp)+rest*(ex-mp);
$('bb_out').innerHTML=`About <b>${acc}</b> shares accepted at ${INR2(bp)} (gain ${INR(acc*(bp-mp))}); ${rest} come back to you.<br>If the rest are worth ${INR2(ex)}, overall result: <b class="${pl>=0?'pos':'neg'}">${pl>=0?'+':''}${INR(pl)}</b> (${mp&&q?((pl/(mp*q))*100).toFixed(1):0}% on ${INR(mp*q)}).<br><span class="small">Retail holders (up to ₹2 lakh of shares on record date) usually see a higher acceptance ratio. Since Budget 2026, buyback proceeds are taxed as capital gains.</span>`"""),
 calc("rt", "Rights issue", "Rights shares you can buy, the cost, and your new average price.",
  [("h", "Shares you hold", 100), ("b", "Your average price (₹)", 400), ("a", "Rights shares", 3), ("r", "for every … held", 2), ("p", "Rights price (₹)", 311.4)],
  """const h=g('h'),b=g('b'),a=g('a'),r=g('r'),p=g('p');if(!r)return;const n=Math.floor(h*a/r),avg=(h*b+n*p)/(h+n||1);
$('rt_out').innerHTML=`You can apply for <b>${n.toLocaleString('en-IN')}</b> rights shares costing <b>${INR(n*p)}</b>.<br>New holding ${(h+n).toLocaleString('en-IN')} shares at an average of <b>${INR2(avg)}</b>.`"""),
 calc("ncd", "NCD interest and yield", "Interest you'd receive and what's left after tax at your slab rate.",
  [("a", "Amount invested (₹)", 100000), ("c", "Coupon (% a year)", 10), ("y", "Tenure (years)", 5), ("t", "Your tax slab (%)", 30)],
  """const a=g('a'),c=g('c')/100,y=g('y'),t=g('t')/100;const yr=a*c,tot=yr*y,cum=a*Math.pow(1+c,y)-a;
$('ncd_out').innerHTML=`Annual payout: <b>${INR(yr)}</b> a year, ${INR(tot)} over ${y} years (${INR(tot*(1-t))} after tax).<br>Cumulative option (interest reinvested at the same rate): <b>${INR(a+cum)}</b> at maturity.<br><span class="small">NCDs carry credit risk and no deposit insurance. Check the rating.</span>`"""),
 calc("avg", "Stock average price", "Your average after buying more of a share you already hold, such as a listed IPO.",
  [("q1", "Shares held", 35), ("p1", "Average price (₹)", 425), ("q2", "Shares bought now", 35), ("p2", "Price now (₹)", 380)],
  """const q1=g('q1'),p1=g('p1'),q2=g('q2'),p2=g('p2');const q=q1+q2;if(!q)return;const avg=(q1*p1+q2*p2)/q;
$('avg_out').innerHTML=`New average <b>${INR2(avg)}</b> on ${q} shares (total cost ${INR(q1*p1+q2*p2)}).<br>Price needed to break even: ${INR2(avg)} (${p2?((avg/p2-1)*100).toFixed(1):0}% from today's price).`"""),
 calc("cagr", "Return since listing (CAGR)", "Turns a gain over any period into a yearly rate, so you can compare it with an FD or index.",
  [("s", "Buy price (₹)", 425), ("e", "Price now (₹)", 600), ("d", "Days held", 400)],
  """const s=g('s'),e=g('e'),d=g('d');if(!s||!d)return;const tot=e/s-1,c=Math.pow(e/s,365/d)-1;
$('cagr_out').innerHTML=`Total return <b>${(tot*100).toFixed(1)}%</b> over ${d} days.<br>${d<365?'Annualised':'CAGR'}: <b>${(c*100).toFixed(1)}% a year</b>.${d<180?'<br><span class="small">Annualising a short period exaggerates it; use with care.</span>':''}`"""),
 calc("sip", "SIP and lumpsum growth", "What a monthly investment or a one-time amount grows to at an assumed return.",
  [("m", "Monthly SIP (₹)", 10000), ("l", "One-time amount (₹)", 0), ("r", "Assumed return (% a year)", 12), ("y", "Years", 10)],
  """const m=g('m'),l=g('l'),r=g('r')/100/12,n=g('y')*12;const fv=r?m*((Math.pow(1+r,n)-1)/r)*(1+r):m*n,lf=l*Math.pow(1+r,n);const inv=m*n+l;
$('sip_out').innerHTML=`You invest <b>${INR(inv)}</b>; it could grow to <b>${INR(fv+lf)}</b> at ${g('r')}% a year, compounded monthly (gain ${INR(fv+lf-inv)}).<br><span class="small">Returns are assumptions, not promises. Markets go down as well as up.</span>`"""),
]
jump = "".join(f'<a href="#{c}">{t}</a>' for c, t in [("app","Application amount"),("odds","Allotment chance"),("gain","Listing gain & tax"),("bb","Buyback"),("rt","Rights issue"),("ncd","NCD"),("avg","Stock average"),("cagr","CAGR"),("sip","SIP & lumpsum")])
body = f"""<div class="chips">{jump}</div>{FMT}<div class="cgrid" style="margin-top:14px">{''.join(C)}</div>
<p class="small" style="margin-top:16px">Calculators give estimates for learning and planning. Tax figures exclude cess and surcharge. Check your own situation with a tax professional.</p>"""
write("calculators/index.html", page("calculators/", "IPO calculators: allotment chance, listing gain tax, buyback, rights, NCD | IPO Atlas",
 "Free IPO calculators: application amount, retail allotment odds, listing gain after tax, buyback acceptance return, rights issue, NCD yield, stock average, CAGR and SIP.",
 "Calculators built for IPO investors", "Nine calculators for the questions IPO investors actually ask: how much to apply, the odds of allotment, what you keep after tax.", body, "Tools · Calculators", EXTRA))

# ---------------- Reports ----------------
body = FMT + """<div class="card rhead" id="report-card"><div><span class="rk-k">THE HEADLINE</span><h2 id="rhh" style="margin:6px 0 8px">How recent IPOs really did</h2><p id="rhp" style="margin:0 0 12px">Loading…</p><div class="rsh"><a class="shb wa" id="rwa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><a class="shb" href="/og/report-card.png" download="IPO-Atlas-Report-Card.png">Download the chart</a></div></div><img src="/og/report-card.png" alt="IPO Report Card chart" loading="lazy"></div>
<div class="stats" id="rk"></div>
<div class="card rbites" id="rbites" style="margin-top:14px"><h2 style="margin:0 0 4px;font-size:20px">In the news this week</h2><p class="small" id="rbsub" style="margin:0 0 8px">Headlines from the last 7 days, newest first. Refreshed every day.</p><ul id="rblist" style="list-style:none;padding:0;margin:0"><li class="small">Loading…</li></ul></div>
<h2>Month by month</h2><p class="small">Mainboard listings in each month, with the average listing-day gain and the share still trading above issue price today.</p>
<div class="card scroll"><table><thead><tr><th>Month</th><th>Listings</th><th>Avg listing gain</th><th>Avg return to date</th><th>Above issue today</th><th>Best</th><th>Weakest</th></tr></thead><tbody id="rm"></tbody></table></div>
<h2>By sector</h2><p class="small">Average return from issue price, by sector. Bar to the right of the centre line is a gain. Sectors with fewer than 5 listings are greyed, listed last and marked <em class="fewtag">small sample</em>: with so few companies, one stock can swing the average.</p><style>.fewtag{font-style:normal;font:600 11px 'IBM Plex Sans',sans-serif;color:#7A4C0C;background:#FEF3E2;border:1px solid #F2D3A0;border-radius:20px;padding:1px 7px;white-space:nowrap}</style><div class="card bars" id="rs"></div>
<h2>How listings were spread</h2><p class="small">Number of IPOs in each band of return from issue price.</p><div class="card bars" id="rd"></div>
<h2>Top and bottom five</h2><div class="cgrid"><div class="card"><b>Best return to date</b><div id="rt5"></div></div><div class="card"><b>Weakest return to date</b><div id="rb5"></div></div></div>
<div class="lock"><b>Want the reasons behind the numbers?</b> Members see each IPO's scores, valuation against peers and what analysts said before listing. <a href="/join/">Join free →</a></div>
<script>
(function(){function draw(){const b=document.getElementById('rbites'),l=document.getElementById('rblist');if(!b||!l)return;let a=[];try{a=JSON.parse(b.getAttribute('data-press')||'[]')}catch(e){}
 const E2=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));const dm=d=>{const x=new Date(d+'T00:00:00');return isNaN(x)?'':x.toLocaleDateString('en-IN',{day:'numeric',month:'short'})};
 l.innerHTML=a.length?a.map(x=>`<li style="padding:9px 0;border-bottom:1px solid #DDEDEF"><a href="${E2(x.u)}" target="_blank" rel="noopener" style="font-weight:600">${E2(x.t)}</a><span class="small" style="display:block;color:#5E777D">${E2(x.o)}${x.d?' · '+dm(x.d):''}</span></li>`).join(''):'<li class="small">No new IPO headlines in the last 7 days. Older reporting is on the <a href="/learn/">Learn</a> page under Learnings.</li>'}
 document.addEventListener('pressready',draw);setTimeout(draw,4000)})();
document.addEventListener('ipodata',()=>{const D=window.__D,L=D.listed.filter(r=>r.issue&&r.cmp!=null);const av=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;const sg=v=>v==null?'–':(v>0?'+':'')+v.toFixed(1)+'%';const cl=v=>v>=0?'pos':'neg';
 const up=L.filter(r=>r.ret>0).length,med=[...L.map(r=>r.ret)].sort((a,b)=>a-b)[Math.floor(L.length/2)];
 $('rk').innerHTML=`<div><b>${L.length}</b><span>mainboard listings tracked</span></div><div><b class="${cl(av(L.map(r=>r.lg)))}">${sg(av(L.map(r=>r.lg)))}</b><span>average listing-day gain</span></div><div><b class="${cl(med)}">${sg(med)}</b><span>median return to date</span></div><div><b>${Math.round(up/L.length*100)}%</b><span>trading above issue price</span></div>`;
 {const bl=L.filter(r=>r.ret<0),dp=bl.filter(r=>r.ret<-25),pc=Math.round(100*bl.length/(L.length||1));$('rhh').textContent=bl.length+' of '+L.length+' recent IPOs trade below their issue price';$('rhp').innerHTML='That is <b>'+pc+'%</b>. '+dp.length+' of them are down more than 25%. A strong listing day is not the same as a good investment. <span class="small">'+(function(){const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const ds=L.map(r=>(r.cmp_at||'').slice(0,10)).filter(Boolean).sort();if(!ds.length)return 'Prices as last updated, not live.';const lo=ds[0],hi=ds[ds.length-1],f=s=>(+s.slice(8,10))+' '+MN[+s.slice(5,7)-1];return 'Prices as last stored, dated '+(lo===hi?f(hi):f(lo)+' to '+f(hi))+' (not live).'})()+'</span>';$('rwa').href='https://wa.me/?text='+encodeURIComponent('IPO Report Card: '+bl.length+' of '+L.length+' recent IPOs trade below issue price. https://ipoatlas.in/reports/?utm_source=whatsapp')}
 const M={};L.forEach(r=>{(M[r.date.slice(0,7)]??=[]).push(r)});
 $('rm').innerHTML=Object.keys(M).sort().reverse().map(k=>{const a=M[k],b=[...a].sort((x,y)=>y.ret-x.ret);const lab=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+k.slice(5,7)-1]+' '+k.slice(0,4);
  return `<tr><td><b>${lab}</b></td><td>${a.length}</td><td class="${cl(av(a.map(r=>r.lg)))}">${sg(av(a.map(r=>r.lg)))}</td><td class="${cl(av(a.map(r=>r.ret)))}">${sg(av(a.map(r=>r.ret)))}</td><td>${a.filter(r=>r.ret>0).length} of ${a.length}</td><td>${E(b[0].name)} <span class="pos">${sg(b[0].ret)}</span></td><td>${E(b.at(-1).name)} <span class="${cl(b.at(-1).ret)}">${sg(b.at(-1).ret)}</span></td></tr>`}).join('');
 const S={};L.forEach(r=>{(S[r.sector]??=[]).push(r.ret)});const sr=Object.entries(S).map(([s,a])=>[s,av(a),a.length]).sort((a,b)=>b[1]-a[1]);const mx=Math.max(...sr.map(x=>Math.abs(x[1])),1);
 const srO=[...sr.filter(x=>x[2]>=5),...sr.filter(x=>x[2]<5)];
 $('rs').innerHTML=srO.map(([s,v,n])=>{const w=Math.abs(v)/mx*50,few=n<5;return `<div class="r"><span>${E(s)} <span class="small">(${n} IPO${n===1?'':'s'})</span>${few?' <em class="fewtag" title="Fewer than 5 listings: one company can swing the figure">small sample</em>':''}</span><div class="t"><i style="left:${v>=0?50:50-w}%;width:${w}%;background:${few?'#B9C9CC':v>=0?'#1A7353':'#B23A28'}"></i><i style="left:50%;width:1px;background:#9aa;height:14px"></i></div><span class="${cl(v)}">${sg(v)}</span></div>`}).join('');
 const B=[['Below −25%',-1e9,-25],['−25% to 0',-25,0],['0 to +25%',0,25],['+25% to +50%',25,50],['+50% to +100%',50,100],['Above +100%',100,1e9]];const cnt=B.map(([l,a,b])=>[l,L.filter(r=>r.ret>=a&&r.ret<b).length,a<0]);const cm=Math.max(...cnt.map(x=>x[1]),1);
 $('rd').innerHTML=cnt.map(([l,n,neg])=>`<div class="r"><span>${l}</span><div class="t"><i style="left:0;width:${n/cm*100}%;background:${neg?'#d4553f':'linear-gradient(90deg,#3FA586,#d9a441)'}"></i></div><span>${n}</span></div>`).join('');
 const so=[...L].sort((a,b)=>b.ret-a.ret),li=r=>`<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef1f0"><a href="/ipo/${SL(r.name)}/">${E(r.name)}</a><span class="${cl(r.ret)}"><b>${sg(r.ret)}</b></span></div>`;
 $('rt5').innerHTML=so.slice(0,5).map(li).join('');$('rb5').innerHTML=so.slice(-5).reverse().map(li).join('');
});
</script><style>.pos{color:#1f9d6b}.neg{color:#d4553f}.rhead{display:grid;grid-template-columns:1.1fr 1fr;gap:20px;align-items:center;margin-bottom:16px}.rhead img{width:100%;border-radius:12px}.rk-k{font:700 11px Inter,sans-serif;letter-spacing:.08em;color:#1f7a63}.rhead h2{font:700 24px 'Source Serif 4',Georgia,serif}.rhead h2:after{display:none}.rsh{display:flex;gap:8px;flex-wrap:wrap}.shb{display:inline-block;border-radius:18px;padding:8px 14px;font:600 13.5px Inter,sans-serif;text-decoration:none;border:1px solid #d9e4e0;color:#0d2b27}.shb.wa{background:#1f9d55;color:#fff;border-color:#1f9d55}@media(max-width:760px){.rhead{grid-template-columns:1fr}}</style>"""
write("reports/index.html", page("reports/", "Indian IPO market report: listing gains, returns by month and sector | IPO Atlas",
 "A live report on Indian mainboard IPOs: listings by month, average listing gain, return to date, sector performance and the best and weakest listings.",
 "IPO market report", "How recent Indian mainboard IPOs have actually done: by month, by sector, and from best to worst. Rebuilt every time prices update.", body, "Reports", EXTRA))

# ---------------- Reviews ----------------
body = FMT + """<div class="card"><b>How IPO Atlas reviews an IPO</b><p class="small" style="margin:6px 0 0">Every open and upcoming mainboard issue gets the same Atlas score out of 100, from 14 power points in 4 groups, so issues can be compared side by side: business strength (return on equity, return on capital, sales growth, cash from profit), safety (debt, profit margin, customer spread), price (P/E against peers, P/E against growth, price to book) and demand and backing (institutions' demand, anchor quality, promoter stake, new money). We also collect what brokerages and analysts have published and weigh them by track record. Reviews describe how an issue compares; they are not advice to apply.</p></div>
<h2>Current and upcoming issues</h2><div class="rv" id="rvl"></div>
<div class="lock"><b>Expert Panel reviews are coming.</b> Video and written reviews by a SEBI-registered research analyst, for paying members. <a href="/#pricing">Join the waitlist →</a></div>
<script>
document.addEventListener('ipodata',()=>{const D=window.__D,t=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10),f=s=>s?new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}):'TBA';
 const st=u=>!u.open?'Announced':t<u.open?'Upcoming':(!u.close||t<=u.close)?'Open':(u.listing&&t>=u.listing)?'Listed':'Closed';
 const L=D.upcoming.map(u=>({...u,s:st(u)})).filter(u=>u.s!=='Listed').sort((a,b)=>({Open:0,Upcoming:1,Closed:2,Announced:3}[a.s]-{Open:0,Upcoming:1,Closed:2,Announced:3}[b.s]));
 $('rvl').innerHTML=L.map(u=>`<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><div><b style="font-size:17px">${E(u.name)}</b><div class="small">${E(u.sector)}${u.ind?' · '+E(u.ind):''}</div></div><span class="spill ${u.s==='Open'?'open':u.s==='Upcoming'?'up':'closed'}">${u.s==='Open'?'<i></i>':''}${u.s}</span></div>
 <div class="small" style="margin:10px 0;line-height:1.8">Bidding ${f(u.open)} – ${f(u.close)} · Price ${E(u.band||'TBA')}<br>Issue size ${u.size?'₹'+(+u.size).toLocaleString('en-IN')+' cr':'TBA'} · Subscribed ${u.sub!=null?(+u.sub).toFixed(2)+'×':'—'}</div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="/premium.html">Score &amp; full review </a><a class="btn o" href="/ipo/${SL(u.name)}/">Key facts</a></div></div>`).join('');
});
</script>"""
write("reviews/index.html", page("reviews/", "IPO reviews: current and upcoming Indian IPOs scored on 14 power points | IPO Atlas",
 "IPO reviews for every open and upcoming Indian mainboard issue, scored on the same 14 power points, with valuation against peers and analyst views.",
 "IPO reviews", "Every open and upcoming mainboard IPO, judged the same way on 14 power points, so you can compare them side by side.", body, "IPO · Reviews", EXTRA))

# ---------------- Brokers ----------------
BR = [("Zerodha", "https://zerodha.com/ipo/"), ("Groww", "https://groww.in/ipo"), ("Angel One", "https://www.angelone.in/ipo"),
      ("Kotak Neo", "https://www.kotakneo.com/ipo/"), ("HDFC Sky", "https://hdfcsky.com/ipo"), ("5paisa", "https://www.5paisa.com/ipo"),
      ("Bajaj Broking", "https://www.bajajbroking.in/ipo")]
rows = "".join(f'<tr><td><b>{n}</b></td><td>UPI mandate</td><td><a href="{u}" target="_blank" rel="noopener nofollow">IPO page ↗</a></td></tr>' for n, u in BR)
body = f"""<div class="card"><p style="margin:0">You can apply for any IPO either through a <b>broker's app</b> (which uses a UPI mandate) or through your <b>bank's net banking</b> (ASBA). Either way, the money is only <b>blocked</b> in your account and is taken only if you get shares. Which you use makes <b>no difference to your chance of allotment</b>.</p></div>
<h2>Broker or bank?</h2><div class="cgrid"><div class="calc"><h3>Broker app (UPI)</h3><ul class="small" style="line-height:1.8;padding-left:18px"><li>Quickest: apply in a minute, approve the mandate in your UPI app.</li><li>UPI bids are capped at ₹5 lakh per application.</li><li>You must <b>approve the mandate by 5 pm on the closing day</b>, or the bid lapses.</li><li>The UPI ID must belong to the same PAN as the demat account.</li></ul></div>
<div class="calc"><h3>Bank net banking (ASBA)</h3><ul class="small" style="line-height:1.8;padding-left:18px"><li>No mandate to approve; the bank blocks the funds directly.</li><li>No ₹5 lakh UPI cap: suits HNI (NII) bids.</li><li>Needs a bank that offers ASBA (almost all large banks do) and your demat details.</li><li>Banks often stop taking bids an hour or two before the exchange closes.</li></ul></div></div>
<h2>Common reasons applications are rejected</h2><div class="card"><ul style="line-height:1.9;margin:0;padding-left:18px"><li>UPI mandate not approved by the deadline.</li><li>PAN on the bank or UPI account doesn't match the demat account.</li><li>More than one application on the same PAN (all of them get rejected).</li><li>Retail bid above ₹2 lakh, or a bid below the price band without ticking "cut-off".</li><li>Not enough balance when the funds are blocked.</li></ul></div>
<h2>Where to apply</h2><div class="card scroll"><table><thead><tr><th>Broker</th><th>How bids are paid</th><th>Official IPO page</th></tr></thead><tbody>{rows}</tbody></table>
<p class="small">We don't rank brokers or take referral fees. Brokerage and account charges change often: check each broker's official charges page. Applying for an IPO through any SEBI-registered broker or ASBA bank gives the same allotment chance.</p></div>"""
write("brokers/index.html", page("brokers/", "How to apply for an IPO: broker app vs bank ASBA | IPO Atlas",
 "How to apply for an Indian IPO through a broker app (UPI) or bank net banking (ASBA), the deadlines, limits, and the common reasons applications get rejected.",
 "Brokers and how to apply", "Broker app or bank? The deadlines, the limits, and the mistakes that get applications rejected.", body, "IPO · Brokers", EXTRA))

# ---------------- Registrars ----------------
RG = [("KFin Technologies", "https://ipostatus.kfintech.com/"), ("MUFG Intime India (formerly Link Intime)", "https://in.mpms.mufg.com/Initial_Offer/public-issues.html"),
      ("Bigshare Services", "https://ipo.bigshareonline.com/IPO_Status.html"), ("Cameo Corporate Services", "https://ipostatus1.cameoindia.com/"),
      ("Skyline Financial Services", "https://www.skylinerta.com/ipo.php"), ("Maashitla Securities", "https://maashitla.com/allotment-status/public-issues"),
      ("Purva Sharegistry", "https://www.purvashare.com/investor-service/ipo-query")]
rows = "".join(f'<tr><td><b>{n}</b></td><td><a href="{u}" target="_blank" rel="noopener nofollow">Check allotment ↗</a></td></tr>' for n, u in RG)
body = f"""<div class="card"><p style="margin:0">The <b>registrar</b> processes applications, runs the allotment lottery, credits shares to demat accounts and releases blocked money. The <b>lead managers</b> (merchant bankers) run the issue itself: due diligence, the offer document, pricing and marketing. Both are named on the cover of the offer document (RHP).</p></div>
<h2>Check your allotment</h2><div class="card scroll"><table><thead><tr><th>Registrar</th><th>Official allotment page</th></tr></thead><tbody>{rows}
<tr><td><b>BSE</b> (any IPO listed there)</td><td><a href="https://www.bseindia.com/investors/appli_check.aspx" target="_blank" rel="noopener nofollow">Application status ↗</a></td></tr>
<tr><td><b>NSE</b> (any IPO listed there)</td><td><a href="https://www.nseindia.com/invest/check-trades-bids-verify-ipo-bids" target="_blank" rel="noopener nofollow">Bid verification ↗</a></td></tr></tbody></table>
<p class="small">Allotment is usually finalised on the first working day after bidding closes. You need your PAN, application number or demat account number.</p></div>
<h2>What happens after bidding closes</h2><div class="card"><ol style="line-height:1.9;margin:0;padding-left:18px"><li><b>Close + 1 working day:</b> basis of allotment finalised; status goes live on the registrar's site.</li><li><b>Close + 2:</b> shares credited to demat; money unblocked for those not allotted.</li><li><b>Close + 3:</b> listing on NSE and BSE.</li></ol>
<p class="small">If money isn't unblocked by the second working day, contact the registrar first, then your bank. Complaints can go to SEBI's <a href="https://smartodr.in/" target="_blank" rel="noopener">SMART ODR</a>.</p></div>
<div class="lock"><b>New:</b> see how the IPOs each merchant banker brought to market have performed. <a href="/lead-managers/">Lead manager track record →</a></div>"""
write("registrars/index.html", page("registrars/", "IPO registrars and allotment status links | IPO Atlas",
 "Official allotment status pages for KFin, MUFG Intime, Bigshare and other IPO registrars, plus what happens after bidding closes.",
 "Registrars and allotment", "Every registrar's official allotment page in one place, and what happens on each day after bidding closes.", body, "IPO · Registrars", EXTRA))

# ---------------- Anchor investors ----------------
body = FMT + """<div class="card"><p style="margin:0"><b>Anchor investors</b> are large institutions (mutual funds, insurers, foreign funds) who buy up to 60% of the QIB portion a day before an IPO opens. They can't sell straight away: <b>half their shares unlock after 30 days and the rest after 90 days</b>. Unlock dates can bring extra supply to the market, so they're worth watching if you hold the stock.</p></div>
<div class="stats" id="ak"></div>
<h2>Unlocks in the next 60 days</h2><div class="card scroll"><table><thead><tr><th>Company</th><th>Listed</th><th>Unlock</th><th>Date</th><th>Days away</th><th>Return to date</th></tr></thead><tbody id="ab"></tbody></table>
<p class="small">Lock-ins run 30 and 90 days from the allotment date in each IPO's timetable. Where that date isn't stored yet, it is worked out as two NSE trading days before listing, skipping weekends and exchange holidays, and marked "estimated". The company's anchor allotment filing is the final word. Return to date compares the issue price with our latest stored price<span id="apx"></span>, not a live price.</p></div>
<script>
document.addEventListener('ipodata',async()=>{try{window.__FIN=window.__FIN||await (await fetch('/financials.json')).json()}catch(e){};const D=window.__D,now=new Date(new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10)+'T00:00:00Z');const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x};
 const fd=d=>d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),sg=v=>v==null?'–':(v>0?'+':'')+v.toFixed(1)+'%';const ev=[];
 const FN=window.__FIN||{},MO={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11},pd=x=>{if(!x)return null;let m=String(x).match(/^(\\d{4})-(\\d\\d)-(\\d\\d)/);if(m)return new Date(Date.UTC(+m[1],m[2]-1,+m[3]));m=String(x).match(/([A-Z][a-z]{2}) (\\d{1,2}),? (\\d{4})/);return m?new Date(Date.UTC(+m[3],MO[m[1]],+m[2])):null};
 D.listed.forEach(r=>{const fa=pd(((FN[r.name]||{}).t||{}).A),al=fa||(window.IA?IA.addTD(r.date,-2):add(new Date(r.date+'T00:00:00Z'),-2));r._al=al;r._ex=!fa;[[30,'50% (30 days)'],[90,'Remaining 50% (90 days)']].forEach(([n,l])=>{const d=add(al,n),dd=Math.round((d-now)/864e5);if(dd>=0&&dd<=60)ev.push({r,l,d,dd,ex:r._ex})})});
 ev.sort((a,b)=>a.d-b.d);$('ab').innerHTML=ev.map(e=>`<tr><td><a href="/ipo/${SL(e.r.name)}/"><b>${E(e.r.name)}</b></a></td><td>${fd(new Date(e.r.date+'T00:00:00Z'))}</td><td>${e.l}</td><td><b>${fd(e.d)}</b>${e.ex?'<br><small class="small">estimated</small>':''}</td><td>${e.dd===0?'Today':e.dd===1?'1 day':e.dd+' days'}</td><td class="${e.r.ret>=0?'pos':'neg'}">${sg(e.r.ret)}</td></tr>`).join('')||'<tr><td colspan="6">No unlocks in the next 60 days.</td></tr>';
 const pxd=[...new Set(D.listed.map(r=>String(r.cmp_at||'').slice(0,10)).filter(x=>/^\\d{4}-\\d\\d-\\d\\d$/.test(x)))].sort(),pf=x=>fd(new Date(x+'T00:00:00Z')).replace(/ \\d{4}$/,'');if(pxd.length)$('apx').textContent=pxd.length==1?', as of the '+pf(pxd[0])+' close':', dated '+pf(pxd[0])+' to '+pf(pxd[pxd.length-1]);
 const w=ev.filter(e=>e.dd<=7).length;$('ak').innerHTML=`<div><b>${w}</b><span>unlocks in the next 7 days</span></div><div><b>${ev.length}</b><span>unlocks in the next 60 days</span></div><div><b>${ev.filter(e=>e.r.ret<0).length}</b><span>of those already below issue price</span></div>`;
});
</script><style>.pos{color:#1f9d6b}.neg{color:#d4553f}</style>"""
write("anchor-investors/index.html", page("anchor-investors/", "Anchor investor lock-in expiry dates for recent IPOs | IPO Atlas",
 "Upcoming anchor investor lock-in expiry dates (30-day and 90-day) for recent Indian mainboard IPOs, with each stock's return from issue price.",
 "Anchor investor unlocks", "When anchor investors in recent IPOs become free to sell, in date order, with how each stock has done so far.", body, "IPO · Anchor investors", EXTRA))

# ---------------- Podcast ----------------
body = """<div class="card"><p style="margin:0">We're preparing <b>IPO Atlas Briefings</b>: short videos and audio, a few minutes long, explaining each week's IPOs in plain language. What's opening, what the numbers say, and what to check before you bid.</p></div>
<div class="cgrid"><div class="calc"><h3>Monday preview</h3><p class="small">The week's IPOs in five minutes.</p></div><div class="calc"><h3>Listing day recap</h3><p class="small">How the week's listings opened and why.</p></div><div class="calc"><h3>60-second explainers</h3><p class="small">P/E, anchor investors, allotment odds, one idea at a time.</p></div></div>
<div class="lock"><b>Be first to hear when we launch.</b> Join free as a member and we'll email you when the first episode is out. <a href="/#pricing">Join free →</a></div>"""
write("podcast/index.html", page("podcast/", "IPO Atlas Briefings: videos and podcast (coming soon) | IPO Atlas",
 "Short videos and audio explaining each week's Indian IPOs in plain language. Coming soon.", "Briefings and podcast",
 "Short videos and audio on each week's IPOs. Launching soon.", body, "Podcast", EXTRA))
print("ok")

# ---------------- Lead managers ----------------
body = FMT + """<div class="card"><p style="margin:0">Every IPO is run by one or more <b>book-running lead managers</b>: SEBI-registered merchant bankers who check the company, write the offer document, set the price band and market the issue. This table shows how the mainboard IPOs each bank brought to market have actually done, from listing day to today. When several banks run one IPO, each gets the credit.</p></div>
<div class="stats" id="lmk"></div>
<div class="card" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><label class="small">Search a bank <input id="lmq" placeholder="e.g. Axis, Pantomath" style="padding:8px;border:1px solid #d9e4e0;border-radius:8px;min-width:200px"></label>
<label class="small">Minimum IPOs <select id="lmmin" style="padding:8px;border:1px solid #d9e4e0;border-radius:8px"><option value="1">1+</option><option value="3" selected>3+</option><option value="5">5+</option><option value="10">10+</option></select></label>
<label class="small">Sort by <select id="lmsort" style="padding:8px;border:1px solid #d9e4e0;border-radius:8px"><option value="n">Number of IPOs</option><option value="ret">Avg return to date</option><option value="lg">Avg listing gain</option><option value="up">% above issue today</option></select></label></div>
<div class="card scroll"><table><thead><tr><th>Lead manager</th><th>IPOs</th><th>Avg listing gain</th><th>Listed above issue</th><th>Avg return to date</th><th>Above issue today</th><th>Best</th><th>Weakest</th></tr></thead><tbody id="lmb"></tbody></table>
<p class="small">Click a bank to see its IPOs. Averages are simple averages of each IPO's percentage move from issue price. Covers mainboard listings from June 2026 onwards; small samples swing a lot, so look at the number of IPOs too.</p></div>
<h2>Registrars</h2><p class="small">Which registrar handled allotment for these IPOs. <a href="/registrars/">Allotment links →</a></p><div class="card bars" id="rgb"></div>
<p class="small">Lead managers and registrars are taken from each IPO's offer document as reported on public IPO detail pages. Spotted an error? <a href="/contact/">Tell us</a>.</p>
<script>
let LM=null;fetch('/lead-managers.json').then(r=>r.json()).then(j=>{LM=j;go()});document.addEventListener('ipodata',go);
function go(){if(!LM||!window.__D)return;const D=window.__D,av=a=>a.reduce((s,x)=>s+x,0)/(a.length||1),sg=v=>v==null?'–':(v>0?'+':'')+v.toFixed(1)+'%',cl=v=>v>=0?'pos':'neg';
 const B={};D.listed.forEach(r=>{const m=LM[r.name];if(!m)return;m.lm.forEach(b=>{(B[b]??=[]).push(r)})});
 const rows=Object.entries(B).map(([b,a])=>({b,a,n:a.length,lg:av(a.map(r=>r.lg)),ret:av(a.map(r=>r.ret)),lu:a.filter(r=>r.lg>0).length,up:a.filter(r=>r.ret>0).length}));
 const cov=D.listed.filter(r=>LM[r.name]).length;
 $('lmk').innerHTML=`<div><b>${rows.length}</b><span>lead managers tracked</span></div><div><b>${cov}</b><span>listed IPOs covered</span></div><div><b>${E(rows.sort((a,b)=>b.n-a.n)[0].b)}</b><span>busiest (${rows[0].n} IPOs)</span></div>`;
 const draw=()=>{const q=$('lmq').value.toLowerCase(),mn=+$('lmmin').value,s=$('lmsort').value;
  const R=rows.filter(r=>r.n>=mn&&r.b.toLowerCase().includes(q)).sort((a,b)=>s==='up'?(b.up/b.n-a.up/a.n):(b[s]-a[s])||b.n-a.n);
  $('lmb').innerHTML=R.map((r,i)=>{const so=[...r.a].sort((x,y)=>y.ret-x.ret);return `<tr class="lmr" data-i="${i}" style="cursor:pointer"><td><b>${E(r.b)}</b> <span class="small">▸</span></td><td>${r.n}</td><td class="${cl(r.lg)}">${sg(r.lg)}</td><td>${r.lu} of ${r.n}</td><td class="${cl(r.ret)}"><b>${sg(r.ret)}</b></td><td>${Math.round(r.up/r.n*100)}%</td><td class="small">${E(so[0].name)} <span class="pos">${sg(so[0].ret)}</span></td><td class="small">${E(so.at(-1).name)} <span class="${cl(so.at(-1).ret)}">${sg(so.at(-1).ret)}</span></td></tr>
  <tr class="lmd" id="lmd${i}" style="display:none"><td colspan="8" style="background:#f6f9f8"><div class="small" style="line-height:1.9">${[...r.a].sort((x,y)=>y.date.localeCompare(x.date)).map(x=>`<a href="/ipo/${SL(x.name)}/">${E(x.name)}</a> · listed ${x.date} · listing ${sg(x.lg)} · now <span class="${cl(x.ret)}">${sg(x.ret)}</span>${LM[x.name].lm.length>1?' · with '+LM[x.name].lm.length+' banks':' · sole manager'}`).join('<br>')}</div></td></tr>`}).join('')||'<tr><td colspan="8">No lead managers match.</td></tr>';
  document.querySelectorAll('.lmr').forEach(t=>t.onclick=()=>{const d=$('lmd'+t.dataset.i);d.style.display=d.style.display==='none'?'':'none'})};
 ['lmq','lmmin','lmsort'].forEach(i=>$(i).oninput=draw);draw();
 const G={};D.listed.forEach(r=>{const m=LM[r.name];if(m)(G[m.reg]??=[]).push(r)});const gm=Math.max(...Object.values(G).map(a=>a.length));
 $('rgb').innerHTML=Object.entries(G).sort((a,b)=>b[1].length-a[1].length).map(([g,a])=>`<div class="r"><span>${E(g)}</span><div class="t"><i style="left:0;width:${a.length/gm*100}%;background:linear-gradient(90deg,#3FA586,#d9a441)"></i></div><span>${a.length} IPOs</span></div>`).join('');
}
</script><style>.pos{color:#1f9d6b}.neg{color:#d4553f}.bars .r{grid-template-columns:190px 1fr 70px}</style>"""
write("lead-managers/index.html", page("lead-managers/", "IPO lead manager track record: how each merchant banker's IPOs performed | IPO Atlas",
 "Track record of every book-running lead manager on recent Indian mainboard IPOs: number of IPOs, average listing gain, return to date and share trading above issue price.",
 "Lead manager track record", "How the IPOs each merchant banker brought to market have actually done, from listing day to today.", body, "IPO · Lead managers", EXTRA))
print("lead managers ok")

# ---------------- Services ----------------
SV = [("Free for everyone", "", [
        ("", "IPO calendar and pipeline", "Mainboard IPOs from SEBI approval (and notable draft filings) to listing, with price band, lot, minimum amount and countdowns.", "/#ipos"),
        ("", "Live subscription", "How many times each open IPO is booked, updated through the day.", "/subscription/"),
        ("", "Allotment help", "Every registrar's official allotment page and what happens each day after bidding.", "/registrars/"),
        ("", "Nine IPO calculators", "Application amount, allotment odds, listing gain after tax, buyback, rights, NCD and more.", "/calculators/"),
        ("", "IPO market report", "How recent IPOs have done by month and sector, rebuilt with every price update.", "/reports/"),
        ("", "Lead manager track record", "How the IPOs each merchant banker brought to market have performed.", "/lead-managers/"),
        ("", "Anchor unlock calendar", "When anchor investors in recent IPOs become free to sell.", "/anchor-investors/"),
        ("", "Buyback, rights, NCD, OFS", "Current corporate actions with prices, ratios and dates.", "/buyback/")]),
      ("Free with a member account", "Sign in with your email. No card, no password.", [
        ("", "Full IPO analysis", "Atlas score from 14 power points, valuation against listed peers, listing outlook and analyst views for every open and upcoming IPO.", "/premium.html"),
        ("", "What changed since your last visit", "A summary of new IPOs, price bands and subscription moves since you last came.", "/premium.html")]),
      ("Coming soon", "", [
        ("", "Expert Panel (paid)", "Video and written reviews by a SEBI-registered research analyst. Join the waitlist for launch pricing.", "/#pricing"),
        ("", "IPO alerts", "Email (and later WhatsApp and Telegram) when an IPO opens, closes, or allotment is out.", "/#pricing"),
        ("", "Briefings", "Short weekly videos and audio on the week's IPOs.", "/podcast/")])]
body = '<div class="card" style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;border-color:#d9a441;background:#fffaf0"><span><b>Need professional help?</b> IPO readiness, company secretarial, audit, tax and financial planning from Sinha &amp; Sinha Associates.</span><a class="eqb" style="margin:0" href="#firm">See professional services ↓</a></div>'
for h, sub, items in SV:
    body += f'<h2>{h}</h2>' + (f'<p class="small">{sub}</p>' if sub else "") + '<div class="svg">' + "".join(
        f'<a class="sv" href="{u}"><span>{i}</span><b>{t}</b><small>{d}</small><em>Open →</em></a>' for i, t, d, u in items) + "</div>"
FIRM = [("", "IPO readiness", "SME & mainboard", ["Eligibility check against SEBI and exchange criteria", "Conversion to public limited, capital and board restructuring", "Independent directors, committees and governance set-up", "Support on DRHP / RHP with your merchant banker", "Post-listing SEBI LODR compliance"]),
        ("", "Company secretarial & ROC", "Companies and LLPs", ["Company and LLP incorporation", "Annual ROC filings and event-based forms", "Board and general meetings, minutes and registers", "Secretarial audit and compliance certificates", "SEBI LODR and insider-trading compliance for listed companies"]),
        ("", "Audit & assurance", "Led by CA Anirban Sinha", ["Statutory audit", "Tax audit", "Internal audit", "Net worth, turnover and fund-use certificates with UDIN"]),
        ("", "Tax & GST", "Individuals and businesses", ["Income tax returns, including capital gains from IPOs and shares", "Tax planning", "GST registration and returns", "Replies to tax and GST notices"]),
        ("", "Financial & tax planning", "Individuals and families", ["Budgeting and savings goals: retirement, children's education, home", "Tax-efficient structuring of income and savings", "Capital gains tax planning on shares and IPOs", "Annual review of your plan", "No personalised investment advice or product recommendations"])]
fh = '<h2 id="firm">Professional services from Sinha & Sinha Associates</h2><div class="card" style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;margin:10px 0 14px"><img src="/assets/ss-logo.svg" alt="Sinha &amp; Sinha Associates, Financial Consultants" width="250" height="61" style="height:61px;width:auto"><div style="flex:1;min-width:220px"><b>For professional services, write to the firm</b><p class="small" style="margin:4px 0 0"><a href="mailto:firm@ipoatlas.in?subject=Service%20enquiry">firm@ipoatlas.in</a> · Sinha &amp; Sinha Associates, Kolkata</p></div></div><p class="small" style="max-width:760px">IPO Atlas is run by Sinha & Sinha Associates, a Kolkata firm of a Company Secretary, a Chartered Accountant and a Cost &amp; Management Accountant, with experience across banking, audit and compliance. <a href="/about/#team">Meet the team →</a> If you or your company need help, you can engage us directly.</p><div class="svg">'
for ic, t, who, pts in FIRM:
    fh += f'<div class="sv fs"><span>{ic}</span><b>{t}</b><small class="who">{who}</small><ul>' + "".join(f"<li>{x}</li>" for x in pts) + f'</ul><a class="eqb" href="#enquire" data-svc="{t}">Enquire →</a></div>'
fh += """</div>
<p class="small" style="margin-top:10px">Sinha &amp; Sinha Associates does not give personalised investment advice or recommend specific shares, IPOs or funds. Using IPO Atlas never requires these services, and our IPO analysis is independent of any client work. If the firm has worked for a company whose IPO appears on IPO Atlas, we will say so on that IPO's page.</p>
<div class="card eqwrap" id="enquire"><div><h3>Enquire about a service</h3><p class="small">Tell us briefly what you need. We usually reply within one working day. Prefer email? <a href="mailto:firm@ipoatlas.in?subject=Service%20enquiry%20via%20IPO%20Atlas">firm@ipoatlas.in</a></p>
<a class="mailb" href="mailto:firm@ipoatlas.in?subject=Service%20enquiry%20via%20IPO%20Atlas">Email us instead</a></div>
<form id="eqform" novalidate>
 <div class="eg"><label>Your name*<input id="eqn" maxlength="80" autocomplete="name"></label><label>Company (optional)<input id="eqc" maxlength="120" autocomplete="organization"></label>
 <label>Email<input id="eqe" type="email" maxlength="120" autocomplete="email"></label><label>Phone<input id="eqp" type="tel" maxlength="20" autocomplete="tel" placeholder="+91"></label></div>
 <label>Service*<select id="eqs"><option>IPO readiness</option><option>Company secretarial &amp; ROC</option><option>Audit &amp; assurance</option><option>Tax &amp; GST</option><option>Financial &amp; tax planning</option><option>Other</option></select></label>
 <label>How can we help? (optional)<textarea id="eqm" rows="4" maxlength="1500"></textarea></label>
 <input id="eqhp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
 <label class="chk"><input type="checkbox" id="eqok"> I agree to be contacted by Sinha &amp; Sinha Associates about this enquiry. My details won't be used for anything else.</label>
 <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="eqsend" id="eqsend" type="submit">Send enquiry</button><span class="small" id="eqmsg"></span></div>
 <p class="small">Give an email or a phone number (or both). See our <a href="/privacy/">privacy policy</a>.</p>
</form></div>
<div class="card" id="eqinbox" hidden style="border-color:#d9a441"><h3 style="margin:0 0 8px">Service enquiries (owner only) · <span id="eqcount"></span></h3><div id="eqlist"></div></div>
<style>.fs ul{margin:8px 0 0;padding-left:18px;font-size:13.5px;color:var(--mute);line-height:1.6}.fs .who{color:#a8701a!important;font-weight:600}
.eqb{display:inline-block;margin-top:12px;background:var(--mint);color:#fff;text-decoration:none;border-radius:18px;padding:7px 14px;font:600 13px Inter,sans-serif}.eqb:hover{background:#358f74}
.eqwrap{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.4fr);gap:24px;margin-top:20px;border-color:var(--mint)}@media(max-width:820px){.eqwrap{grid-template-columns:minmax(0,1fr)}}
.eqwrap h3{margin:0 0 6px;font:700 21px 'Source Serif 4',serif}.mailb{display:inline-block;margin-top:10px;border:1px solid var(--mint);color:#1f7a63;border-radius:18px;padding:8px 14px;text-decoration:none;font-weight:600;font-size:14px}
.eg{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:560px){.eg{grid-template-columns:1fr}}
#eqform label{display:block;font-size:13px;color:var(--mute);margin:0 0 10px}#eqform input:not([type=checkbox]),#eqform select,#eqform textarea{width:100%;margin-top:4px;padding:9px;border:1px solid #d9e4e0;border-radius:8px;font:inherit;color:var(--ink);background:#fff}
#eqform .chk{display:flex;gap:8px;align-items:flex-start;color:var(--ink)}.eqsend{background:var(--mint);color:#fff;border:0;border-radius:20px;padding:10px 20px;font:600 14px Inter,sans-serif;cursor:pointer}.eqsend:disabled{opacity:.6}
.eqi{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:10px 0}.eqi p{margin:6px 0 0;font-size:14px}.eqi.new{background:#fffaf0}.eqi select{height:34px}</style>
<script src="/js/supabase.js"></script><script src="/js/enquiry.js?v=1229t" defer></script>"""
body += fh
body += """<h2>For companies and partners</h2><div class="card"><p style="margin:0">Advertising, data partnerships or a correction to report? Write to <a href="mailto:contact@ipoatlas.in">contact@ipoatlas.in</a>. We never sell placement inside our analysis or scores.</p></div>
<style>.svg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:12px}.sv{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;text-decoration:none;color:var(--ink);transition:transform .12s,box-shadow .12s,border-color .12s}
.sv:hover{transform:translateY(-2px);border-color:var(--mint);box-shadow:0 8px 20px rgba(15,92,78,.12)}.sv span{font-size:24px}.sv b{display:block;margin:6px 0 4px;font-size:16px}.sv small{display:block;color:var(--mute);font-size:13.5px;line-height:1.5}.sv em{display:block;margin-top:10px;font-style:normal;color:#1f7a63;font-weight:600;font-size:13px}</style>"""
write("services/index.html", page("services/", "Services: free IPO tools, member analysis and Expert Panel | IPO Atlas",
 "Everything IPO Atlas offers: free IPO calendar, live subscription, allotment help and calculators; free member analysis; and the upcoming Expert Panel and alerts.",
 "Services", "Everything IPO Atlas offers, from free tools to professional help from Sinha & Sinha Associates.", body, "Services", EXTRA))

# ---------------- User reviews ----------------
body = """<div class="rvwrap"><aside><div class="card" id="rvsum"><p class="small">Loading…</p></div>
<div class="card qrc"><div class="qrf"><img src="/assets/review-qr.svg" alt="QR code to leave a review of IPO Atlas" width="150" height="150"></div><div><b>Review from your phone</b><p class="small">Scan with your phone camera to open this page.</p><div class="qrd"><a href="/assets/review-qr-card.png" download="IPO-Atlas-review-QR.png">Download printable card</a><a href="/assets/review-qr.svg" download="IPO-Atlas-review-QR.svg">Download QR (SVG)</a></div></div></div>
<div class="card"><h3 style="margin:0 0 8px;font:700 19px 'Source Serif 4',serif">Write a review</h3><div id="rvform" class="rvf"><p class="small">Loading…</p></div></div></aside>
<div><div class="card" id="rvmod" hidden style="border-color:#d9a441"><h3 style="margin:0 0 8px">Waiting for your approval (owner only)</h3><div id="rvmodlist"></div></div>
<div id="rvlist"></div></div></div>
<style>.rvwrap{display:grid;grid-template-columns:340px minmax(0,1fr);gap:20px;align-items:start}@media(max-width:860px){.rvwrap{grid-template-columns:minmax(0,1fr)}}
.rvwrap aside .card{margin-top:0;margin-bottom:16px}.big{font:700 44px 'Source Serif 4',serif;line-height:1}
.stars{color:#d9a441;font-size:18px;letter-spacing:2px}.stars .off{color:#d9e4e0}
.bar{display:grid;grid-template-columns:34px 1fr 28px;gap:8px;align-items:center;font-size:13px;margin:4px 0}.bar i{height:8px;background:#eef1f0;border-radius:4px;overflow:hidden}.bar b{display:block;height:8px;background:linear-gradient(90deg,#3FA586,#d9a441)}
.urv{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin:0 0 14px}.rvh{display:flex;justify-content:space-between;gap:10px;align-items:start}.urv h4{margin:10px 0 4px;font-size:16px}.urv p{margin:6px 0 0;line-height:1.6}
.reply{margin-top:12px;background:var(--mintS);border-radius:10px;padding:10px 12px;font-size:14px}
.rvf label{display:block;font-size:13px;color:var(--mute);margin:10px 0 0}.rvf input,.rvf textarea{width:100%;margin-top:4px;padding:9px;border:1px solid #d9e4e0;border-radius:8px;font:inherit;color:var(--ink)}
.rate{display:flex;gap:4px;margin:12px 0 2px}.rate button{border:0;background:none;font-size:28px;color:#d9e4e0;cursor:pointer;padding:0 2px}.rate button.on{color:#d9a441}
.btn{background:var(--mint);color:#fff;border:0;border-radius:20px;padding:9px 18px;font:600 14px Inter,sans-serif;cursor:pointer}.btn:disabled{opacity:.6}.lnk{background:none;border:0;color:#1f7a63;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
#rcode[hidden]{display:none!important}.qrc{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#0d2b27,#16443d);color:#e8f4f0;border-color:#d9a441!important}.qrc b{color:#fff;font:700 17px "Source Serif 4",serif}.qrc .small{color:#a9cdc1!important;margin:4px 0 8px}.qrf{flex:none;padding:6px;border:2px solid #d9a441;border-radius:16px;background:#fff;line-height:0}.qrf img{width:118px;height:118px;border-radius:10px}.qrd{display:flex;flex-direction:column;gap:6px}.qrd a{color:#f3c56b;font-size:13px;font-weight:600;text-decoration:none}.qrd a:hover{text-decoration:underline}.note{background:#fbefd9;border-radius:10px;padding:8px 12px;font-size:14px}.mod{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.mod button{border:1px solid var(--line);background:#fff;border-radius:16px;padding:5px 12px;cursor:pointer;font-size:13px}</style>
<script src="/js/supabase.js"></script><script src="/js/reviews.js?v=1229za" defer></script>"""
write("user-reviews/index.html", page("user-reviews/", "Reviews of IPO Atlas by its users | IPO Atlas",
 "What people who use IPO Atlas say about it. Read reviews or write your own.",
 "What our users say", "Honest reviews from people who use IPO Atlas, critical ones included. Every review is checked before it appears.", body, "Reviews", EXTRA))
print("services + user reviews ok")

# ---------------- Compare ----------------
body = """<div class="card cpick"><label>First IPO<select id="ca"></select></label><span class="vsb">vs</span><label>Second IPO<select id="cb"></select></label></div>
<div id="cout"><p class="small">Loading…</p></div>
<style>.cpick{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:end}.cpick label{font-size:13px;color:var(--mute)}.cpick select{width:100%;margin-top:4px;padding:10px;border:1px solid #d9e4e0;border-radius:10px;font:600 15px Inter,sans-serif;color:var(--ink);background:#fff}
.vsb{font:700 18px 'Source Serif 4',serif;color:#d9a441;padding-bottom:10px}@media(max-width:640px){.cpick{grid-template-columns:1fr}.vsb{text-align:center;padding:0}}
.ce{text-align:center;padding:30px}.sug{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}.sug a{border:1px solid var(--line);border-radius:18px;padding:6px 12px;text-decoration:none;color:#1f7a63;font-size:13.5px}.sug a:hover{border-color:var(--mint)}
.csum{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;background:linear-gradient(135deg,#0d2b27,#16443d);color:#e8f4f0;border:0}.csum b{display:block;font:700 40px 'Source Serif 4',serif;color:#fff}.csum span:last-child{font-weight:600;color:#f3c56b}.csum .small{color:#a9cdc1!important}.vs{font:700 22px 'Source Serif 4',serif;color:#d9a441}
table.ct{width:100%;border-collapse:collapse;font-size:14.5px}.ct th{background:#0f5c4e;color:#fff;padding:12px;text-align:left;width:36%}.ct th:first-child{width:28%}.ct th a{color:#fff}.ct td{padding:10px 12px;border-bottom:1px solid #eef1f0;vertical-align:top}.ct td:first-child{color:#5b6f69}
.ct td.w{background:#fff7e6;font-weight:600;box-shadow:inset 3px 0 0 #d9a441}.ct tr.cs td{background:#f3f7f5;font-weight:700;color:#0f5c4e;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase}
.cdots{display:inline-flex;gap:3px;vertical-align:middle}.cdots i{width:10px;height:10px;border-radius:50%;background:#e3ece8}.cdots i.y{background:#3FA586}.cdots i.n{background:#e08a7a}
.cbtn{display:inline-block;background:#fbefd9;color:#7a5410;border:1px solid #f1d9a6;border-radius:16px;padding:6px 12px;text-decoration:none;font-weight:600;font-size:13.5px}
.clg{display:flex;gap:14px;font-size:13px;color:var(--mute);margin:6px 0}.clg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}.lnk{background:none;border:0;color:#1f7a63;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
@media(max-width:640px){.ct{font-size:13px}.ct td,.ct th{padding:8px}}</style>
<script src="/js/supabase.js"></script><script src="/js/score2.js?v=1231f"></script><script src="/js/analysis.js?v=1231h"></script><script src="/js/compare.js?v=1231a" defer></script>"""
write("compare/index.html", page("compare/", "Compare two IPOs side by side: financials, demand, returns | IPO Atlas",
 "Compare any two Indian IPOs side by side: price, demand by investor category, listing gain, revenue and profit growth, margins, ROE, debt and financial health checks.",
 "Compare two IPOs", "Pick any two IPOs, current, listed or in the pipeline, and see them side by side.", body, "Tools · Compare", EXTRA))
print("compare ok")

# ---------------- Join (pricing) ----------------
JOIN_NO_CSS = "<style>.pl ul{list-style:none;padding-left:0}.pl ul li{position:relative;padding-left:24px}.pl ul li:before{content:'';position:absolute;left:0;top:.42em;width:16px;height:16px;border-radius:50%;background:#e3f4ec url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 8.3l2.6 2.5L12 5.4' fill='none' stroke='%233FA586' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\") center/12px no-repeat}.pl ul li.no{color:#8a9893}.plans.two{grid-template-columns:repeat(2,minmax(0,1fr));max-width:820px}.plans.three{grid-template-columns:repeat(3,minmax(0,1fr))}.moreplans{margin:18px 0 6px;border:1px solid #d9e4e0;border-radius:14px;background:#fff;padding:4px 16px}.moreplans>summary{cursor:pointer;list-style:none;padding:12px 0;font:600 14.5px Inter,sans-serif;color:#0d2b27}.moreplans>summary::-webkit-details-marker{display:none}.moreplans>summary:before{content:'＋ ';color:#3FA586;font-weight:700}.moreplans[open]>summary:before{content:'－ '}.moreplans[open]{padding-bottom:16px}@media(max-width:860px){.plans.two,.plans.three{grid-template-columns:1fr}}.payg{display:grid;grid-template-columns:1.3fr 1fr;gap:20px;margin:16px 0 4px;padding:20px 22px;border-radius:16px;background:linear-gradient(135deg,#0d2b27,#16443d);color:#e8f4f0;border:1px solid rgba(217,164,65,.4)}.payg-t{font:700 11px Inter,sans-serif;letter-spacing:.08em;color:#f3c56b}.payg-p{font:700 34px \"Source Serif 4\",Georgia,serif;color:#fff;margin:4px 0}.payg-p small{font:500 14px Inter,sans-serif;color:#a9cdc1}.payg p{margin:6px 0}.payg .small{color:#a9cdc1}.payg ul{list-style:none;padding:0;margin:8px 0;display:flex;gap:8px;flex-wrap:wrap}.payg ul li{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:5px 12px;font-size:13.5px}.payg-r{display:flex;flex-direction:column;gap:10px;justify-content:center;background:rgba(255,255,255,.06);border-radius:12px;padding:14px}.payg-r label{font:600 12.5px Inter,sans-serif;color:#cfe3dc}.payg-r select{width:100%;margin-top:4px;padding:9px;border-radius:8px;border:1px solid #2d5a52;font:500 14px Inter,sans-serif}.payg-r .jbtn{width:100%;background:#d9a441;color:#0d2b27;border-color:#d9a441}.payg-r .small{color:#a9cdc1;margin:0}@media(max-width:760px){.payg{grid-template-columns:1fr}}.perk{display:flex;gap:10px;align-items:flex-start;margin:0 0 14px;padding:12px;border-radius:12px;background:linear-gradient(135deg,#fff6df,#fde9b8);border:1px solid #e8c877;box-shadow:0 6px 16px rgba(176,130,42,.18);font:400 13.5px/1.4 Inter,sans-serif;color:#3a2e12}.perk-s{flex:none;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#f3c56b,#d9a441);color:#0d2b27;font:700 17px/30px Inter,sans-serif;text-align:center;box-shadow:0 0 0 3px rgba(217,164,65,.25)}.perk b{color:#0d2b27}.perk span{display:block;color:#7a6a3e;font-size:12px;margin-top:3px}.perk a{display:inline-block;margin-top:5px;color:#8a5f12;font-size:11.5px;font-weight:600}.pl ul li.no:before{background:#fbeae7 url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M5 5l6 6M11 5l-6 6' fill='none' stroke='%23c0574a' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E\") center/11px no-repeat}</style>"
body = """<div id="joinpage">
<div class="fhero2"><div><span class="fl">Early bird, join by 31 March 2027</span><h2>₹49 a month. <span>Early-bird price.</span></h2>
<p>Join by 31 March 2027 for the early-bird price; from 1 April 2027 the pass is ₹69 a month. Founding Members get unlimited analysis, IPO comparison, 5 Study Packs and 5 allotment alerts every month and a gold numbered Member Card, at ₹49 a month for as long as they stay.</p>
<div class="ebird">Early-bird price ends <b>31 March 2027</b><span id="edays"></span></div><script>(function(){var d=Math.ceil((new Date("2027-03-31T23:59:59+05:30")-Date.now())/864e5),e=document.getElementById("edays");if(e&&d>0)e.textContent=" · "+d+(d===1?" day":" days")+" left"})()</script>
<div id="fstate"><p class="small">Loading…</p></div></div>
<div class="fbadge"><div class="fb-ring"><span>★</span><b>FOUNDING</b><small>MEMBER</small></div></div></div>

<div class="launch"><b>Launch offer:</b> the full analysis is <b>free for everyone until 31 January 2027</b>. Members who joined before 23 December 2026 keep it free for life, as promised, and members who joined from 23 to 31 December 2026 keep it free until 31 March 2027. </div>

<h2 id="plans">Choose how you join</h2>
<div class="plans two">
 <div class="pl"><div class="pn">Free member</div><div class="pp">₹0 <small>email sign-in</small></div><ul><li>Everything for visitors</li><li>All IPO calculators</li><li>Watchlist</li><li>One free IPO Study Pack</li><li><b>Full analysis free until 31 January 2027</b> (launch offer); after that, 3 full IPO analyses free</li><li>Your referral wallet</li></ul><a class="jbtn ghost" href="/?signin=1&amp;next=/join/">Join free</a></div>
 <div class="pl gold"><div class="tagr">Early-bird price</div><div class="pn">Founding Pass</div><div class="pp">₹49 <small>/month</small></div><div class="fpp">Early-bird price for members who join by 31 March 2027. From 1 April 2027: ₹69/month</div><ul><li><b>Unlimited analysis</b></li><li>IPO comparison</li><li><b>5 Study Packs</b> a month</li><li><b>5 allotment alerts</b> a month, for IPOs in your watchlist or portfolio</li><li>Your dashboard: watchlist, applications, portfolio</li><li>Gold numbered Member Card</li></ul><a class="jbtn" href="#top" onclick="var b=document.querySelector('#fstate button');if(b)b.click();return false">Become a Founder</a></div>
</div>
<details class="moreplans" id="more"><summary>More options: Visitor · Chai Pass ₹5 · Founding Plus ₹99 · Pay as you go ₹9</summary>
<div class="plans three">
 <div class="pl"><div class="pn">Visitor</div><div class="pp">₹0</div><ul><li>Basic access: IPO calendar &amp; live subscription</li><li>Complete study of every company</li><li class="no">No IPO comparison</li><li>IPO market reports</li><li class="no">No calculators</li></ul><a class="jbtn ghost" href="/#ipos">Start exploring</a></div>
 <div class="pl"><div class="pn">Chai Pass</div><div class="pp">₹5 <small>/month</small></div><ul><li>Everything in Free, including your referral wallet</li><li><b>Unlimited analysis</b>: every IPO, every score, every valuation</li><li class="no">No Study Pack downloads</li><li class="no">No allotment alerts</li><li class="no">No IPO comparison</li></ul><a class="jbtn ghost" href="/?signin=1&amp;next=/join/">Free until 31 Mar 2027</a></div>
 <div class="pl"><div class="tagr" style="background:#0d2b27;color:#f3c56b">WITH OUR FIRM</div><div class="pn">Founding Plus</div><div class="pp">₹99 <small>/month</small></div><ul><li><b>Unlimited analysis</b> and IPO comparison</li><li><b>Unlimited Study Packs</b></li><li><b>Unlimited allotment alerts</b> in your watchlist or portfolio</li><li>Priority replies</li></ul><div class="perk"><div class="perk-s">★</div><div><b>₹500 off</b> any service from <b>Sinha &amp; Sinha Associates</b> every year<span>GST · ROC compliance · audit · IPO readiness</span><a href="/refund/#voucher">*Terms and conditions apply</a></div></div><span id="plusbtn"><a class="jbtn ghost" href="/services/">See our services</a></span></div>
</div>
<div class="payg" id="payg"><div class="payg-l"><span class="payg-t">PAY AS YOU GO · ONE TIME</span><div class="payg-p">₹9 <small>for 2 IPO picks</small></div>
<p>Not ready for a plan? Pay once and pick <b>any 2 IPOs</b>. For each pick you get:</p>
<ul><li>The IPO Study Pack (report)</li><li>The full analysis</li><li>The allotment alert</li></ul>
<p class="small">Choose your 2 IPOs now or later, within 30 days of paying. Each pick stays unlocked <b>until that IPO lists</b> (an IPO that has already listed: 30 days). Picks are final and can't be changed; new IPOs need a new payment. Works on every plan, including when Founding Pass members have used their 5 a month. Pay by UPI or card, or from your referral wallet.</p></div>
<div class="payg-r"><label>First pick <small>(optional now)</small><select id="pga"><option value="">Loading…</option></select></label><label>Second pick <small>(optional now)</small><select id="pgb"><option value="">Loading…</option></select></label><div id="pgbtn"><button class="jbtn" type="button" data-duo>Pay ₹9 for 2 picks</button></div><p class="small" id="pgnote"></p></div></div>
</details>

<div id="cardwrap" hidden><h2 id="card">The IPO Atlas Member Card</h2>
<div class="cardsec"><div>
<p class="pp" style="margin:0">Free <small>during launch · included in the Founding Pass</small></p>
<ul class="ck"><li><b>Your own member number</b> on a card you can download and share</li><li><b>Gold Founding edition</b> for Founding Members</li><li>With <b>Founding Plus</b>: ₹500 off a Sinha &amp; Sinha service every year</li></ul>
<div id="cardbox"><p class="small">Loading…</p></div></div>
<div class="mcard demo"><div class="mc1"><span>IPO <i>Atlas</i></span><small>MEMBER</small></div><div class="mc2">No. • • • • •</div><div class="mc3"><span>your name</span><span>ipoatlas.in</span></div></div></div></div>

<script>if(/^#card/.test(location.hash))document.getElementById("cardwrap").hidden=false</script>
<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:18px 0"><div style="flex:1;min-width:220px"><b>Daily IPO updates on Telegram</b><br><span class="small">Openings, last days, allotment and listing reminders, every market day. Free.</span></div><a class="tgbtn" href="https://t.me/ipoatlasin" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;background:#229ED9;color:#fff;border-radius:18px;padding:6px 13px;font:600 13px Inter,sans-serif;text-decoration:none"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M9.8 15.6 9.4 20c.6 0 .9-.3 1.2-.6l2.9-2.8 6 4.4c1.1.6 1.9.3 2.2-1L24 3.6c.4-1.6-.6-2.3-1.7-1.9L1.1 9.9c-1.5.6-1.5 1.5-.3 1.9l5.5 1.7L19 5.6c.6-.4 1.2-.2.7.3"/></svg>Join us on Telegram</a></div>
<h2 id="wallet">Invite friends, fill your wallet</h2>
<div class="card"><p style="margin:0 0 10px">Every friend who joins with your link adds <b>₹5 to your wallet</b>. Spend it on alerts, Study Packs or any plan: ₹5 covers a month of the Chai Pass, ₹49 a month of the Founding Pass.</p><div id="refbox"><p class="small">Loading…</p></div></div>

<h2>Good to know</h2>
<div class="card faq2">
<details><summary>When do I pay?</summary><p>Only if you choose a plan. During the launch offer the full analysis is free for everyone until 31 January 2027. Plans are paid securely through Razorpay by UPI, card or netbanking; monthly plans renew by Autopay, which you can turn off any time from your dashboard. The ₹9 pay-as-you-go is a one-time payment.</p></details>
<details><summary>Is it all free right now?</summary><p>Yes. The full analysis is free for everyone until 31 January 2027. Members who joined before 23 December 2026 keep unlimited reading for life, and members who joined from 23 to 31 December 2026 keep it free until 31 March 2027. Member Cards are free during launch too. After launch, free members get 3 full analyses free, then unlimited reading with the ₹5 a month Chai Pass or any Founding plan.</p></details>
<details><summary>How does the wallet work?</summary><p>You get ₹5 for every new friend who signs in with your link (up to 20 friends). Use it for the ₹9 pay-as-you-go (2 IPO picks) or towards any plan. Wallet credit is not cash and cannot be withdrawn.</p></details>
<details><summary>What exactly am I paying for?</summary><p>Convenience and data: unlimited reading, alerts, downloadable Study Packs, a watchlist, Excel and an ad-free view. Founding Plus adds a yearly ₹500 discount on our firm's professional services. IPO Atlas does not sell recommendations or tips.</p></details>
<details><summary>How do I use the ₹500 Founding Plus voucher?</summary><p>Once a year, quote your Member No. when you send an enquiry on our <a href="/services/">Services page</a>. ₹500 comes off that service's fee. It cannot be exchanged for cash.</p></details>
<details><summary>How do the monthly limits work?</summary><p>The Founding Pass includes 5 Study Packs and 5 allotment alerts each calendar month; unused ones do not carry over, and the count resets on the 1st. Need more? Use pay-as-you-go (₹9 for 2 IPO picks: Study Pack, full analysis and allotment alert until each lists), or move to Founding Plus for unlimited. Your dashboard shows how many you have left.</p></details>
<details><summary>Can I cancel?</summary><p>Yes, any time, from your account. See our <a href="/refund/">refund and cancellation policy</a>.</p></details>
<details><summary>Is my payment safe?</summary><p>Payments will run through a regulated payment gateway. IPO Atlas never sees or stores your card or UPI PIN.</p></details>
</div>
<p class="small">IPO Atlas is information and education, not investment advice. Operated by Sinha &amp; Sinha Associates, Kolkata.</p>
</div>
<style>.fhero2{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:24px;align-items:center;background:linear-gradient(135deg,#0d2b27,#16443d);color:#e8f4f0;border-radius:20px;padding:30px;margin-top:4px}
.fhero2 h2{font:700 clamp(30px,4vw,44px) 'Source Serif 4',Georgia,serif;color:#fff;margin:6px 0 8px}.fhero2 h2:after{display:none}.fhero2 h2 span{color:#f3c56b}.fl{letter-spacing:.14em;font-size:12px;color:#d9a441;font-weight:700}
.fbarw{margin:16px 0}.ebird{display:inline-block;margin:14px 0 4px;padding:7px 14px;border-radius:18px;background:rgba(243,197,107,.14);border:1px solid rgba(243,197,107,.45);color:#f3dfb0;font:600 13.5px Inter,sans-serif}.ebird b{color:#f3c56b}.fbar{height:10px;background:rgba(255,255,255,.12);border-radius:6px;overflow:hidden;margin-bottom:6px}.fbar i{display:block;height:10px;width:0;background:linear-gradient(90deg,#3FA586,#d9a441);border-radius:6px;transition:width .8s}.fbarw span{font-size:14px;color:#cfe3dc}.fbarw b{color:#f3c56b;font-size:18px}
.fhero2 .small{color:#a9cdc1!important}.fbadge{display:grid;place-items:center}.fb-ring{width:200px;height:200px;border-radius:50%;display:grid;place-items:center;align-content:center;background:radial-gradient(circle at 35% 30%,#1d4a42,#0b2420);box-shadow:0 0 0 4px #0d2b27,0 0 0 7px #d9a441,0 20px 50px rgba(0,0,0,.35);text-align:center}
.fb-ring span{color:#d9a441;font-size:40px;line-height:1}.fb-ring b{color:#fff;font:700 22px 'Source Serif 4',serif;letter-spacing:.12em}.fb-ring small{color:#f3c56b;letter-spacing:.3em;font-size:12px}
@media(max-width:760px){.fhero2{grid-template-columns:1fr;padding:22px}.fb-ring{width:140px;height:140px}.fb-ring b{font-size:16px}}
.jbtn{display:inline-block;background:#3FA586;color:#fff;border:0;border-radius:22px;padding:9px 16px;font:600 14px Inter,sans-serif;cursor:pointer;text-decoration:none;white-space:nowrap}.jbtn:hover{background:#358f74}.jbtn.big{padding:13px 24px;font-size:16px;background:#d9a441;color:#0d2b27}.jbtn.big:hover{background:#e6b65a}.jbtn.ghost{background:#fff;color:#1f7a63;border:1px solid #3FA586}.jbtn.wa{background:#25D366}
.fdone .badge{display:inline-block;background:#d9a441;color:#0d2b27;font-weight:800;border-radius:20px;padding:7px 14px;letter-spacing:.04em}.fdone p{margin:10px 0 0}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:12px}.pl{position:relative;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;display:flex;flex-direction:column}.pl ul{padding-left:18px;margin:10px 0 14px;flex:1;font-size:14px;line-height:1.7;color:#3d5a53}
.pn{font-weight:700}.pp{font:700 30px 'Source Serif 4',serif;margin:4px 0}.pp small{font:500 13px Inter,sans-serif;color:var(--mute)}.pl.gold{border:2px solid #d9a441;box-shadow:0 12px 30px rgba(217,164,65,.18)}.tagr{position:absolute;top:-11px;right:14px;background:#d9a441;color:#0d2b27;font-size:11px;font-weight:800;border-radius:10px;padding:3px 9px;letter-spacing:.06em}.fpp{background:#fff7e6;border-radius:8px;padding:6px 10px;font-size:13px}
.refl{display:flex;gap:8px;flex-wrap:wrap}.refl input{flex:1;min-width:220px;padding:10px;border:1px solid #d9e4e0;border-radius:10px;font:600 14px Inter,sans-serif}.refp{display:flex;gap:10px;align-items:center;margin-top:12px}.rdots{display:flex;gap:5px}.rdots i{width:16px;height:16px;border-radius:50%;background:#e3ece8}.rdots i.on{background:#3FA586}
.paynote{background:#fff7e6;border:1px solid #f0d49a;border-left:4px solid #d9a441;border-radius:12px;padding:12px 16px;margin:0 0 16px;font-size:14px;line-height:1.6;color:#5a4a26}.paynote b{color:#0d2b27}
.pl .jbtn{white-space:normal;text-align:center}
.launch{background:#fff7e6;border:1px solid #f0d49a;border-radius:12px;padding:12px 16px;margin:18px 0 0}
.cardsec{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:24px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px}
.ck{padding-left:20px;line-height:1.8;color:#3d5a53}@media(max-width:760px){.cardsec{grid-template-columns:1fr}}
.mcard{position:relative;max-width:420px;aspect-ratio:1.586;border-radius:18px;padding:22px 24px;color:#fff;background:linear-gradient(135deg,#0d2b27,#1d5a50);box-shadow:0 0 0 3px #d9a441 inset,0 18px 40px rgba(13,43,39,.35);display:flex;flex-direction:column;justify-content:space-between}
.mcard.demo{transform:rotate(-3deg)}.mc1{display:flex;justify-content:space-between;align-items:center}.mc1 span{font:700 24px 'Source Serif 4',Georgia,serif}.mc1 i{font-style:normal;color:#f3c56b}.mc1 small{color:#d9a441;letter-spacing:.3em;font-weight:700;font-size:11px}
.mc2{font:700 34px 'Source Serif 4',Georgia,serif;letter-spacing:.04em}.mc3{display:flex;justify-content:space-between;color:#cfe3dc;font-size:13px}.mc4{position:absolute;top:58px;left:24px;color:#d9a441;font-weight:700;font-size:12px;letter-spacing:.1em}
.wal{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}.wal div{background:#f3f8f6;border-radius:12px;padding:10px 12px}.wal b{display:block;font:700 20px 'Source Serif 4',serif;color:#0d2b27}
@media(max-width:560px){.wal{grid-template-columns:1fr}}
.faq2 details{border-bottom:1px solid var(--line);padding:10px 0}.faq2 details:last-child{border-bottom:0}.faq2 summary{cursor:pointer;font-weight:600}.faq2 p{margin:8px 0 0;color:#3d5a53}
#jtoast{display:none;position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#0d2b27;color:#fff;border:1px solid #d9a441;border-radius:12px;padding:12px 16px;z-index:90;max-width:min(520px,92vw);box-shadow:0 12px 30px rgba(0,0,0,.25)}#jtoast.bad{border-color:#e08a7a}#jtoast a{color:#f3c56b}</style>
<script src="/js/supabase.js"></script><script src="/js/join.js?v=1229y" defer></script>"""
write("join/index.html", page("join/", "Join IPO Atlas: Founding Pass early-bird price ₹49 a month | IPO Atlas",
 "Join IPO Atlas free, or get the Founding Pass at the early-bird price of ₹49 a month (join by 31 March 2027): allotment alerts, Study Packs, watchlist and more.",
 "Join IPO Atlas", "Free to explore, free to join, and the full toolkit for less than a coffee a month.", body, "Join", EXTRA + JOIN_NO_CSS))
print("join ok")

# ---------- /my/ personal member dashboard (Founding / Atlas Pass, Founding Plus) ----------
MYCSS = """<meta name="robots" content="noindex,nofollow"><style>
.pkpick{background:#e3f4ec;border:1px solid #cfe6db;border-radius:12px;padding:12px 14px;margin:0 0 14px}.pkpick h3{margin:0 0 4px}.pkpick select{max-width:100%;min-width:240px}
.jbtn{display:inline-block;background:#0d2b27;color:#fff;border:1px solid #0d2b27;border-radius:10px;padding:10px 16px;font:600 14px Inter,sans-serif;cursor:pointer;text-decoration:none;min-height:44px}
.jbtn.big{padding:13px 22px;font-size:15px}.jbtn.sm{padding:6px 10px;min-height:36px;font-size:13px}.jbtn.ghost{background:#fff;color:#0d2b27}
.lnk{background:none;border:0;color:#1f7a63;font:600 13px Inter,sans-serif;cursor:pointer;padding:6px 4px;text-decoration:underline;min-height:32px}
.myhero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:20px;align-items:center;background:linear-gradient(135deg,#0d2b27,#1d5a50);color:#fff;border-radius:18px;padding:22px 24px;margin:0 0 14px;box-shadow:0 0 0 2px #d9a441 inset}
.myhero h2{font:700 28px 'Source Serif 4',Georgia,serif;margin:2px 0 10px;color:#fff}
.chips{display:flex;gap:6px;flex-wrap:wrap}.chip{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}.chip.gold{background:#d9a441;color:#0d2b27;border-color:#d9a441}
.mytiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.mytiles div{background:rgba(255,255,255,.1);border-radius:12px;padding:10px 12px}.mytiles span{display:block;font-size:12px;color:#cfe3dc}.mytiles b{display:block;font:700 22px 'Source Serif 4',serif;color:#fff}.mytiles small{font-size:11px;color:#f3c56b}
.mytabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;position:sticky;top:64px;z-index:5;background:var(--bg,#f6faf8);padding:6px 0}.mytabs a{background:#fff;border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-weight:600;font-size:13px;color:#0d2b27;text-decoration:none}
#my .card{margin:0 0 16px}.sechd{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.sechd h2{margin:0;font:700 21px 'Source Serif 4',serif}
#my h3{font:700 17px 'Source Serif 4',serif;margin:18px 0 8px}
.addw{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.addw select{flex:1;min-width:220px;padding:10px;border:1px solid #d9e4e0;border-radius:10px;font:500 14px Inter,sans-serif;min-height:44px}
.wrow{display:flex;justify-content:space-between;gap:12px;align-items:center;border-top:1px solid var(--line);padding:10px 0}.wrow a{color:#0d2b27}.wact{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.tag{display:inline-block;background:#eef5f2;border-radius:999px;padding:3px 9px;font-size:12px;font-weight:600}.tag.ok{background:#e3f4ec;color:#1f7a63}
.sumrow,.bgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 12px}.sumrow div,.bgrid div{background:#f3f8f6;border-radius:12px;padding:10px 12px}.sumrow span,.bgrid span{display:block;font-size:12px;color:#5b7a72}.sumrow b,.bgrid b{display:block;font:700 19px 'Source Serif 4',serif;color:#0d2b27}.bgrid small{font-size:12px;color:#5b7a72}
.g{color:#1f7a63}.r{color:#b23a30}.nowrap{white-space:nowrap}.tw{overflow-x:auto}#my table{width:100%;border-collapse:collapse;font-size:14px}#my th{text-align:left;font-size:12px;color:#fff;background:#0d2b27;border-bottom:1px solid var(--line);padding:8px}#my td{border-bottom:1px solid var(--line);padding:8px;vertical-align:top}
.af{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;background:#f3f8f6;border-radius:12px;padding:14px;margin:0 0 14px}.af label{display:flex;flex-direction:column;font-size:12px;font-weight:600;color:#3d5a53;gap:4px}.af input,.af select{padding:9px;border:1px solid #d9e4e0;border-radius:8px;font:500 14px Inter,sans-serif;min-height:42px}.af .wide{grid-column:1/-1}
.cardrow{display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:20px;align-items:center;margin:6px 0 6px}
.mcard{position:relative;aspect-ratio:1.586;border-radius:18px;padding:20px 22px;color:#fff;background:linear-gradient(135deg,#0d2b27,#1d5a50);box-shadow:0 0 0 3px #d9a441 inset,0 14px 30px rgba(13,43,39,.3);display:flex;flex-direction:column;justify-content:space-between}
.mc1{display:flex;justify-content:space-between;align-items:center}.mc1 span{font:700 22px 'Source Serif 4',Georgia,serif}.mc1 i{font-style:normal;color:#f3c56b}.mc1 small{color:#d9a441;letter-spacing:.3em;font-weight:700;font-size:11px}.mc2{font:700 30px 'Source Serif 4',Georgia,serif}.mc3{display:flex;justify-content:space-between;color:#cfe3dc;font-size:13px}.mc4{position:absolute;top:54px;left:22px;color:#d9a441;font-weight:700;font-size:12px;letter-spacing:.1em}
.refl{display:flex;gap:8px;flex-wrap:wrap}.refl input{flex:1;min-width:200px;padding:10px;border:1px solid #d9e4e0;border-radius:10px;font:600 13px Inter,sans-serif}
.plist{padding-left:18px;line-height:1.9}.mylock{text-align:center;padding:30px 22px}.mylock h2{font:700 24px 'Source Serif 4',serif}
.lockgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;text-align:left;margin:16px auto;max-width:760px}.lockgrid div{background:#f3f8f6;border-radius:12px;padding:12px 14px;filter:none}.lockgrid b{display:block}.lockgrid span{font-size:13px;color:#5b7a72}
.evl,.nwl{list-style:none;padding:0;margin:0}.evl li{display:flex;gap:12px;border-top:1px solid var(--line);padding:8px 0}.evd{flex:0 0 120px;color:#5b7a72;font-size:13px}.nwl li{border-top:1px solid var(--line);padding:9px 0}.nwl a,.evl a{color:#0d2b27}
.pbar{display:inline-block;width:60px;height:6px;background:#e3ece8;border-radius:3px;vertical-align:middle;overflow:hidden}.pbar i{display:block;height:100%}.pbar i.u{background:#1f9d6b}.pbar i.d{background:#d4553f}
.tgl{display:inline-flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;min-height:44px}.tgl input{width:22px;height:22px;accent-color:#1f7a63}
@media(max-width:640px){#portbox thead{display:none}#portbox .pt tr{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;border-bottom:1px solid var(--line);padding:10px 0}#portbox .pt td{border:0;padding:2px 0}#portbox .pt td:first-child{grid-column:1/-1}.evd{flex-basis:90px}}
.sr{position:absolute;left:-9999px}
#mytoast{display:none;position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#0d2b27;color:#fff;border:1px solid #d9a441;border-radius:12px;padding:12px 16px;z-index:90;max-width:min(520px,92vw)}#mytoast.bad{border-color:#e08a7a}
@media(max-width:860px){.myhero{grid-template-columns:1fr}.mytiles,.sumrow,.bgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.af{grid-template-columns:1fr 1fr}.cardrow{grid-template-columns:1fr}.lockgrid{grid-template-columns:1fr}.wrow{flex-direction:column;align-items:flex-start}.wact{justify-content:flex-start}}
@media(max-width:480px){.af{grid-template-columns:1fr}}
@media(max-width:640px){#appbox thead,#bill thead{display:none}#appbox tr,#bill tbody tr{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;border-bottom:1px solid var(--line);padding:10px 0}#appbox td,#bill td{border:0;padding:2px 0}#appbox td:first-child{grid-column:1/-1}#appbox td:last-child{grid-column:1/-1}.mytabs{top:56px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
.briefs{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin:16px 0}.brief{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;text-decoration:none;color:var(--ink);transition:border-color .15s,box-shadow .15s}.brief:hover{border-color:#3FA586;box-shadow:0 6px 18px rgba(15,46,42,.08)}
.brief .bh{display:flex;align-items:center;gap:8px;margin-bottom:8px}.brief .bh span{font-size:20px}.brief .bh b{font:700 17px "Source Serif 4",serif;flex:1}.brief .bh em{font-style:normal;font-size:13px;font-weight:600;color:#1f7a63}.brief .bn{margin:0 0 6px;font-size:14.5px}.brief ul{margin:4px 0 0;padding-left:18px;font-size:13.5px;color:var(--mute)}.brief .g{color:#1f7a63}.brief .r{color:#b4412f}
.mback{margin:14px 0 4px}.mback a{font-weight:600;color:#1f7a63;text-decoration:none}
</style><script src="/js/supabase.js"></script><script src="/js/my.js?v=1230q" defer></script>"""
write("my/index.html", page("my/", "My dashboard | IPO Atlas",
 "Your IPO Atlas member dashboard: news and dates for your IPOs, portfolio and exports, watchlist and alerts, applications, membership and Study Packs.",
 "My dashboard", "Everything for your IPOs and your membership, in one place.", '<div id="my"></div><div id="mytoast" role="status" aria-live="polite"></div>', "My dashboard", MYCSS))
for sl, tb, ttl, sub in [("news","news","My news & dates","Key dates and sourced updates for the IPOs you follow."),("watchlist","watch","Watchlist & alerts","Every IPO you follow, its dates, and your allotment and listing alerts."),("applications","apps","Applications & holdings","Applications for you and family, money blocked, refunds and allotment."),("portfolio","port","Portfolio","Holdings, value, gains, holding period and gains by financial year."),("membership","bill","Membership & billing","Your plan, renewal, Member Card, payments, receipts and wallet."),("study-packs","perks","Study Packs & perks","Your Study Packs and member perks.")]:
    write(f"my/{sl}/index.html", page(f"my/{sl}/", f"{ttl} | My dashboard | IPO Atlas", sub, ttl, sub,
      f'<div id="my" data-tab="{tb}"></div><div id="mytoast" role="status" aria-live="polite"></div>', ttl, MYCSS))
print("my ok")
PROFCSS = """<style>.pgrid{display:grid;grid-template-columns:280px 1fr;gap:18px;align-items:start}.pside{text-align:center}.pav{width:84px;height:84px;border-radius:50%;margin:4px auto 10px;display:flex;align-items:center;justify-content:center;font:700 30px "Source Serif 4",serif;color:#0d2b27;background:linear-gradient(135deg,#f3c56b,#d9a441)}
.pside h2{margin:0 0 2px;font:700 21px "Source Serif 4",serif}.ptag{display:inline-block;background:#0d2b27;color:#f3c56b;border-radius:20px;padding:4px 12px;font:700 12px Inter,sans-serif;margin:6px 0}
.pform h2{margin:0 0 4px;font:700 21px "Source Serif 4",serif}.pform label{display:block;font-size:13px;color:var(--mute);margin:12px 0 0}.pform input,.pform select{display:block;width:100%;margin-top:4px;padding:10px;border:1px solid #d9e4e0;border-radius:10px;font:inherit;font-size:15px;color:var(--ink);background:#fff}
.pform input.ro{background:#f3f6f5;color:#5b6f69}.pf2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.pbtn{display:inline-block;margin-top:16px;background:#3FA586;color:#fff;border:0;border-radius:22px;padding:10px 22px;font:600 15px Inter,sans-serif;cursor:pointer;text-decoration:none}.pbtn.ghost{background:#fff;color:#b4412f;border:1px solid #e6c3bb;margin-top:8px}
.pdel{margin-top:18px}.pdel summary{cursor:pointer}.err{color:#b4412f}.ok{color:#1f7a63;font-weight:600}
@media(max-width:760px){.pgrid,.pf2{grid-template-columns:1fr}}</style><script src="/js/supabase.js"></script><script src="/js/profile.js?v=1229za" defer></script>"""
write("my/profile/index.html", page("my/profile/", "My profile | IPO Atlas",
 "Your IPO Atlas member profile: your name, date of birth and education, visible only to you.",
 "My profile", "Your details, visible only to you.", '<div id="prof"><p class="small">Loading your profile…</p></div>', "My profile", PROFCSS))
# ---------------- Learn (available soon) ----------------
LEARNCSS = """<style>.lgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}.lc{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;position:relative}
.lc h3{margin:0 0 6px;font:700 19px "Source Serif 4",serif}.lc .ic{font-size:26px}.soonb{position:absolute;top:14px;right:14px;font:700 10px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;background:#f3c56b;color:#0d2b27;border-radius:10px;padding:3px 8px}
.lc ul{margin:8px 0 0;padding-left:18px;font-size:14px;color:var(--mute)}.lban{background:linear-gradient(90deg,#123b35,#0d2b27);color:#e6f2ee;border-radius:14px;padding:16px 18px;margin-bottom:16px}.lban b{color:#f3c56b}</style>"""
LC = [("","Videos","Short explainers on how IPOs work and what each week's issues look like.",["Weekly IPO preview","Listing-day recap","60-second explainers"]),
 ("","Podcasts","Audio briefings you can listen to on the go.",["IPO Atlas Briefings","Conversations with practitioners"]),
 ("","Peer reviews","What investors and professionals think, published only with their written consent.",["Member reviews of IPO Atlas","Practitioner views on IPO due diligence"]),
 ("","Peer write-ups","Longer notes from chartered accountants, company secretaries and analysts.",["Reading a DRHP","Understanding anchor investors","Valuation basics"]),
 ("","SEBI guidelines","Plain-language notes on the rules that govern Indian IPOs, with links to the official SEBI text.",["ICDR Regulations: what they require","Retail and HNI categories","UPI mandate and ASBA rules"]),
 ("","Stock exchange guidelines","How NSE and BSE run IPO bidding, allotment and listing, with links to official circulars.",["Bidding hours and cut-off","Pre-open session on listing day","SME platform rules"])]
body = '<div class="lban"><b>Available soon.</b> We are building a learning library on IPOs and the Indian markets. Everything here will be for information and education only, not investment advice.</div><div class="lgrid">' + "".join(
  f'<div class="lc"><span class="soonb">Available soon</span><div class="ic" aria-hidden="true">{i}</div><h3>{t}</h3><p class="small">{d}</p><ul>' + "".join(f"<li>{x}</li>" for x in L) + "</ul></div>" for i, t, d, L in LC) + \
  '</div><div class="card" style="margin-top:16px"><p style="margin:0">Want to read something now? Start with our <a href="/guides/">IPO guides</a>, the <a href="/ipo-news/">IPO news</a> page and <a href="/podcast/">Briefings</a>. Members will get an email when the library opens.</p></div><div id="presslearn"></div>'
write("learn/index.html", page("learn/", "Learn about IPOs: videos, podcasts, SEBI and exchange guidelines (available soon) | IPO Atlas",
 "A learning library on Indian IPOs: videos, podcasts, peer reviews and write-ups, SEBI and stock exchange guidelines. Available soon.",
 "Learn", "Videos, podcasts, peer write-ups and the rules behind Indian IPOs. Available soon.", body, "Learn", LEARNCSS))

# ---------------- 404: branded page for any missing address (GitHub Pages serves /404.html) ----------------
body = """<div class="card" style="max-width:720px"><p style="font-size:17px;margin:0 0 10px">We couldn't find that page. The link may be old, or the address may have a typo.</p>
<p style="margin:0 0 14px">Search for a company or page here:</p>
<form action="/" onsubmit="event.preventDefault();var g=document.querySelector('.gs input');if(g){g.value=this.q.value;g.focus();g.dispatchEvent(new Event('input',{bubbles:true}))}" style="display:flex;gap:8px;flex-wrap:wrap"><input name="q" type="search" placeholder="Company name, e.g. Transline" aria-label="Search IPOs and pages" style="flex:1;min-width:220px;padding:11px 12px;border:1px solid #CFE9EB;border-radius:10px;font:inherit"><button type="submit" style="background:#0E7C86;color:#fff;border:0;border-radius:10px;padding:11px 18px;font-weight:600;cursor:pointer">Search</button></form>
<p style="margin:18px 0 6px"><b>Popular pages</b></p>
<ul style="line-height:1.9;margin:0;padding-left:18px"><li><a href="/">Home: IPO calendar and listings</a></li><li><a href="/upcoming-ipo/">Upcoming IPOs</a></li><li><a href="/subscription/">Live subscription</a></li><li><a href="/ipo-allotment-status/">Allotment status</a></li><li><a href="/ipo-news/">IPO news and updates</a></li><li><a href="/reports/">IPO market report</a></li></ul>
<p class="small" style="margin:16px 0 0">Still stuck? Write to <a href="mailto:contact@ipoatlas.in">contact@ipoatlas.in</a>.</p></div>
<script>(function(){var m=location.pathname.match(/\\/ipo\\/([a-z0-9-]+)/);if(m){var q=document.querySelector('form input[name=q]');if(q)q.value=m[1].replace(/-/g,' ')}})();</script>"""
_p404 = page("404/", "Page not found | IPO Atlas", "The page you were looking for isn't here. Search IPO Atlas or open a popular page.",
 "Page not found", "Search for the company or page you wanted, or start from one of these.", body, "Page not found", EXTRA)
_p404 = _p404.replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"', 1)
open(os.path.join(ROOT, "404.html") if "ROOT" in globals() else "404.html", "w", encoding="utf-8").write(_p404)
