(function(){
const SB_URL='https://ykxbypjgkrcfuddtkwks.supabase.co';
const SB_KEY='sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK';
const UPI_ID='';            // set once the owner shares a merchant UPI ID
const UPI_NAME='IPO Atlas';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mod=$('mod'),body=$('mbody');
const open=html=>{body.innerHTML=html;mod.hidden=false;const f=body.querySelector('input,button');if(f)f.focus()};
const close=()=>{mod.hidden=true};
mod.addEventListener('click',e=>{if(e.target===mod||e.target.closest('[data-close]'))close()});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
if(!window.supabase){document.querySelectorAll('#signin,[data-open="signin"]').forEach(b=>b.addEventListener('click',()=>open('<h3 id="mt">Sign-in is unavailable</h3><p>Please reload the page and try again.</p>')));return}
const sb=window.supabase.createClient(SB_URL,SB_KEY);
let user=null,sub=null;
const fmtD=s=>s?new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'';
const premium=()=>!!sub&&(sub.is_owner||(sub.paid_until&&new Date(sub.paid_until)>new Date()));
const n=(v,suf='')=>v==null||v===''?'–':(typeof v==='number'?v.toLocaleString('en-IN',{maximumFractionDigits:2}):esc(v))+(v==null?'':suf);

const signInBox=()=>open(`<h3 id="mt">Sign in to IPO Atlas</h3><p>Enter your email. We'll send a one-time sign-in link; no password needed.</p>
 <form id="sf"><label class="small" for="se">Email</label><input class="field" id="se" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn" type="submit" style="width:100%">Email me a sign-in link</button><p class="small" id="smsg" role="status" style="margin:10px 0 0"></p></form>`);
document.addEventListener('submit',async e=>{
 if(e.target.id==='sf'){e.preventDefault();const em=$('se').value.trim();$('smsg').textContent='Sending…';
  const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname}});
  if(error){$('smsg').innerHTML=`<span class="err">${esc(error.message)}</span>`;return}
  open(`<h3 id="mt">Check your email</h3><p>We sent a sign-in email to <b>${esc(em)}</b>. It can take a minute; check spam too.</p>
   <p><b>On this device?</b> Tap the link in the email.<br><b>Email on another device?</b> Type the code from the email here:</p>
   <form id="cf" data-em="${esc(em)}"><label class="small" for="code">Sign-in code</label><input class="field" id="code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" placeholder="6-digit code"><button class="btn" type="submit" style="width:100%">Sign in</button><p class="small" id="cmsg" role="status" style="margin:10px 0 0"></p></form>`)}
 if(e.target.id==='cf'){e.preventDefault();const em=e.target.dataset.em,tok=$('code').value.trim();$('cmsg').textContent='Checking…';
  const {error}=await sb.auth.verifyOtp({email:em,token:tok,type:'email'});
  if(error){$('cmsg').innerHTML=`<span class="err">That code didn't work (${esc(error.message)}). Use the newest email, or request a new code.</span>`;return}
  close()}
 if(e.target.id==='pf'){e.preventDefault();const utr=$('utr').value.trim();$('pmsg').textContent='Submitting…';
  const {error}=await sb.from('payments').insert({utr,email:user.email,amount:99});
  $('pmsg').innerHTML=error?`<span class="err">${esc(error.message)}</span>`:'<span class="ok">Received.</span> Premium unlocks as soon as the payment is confirmed, usually within a few hours.'}
});
const subscribeBox=async()=>{
 const {data:pend}=await sb.from('payments').select('created_at,status').eq('status','pending').limit(1);
 const pay=UPI_ID?`<p>1. Pay <b>₹99</b> by UPI to <b>${esc(UPI_ID)}</b> (${esc(UPI_NAME)}). <a href="upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&am=99&cu=INR&tn=${encodeURIComponent('IPO Atlas premium '+user.email)}">Open UPI app</a></p>
  <form id="pf"><label class="small" for="utr">2. Enter the UPI reference number (UTR) from your payment</label><input class="field" id="utr" required minlength="6" maxlength="40" inputmode="numeric" placeholder="12-digit UPI reference"><button class="btn" type="submit" style="width:100%">Submit payment</button><p class="small" id="pmsg" role="status" style="margin:10px 0 0"></p></form>`
  :'<p><b>Payments open shortly.</b> You are signed in, so you will be able to subscribe from here as soon as payment is switched on.</p>';
 open(`<h3 id="mt">Premium · ₹99 / month</h3><p class="small">Signed in as ${esc(user.email)}</p>${pend&&pend.length?'<p class="ok">Your payment is being confirmed. Premium unlocks once it is approved.</p>':pay}<p class="small">Data and information only; not investment advice. 30 days of access per payment.</p><button class="btn ghost" type="button" id="so">Sign out</button>`)};
