import re
p='index.html';h=open(p).read()
def cut(a,b):
    global h
    i=h.index(a);j=h.index(b,i)+len(b);return i,j
# 1 hero copy + right card
h=h.replace('<h1 id="headline">Every Indian mainboard IPO, from draft filing to listing</h1>','<h1 id="headline">See what is really behind every IPO, before you bid.</h1>')
h=re.sub(r'<p class="sub" id="sub">[^<]*</p>','<p class="sub" id="sub">Atlas scores from 14 power points, valuation against listed peers, listing outlook, and what 20+ brokerages and analysts are saying, weighed by credibility. Free with an IPO Atlas account.</p>\n   <div class="herocta"><button class="btn big" type="button" data-open="signin">Unlock the full analysis, free</button><a class="btn ghostw big" href="#calendar">This week\'s IPOs</a></div>\n   <p class="small" style="color:#a9cdc1;margin-top:10px">No card, no password: sign in with your email in 30 seconds.</p>',h,1)
i,j=cut('<div class="plan">','<a class="btn" href="#pricing">See plans</a>\n  </div>')
h=h[:i]+'''<div class="plan" id="teaser">
   <div class="small" style="color:#a9cdc1;letter-spacing:.06em;text-transform:uppercase">This week's scoreboard</div>
   <div id="tlist"></div>
   <button class="btn" type="button" data-open="signin">Reveal the scores</button>
  </div>'''+h[j:]
