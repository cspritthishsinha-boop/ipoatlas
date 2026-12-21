import sys
p=sys.argv[1];h=open(p).read()
def rep(a,b):
    global h
    assert a in h,a[:60]; h=h.replace(a,b,1)
# modal becomes dynamic
i=h.index('<div class="modal" id="mod" hidden>');j=h.index('</div></div>',i)+len('</div></div>')
h=h[:i]+'<div class="modal" id="mod" hidden><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><button class="x" type="button" aria-label="Close" data-close>×</button><div id="mbody"></div></div></div>'+h[j:]
# premium live table container + admin section
rep('<div class="pwrap"><div class="card tbl preview" aria-hidden="true">','<div id="plive" hidden></div><div class="pwrap" id="pwrap"><div class="card tbl preview" aria-hidden="true">')
rep('<section id="allot">','''<section id="admin" hidden><div class="wrap">
 <h2>Owner: subscription payments</h2>
 <p class="lede">Check each UPI reference against your UPI app before approving. Approving gives that subscriber 30 days of premium.</p>
 <div class="card tbl"><div class="scroll"><table class="stack"><thead><tr><th>Submitted</th><th>Email</th><th>UPI reference</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody id="paybody"></tbody></table></div></div>
</div></section>
<section id="allot">''')
css='''<style>
.field{width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;font:15px Inter,sans-serif;margin:8px 0 12px;min-height:44px}
.mbody p{font-size:14.5px}.ok{color:#1f7a63;font-weight:600}.err{color:#b4412f;font-weight:600}
.plive td,.plive th{white-space:nowrap}.btn.sm{padding:6px 12px;min-height:34px;font-size:13px}.btn.red{background:#b4412f}
</style>
'''
rep('<section id="calendar">',css+'<section id="calendar">')
# remove old modal handlers from main script
rep("const mod=$('mod');const openM=()=>{mod.hidden=false;mod.querySelector('.btn').focus()};const closeM=()=>{mod.hidden=true};\n$('signin').addEventListener('click',openM);document.querySelectorAll('[data-open=\"signin\"]').forEach(b=>b.addEventListener('click',openM));\nmod.addEventListener('click',e=>{if(e.target===mod||e.target.closest('[data-close]'))closeM()});addEventListener('keydown',e=>{if(e.key==='Escape')closeM()});\n","")
auth=open('/home/claude/ipo/build/auth.js').read()
k=h.rindex('</body>')
h=h[:k]+'<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n<script>\n'+auth+'\n</script>\n'+h[k:]
open(p,'w').write(h);print('ok')