const accountBox=()=>open(`<h3 id="mt">Your account</h3><p>${esc(user.email)}</p><p>${sub?.is_owner?'<b>Owner</b>: full access.':`Premium active until <b>${fmtD(sub.paid_until)}</b>.`}</p><button class="btn ghost" type="button" id="so">Sign out</button>`);
document.addEventListener('click',async e=>{
 const t=e.target;
 if(t.closest('[data-open="signin"]')&&user&&premium()){e.preventDefault();$('premium').scrollIntoView({behavior:'smooth'});return}
 if(t.id==='signin'||t.closest('[data-open="signin"]')){e.preventDefault();if(!user)return signInBox();return premium()?accountBox():subscribeBox()}
 if(t.id==='so'){await sb.auth.signOut();close()}
 const a=t.closest('[data-pay]');if(a){a.disabled=true;const {error}=await sb.rpc('decide_payment',{p_id:+a.dataset.pay,p_approve:a.dataset.ok==='1',p_days:30});if(error)alertRow(a,error.message);await loadAdmin()}
});
const alertRow=(el,m)=>{el.closest('tr').insertAdjacentHTML('afterend',`<tr><td colspan="6" class="err">${esc(m)}</td></tr>`)};
const renderPremium=async()=>{
 const {data,error}=await sb.from('premium_data').select('data,updated_at').eq('id','current').maybeSingle();
 if(error||!data){return}
 const I=data.data.issues||[];
 const cols=[['Company',u=>`<b>${esc(u.name)}</b><br><span class="small">${esc(u.status)}</span>`],['Price band',u=>esc(u.band)],['Issue size (Rs cr)',u=>n(u.size)],['Market value (Rs cr)',u=>n(u.mcap)],['Fresh issue',u=>n(u.fresh_pct,'%')],['Revenue (Rs cr)',u=>n(u.sales)],['Net profit (Rs cr)',u=>n(u.pat)],['Profit margin',u=>n(u.margin,'%')],['Profit growth',u=>n(u.growth,'%')],['Return on equity',u=>n(u.roe,'%')],['Debt to equity',u=>n(u.de)],['P/E',u=>n(u.pe)],['Peer P/E',u=>n(u.peer_pe)],['P/B',u=>n(u.pb)],['Peer P/B',u=>n(u.peer_pb)],['Price to sales',u=>n(u.ps)],['Peers named',u=>esc(u.peer||'–')],['Subscription',u=>n(u.sub,'x')],['QIB subscription',u=>n(u.qib,'x')]];
 $('plive').innerHTML=`<div class="card tbl plive"><div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${I.map(u=>`<tr>${cols.map(c=>`<td>${c[1](u)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
 <p class="small">Premium data as of ${esc(data.data.as_of)} · updated ${fmtD(data.updated_at)}. Figures from offer documents and exchange data as reported; P/E and P/B at the upper price band. "–" means not disclosed or not yet available. Information only; IPO Atlas does not rate or recommend IPOs. <button class="btn sm ghost" type="button" id="dl">Download as Excel (CSV)</button></p>`;
 $('dl').onclick=()=>{const rows=[cols.map(c=>c[0])].concat(I.map(u=>[u.name,u.band,u.size,u.mcap,u.fresh_pct,u.sales,u.pat,u.margin,u.growth,u.roe,u.de,u.pe,u.peer_pe,u.pb,u.peer_pb,u.ps,u.peer,u.sub,u.qib]));
  const csv=rows.map(r=>r.map(v=>v==null?'':`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='ipo-atlas-premium-data.csv';a.click()};
 $('plive').insertAdjacentHTML('afterbegin','<p><a class="btn" href="/premium.html">Open full analysis: scores, valuation checks, listing outlook, analyst views</a></p>');
 $('plive').hidden=false;$('pwrap').hidden=true};
const loadAdmin=async()=>{
 const {data}=await sb.from('payments').select('id,email,utr,amount,status,created_at').order('created_at',{ascending:false}).limit(100);
 $('paybody').innerHTML=(data||[]).map(p=>`<tr><td>${fmtD(p.created_at)}</td><td>${esc(p.email)}</td><td>${esc(p.utr)}</td><td>₹${p.amount}</td><td>${esc(p.status)}</td><td>${p.status==='pending'?`<button class="btn sm" data-pay="${p.id}" data-ok="1">Approve 30 days</button> <button class="btn sm red" data-pay="${p.id}" data-ok="0">Reject</button>`:''}</td></tr>`).join('')||'<tr><td colspan="6">No payments yet.</td></tr>'};
let lastUid='__';let busy=false;
const setCTAs=()=>{document.querySelectorAll('[data-open="signin"]').forEach(b=>{b.textContent=!user?'Sign in to subscribe':premium()?'View premium data':'Subscribe'});
 let bn=$('pbanner');if(!bn){document.querySelector('header .wrap').insertAdjacentHTML('beforeend','<div id="pbanner" class="plain" style="margin-top:14px;background:#11332e;color:#e8f4f0;border:1px solid var(--mint)" hidden></div>');bn=$('pbanner')}
 if(user&&premium()){bn.innerHTML=`${sub.is_owner?'<b>Owner account</b>: full premium access':'<b>Premium active</b> until '+fmtD(sub.paid_until)}. <a href="/premium.html" style="color:#f3c56b"><b>Open full analysis</b></a> · <a href="#premium" style="color:#f3c56b">Premium data table</a>${sub.is_owner?' · <a href="#admin" style="color:#f3c56b">Payments panel</a>':''}`;bn.hidden=false}else bn.hidden=true};
const refresh=async session=>{
 const uid=session?.user?.id||null;if(busy&&uid===lastUid)return;busy=true;lastUid=uid;try{await refresh2(session)}finally{busy=false}};
const refresh2=async session=>{
 user=session?.user||null;sub=null;const b=$('signin');
 if(!user){b.textContent='Sign in';$('plive').hidden=true;$('pwrap').hidden=false;$('admin').hidden=true;setCTAs();return}
 const {data}=await sb.from('subscribers').select('paid_until,is_owner').eq('user_id',user.id).maybeSingle();sub=data;
 b.textContent=premium()?'My account':'Subscribe';
 if(premium())await renderPremium();else{$('plive').hidden=true;$('pwrap').hidden=false}
 if(sub?.is_owner){$('admin').hidden=false;await loadAdmin()}else $('admin').hidden=true;
 setCTAs();
 if(/[#&]access_token=|[?&]code=/.test(location.href))history.replaceState(null,'',location.pathname);
};
sb.auth.onAuthStateChange((_e,s)=>{setTimeout(()=>refresh(s),0)});
sb.auth.getSession().then(({data})=>refresh(data.session));
})();
