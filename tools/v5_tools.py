p='index.html';h=open(p).read()
def rep(a,b):
    global h
    assert a in h,a[:60]; h=h.replace(a,b,1)
# 1 scorecard band in listed section
rep(''' <p class="lede" id="lsub">Every mainboard IPO in the window, with its listing-day move and its return to date.</p>''',''' <p class="lede" id="lsub">Every mainboard IPO in the window, with its listing-day move and its return to date.</p>
 <div class="score4" id="score4"></div>''')
# 2 tools section
tools='''<section id="tools"><div class="wrap">
 <h2>IPO tools</h2>
 <p class="lede">Work out what you need to apply, and track the dates that move prices after listing.</p>
 <div class="g2">
  <div class="card" style="padding:18px">
   <h3 style="font-size:19px">Application calculator</h3>
   <p class="small" style="margin:2px 0 12px">Pick an IPO or type the price and lot size.</p>
   <label class="small" for="cipo">IPO</label><select id="cipo" class="field"><option value="">Choose an IPO with a known lot size</option></select>
   <div style="display:flex;gap:10px"><div style="flex:1"><label class="small" for="cprice">Upper price (Rs)</label><input id="cprice" class="field" type="number" min="1" inputmode="decimal"></div><div style="flex:1"><label class="small" for="clot">Lot size (shares)</label><input id="clot" class="field" type="number" min="1" inputmode="numeric"></div></div>
   <div id="cout" class="calcout"></div>
   <p class="small">Retail investors can apply for up to Rs 2 lakh. Small HNIs (sNII) apply for more than Rs 2 lakh and up to Rs 10 lakh; big HNIs (bNII) for more than Rs 10 lakh. Always confirm the lot size in the RHP.</p>
  </div>
  <div class="card" style="padding:18px">
   <h3 style="font-size:19px">Anchor lock-in tracker</h3>
   <p class="small" style="margin:2px 0 12px">Anchor investors must hold half their shares for about 30 days after allotment and the rest for about 90 days. Lock-in endings can add selling pressure.</p>
   <div class="scroll"><table><thead><tr><th>Company</th><th>Listed</th><th>50% free (~30 days)</th><th>Rest free (~90 days)</th></tr></thead><tbody id="lockbody"></tbody></table></div>
   <p class="small">Dates are estimated from the listing date (allotment is usually two working days earlier). Check the exchange notice for exact dates.</p>
  </div>
 </div>
</div></section>
'''
rep('<section id="allot">',tools+'<section id="allot">')
rep('<a href="#allot">Allotment</a>','<a href="#tools">Tools</a><a href="#allot">Allotment</a>')
css='''<style>
.score4{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:0 0 18px}.score4 div{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:14px 16px}.score4 b{display:block;font:700 26px "Source Serif 4",serif}.score4 span{font-size:13px;color:var(--mute)}
.calcout{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 12px}.calcout div{background:var(--mintS);border-radius:12px;padding:12px}.calcout b{display:block;font-size:18px}.calcout span{font-size:12.5px;color:var(--mute)}
.calx{font-size:12px;white-space:nowrap;text-decoration:none;margin-left:4px}
</style>
'''
rep('<section id="calendar">',css+'<section id="calendar">')
js=r'''
<script>
(function(){const go=()=>{if(!window.__D)return setTimeout(go,300);const D=window.__D;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmtR=v=>'Rs '+Math.round(v).toLocaleString('en-IN');const sg=v=>(v>0?'+':'')+v;
 const L=[...D.listed].filter(r=>r.cmp!=null&&r.ret!=null).sort((a,b)=>b.date.localeCompare(a.date));
 // scorecard
 const last=L.slice(0,50),up=last.filter(r=>r.ret>0).length,avg=last.reduce((s,r)=>s+r.ret,0)/(last.length||1),lg=last.reduce((s,r)=>s+r.lg,0)/(last.length||1),neg=last.filter(r=>r.lg<0).length;
 const s4=document.getElementById('score4');if(s4)s4.innerHTML=[[`${up} / ${last.length}`,'Last 50 listings trading above issue price'],[sg(Math.round(avg*10)/10)+'%','Average return from issue price, last 50'],[sg(Math.round(lg*10)/10)+'%','Average listing-day gain, last 50'],[`${neg}`,'Of the last 50 listed below their issue price']].map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join('');
 // lock-in
 const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x};const fd=x=>x.toLocaleDateString('en-IN',{day:'numeric',month:'short'});
 const today=new Date();const rows=L.map(r=>{const allot=add(r.date,-2);return{r,a:add(allot.toISOString().slice(0,10),30),b:add(allot.toISOString().slice(0,10),90)}}).filter(x=>x.b>=today).slice(0,12);
 const lb=document.getElementById('lockbody');if(lb)lb.innerHTML=rows.map(({r,a,b})=>`<tr><td><b>${esc(r.name)}</b></td><td>${fd(new Date(r.date+'T00:00:00'))}</td><td${a<today?' class="small"':''}>${a<today?'Passed ('+fd(a)+')':fd(a)}</td><td>${fd(b)}</td></tr>`).join('')||'<tr><td colspan="4">No lock-ins ending in the next 90 days.</td></tr>';
 // calculator
 const sel=document.getElementById('cipo'),pr=document.getElementById('cprice'),lt=document.getElementById('clot'),out=document.getElementById('cout');
 if(sel){(D.upcoming||[]).filter(u=>u.lot&&u.upper).forEach(u=>sel.add(new Option(`${u.name} (Rs ${u.upper} × ${u.lot})`,u.name)));
  const calc=()=>{const p=+pr.value,l=+lt.value;if(!(p>0&&l>0)){out.innerHTML='<div><b>–</b><span>Enter a price and lot size</span></div>';return}
   const one=p*l,rmax=Math.floor(200000/one),sMin=rmax+1,sMax=Math.floor(1000000/one),bMin=sMax+1;
   out.innerHTML=[[fmtR(one),'Minimum (1 lot, '+l+' shares)'],[rmax+' lots · '+fmtR(rmax*one),'Maximum for retail (up to Rs 2 lakh)'],[sMin+' lots · '+fmtR(sMin*one),'Minimum for small HNI (sNII)'],[bMin+' lots · '+fmtR(bMin*one),'Minimum for big HNI (bNII)']].map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join('')};
  sel.addEventListener('change',()=>{const u=(D.upcoming||[]).find(x=>x.name===sel.value);if(u){pr.value=u.upper;lt.value=u.lot}calc()});[pr,lt].forEach(i=>i.addEventListener('input',calc));
  const first=(D.upcoming||[]).find(u=>u.lot&&u.upper);if(first){sel.value=first.name;pr.value=first.upper;lt.value=first.lot}calc()}
 // add-to-calendar links on calendar rows
 const g=(t,d1,d2,det)=>`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t)}&dates=${d1.replace(/-/g,'')}/${d2.replace(/-/g,'')}&details=${encodeURIComponent(det)}`;
 (D.upcoming||[]).forEach(u=>{if(!u.open||!u.close||!/^\d{4}-\d{2}-\d{2}$/.test(u.open)||u.status==='Closed, awaiting listing')return;const row=[...document.querySelectorAll('#calbody tr')].find(r=>r.cells[0]&&r.cells[0].textContent.includes(u.name));if(!row||row.querySelector('.calx'))return;
  const end=add(u.close,1).toISOString().slice(0,10);row.cells[2].insertAdjacentHTML('beforeend',` <a class="calx" target="_blank" rel="noopener" href="${g(u.name+' IPO bidding',u.open,end,'Price band '+u.band+'. Details: https://ipoatlas.in/')}" title="Add bidding dates to Google Calendar">📅 Remind me</a>`)});
};go()})();
</script>
'''
k=h.rindex('</body>');h=h[:k]+js+h[k:]
open(p,'w').write(h);print('ok')