# 2 premium section -> members section
i,j=cut('<section id="premium">','</div></section>')
h=h[:i]+'''<section id="premium"><div class="wrap">
 <h2>What members see on every IPO</h2>
 <p class="lede">The same deep-dive a full-time analyst would build, refreshed through every market day. Create a free account to open it.</p>
 <div class="feat">
  <div class="card"><b><span class="ico">◎</span> 9-test score</b><span>Fundamentals, valuation, demand, governance and sector momentum, combined into one score out of 100.</span></div>
  <div class="card"><b><span class="ico">₹</span> Price check</b><span>P/E and P/B against listed peers, a fair price at the peer multiple, and how much headroom the band leaves.</span></div>
  <div class="card"><b><span class="ico">↗</span> Listing outlook</b><span>Institutional demand, subscription and the market mood, rolled into a Positive, Neutral or Weak outlook.</span></div>
  <div class="card"><b><span class="ico">✦</span> Analyst consensus</b><span>Every brokerage and independent view we can find, weighed by credibility, so the loudest voice is not the only one.</span></div>
  <div class="card"><b><span class="ico">⚡</span> News impact</b><span>What changed since yesterday and why it matters, in one line per update.</span></div>
  <div class="card"><b><span class="ico">◐</span> Market regime</b><span>Is the IPO market risk-on or defensive? Nine market tests decide how the scores are weighted.</span></div>
 </div>
 <div class="pwrap" id="pwrap"><div class="card preview" aria-hidden="true"><div class="picks" id="fakepicks"></div></div>
  <div class="lock"><h3>The full analysis is waiting</h3><p>Scores, price checks, listing outlook and analyst consensus for every open and upcoming IPO.</p><div class="price">Free<span class="small"> with an account</span></div><button class="btn" type="button" data-open="signin">Create free account</button></div></div>
 <div id="plive" hidden></div>
</div></section>'''+h[j:]
# 3 pricing
i,j=cut('<section id="pricing">','</div></section>')
h=h[:i]+'''<section id="pricing"><div class="wrap">
 <h2>Choose how deep you go</h2>
 <div class="plans three">
  <div class="card pcard"><div class="small">Visitor</div><div class="price">₹0</div><ul><li>IPO calendar, lot sizes and minimum investment</li><li>Pipeline from SEBI draft filing to listing</li><li>Listed-IPO tracker and sector returns</li><li>Allotment links</li></ul><a class="btn ghost" href="#calendar">Browse now</a></div>
  <div class="card pcard pro"><div class="tagline">Most popular</div><div class="small">Member</div><div class="price">Free<span class="small"> with sign-in</span></div><ul><li>Everything for visitors</li><li><b>9-test score</b> for every open and upcoming IPO</li><li><b>Price check</b> against listed peers</li><li><b>Listing outlook</b> and what changed</li><li><b>Analyst consensus</b>, weighed by credibility</li><li>Market regime, sector and market tests</li></ul><button class="btn" type="button" data-open="signin">Join free</button></div>
  <div class="card pcard"><div class="tagline amber">Coming soon</div><div class="small">Expert Panel</div><div class="price">Paid<span class="small"> · launching soon</span></div><ul><li>Everything for members</li><li>Expert panel <b>video breakdowns</b> of major IPOs</li><li>Live sessions and Q&amp;A</li><li>Priority alerts</li></ul><button class="btn ghost" type="button" id="wl">Join the waitlist</button><p class="small" id="wlmsg" role="status" style="margin:8px 0 0"></p></div>
 </div>
</div></section>'''+h[j:]
# 4 nav labels
h=h.replace('<a href="#premium">Premium data</a><a href="#pricing">Pricing</a>','<a href="#premium">Full analysis</a><a href="#pricing">Membership</a>')
# 5 extra css
css='''<style>
.herocta{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}.btn.big{padding:14px 24px;font-size:16px}.btn.ghostw{background:transparent;border:1px solid rgba(255,255,255,.45);color:#fff}
.tl{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1)}.tl b{color:#fff;font-size:15px}.tl span{color:#a9cdc1;font-size:12.5px}
.lockpill{flex:none;font:700 13px Inter,sans-serif;color:#0f2e2a;background:linear-gradient(90deg,#f3c56b,#e8a93a);border-radius:20px;padding:5px 11px;filter:none}
.cd{display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#b4412f;background:#fbe9e5;border-radius:10px;padding:2px 8px}
.ico{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--mintS);color:#1f6b55;margin-right:6px;font-size:14px}
.plans.three{max-width:none;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.tagline{align-self:flex-start;font-size:12px;font-weight:700;color:#fff;background:var(--mint);border-radius:12px;padding:3px 10px}.tagline.amber{background:#d99a2b}
.fp{padding:18px;border:1px solid var(--line);border-radius:14px}.fp .rg2{font:700 30px "Source Serif 4",serif}
</style>
'''
h=h.replace('<section id="calendar">',css+'<section id="calendar">',1)
# 6 teaser, countdown, fake picks script (public data only)
js=r'''
<script>
(function(){const run=()=>{if(!window.__D){return setTimeout(run,300)}const D=window.__D,U=D.upcoming||[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const left=c=>{if(!c)return '';const t=new Date(c+'T17:00:00+05:30')-new Date();if(t<=0)return '';const d=Math.floor(t/864e5),hh=Math.floor(t%864e5/36e5),m=Math.floor(t%36e5/6e4);return d?`${d}d ${hh}h`:`${hh}h ${m}m`};
 const act=U.filter(u=>u.status==='Open'||u.status==='Upcoming').concat(U.filter(u=>/awaiting/i.test(u.status))).slice(0,5);
 const tl=document.getElementById('tlist');if(tl)tl.innerHTML=act.map(u=>`<div class="tl"><div><b>${esc(u.name)}</b><br><span>${esc(u.status)}${u.status==='Open'&&left(u.close)?' · closes in '+left(u.close):u.status==='Upcoming'?' · opens '+esc(u.open):''}</span></div><span class="lockpill">Score 🔒</span></div>`).join('');
 const fk=document.getElementById('fakepicks');if(fk)fk.innerHTML=act.slice(0,3).map((u,i)=>`<div class="fp"><div class="small">#${i+1}</div><div class="rg2">${70-i*9}</div><b>${esc(u.name)}</b><p class="small">Strong on fundamentals and price · P/E vs peer −24% · Fair price Rs 562 · Analysts positive (8)</p><p class="small">Institutions bid heavily on the final day, lining up with the analyst view...</p></div>`).join('');
 document.querySelectorAll('#calbody tr').forEach((tr,k)=>{});
 const tick=()=>{U.filter(u=>u.status==='Open').forEach(u=>{const row=[...document.querySelectorAll('#calbody tr')].find(r=>r.textContent.includes(u.name));if(!row)return;let el=row.querySelector('.cd');const l=left(u.close);if(!l)return;if(!el){row.cells[1].insertAdjacentHTML('beforeend','<br><span class="cd"></span>');el=row.querySelector('.cd')}el.textContent='Closes in '+l})};tick();setInterval(tick,30000)};run()})();
</script>
'''
k=h.rindex('</body>');h=h[:k]+js+h[k:]
# expose data to teaser
h=h.replace("const boot=d=>{D=d;","const boot=d=>{D=d;window.__D=d;",1)
open(p,'w').write(h);print('ok')
