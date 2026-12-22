NORM=r"""const __iso=/^\d{4}-\d{2}-\d{2}$/;const __today=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
 (d.upcoming||[]).forEach(u=>{if(!__iso.test(u.open||'')||!__iso.test(u.close||''))return;
  if(__today<u.open)u.status='Upcoming';else if(__today<=u.close)u.status='Open';else if(!__iso.test(u.listing||'')||__today<u.listing)u.status='Closed, awaiting listing';else u.status='Listed (data updating)'});
 d.__today=__today;"""
# index
p='index.html';h=open(p).read()
h=h.replace("const boot=d=>{D=d;window.__D=d;","const boot=d=>{"+NORM+"D=d;window.__D=d;",1)
strip='''<section id="today" style="padding-top:22px;padding-bottom:0"><div class="wrap"><div class="todaybar" id="todaybar"></div></div></section>
<style>.todaybar{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}.todaybar .tchip{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:10px 14px;min-width:180px;flex:1}.todaybar .tchip b{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}.todaybar .tchip span{font-size:15px;font-weight:600}.todaybar .tchip.hot{border-color:var(--mint);box-shadow:0 0 0 1px var(--mint)}.todaybar .tchip a{color:inherit}</style>
'''
i=h.index('<section id="why"');h=h[:i]+strip+h[i:]
js=r'''
<script>
(function(){const go=()=>{if(!window.__D)return setTimeout(go,300);const D=window.__D,T=D.__today,U=D.upcoming||[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=s=>String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const lk=u=>`<a href="ipo/${slug(u.name)}/">${esc(u.name)}</a>`;
 const nextWork=d=>{const x=new Date(d+'T00:00:00');do{x.setDate(x.getDate()+1)}while([0,6].includes(x.getDay()));return x.toISOString().slice(0,10)};
 const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const dm=s=>`${+s.slice(8)} ${MO[+s.slice(5,7)-1]}`;
 const iso=/^\d{4}-\d{2}-\d{2}$/;
 const opens=U.filter(u=>u.open===T),closes=U.filter(u=>u.close===T),allot=U.filter(u=>iso.test(u.close||'')&&nextWork(u.close)===T),lists=U.filter(u=>u.listing===T);
 const nextL=U.filter(u=>iso.test(u.listing||'')&&u.listing>T).sort((a,b)=>a.listing.localeCompare(b.listing))[0];
 const ch=[];const add=(t,arr,hot)=>{if(arr.length)ch.push(`<div class="tchip${hot?' hot':''}"><b>${t}</b><span>${arr.map(lk).join(', ')}</span></div>`)};
 add('Opens today',opens,true);add('Last day to bid',closes,true);add('Allotment today',allot);add('Lists today',lists,true);
 if(nextL)ch.push(`<div class="tchip"><b>Next listing</b><span>${lk(nextL)} · ${dm(nextL.listing)}</span></div>`);
 const op=U.filter(u=>u.status==='Open').length;ch.push(`<div class="tchip"><b>Open for bidding now</b><span>${op} IPO${op===1?'':'s'}</span></div>`);
 const el=document.getElementById('todaybar');if(el)el.innerHTML=`<div class="tchip" style="flex:0 0 auto;background:#11332e;color:#fff;border-color:#11332e"><b style="color:#a9cdc1">Today</b><span>${dm(T)}</span></div>`+ch.join('')};go()})();
</script>
'''
k=h.rindex('</body>');h=h[:k]+js+h[k:]
open(p,'w').write(h)
# premium
p='premium.html';h=open(p).read()
h=h.replace("const boot=d=>{D=d;","const boot=d=>{"+NORM+"D=d;window.__D=d;",1)
since=r'''
<script>
(function(){const go=()=>{if(!window.__D)return setTimeout(go,300);const D=window.__D;let last=null;try{last=localStorage.getItem('ipoatlas_lastvisit')}catch(e){}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ch=(D.changes||[]).filter(c=>!last||c.time>last);const box=document.createElement('div');box.className='plain';box.style.cssText='margin-top:14px;background:#11332e;color:#e8f4f0;border:1px solid var(--mint)';
 if(last&&ch.length){box.innerHTML=`<b>Since your last visit</b> (${esc(last.slice(0,16).replace('T',' '))}): ${ch.length} update${ch.length>1?'s':''}<ul style="margin:6px 0 0;padding-left:18px">${ch.slice(0,5).map(c=>`<li><b>${esc(c.name)}</b>: ${esc(c.text)}${c.effect?' <i>'+esc(c.effect)+'</i>':''}</li>`).join('')}</ul>${ch.length>5?'<a href="#outlook" style="color:#f3c56b">See all changes</a>':''}`}
 else if(last){box.innerHTML='<b>You are up to date.</b> Nothing new since your last visit; data refreshes through each market day.'}
 else{box.innerHTML='<b>Welcome to the full analysis.</b> Next time, this box shows exactly what changed since your last visit.'}
 const hw=document.querySelector('header .wrap');if(hw)hw.appendChild(box);
 const now=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,16)+'+05:30';try{localStorage.setItem('ipoatlas_lastvisit',now)}catch(e){}};go()})();
</script>
'''
k=h.rindex('</body>');h=h[:k]+since+h[k:]
open(p,'w').write(h)
print('ok')
