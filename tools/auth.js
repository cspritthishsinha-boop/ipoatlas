(function(){
const SB_URL='https://ykxbypjgkrcfuddtkwks.supabase.co';
const SB_KEY='sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mod=$('mod'),body=$('mbody');
const open=html=>{body.innerHTML=html;mod.hidden=false;const f=body.querySelector('input,button:not(.x)');if(f)f.focus()};
const close=()=>{mod.hidden=true};
mod.addEventListener('click',e=>{if(e.target===mod||e.target.closest('[data-close]'))close()});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
if(!window.supabase){document.addEventListener('click',e=>{if(e.target.closest('#signin,[data-open="signin"],#wl'))open('<h3 id="mt">Sign-in is unavailable</h3><p>Please reload the page and try again.</p>')});return}
const sb=window.supabase.createClient(SB_URL,SB_KEY);
let user=null,sub=null,pending=null;
const signInBox=(why)=>open(`<h3 id="mt">${why||'Unlock the full analysis'}</h3><p>Create your free IPO Atlas account, or sign in. Enter your email and we will send a sign-in link and code. No password, no card.</p>
 <form id="sf"><label class="small" for="se">Email</label><input class="field" id="se" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn" type="submit" style="width:100%">Continue</button><p class="small" id="smsg" role="status" style="margin:10px 0 0"></p></form>
 <p class="small" style="margin-top:10px">By continuing you agree to receive sign-in emails from IPO Atlas. Information and education only; not investment advice.</p>`);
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
});
const joinWaitlist=async()=>{const {error}=await sb.from('expert_waitlist').insert({email:user.email});const m=$('wlmsg');
 if(m)m.innerHTML=error&&!/duplicate/i.test(error.message)?`<span class="err">${esc(error.message)}</span>`:'<span class="ok">You are on the Expert Panel waitlist.</span> We will email you when it opens.';
 const b=$('wl');if(b){b.textContent='On the waitlist ✓';b.disabled=true}};
const accountBox=()=>open(`<h3 id="mt">Your account</h3><p>${esc(user.email)}</p><p>${sub?.is_owner?'<b>Owner</b>: full access.':'<b>Member</b>: full analysis unlocked.'}</p><p><a class="btn" href="/premium.html">Open full analysis</a></p><button class="btn ghost" type="button" id="so">Sign out</button>`);
document.addEventListener('click',async e=>{
 const t=e.target;
 if(t.closest('#wl')){e.preventDefault();if(!user){pending='wl';return signInBox('Join the Expert Panel waitlist')}return joinWaitlist()}
 if(t.closest('[data-open="signin"]')&&user){e.preventDefault();location.href='/premium.html';return}
 if(t.closest('#signin')||t.closest('[data-open="signin"]')){e.preventDefault();if(!user)return signInBox();return accountBox()}
 if(t.id==='so'){await sb.auth.signOut();close()}
});
const setUI=()=>{const b=$('signin');b.textContent=user?'My account':'Join free';
 document.querySelectorAll('[data-open="signin"]').forEach(x=>{if(!x.dataset.label)x.dataset.label=x.textContent;x.textContent=user?'Open full analysis':x.dataset.label});
 let bn=$('pbanner');if(!bn){document.querySelector('header .wrap').insertAdjacentHTML('beforeend','<div id="pbanner" class="plain" style="margin-top:14px;background:#11332e;color:#e8f4f0;border:1px solid var(--mint)" hidden></div>');bn=$('pbanner')}
 if(user){bn.innerHTML=`${sub?.is_owner?'<b>Owner account</b>':'<b>Welcome, member</b>'}: the full analysis is unlocked. <a href="/premium.html" style="color:#f3c56b"><b>Open full analysis →</b></a>`;bn.hidden=false}else bn.hidden=true};
let busy=false,lastUid='__';
const refresh=async session=>{const uid=session?.user?.id||null;if(busy&&uid===lastUid)return;busy=true;lastUid=uid;
 try{user=session?.user||null;sub=null;
  if(user){const {data}=await sb.from('subscribers').select('paid_until,is_owner').eq('user_id',user.id).maybeSingle();sub=data;
   const {data:w}=await sb.from('expert_waitlist').select('user_id').eq('user_id',user.id).maybeSingle();if(w){const b=$('wl');if(b){b.textContent='On the waitlist ✓';b.disabled=true}}
   if(pending==='wl'){pending=null;await joinWaitlist()}}
  setUI();
  if(/[#&]access_token=|[?&]code=/.test(location.href))history.replaceState(null,'',location.pathname);
 }finally{busy=false}};
sb.auth.onAuthStateChange((_e,s)=>{setTimeout(()=>refresh(s),0)});
sb.auth.getSession().then(({data})=>refresh(data.session));
})();
