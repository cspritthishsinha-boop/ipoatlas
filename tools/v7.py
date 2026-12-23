p='index.html';h=open(p).read()
def rep(a,b,n=1):
    global h
    assert a in h,a[:70]; h=h.replace(a,b,n)
# 1 ticker markup before header
rep('<header><div class="wrap">','''<div class="tick" id="tick" aria-label="Recent IPO prices"><div class="tlab"><i></i>IPO BOARD</div><div class="tvp"><div class="ttrack" id="ttrack"></div></div><div class="tasof" id="tasof"></div></div>
<header><div class="wrap">''')
# 2 listed row: issue -> cmp line + diverging bar
old="<td class=\"num\">${fmt(r.ret)}</td></tr>`"
if old in h:
    h=h.replace(old,"<td class=\"num\"><span class=\"rbar\"><i style=\"${r.ret>=0?'left:50%;width:'+Math.min(50,r.ret/4)+'%;background:var(--up)':'right:50%;width:'+Math.min(50,-r.ret/2)+'%;background:var(--dn)'}\"></i></span>${fmt(r.ret)}</td></tr>`",1)
else: raise SystemExit('listed template not found')
# 3 calendar status pill
h=h.replace("<td>${esc(u.status)}</td>","<td><span class=\"spill ${u.status==='Open'?'open':u.status==='Upcoming'?'up':'closed'}\">${u.status==='Open'?'<i></i>':''}${esc(u.status)}</span></td>",1)
css='''<style>
:root{--up:#1f9d6b;--dn:#d4553f;--gold:#d9a441}
body{font-feature-settings:"tnum" 1,"lnum" 1}
.tick{position:sticky;top:0;z-index:40;display:flex;align-items:center;height:40px;background:#07201c;color:#d8ebe4;border-bottom:1px solid rgba(217,164,65,.35);font:500 13px Inter,sans-serif;overflow:hidden}
.tlab{flex:none;display:flex;align-items:center;gap:7px;padding:0 14px;height:100%;background:#0b2d27;color:var(--gold);font-weight:700;letter-spacing:.12em;font-size:11.5px;border-right:1px solid rgba(217,164,65,.35)}
.tlab i{width:7px;height:7px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 0 rgba(217,164,65,.7);animation:pulse 2s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(217,164,65,.6)}70%{box-shadow:0 0 0 8px rgba(217,164,65,0)}100%{box-shadow:0 0 0 0 rgba(217,164,65,0)}}
.tvp{flex:1;overflow:hidden;height:100%;mask-image:linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent)}
.ttrack{display:flex;width:max-content;height:100%;align-items:center;animation:tscroll 60s linear infinite}
.tick:hover .ttrack{animation-play-state:paused}
@keyframes tscroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.ti{display:flex;align-items:center;gap:8px;padding:0 22px;white-space:nowrap;border-right:1px solid rgba(255,255,255,.08);color:inherit;text-decoration:none}
.ti b{color:#fff;font-weight:600}.ti .px{color:#cfe3dc}.ti .ch{font-weight:700;padding:2px 7px;border-radius:6px;font-size:12px}
.ti .ch.u{color:#7fe0b5;background:rgba(31,157,107,.18)}.ti .ch.d{color:#ff9d8c;background:rgba(212,85,63,.18)}.ti .lg{color:#8fb3a8;font-size:12px}
.tasof{flex:none;padding:0 14px;color:#8fb3a8;font-size:11.5px;border-left:1px solid rgba(255,255,255,.08)}
@media (max-width:640px){.tasof{display:none}.tlab{padding:0 10px}}
@media (prefers-reduced-motion:reduce){.ttrack{animation:none}.tvp{overflow-x:auto;mask-image:none}}
.rbar{display:inline-block;position:relative;width:54px;height:6px;margin-right:8px;vertical-align:middle;background:light-dark(#eef3f1,#1b2e2a);border-radius:3px}.rbar i{position:absolute;top:0;bottom:0;border-radius:3px}.rbar:after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--mute);opacity:.5}
.spill{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;border-radius:20px;padding:3px 10px;white-space:nowrap}
.spill.open{background:rgba(31,157,107,.12);color:var(--up)}.spill.open i{width:7px;height:7px;border-radius:50%;background:var(--up);animation:pulse2 1.6s infinite}
.spill.up{background:var(--ambS);color:#a8701a}.spill.closed{background:light-dark(#eef1f0,#1d2b28);color:var(--mute)}
@keyframes pulse2{50%{opacity:.35}}
.card{transition:box-shadow .2s,transform .2s}.card:hover{box-shadow:0 10px 30px rgba(15,46,42,.10)}
header h1#headline{background:linear-gradient(92deg,#fff 0%,#fff 55%,#f3d08a 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
h2{position:relative}h2:after{content:"";display:block;width:44px;height:3px;margin-top:10px;border-radius:2px;background:linear-gradient(90deg,var(--mint),var(--gold))}
.kpis b,.score4 b{letter-spacing:-.01em}
.pos{color:var(--up)!important}.neg{color:var(--dn)!important}
</style>
'''
i=h.index('<section id="today"');h=h[:i]+css+h[i:]
js=r'''
<script>
(function(){const go=()=>{if(!window.__D)return setTimeout(go,300);const D=window.__D;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=s=>String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const L=[...D.listed].filter(r=>r.cmp!=null&&r.ret!=null).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15);
 const sg=v=>v==null?'–':(v>0?'+':'')+v.toFixed(1)+'%';
 const item=r=>`<a class="ti" href="ipo/${slug(r.name)}/"><b>${esc(r.name)}</b><span class="px">₹${(+r.cmp).toLocaleString('en-IN',{maximumFractionDigits:2})}</span><span class="ch ${r.ret>=0?'u':'d'}">${r.ret>=0?'▲':'▼'} ${sg(r.ret)}</span><span class="lg">issue ₹${(+r.issue).toLocaleString('en-IN')} · listing ${sg(r.lg)}</span></a>`;
 const html=L.map(item).join('');const t=document.getElementById('ttrack');if(t)t.innerHTML=html+html;
 const a=document.getElementById('tasof');if(a)a.textContent='Last 15 listings · prices as of '+D.as_of;
};go()})();
</script>
'''
k=h.rindex('</body>');h=h[:k]+js+h[k:]
open(p,'w').write(h);print('ok')
