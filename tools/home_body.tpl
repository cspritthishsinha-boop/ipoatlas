
<style id="hpcss">
#hp{--t:#0E7C86;--td:#0A5F67;--sea:#0E3B40;--c:#F2725E;--cd:#B83A28;--mint:#E8F6F7;--line:#DDEDEF;--ink:#122B30;--body:#47636A;--mute:#4E676D;--g:#1D7A5A;--r:#B83A28;--am:#80590C;color:var(--ink);font-family:"IBM Plex Sans",Inter,system-ui,sans-serif;text-align:left}
#hp :where(*:not(svg,svg *)){all:revert}
#hp *{box-sizing:border-box;min-width:0}
#hp h1,#hp h2,#hp h3{font-family:Newsreader,"Source Serif 4",Georgia,serif;font-weight:600;line-height:1.1;margin:0;letter-spacing:-.01em;color:var(--ink)}
#hp p{text-align:left}
#hp a{color:var(--td)}
#hp button{font:inherit;cursor:pointer}
#hp .hp-w{max-width:1160px;margin:0 auto;padding:0 20px}
#hp .hp-small{font-size:13.5px;color:var(--mute)}
#hp .hp-hero{background:linear-gradient(180deg,var(--mint),#fff 78%);padding:30px 0 8px}
#hp .kick{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:14px;color:var(--body)}
#hp .hp-live{display:inline-flex;align-items:center;gap:7px;background:#fff;border:1px solid var(--line);border-radius:20px;padding:4px 11px;font-weight:600;color:var(--sea)}
#hp .hp-live i{width:8px;height:8px;border-radius:50%;background:var(--c);animation:hppl 2s infinite}
@keyframes hppl{0%{box-shadow:0 0 0 0 rgba(242,114,94,.6)}70%{box-shadow:0 0 0 7px rgba(242,114,94,0)}100%{box-shadow:0 0 0 0 rgba(242,114,94,0)}}
@media (prefers-reduced-motion:reduce){#hp .hp-live i{animation:none}}
#hp .hp-hero h1{font-size:clamp(32px,5vw,56px);margin:16px 0 12px;max-width:24ch}
#hp .hp-hero .hp-sub{font-size:18px;color:var(--body);max-width:62ch;margin:0 0 20px}
#hp .ctas{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
#hp .hp-btn{display:inline-flex;align-items:center;gap:8px;text-decoration:none;font-weight:600;font-size:16px;padding:12px 20px;border-radius:12px;border:1.5px solid var(--t);min-height:46px}
#hp .hp-btn.hp-p{background:var(--t);color:#fff}#hp .hp-btn.s{background:#fff;color:var(--td)}
#hp .jb{margin:28px 0 0;background:var(--sea);color:#E7F3F2;border-radius:22px;padding:24px 24px 18px;position:relative;overflow:hidden}
#hp .jb::before{content:"";position:absolute;inset:0;background:radial-gradient(600px 220px at 85% 0%,rgba(14,124,134,.45),transparent 70%);pointer-events:none}
#hp .jbh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;position:relative}
#hp .jbh h2{font-size:26px;color:#fff}
#hp .jbh p{margin:2px 0 0;color:#A9CBC8;font-size:14.5px}
#hp .rail{position:relative;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));margin:26px 0 6px;list-style:none;padding:0}
#hp .rail::before{content:"";position:absolute;left:6%;right:6%;top:46px;height:4px;border-radius:4px;background:linear-gradient(90deg,#2C5A5D 0%,#2C5A5D 62%,var(--c) 75%,#3FA586 100%)}
#hp .st{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 4px;background:none;border:0;color:inherit;width:100%}
#hp .st .nm{font-size:12.5px;color:#A9CBC8;height:30px;display:flex;align-items:flex-end;line-height:1.2}
#hp .st .dot{margin-top:6px;width:30px;height:30px;border-radius:50%;background:var(--sea);border:3px solid #3C6B6E;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff;position:relative;z-index:1;transition:transform .15s}
#hp .st.has .dot{width:38px;height:38px;margin-top:2px;border-color:#7FC4BE;background:#14555A;font-size:15px}
#hp .st.now .dot{border-color:var(--c);background:var(--c);box-shadow:0 0 0 6px rgba(242,114,94,.22)}
#hp .st.done .dot{border-color:#3FA586;background:#1D6B57}
#hp .st:hover .dot,#hp .st[aria-expanded=true] .dot{transform:scale(1.12)}
#hp .st[aria-expanded=true] .dot{outline:2px solid #fff;outline-offset:3px}
#hp .st .ws{margin-top:10px;font-size:13px;color:#fff;line-height:1.35;min-height:52px}
#hp .st .ws small{display:block;color:#A9CBC8;font-size:12px}
#hp .st.zero .ws{color:#8FB3B0}
#hp .drawer{position:relative;margin-top:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:14px 16px}
#hp .drawer h3{font-family:"IBM Plex Sans",sans-serif;font-size:15px;color:#fff;margin:0 0 4px}
#hp .drawer p{margin:0 0 10px;font-size:14px;color:#BFD8D5}
#hp .drawer ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
#hp .drawer li a,#hp .drawer li span{display:inline-block;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:5px 12px;font-size:13.5px;color:#fff;text-decoration:none}
#hp .drawer li a:hover{background:rgba(255,255,255,.16)}
#hp .jbf{position:relative;margin-top:12px;font-size:12.5px;color:#8FB5B1}
@media(max-width:760px){
 #hp .rail{grid-template-columns:1fr;margin-top:16px}
 #hp .rail::before{left:18px;right:auto;top:10px;bottom:10px;width:4px;height:auto;background:linear-gradient(180deg,#2C5A5D 0%,#2C5A5D 62%,var(--c) 75%,#3FA586 100%)}
 #hp .st{flex-direction:row;align-items:center;gap:12px;padding:6px 0;text-align:left}
 #hp .st .nm{order:2;height:auto;font-size:14px;color:#fff;font-weight:600;min-width:104px}
 #hp .st .dot,#hp .st.has .dot{margin:0;order:1;flex:none}
 #hp .st .ws{order:3;margin:0;min-height:0}
}
#hp .blk{padding:48px 0 6px}
#hp .sh{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:16px}
#hp .sh h2{font-size:clamp(26px,3vw,34px)}
#hp .sh p{margin:6px 0 0;color:var(--body);max-width:64ch}
#hp .seg{display:inline-flex;background:var(--mint);border-radius:24px;padding:4px;gap:2px;flex-wrap:wrap}
#hp .seg button{border:0;background:none;padding:7px 14px;border-radius:20px;font-weight:600;font-size:14px;color:var(--sea);min-height:36px}
#hp .seg button[aria-pressed=true]{background:var(--sea);color:#fff}
#hp .seg b{font-weight:600;opacity:.7;margin-left:4px}
#hp .hp-tbl{border:1px solid var(--line);border-radius:16px;overflow:hidden}
#hp .hp-tbl table{width:100%;border-collapse:collapse;font-size:15px;margin:0}
#hp .hp-tbl th{font-size:12.5px;font-weight:600;color:var(--mute);text-align:left;padding:11px 14px;background:#F7FBFB;border-bottom:1px solid var(--line);white-space:nowrap}
#hp .hp-tbl td{padding:12px 14px;border-bottom:1px solid var(--line);vertical-align:middle;text-align:left}
#hp .hp-tbl tr:last-child td{border-bottom:0}
#hp .co a{font-weight:600;color:var(--ink);text-decoration:none}#hp .co a:hover{color:var(--td);text-decoration:underline}
#hp .co small{display:block;color:var(--mute);font-size:12.5px}
#hp .hp-chip{display:inline-block;font-size:12px;font-weight:600;border-radius:20px;padding:3px 9px;white-space:nowrap}
#hp .hp-chip.hp-hot{background:#FDE7E3;color:var(--cd)}#hp .hp-chip.ls{background:#E3F3EE;color:var(--g)}#hp .hp-chip.hp-up{background:#EAF2F7;color:#1F5A7A}
#hp .dm{display:flex;align-items:center;gap:8px;min-width:118px}
#hp .dm .hp-bar{flex:1;height:7px;border-radius:7px;background:#EAF2F2;overflow:hidden;min-width:50px}
#hp .dm .hp-bar i{display:block;height:100%;border-radius:7px;background:var(--t)}
#hp .dm b{font-weight:600;font-size:14px;min-width:46px}
#hp .hp-num{font-variant-numeric:tabular-nums;white-space:nowrap}
#hp .hp-up{color:var(--g)}#hp .hp-dn{color:var(--r)}
#hp .sc{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;border-radius:8px;padding:3px 8px;white-space:nowrap;text-decoration:none}
#hp .sc.lk{background:#F2F6F6;color:var(--mute)}#hp .sc.fr{background:#FFF4D6;color:var(--am)}#hp .sc.mem{background:#E3F3EE;color:var(--g)}
#hp .tblf{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start}
#hp .more{border:1.5px solid var(--t);background:#fff;color:var(--td);font-weight:600;border-radius:22px;padding:8px 16px;min-height:40px}
#hp .empty{padding:22px;color:var(--body)}
@media(max-width:820px){#hp .hp-tbl thead{display:none}#hp .hp-tbl table,#hp .hp-tbl tbody,#hp .hp-tbl tr,#hp .hp-tbl td{display:block}#hp .hp-tbl tr{padding:12px 14px;border-bottom:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:6px 12px}#hp .hp-tbl tr:last-child{border-bottom:0}#hp .hp-tbl td{padding:0;border:0}#hp .hp-tbl td.co{grid-column:1/-1}#hp .hp-tbl td[data-l]::before{content:attr(data-l);display:block;font-size:11.5px;color:var(--mute)}}
#hp .sbx{display:grid;grid-template-columns:1.55fr 1fr;gap:20px}
#hp .ledger{border:1px solid var(--line);border-radius:18px;padding:22px}
#hp .hp-lg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-bottom:1px solid var(--line);padding-bottom:18px}
#hp .hp-lg div{padding:0 14px;border-left:1px solid var(--line)}#hp .hp-lg div:first-child{border-left:0;padding-left:0}
#hp .hp-lg b{display:block;font-family:Newsreader,Georgia,serif;font-size:34px;font-weight:600;line-height:1.1}
#hp .hp-lg span{font-size:13px;color:var(--body);display:block;margin-top:4px}
#hp .sec{margin-top:16px}
#hp .sec h3{font-family:"IBM Plex Sans",sans-serif;font-size:14px;font-weight:600;margin:0 0 10px}
#hp .srow{display:grid;grid-template-columns:190px 1fr 64px;gap:10px;align-items:center;font-size:14px;margin:6px 0}
#hp .srow .tr2{height:10px;position:relative;background:#F2F6F6;border-radius:5px}
#hp .srow .tr2 i{position:absolute;top:0;bottom:0;border-radius:5px}
#hp .srow .tr2::after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:#9DB5B8}
#hp .srow small{color:var(--mute)}
#hp .hp-gauge{border-radius:18px;background:var(--sea);color:#E7F3F2;padding:22px}
#hp .hp-gauge h3{font-size:22px;color:#fff}
#hp .hp-gauge .hp-gp{font-size:14px;color:#A9CBC8;margin:4px 0 6px}
#hp .hp-gauge svg{width:100%;max-width:260px;margin:6px auto 0;display:block}
#hp .hp-gauge .hp-rg{font-family:Newsreader,Georgia,serif;font-size:26px;color:#fff;text-align:center;margin-top:-4px}
#hp .mt{list-style:none;padding:0;margin:12px 0 0;font-size:13.5px}
#hp .mt li{display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(255,255,255,.08)}
#hp .mt i{flex:none;width:12px;height:12px;border-radius:50%;margin-top:5px;background:#2D5A52;border:1px solid #6E9693}
#hp .mt i.hp-p{background:#3FA586;border-color:#3FA586}#hp .mt i.hp-h{background:linear-gradient(90deg,#E0A93A 50%,#2D5A52 50%);border-color:#E0A93A}
#hp .mt b{font-weight:600;color:#fff}#hp .mt span{color:#A9CBC8}
#hp details.mtd summary{cursor:pointer;font-size:14px;color:#7FD3C2;margin-top:10px;min-height:32px}
@media(max-width:900px){#hp .sbx{grid-template-columns:1fr}#hp .hp-lg{grid-template-columns:repeat(2,1fr);gap:14px 0}#hp .hp-lg div:nth-child(odd){border-left:0;padding-left:0}#hp .hp-lg div:last-child{grid-column:1/-1;border-left:0;padding-left:0}#hp .srow{grid-template-columns:130px 1fr 56px}}
#hp .learn{border-radius:22px;background:#FFF8F6;border:1px solid #F8D9D2;display:grid;grid-template-columns:260px 1fr}
#hp .lt{border-right:1px solid #F8D9D2;padding:20px}
#hp .lt .k{font-size:13px;font-weight:600;color:var(--cd)}
#hp .lt h3{font-size:24px;margin:6px 0 14px}
#hp .lt button{display:block;width:100%;text-align:left;border:0;background:none;padding:10px 12px;border-radius:10px;font-weight:600;color:var(--sea);margin-bottom:4px}
#hp .lt button[aria-selected=true]{background:#fff;box-shadow:0 0 0 1px #F3CFC6;color:var(--cd)}
#hp .lt button small{display:block;font-weight:400;color:var(--mute);font-size:12.5px}
#hp .lp{padding:24px 26px}
#hp .lp .q{font-family:Newsreader,Georgia,serif;font-size:26px;line-height:1.2;margin:0 0 8px;color:var(--ink)}
#hp .lp p{margin:0 0 14px;color:var(--body);max-width:60ch}
#hp .lp table{border-collapse:collapse;width:100%;max-width:540px;font-size:15px;margin:4px 0 14px}
#hp .lp td{padding:8px 0;border-bottom:1px solid #F3DDD7;text-align:left}
#hp .lp td:last-child{text-align:right;font-weight:600;padding-left:12px}
#hp .lp tr.res td{border-bottom:0;font-size:17px;color:var(--cd)}
#hp .pebars{display:grid;gap:8px;max-width:540px;margin:6px 0 14px}
#hp .pebars div{display:grid;grid-template-columns:160px 1fr 58px;gap:10px;align-items:center;font-size:14px}
#hp .pebars i{display:block;height:12px;border-radius:6px;background:var(--t)}
#hp .pebars div:first-child i{background:var(--c)}
#hp .hp-why{background:#fff;border-left:4px solid var(--c);border-radius:0 10px 10px 0;padding:10px 14px;font-size:14.5px;color:var(--ink);max-width:62ch}
@media(max-width:820px){#hp .learn{grid-template-columns:1fr}#hp .lt{border-right:0;border-bottom:1px solid #F8D9D2;display:flex;flex-wrap:wrap;gap:6px}#hp .lt .k,#hp .lt h3{width:100%}#hp .lt button{width:auto;margin:0}#hp .lt button small{display:none}#hp .pebars div{grid-template-columns:110px 1fr 54px}}
#hp .tasks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
#hp .task{display:flex;gap:14px;align-items:flex-start;text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:16px;transition:border-color .12s}
#hp .task:hover{border-color:var(--t)}
#hp .task .ic{flex:none;width:40px;height:40px;border-radius:12px;background:var(--mint);display:flex;align-items:center;justify-content:center}
#hp .task b{display:block;font-weight:600}#hp .task span{font-size:14px;color:var(--body)}
@media(max-width:820px){#hp .tasks{grid-template-columns:1fr}}
#hp .prom{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-top:24px}
#hp .prom div{padding:18px 18px 18px 0}
#hp .prom div+div{padding-left:18px;border-left:1px solid var(--line)}
#hp .prom b{display:block;font-family:Newsreader,Georgia,serif;font-size:19px;font-weight:600}
#hp .prom span{font-size:14px;color:var(--body)}
@media(max-width:820px){#hp .prom{grid-template-columns:1fr 1fr}#hp .prom div+div{border-left:0;padding-left:0}#hp .prom div{padding:14px 10px 14px 0}}
#hp .disc{font-size:13px;color:var(--mute);margin:22px 0 0;max-width:90ch}
</style>
<div id="hp">
<section class="hp-hero" aria-labelledby="hph1"><div class="hp-w">
 <div class="kick"><span class="hp-live"><i></i><span id="hpday"></span></span><span id="hpupd"></span></div>
 <h1 id="hph1">Indian mainboard IPOs, explained in plain words</h1>
 <p class="hp-sub">Every Indian mainboard IPO, explained in plain words: the dates, the demand, the price, and an Atlas score from 14 power points. Facts come from offer documents and exchange data, each with its time.</p>
 <div class="ctas"><button class="hp-btn hp-p" type="button" data-open="signin">Unlock the full analysis, free</button><a class="hp-btn s" href="#fortnight">See this fortnight's IPOs</a><span class="hp-small">No card, no password: sign in with your email.</span></div>
 <div class="jb" id="journey">
  <div class="jbh"><div><h2>The IPO journey board</h2><p>Where every company stands today, from SEBI filing to listing. Tap a stop to see who is there.</p></div></div>
  <ol class="rail" id="hprail"></ol>
  <div class="drawer" id="hpdrw" aria-live="polite"></div>
  <p class="jbf">Pre-filing, draft filed and approved names come from SEBI filings and news. Bidding, allotment and listing dates come from the offer documents.</p>
 </div>
</div></section>

<section class="blk" id="fortnight" aria-labelledby="hpft"><div class="hp-w">
 <div class="sh"><div><h2 id="hpft">This fortnight's IPOs</h2><p>Every mainboard IPO coming up, bidding, waiting to list or listed in the last 14 days. Tap a name for its full page.</p></div>
  <div class="seg" role="group" aria-label="Filter IPOs" id="hpseg"></div></div>
 <div class="hp-tbl"><table><thead><tr><th scope="col">Company</th><th scope="col">Where it is</th><th scope="col">Price</th><th scope="col">Demand</th><th scope="col">P/E</th><th scope="col">Atlas score</th><th scope="col">Listing</th></tr></thead><tbody id="hptb"></tbody></table></div>
 <div class="tblf"><span class="hp-small">Demand: times subscribed, the exchanges' final count once bidding closes. P/E: company value at the top price ÷ latest full-year profit. Atlas score of a listed IPO: worked out once, just before it listed, and never changed afterwards, so you can set it beside the result. Listed prices show their own date; not live.</span><button class="more" id="hpmore" type="button"></button></div>
</div></section>

<section class="blk" id="year" aria-labelledby="hpyr"><div class="hp-w">
 <div class="sh"><div><h2 id="hpyr">How IPOs have done: the last 6 months</h2><p id="hpyrp"></p></div></div>
 <div class="sbx">
  <div class="ledger"><div class="hp-lg" id="hplg"></div>
   <div class="sec"><h3>Median return from issue price, by sector (3 or more IPOs)</h3><div id="hpsecs"></div></div>
   <p class="hp-small" style="margin:12px 0 0">Past listings do not predict any new IPO. Educational data, not advice.</p></div>
  <div class="hp-gauge"><h3>Market score</h3><p class="hp-gp">Nine market tests, read at each update. They set how much weight price and quality get in every Atlas score.</p>
   <svg viewBox="0 0 220 128" aria-hidden="true"><path d="M20 112 A90 90 0 0 1 200 112" fill="none" stroke="#2D5A52" stroke-width="16" stroke-linecap="round"/><path id="hpgarc" d="M20 112 A90 90 0 0 1 200 112" fill="none" stroke="#E0A93A" stroke-width="16" stroke-linecap="round" stroke-dasharray="0 400"/><text x="110" y="96" text-anchor="middle" fill="#fff" font-family="Newsreader,serif" font-size="40" font-weight="600" id="hpgnum"></text><text x="110" y="118" text-anchor="middle" fill="#A9CBC8" font-family="IBM Plex Sans,sans-serif" font-size="11">out of 9</text></svg>
   <div class="hp-rg" id="hprg"></div>
   <details class="mtd"><summary>See the nine market tests</summary><ul class="mt" id="hpmt"></ul></details>
  </div>
 </div>
</div></section>

<section class="blk" id="learn" aria-label="Learn one thing in 60 seconds"><div class="hp-w">
 <div class="learn"><div class="lt" role="tablist" aria-label="Today's idea"><span class="k">Learn one thing in 60 seconds</span><h3>Today's idea, with real numbers</h3></div><div class="lp" id="hplp" role="tabpanel"></div></div>
</div></section>

<section class="blk" id="do" aria-labelledby="hpdo"><div class="hp-w">
 <div class="sh"><div><h2 id="hpdo">What would you like to do?</h2></div></div>
 <div class="tasks" id="hptasks"></div>
 <div class="prom">
  <div><b>Every number has a time</b><span>You always see when a figure was read and where it came from.</span></div>
  <div><b>No grey-market rumours</b><span>No GMP. Offer documents and exchange data only.</span></div>
  <div><b>No broker pop-ups</b><span>No account-opening ads, no banners, no pressure.</span></div>
  <div><b>Explained, not just listed</b><span>Tap any number on any IPO page to see how it is worked out.</span></div>
 </div>
 <p class="disc">IPO Atlas is an independent information and education site, operated by Sinha &amp; Sinha Associates. It is not registered with SEBI as a research analyst or investment adviser. Scores and data are for learning, not advice to apply for, buy or sell any security. Read the offer document before investing.</p>
</div></section>
</div>
<script>
(function(){
var H=__HOME__;
var $=function(s){return document.querySelector(s)};
var E=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var SL=function(s){return String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')};
var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var WORD=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
var pd=function(s){var a=String(s).slice(0,10).split('-').map(Number);return new Date(a[0],a[1]-1,a[2])};
var dd=function(s){var d=pd(s);return d.getDate()+' '+MO[d.getMonth()]};
var dw=function(s){var d=pd(s);return DW[d.getDay()].slice(0,3)+' '+d.getDate()+' '+MO[d.getMonth()]};
var SG=function(v){return(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+'%'};
var IN=function(v,dp){return(+v).toLocaleString('en-IN',{maximumFractionDigits:dp||0})};
var X=function(v){return(+v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})+'×'};
/* today in IST, as YYYY-MM-DD */
var T=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10),TD=pd(T);
var days=function(a,b){return Math.round((pd(b)-pd(a))/864e5)};
var link=function(n,ok){return ok?'<a href="/ipo/'+SL(n)+'/">'+E(n)+'</a>':E(n)};

/* stage of each current IPO, from its dates */
var C=H.rows.filter(function(r){return r.kind==='cur'}),L=H.rows.filter(function(r){return r.kind==='listed'});
C.forEach(function(r){
 if(!r.open){r.st='band';r.chip='<span class="hp-chip hp-up">Dates soon</span>';return}
 if(T<r.open){r.st='band';r.chip='<span class="hp-chip hp-up">Opens '+dw(r.open)+'</span>';return}
 if(T<=r.close){r.st='bid';r.chip='<span class="hp-chip hp-hot">'+(T===r.close?'Last day to bid':'Bidding open')+'</span>';return}
 if(r.allot&&T<=r.allot){r.st='allot';r.chip='<span class="hp-chip hp-hot">'+(T===r.allot?'Allotment today':'Allotment '+dw(r.allot))+'</span>';return}
 if(r.listing&&T<=r.listing){r.st='list';r.chip='<span class="hp-chip hp-hot">'+(T===r.listing?'Lists today':'Lists '+dw(r.listing))+'</span>';return}
 r.st='done';r.chip='<span class="hp-chip ls">Listed '+dd(r.listing)+'</span>'});
var by=function(s){return C.filter(function(r){return r.st===s})};
var names=function(a){return a.length===1?a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1]};
var whenTxt=function(s){var n=days(T,s);return n===0?'today':n===1?'tomorrow':n>1&&n<7?'on '+DW[pd(s).getDay()]:'on '+dd(s)};

/* kicker + headline */
var bid=by('bid'),al=by('allot'),li=by('list'),bd=by('band');
var tag=bid.length?'Bidding open':al.some(function(r){return r.allot===T})?'Allotment day':li.some(function(r){return r.listing===T})?'Listing day':'Today';
$('#hpday').textContent=DW[TD.getDay()]+' '+TD.getDate()+' '+MO[TD.getMonth()]+' · '+tag;
if(H.upd){var u=H.upd;$('#hpupd').textContent='Updated '+(+u.slice(8,10))+' '+MO[+u.slice(5,7)-1]+', '+(function(h,m){return((h%12)||12)+':'+m+(h<12?' AM':' PM')})(+u.slice(11,13),u.slice(14,16))+' IST'}
var h1='';
if(bid.length)h1=(bid.length===1?bid[0].name+' is':WORD[bid.length]+' IPOs are')+' open for bidding'+(bid.length>1?': '+names(bid.map(function(r){return r.name})):'')+'.';
else if(al.length){var at=al.filter(function(r){return r.allot===T});var grp=at.length?at:al;
 h1=(at.length?'Allotment day for ':'Allotment coming for ')+(grp.length===1?grp[0].name:WORD[grp.length].toLowerCase()+' IPOs')+'.';
 var ls=grp.map(function(r){return r.listing}).filter(Boolean);if(ls.length===grp.length&&ls.every(function(x){return x===ls[0]}))h1+=' '+(grp.length===1?'It lists ':grp.length===2?'Both list ':'All '+WORD[grp.length].toLowerCase()+' list ')+whenTxt(ls[0])+'.'}
else if(li.length){var lt=li.filter(function(r){return r.listing===T});h1=lt.length?names(lt.map(function(r){return r.name}))+(lt.length===1?' lists':' list')+' today.':names(li.map(function(r){return r.name}))+(li.length===1?' lists ':' list ')+whenTxt(li[0].listing)+'.'}
else if(bd.length){var nx=bd.filter(function(r){return r.open}).sort(function(a,b){return a.open<b.open?-1:1})[0];h1=nx?'Next IPO opens '+whenTxt(nx.open)+': '+nx.name+'.':'New IPOs are on their way. Here is where every company stands.'}
else h1='No mainboard IPO is open today. Here is where every company stands.';
$('#hph1').textContent=h1;

/* journey board */
var P=H.pipe||{},pn=function(k){return(P[k]||[]).map(function(x){return{n:x[0],ok:x[1]}})},cn=function(a){return a.map(function(r){return{n:r.name,ok:r.page}})};
var ST=[['Pre-filing',pn('Pre-filing'),'Preparing to file a draft offer document with SEBI.'],
 ['Draft filed',pn('DRHP filed'),'Draft offer document (DRHP) filed; SEBI is reviewing it.'],
 ['SEBI approved',pn('SEBI approved'),'SEBI has given its observations. The company has 12 months to launch.'],
 ['Price band out',cn(bd),'Price band and dates announced; bidding opens soon.'],
 ['Bidding',cn(bid),'Open for bids, usually for three working days, closing at 5 pm.'],
 ['Allotment',cn(al),'Bidding has closed. The registrar decides who gets shares, usually from the evening of allotment day.'],
 ['Listing',cn(li),'Allotment is done; the shares start trading on NSE and BSE on listing day.'],
 ['Listed',cn(L).concat(cn(by('done'))),'Listed in the last 14 days, with their listing gain and latest price.']];
var now=bid.length?4:al.length?5:li.length?6:-1;
var short=function(n){return n.replace(/ (Technology Solutions|Technologies|Limited|Ltd\.?|Industries|Industry)$/,'')};
$('#hprail').innerHTML=ST.map(function(s,i){var n=s[1].length,cls='st '+(n?'has':'zero')+(i===now?' now':'')+(i===7&&n?' done':'');
 var sub=n?(i===5&&al.length?'<small>'+(al.every(function(r){return r.allot===T})?'today':'from '+dd(al[0].allot))+'</small>':i===6&&li.length?'<small>'+(li.every(function(r){return r.listing===li[0].listing})?dw(li[0].listing):'')+'</small>':'')+s[1].slice(0,2).map(function(x){return E(short(x.n))}).join('<br>')+(n>2?'<small>+'+(n-2)+' more</small>':''):'none right now';
 return '<li><button type="button" class="'+cls+'" data-i="'+i+'" aria-expanded="false" aria-controls="hpdrw"><span class="nm">'+s[0]+'</span><span class="dot" aria-label="'+n+' companies">'+n+'</span><span class="ws">'+sub+'</span></button></li>'}).join('');
var drawer=function(i){var s=ST[i];document.querySelectorAll('#hprail .st').forEach(function(b){b.setAttribute('aria-expanded',String(b.dataset.i==i))});
 $('#hpdrw').innerHTML='<h3>'+s[0]+' · '+s[1].length+' '+(s[1].length===1?'company':'companies')+'</h3><p>'+s[2]+'</p>'+(s[1].length?'<ul>'+s[1].map(function(x){return '<li>'+(x.ok?'<a href="/ipo/'+SL(x.n)+'/">'+E(x.n)+'</a>':'<span>'+E(x.n)+'</span>')+'</li>'}).join('')+'</ul>':'')};
$('#hprail').addEventListener('click',function(e){var b=e.target.closest('.st');if(b)drawer(+b.dataset.i)});
drawer(now>=0?now:2);

/* fortnight table */
var lg10=function(v){return Math.max(0,Math.min(1,(Math.log10(Math.max(v,.1))+1)/3))};
var F='all',all=false,SC={},PRE={};
var cur=C.filter(function(r){return r.st!=='done'});
var LL=L.concat(C.filter(function(r){return r.st==='done'}));
var cnt={all:cur.length+LL.length,cur:cur.length,listed:LL.length};
$('#hpseg').innerHTML=[['all','All'],['cur','Coming up or waiting'],['listed','Listed']].map(function(x){return '<button type="button" data-f="'+x[0]+'" aria-pressed="'+(x[0]==='all')+'">'+x[1]+'<b>'+cnt[x[0]]+'</b></button>'}).join('');
var lock='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
var scoreCell=function(r){if(r.kind==='listed'){var p=PRE[r.name];
  if(p)return '<a class="sc mem" href="/ipo/'+SL(r.name)+'/">'+p.score+' · '+E(p.band)+'</a><br><span class="hp-small">before listing</span>';
  if(r.pre_on)return '<a class="sc lk" href="/join/" title="Score worked out on '+dd(r.pre_on)+', before listing">'+lock+'Members</a><br><span class="hp-small">before listing</span>';
  return '<span class="hp-small" title="The Atlas score (14 power points) began on 31 Dec 2026, after this IPO had closed">listed before<br>the score began</span>'}
 var s=SC[r.name];
 if(s)return '<a class="sc '+(s.free?'fr':'mem')+'" href="/ipo/'+SL(r.name)+'/#anaw"'+(s.free?' title="Today\'s free score, open to everyone"':'')+'>'+s.score+' · '+E(s.band)+'</a>';
 return '<a class="sc lk" href="/ipo/'+SL(r.name)+'/#anaw">'+lock+'Members</a>'};
var row=function(r){var isL=r.kind==='listed'||r.st==='done';
 var pe=r.pe==null?'–':r.pe.pe<0?'Loss':r.pe.pe.toFixed(1)+'×';
 var dem=r.sub!=null&&(isL||r.final||r.st==='bid')?'<div class="dm"><div class="hp-bar"><i style="width:'+(lg10(r.sub)*100).toFixed(0)+'%"></i></div><b class="hp-num">'+X(r.sub)+'</b></div>'+(!r.final&&r.st==='bid'?'<span class="hp-small">so far</span>':''):'–';
 return '<tr><td class="co">'+link(r.name,r.page)+'<small>'+E(r.ind||r.sector||'')+'</small></td>'+
 '<td data-l="Where it is">'+(isL&&r.kind==='listed'?'<span class="hp-chip ls">Listed '+dd(r.listing)+'</span>':r.chip)+'</td>'+
 '<td data-l="Price" class="hp-num">'+(r.kind==='listed'?'₹'+IN(r.issue,2)+' <span class="hp-small">issue</span>':E(r.band||'–'))+'</td>'+
 '<td data-l="Demand">'+dem+'</td><td data-l="P/E" class="hp-num">'+pe+'</td><td data-l="Atlas score">'+scoreCell(r)+'</td>'+
 '<td data-l="Listing" class="hp-num">'+(r.kind==='listed'?'<span class="'+(r.lg>=0?'hp-up':'hp-dn')+'">'+SG(r.lg)+'</span> <span class="hp-small">at listing</span><br><span class="'+(r.ret>=0?'hp-up':'hp-dn')+'">'+SG(r.ret)+'</span> <span class="hp-small">to '+dd(r.cmp_at)+'</span>':r.listing?dw(r.listing):'–')+'</td></tr>'};
var draw=function(){var R=F==='cur'?cur:F==='listed'?LL:cur.concat(LL),lim=innerWidth<820?5:8,S=all?R:R.slice(0,lim);
 $('#hptb').innerHTML=S.length?S.map(row).join(''):'<tr><td class="empty" colspan="7">Nothing here right now.</td></tr>';
 var m=$('#hpmore');m.hidden=R.length<=lim;m.textContent=all?'Show fewer':'Show all '+R.length};
$('#hpseg').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;F=b.dataset.f;all=false;$('#hpseg').querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});draw()});
$('#hpmore').addEventListener('click',function(){all=!all;draw()});
draw();

/* scores: today's free score for everyone; every score for signed-in members */
(function(){var tries=0;var go=async function(){
 if(!window.__ipoScore||!window.IAS){if(++tries<60)setTimeout(go,400);return}
 try{await IAS.load()}catch(e){return}
 var band=function(s){return s>=80?'Strong':s>=65?'Sound':s>=50?'Mixed':s>=35?'Weak':'Fragile'};
 try{var P0=await fetch('/data.json',{cache:'no-cache'}).then(function(r){return r.json()});var f=P0.free_sample;
  if(f){var D2=JSON.parse(JSON.stringify(P0));D2.market.gsec=f.market.gsec||D2.market.gsec;D2.market.manual=f.market.manual||D2.market.manual;D2.upcoming=(D2.upcoming||[]).map(function(z){return z.name===f.name?f.row:z});
   var R=window.__ipoScore(D2,f.row);if(R){SC[f.name]={score:Math.round(R.score),band:band(Math.round(R.score)),free:1};draw()}}}catch(e){}
 try{if(!window.supabase)return;var sb=window.supabase.createClient('https://ykxbypjgkrcfuddtkwks.supabase.co','sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK');
  var s=await sb.auth.getSession();if(!s.data.session)return;var r=await sb.from('premium_data').select('data').eq('id','full').maybeSingle();var PD=r.data&&r.data.data;if(!PD)return;
  (PD.upcoming||[]).forEach(function(u){try{var x=window.__ipoScore(PD,u);if(x)SC[u.name]={score:Math.round(x.score),band:band(Math.round(x.score))}}catch(e){}});
  (PD.listed||[]).forEach(function(l){if(l.pre&&l.pre.score!=null)PRE[l.name]={score:l.pre.score,band:l.pre.band}});draw()}catch(e){}
};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()})();

/* scoreboard */
var B=H.sb;
if(B){$('#hpyrp').textContent='All '+B.n+' mainboard listings from '+dd(B.from)+' to '+dd(B.to)+' '+B.to.slice(0,4)+', from issue price to the listing price (NSE opening) and to the latest close.';
 $('#hplg').innerHTML=[[B.n,'mainboard IPOs listed'],[B.gain+'%','listed above issue price'],[SG(B.mlg),'median listing gain'],[B.above+'%','trade above issue price now'],[SG(B.mret),'median return to date']].map(function(x){return '<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'}).join('');
 var sx=B.secs,pick=sx.length>6?sx.slice(0,3).concat(sx.slice(-3)):sx,mx=Math.max.apply(0,pick.map(function(s){return Math.abs(s[1])}))||1;
 $('#hpsecs').innerHTML=pick.map(function(s){var w=Math.abs(s[1])/mx*50;return '<div class="srow"><span>'+E(s[0])+' <small>('+s[2]+')</small></span><div class="tr2"><i style="'+(s[1]>=0?'left:50%;width:'+w+'%;background:#3FA586':'right:50%;width:'+w+'%;background:#E0816F')+'"></i></div><b class="hp-num '+(s[1]>=0?'hp-up':'hp-dn')+'">'+SG(s[1])+'</b></div>'}).join('')+(sx.length>6?'<p class="hp-small" style="margin:6px 0 0">Top three and bottom three sectors.</p>':'')}
var M=H.mkt||[];if(M.length){var sc=M.reduce(function(a,t){return a+t[2]},0),rg=sc>=6?'Risk-on':sc>=4?'Selective':'Defensive';
 $('#hpgnum').textContent=sc%1?sc.toFixed(1):sc;$('#hprg').textContent=rg;
 $('#hpgarc').setAttribute('stroke-dasharray',(Math.PI*90*sc/9)+' 400');$('#hpgarc').setAttribute('stroke',sc>=6?'#3FA586':sc>=4?'#E0A93A':'#E0816F');
 $('#hpmt').innerHTML=M.map(function(t){return '<li><i class="'+(t[2]===1?'hp-p':t[2]?'hp-h':'')+'"></i><div><b>'+E(t[0])+'</b> · '+(t[2]===1?'Pass':t[2]?'Partial':'Fail')+'<br><span>'+E(t[1])+'</span></div></li>'}).join('')}

/* today's idea: three short lessons, using today's real IPOs */
var LS=[],cand=cur.concat(LL);
var peR=cur.filter(function(r){return r.pe&&r.pe.pe>0});if(peR.length<1)peR=LL.filter(function(r){return r.pe&&r.pe.pe>0}).slice(0,3);
if(peR.length){var a=peR[0],mxp=Math.max.apply(0,peR.slice(0,3).map(function(r){return r.pe.pe}));
 LS.push({t:'P/E ratio',s:'Is the price high?',q:'How many rupees do you pay for ₹1 of profit?',l:a,
  b:'<p>The P/E ratio divides what the whole company is worth at the IPO price by one year\'s profit. '+E(a.name)+':</p><table><tr><td>Company value at ₹'+IN(a.pe.price,2)+' a share</td><td>₹'+IN(a.pe.mcap)+' cr</td></tr><tr><td>'+a.pe.fy+' profit after tax</td><td>₹'+IN(a.pe.pat,2)+' cr</td></tr><tr class="res"><td>Value ÷ profit = P/E ratio</td><td>'+a.pe.pe.toFixed(1)+'×</td></tr></table>'+
  (peR.length>1?'<div class="pebars">'+peR.slice(0,3).map(function(r){return '<div><span>'+E(short(r.name))+'</span><i style="width:'+(r.pe.pe/mxp*100).toFixed(0)+'%"></i><b class="hp-num">'+r.pe.pe.toFixed(1)+'×</b></div>'}).join('')+'</div>':'')+
  '<p class="hp-why">Even a strong company can be a weak buy if the price is too high. A lower P/E is cheaper, but only if profits hold up.</p>'})}
var lotR=cur.filter(function(r){return r.lot&&r.upper})[0];
if(lotR){var mv=lotR.lot*lotR.upper,ml=Math.floor(200000/mv);
 LS.push({t:'Lots and the minimum bid',s:'How much do I need?',q:'Why can\'t I buy just one share?',l:lotR,
  b:'<p>IPO shares come in packs called lots. You bid for whole lots, up to ₹2 lakh as a retail investor. '+E(lotR.name)+':</p><table><tr><td>One lot</td><td>'+IN(lotR.lot)+' shares</td></tr><tr><td>Top price</td><td>₹'+IN(lotR.upper,2)+'</td></tr><tr class="res"><td>Lot × price = minimum bid</td><td>₹'+IN(mv)+'</td></tr><tr><td>Most a retail investor can bid</td><td>'+ml+' lots · ₹'+IN(ml*mv)+'</td></tr></table><p class="hp-why">The money is only blocked in your bank account when you apply. If you get no shares, it is released.</p>'})}
var oddR=cand.filter(function(r){return r.retail!=null&&r.final}).slice(0,3);
if(oddR.length){var o=oddR[0],ch=function(x){return x<=1?'every applicant can get a lot':'at least about 1 in '+IN(x,1)};
 LS.push({t:'Your allotment chance',s:'Will I get shares?',q:'If retail is bid 5 times, are your odds 1 in 5?',l:o,
  b:'<p>For retail investors it is a lottery: each winner gets one lot. So the chance depends on how many people applied, not only on how many times the issue was bid.</p><table><tr><td>'+E(o.name)+', retail bid</td><td>'+X(o.retail)+'</td></tr><tr class="res"><td>Your chance with one lot</td><td>'+ch(o.retail)+'</td></tr>'+oddR.slice(1).map(function(r){return '<tr><td>'+E(r.name)+' (retail '+X(r.retail)+')</td><td>'+ch(r.retail)+'</td></tr>'}).join('')+'</table><p class="hp-why">"At least", because many people bid more than one lot, so there are fewer applicants than lots asked for. Bidding more lots on one PAN does not raise your chance.</p>'})}
if(LS.length){var lt=$('#learn .lt');lt.insertAdjacentHTML('beforeend',LS.map(function(x,i){return '<button type="button" role="tab" data-i="'+i+'">'+x.t+'<small>'+x.s+'</small></button>'}).join(''));
 var show=function(i){var x=LS[i];lt.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-selected',String(b.dataset.i==i))});
  $('#hplp').innerHTML='<p class="q">'+x.q+'</p>'+x.b+(x.l.page?'<p style="margin:14px 0 0"><a href="/ipo/'+SL(x.l.name)+'/">See it on the '+E(x.l.name)+' page →</a></p>':'')};
 lt.addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(+b.dataset.i)});
 show(Math.floor(TD/864e5)%LS.length)}else $('#learn').hidden=true;

/* tasks */
var ic=function(p){return '<span class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0E7C86" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg></span>'};
$('#hptasks').innerHTML=[['Check my allotment','Registrar links and what happens next','/ipo-allotment-status/','<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>'],
 ['How much to apply','Lot cost, limits and your chance','/calculators/','<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2"/>'],
 ['Compare two IPOs','Side by side: financials, demand, returns','/compare/','<path d="M7 4v16M17 4v16M3 8h8M13 16h8"/>'],
 ['Live subscription','How many times each IPO is bid','/subscription/','<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>'],
 ['Anchor unlocks','When the big holders can sell','/anchor-investors/','<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>'],
 ['The full pipeline','SEBI approvals, drafts and listings','/upcoming-ipo/','<path d="M4 12h16M14 6l6 6-6 6"/>']].map(function(t){return '<a class="task" href="'+t[2]+'">'+ic(t[3])+'<div><b>'+t[0]+'</b><span>'+t[1]+'</span></div></a>'}).join('');

/* public data for the price board and search */
fetch('/data.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(D){D.__today=T;window.__D=D;document.dispatchEvent(new Event('ipodata'))}).catch(function(){});
})();
</script>
