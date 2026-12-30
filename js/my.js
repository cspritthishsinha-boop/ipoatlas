/* IPO Atlas: personal member dashboard (/my/) for Founding / Atlas Pass and Founding Plus members.
   Data: Supabase (own rows only, enforced by row-level security) + public data.json / financials.json / symbols.json. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var root = $("my"); if (!root) return;
  var TAB = root.dataset.tab || "";
  var PAGES = { news: ["news", "", "My news & dates", "/my/news/"], watch: ["watch", "", "Watchlist & alerts", "/my/watchlist/"], apps: ["apps", "", "Applications & holdings", "/my/applications/"], port: ["port", "", "Portfolio", "/my/portfolio/"], bill: ["bill", "", "Membership & billing", "/my/membership/"], perks: ["perks", "", "Study Packs & perks", "/my/study-packs/"] };
  if (!TAB && PAGES[(location.hash || "").slice(1)]) { location.replace(PAGES[location.hash.slice(1)][3]); return; }
  var NEWS = { ev: [], it: [] }, PK = 0, PN = "";
  if (!window.supabase) { root.innerHTML = '<div class="card">Could not load sign-in. Please refresh.</div>'; return; }
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var user = null, me = {}, D = null, F = {}, SY = {}, UPD = [], BY = {}, PASS = false, QT = {};
  var CAT = { retail: "Retail (up to ₹2 lakh)", shni: "Small HNI (₹2–10 lakh)", bhni: "Big HNI (above ₹10 lakh)", employee: "Employee", shareholder: "Shareholder", policyholder: "Policyholder" };
  var ST = { applied: "Applied", allotted: "Allotted", not_allotted: "Not allotted", withdrawn: "Withdrawn", sold: "Sold" };

  var inr = function (v, d) { if (v == null || !isFinite(v)) return "–"; var a = Math.abs(v); return (v < 0 ? "−" : "") + "₹" + a.toLocaleString("en-IN", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }); };
  var sg = function (v) { return v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; };
  var pd = function (s) { if (!s) return null; var p = String(s).slice(0, 10).split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; };
  var fd = function (d) { return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–"; };
  var fds = function (d) { return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "–"; };
  var today = function () { var t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  var HOL = window.IA_HOL || []; /* NSE trading holidays, full dates (js/when.js) */
  var nextwd = function (d, n) { var x = new Date(d); n = n || 1; while (n > 0) { x.setDate(x.getDate() + 1); var md = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); if (x.getDay() % 6 && HOL.indexOf(md) < 0) n--; } return x; };
  var prevwd = function (d) { var x = new Date(d); do { x.setDate(x.getDate() - 1); var md = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); if (x.getDay() % 6 && HOL.indexOf(md) < 0) break; } while (true); return x; };
  var slug = function (n) { return String(n).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); };
  var asOf = function () { var u = D && D.updated_at; try { return new Date(u).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST"; } catch (e) { return ""; } };
  function toast(t, ok) { var el = $("mytoast"); el.className = ok === false ? "bad" : ""; el.innerHTML = t; el.style.display = "block"; clearTimeout(el._t); el._t = setTimeout(function () { el.style.display = "none"; }, 5000); }
  function liveLink(name) {
    var s = SY[name];
    if (s && typeof s === "object" && s.bse) return '<a href="https://www.bseindia.com/stock-share-price/x/y/' + encodeURIComponent(s.bse) + '/" target="_blank" rel="noopener nofollow">BSE ↗</a>';
    if (s && typeof s === "object") s = s.nse;
    return s ? '<a href="https://www.nseindia.com/get-quotes/equity?symbol=' + encodeURIComponent(s) + '" target="_blank" rel="noopener nofollow">NSE ↗</a>' : "";
  }

  /* ---------- what we know about each IPO ---------- */
  function buildIndex() {
    BY = {};
    (D.upcoming || []).forEach(function (u) {
      var f = F[u.name] || {}, t = f.t || {}, close = pd(u.close), allot = pd(t.A) || (close ? nextwd(close) : null);
      BY[u.name] = { name: u.name, kind: "calendar", status: u.status, open: pd(u.open), close: close, allot: allot, refund: allot ? nextwd(allot) : null, listing: pd(u.listing), price: u.upper, lot: u.lot, band: u.band, sub: u.sub };
    });
    (D.listed || []).forEach(function (l) { if (!BY[l.name]) { var ld = pd(l.date); BY[l.name] = { name: l.name, kind: "listed", status: "Listed", listing: ld, allot: ld ? prevwd(prevwd(ld)) : null, allotApprox: true, price: l.issue, issue: l.issue, lg: l.lg, cmp: l.cmp, ret: l.ret, sector: l.sector }; } });
    (D.pipeline || []).forEach(function (p) { if (!BY[p.name]) BY[p.name] = { name: p.name, kind: "pipeline", status: p.stage || "In the pipeline", expected: p.expected }; });
  }
  function nextStep(i) {
    if (!i) return "";
    var t = today();
    if (i.kind === "pipeline") return "Pipeline · " + esc(i.status) + (i.expected ? " · expected " + esc(i.expected) : "");
    if (i.kind === "listed") return "Listed " + fd(i.listing) + " · issue " + inr(i.issue, 2) + " · listing " + sg(i.lg) + " · latest " + (i.cmp != null ? inr(i.cmp, 2) : "–") + " (" + sg(i.ret) + ")";
    if (i.open && t < i.open) return "Opens " + fds(i.open) + " · closes " + fds(i.close);
    if (i.close && t <= i.close) return "<b>Open now</b> · closes " + fds(i.close) + (i.sub != null ? " · subscribed " + i.sub + "×" : "");
    if (i.allot && t <= i.allot) return "Allotment " + fds(i.allot) + " · listing " + fds(i.listing);
    if (i.listing && t <= i.listing) return "Allotment done · listing " + fds(i.listing);
    return esc(i.status || "");
  }

  /* ---------- page ---------- */
  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("#apoff"); if (!b) return;
    if (!confirm("Turn off Autopay? You keep everything you've paid for until your paid-up date; nothing more will be charged.")) return;
    b.disabled = true; b.textContent = "Turning off…";
    try {
      var r = await sb.functions.invoke("pay", { body: { action: "cancel" } });
      var d = r.data || {}; if (r.error || d.error) throw new Error(d.error || (r.error && r.error.message) || "failed");
      var sm = b.closest("small"); if (sm) sm.innerHTML = 'Autopay off: access runs until this date'; else b.outerHTML = '<b style="color:#1f7a63">Autopay is off.</b>'; if (typeof toast === "function") toast("Autopay turned off. Access continues until your paid-up date.");
    } catch (err) { b.disabled = false; b.textContent = "Turn off Autopay"; alert("Couldn't turn off Autopay just now: " + err.message + ". Please try again, or email contact@ipoatlas.in."); }
  });
  async function load() {
    root.innerHTML = '<div class="card">Loading your dashboard…</div>';
    var s = await sb.auth.getSession(); user = s.data.session && s.data.session.user;
    if (!user) { root.innerHTML = signedOut(); return; }
    var r = await sb.from("subscribers").select("email,plan,sub_plan,paid_until,is_owner,card_no,founding_no,credit,rzp_subscription_id,autopay_status,created_at,digest_opt_out,is_tester").eq("user_id", user.id).maybeSingle();
    me = r.data || { email: user.email };
    var pr = await sb.from("profiles").select("first_name,last_name").eq("user_id", user.id).maybeSingle(); PN = pr.data ? [pr.data.first_name, pr.data.last_name].filter(Boolean).join(" ") : "";
    PASS = !!me.is_owner || (["founding", "founding_y", "plus"].indexOf(me.sub_plan) >= 0 && me.paid_until && new Date(me.paid_until) > new Date());
    var q = await sb.rpc("my_quota"); QT = (q.error || !q.data) ? { tier: PASS ? "founding" : "member" } : q.data; /* a null reply must not break the dashboard */
    if (!q.error && q.data) PASS = ["owner", "plus", "founding"].indexOf(q.data.tier) >= 0;
    var j = function (u) { return fetch(u, { cache: "no-cache" }).then(function (x) { return x.json(); }); };
    var got = await Promise.all([j("/data.json"), j("/financials.json").catch(function () { return {}; }), j("/symbols.json").catch(function () { return {}; }), j("/updates.json").catch(function () { return {}; })]);
    D = got[0]; F = got[1] || {}; SY = got[2] || {}; UPD = ((got[3] && got[3].items) || []).slice().sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); }); buildIndex();
    root.innerHTML = shell();
    if (TAB) Object.keys(PAGES).forEach(function (k) { var sec = $(k); if (sec) sec.hidden = k !== TAB; });
    await Promise.all([membership(), watchlist(), PASS ? applications() : lockApps(), perks()]); news(); briefs();
  }
  function lockApps() {
    var box = '<div class="mylock" style="padding:6px 0"><p><b>Applications, holdings and your portfolio come with the Founding Pass.</b> Track applications for you and family, money blocked, refunds, allotment, gains and tax year.</p><a class="jbtn" href="/join/#plans">See the Founding Pass · ₹49/month</a></div>';
    APPS = []; var ab = $("appbox"), pb = $("portbox"); if (ab) ab.innerHTML = box; if (pb) pb.innerHTML = box;
    document.querySelectorAll('[data-act="newapp"],[data-act="csv"],[data-act="pdf"]').forEach(function (b) { b.disabled = true; b.title = "Founding Pass"; });
  }
  function signedOut() {
    return '<div class="card mylock"><h2>Your IPO Atlas dashboard</h2><p>Sign in with your email to open your dashboard. No password needed.</p><a class="jbtn big" href="/?signin=1&next=%2Fmy%2F">Sign in</a></div>';
  }
  function locked() {
    return '<div class="card mylock"><h2>Your personal dashboard comes with the Founding Pass</h2>' +
      '<p>Founding / Atlas Pass and Founding Plus members get one place for everything:</p>' +
      '<div class="lockgrid">' +
      '<div><b>Membership &amp; billing</b><span>Plan, renewal date, numbered Member Card, payment receipts, referral wallet</span></div>' +
      '<div><b>Watchlist &amp; alerts</b><span>Follow IPOs, see every key date, allotment and listing alerts by email</span></div>' +
      '<div><b>Applications &amp; holdings</b><span>Track applications for you and family, money blocked, refunds, allotment and gain since issue</span></div>' +
      '<div><b>Study Packs &amp; perks</b><span>Your Study Packs in one list; Founding Plus ₹500 service credit</span></div></div>' +
      '<p><a class="jbtn big" href="/join/">See the Founding Pass · ₹49/month</a></p>' +
      '<p class="small">Signed in as ' + esc(user.email) + '. Already paid? It can take a minute to show; refresh this page.</p></div>';
  }
  function shell() {
    var plan = { owner: "Owner access", plus: "Founding Plus", founding: "Founding Pass", chai: "Chai Pass", member: "Free member" }[QT.tier] || "Free member";
    return '<section class="myhero"><div><div class="small" style="color:#cfe3dc">Welcome back</div><h2>' + esc(PN || me.email || user.email) + '</h2>' +
      '<div class="chips"><span class="chip gold">' + plan + '</span>' + (me.is_tester ? '<span class="chip">Tester access</span>' : "") + (me.founding_no ? '<span class="chip">Founding #' + me.founding_no + '</span>' : "") + (me.card_no ? '<span class="chip">Member No. ' + me.card_no + '</span>' : "") +
      (me.paid_until && new Date(me.paid_until) > new Date() ? '<span class="chip">Active till ' + fd(new Date(me.paid_until)) + '</span>' : "") +
      (QT.tier === "founding" && QT.packs_left != null ? '<span class="chip">' + QT.packs_left + ' of 5 Study Packs left</span><span class="chip">' + (QT.alerts_left != null ? QT.alerts_left : 5) + ' of 5 alerts left</span>' : "") + '</div></div>' +
      '<div class="mytiles" id="tiles"></div></section>' +
      (TAB ? '<p class="mback"><a href="/my/">← My dashboard</a></p>' : '<div class="briefs" id="briefs">' + Object.keys(PAGES).map(function (k) { var g = PAGES[k]; return '<a class="brief" href="' + g[3] + '" id="b-' + k + '"><div class="bh"><span>' + g[1] + '</span><b>' + esc(g[2]) + '</b><em>Open →</em></div><div class="bb">Loading…</div></a>'; }).join("") + "</div>") +
      '<div id="mydetail"' + (TAB ? "" : " hidden") + ">" +
'<section class="card" id="news"><div class="sechd"><h2>My news &amp; dates</h2></div><div id="newsbox">Loading…</div></section>' +
      '<section class="card" id="port"><div class="sechd"><h2>Portfolio</h2><div class="nowrap"><button class="jbtn ghost sm" type="button" data-act="csv">⬇ Excel (CSV)</button> <button class="jbtn ghost sm" type="button" data-act="pdf">PDF statement</button></div></div><div id="portbox">Loading…</div></section>' +
      '<section class="card" id="watch"><div class="sechd"><h2>Watchlist &amp; alerts</h2></div><div id="watchbox">Loading…</div></section>' +
      '<section class="card" id="apps"><div class="sechd"><h2>My applications &amp; holdings</h2><button class="jbtn" type="button" data-act="newapp">+ Add application</button></div><div id="appform" hidden></div><div id="appbox">Loading…</div></section>' +
      '<section class="card" id="bill"><div class="sechd"><h2>Membership &amp; billing</h2></div><div id="billbox">Loading…</div></section>' +
      '<section class="card" id="perks"><div class="sechd"><h2>Study Packs &amp; perks</h2></div><div id="perkbox">Loading…</div></section>' +
      "</div>" +
      '<p class="hint">Prices are as of ' + esc(asOf()) + ' and not live. Your applications and watchlist are private to your account. Information and education only; not investment advice. IPO Atlas is not SEBI-registered.</p>';
  }
  var T = {};
  function briefs() {
    if (TAB || !$("briefs")) return;
    var set = function (k, h) { var b = $("b-" + k); if (b) b.querySelector(".bb").innerHTML = h; };
    var li = function (a) { return a.length ? "<ul>" + a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : ""; };
    var dl = function (d) { var t = today(), diff = Math.round((d - t) / 864e5); return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : fds(d); };
    set("news", '<p class="bn"><b>' + NEWS.ev.length + "</b> key date" + (NEWS.ev.length === 1 ? "" : "s") + " in the next 7 days · <b>" + NEWS.it.length + "</b> update" + (NEWS.it.length === 1 ? "" : "s") + " in 30 days</p>" +
      li(NEWS.ev.slice(0, 3).map(function (e) { return dl(e.d) + ": " + esc(e.n) + " " + e.t; })) + (!mine().length ? '<p class="small">Add IPOs to your watchlist to see their dates here.</p>' : ""));
    set("watch", '<p class="bn"><b>' + W.length + "</b> IPO" + (W.length === 1 ? "" : "s") + " watched · <b>" + A.length + "</b> alert" + (A.length === 1 ? "" : "s") + " set</p>" + li(W.slice(0, 3).map(function (w) { return esc(w.ipo_name); })) + (!W.length ? '<p class="small">Nothing watched yet.</p>' : ""));
    if (!PASS) { set("apps", '<p class="small">Comes with the Founding Pass: track applications for you and family, money blocked and refunds.</p>'); set("port", '<p class="small">Comes with the Founding Pass: holdings value, gains and tax year in one place.</p>'); }
    else {
      var open = APPS.filter(function (a) { return a.status === "applied"; }).length;
      set("apps", '<p class="bn"><b>' + APPS.length + "</b> application" + (APPS.length === 1 ? "" : "s") + " · <b>" + open + "</b> awaiting allotment</p>" + (T.blocked ? '<p class="small">Money blocked: <b>' + inr(T.blocked) + "</b></p>" : "") + li(APPS.slice(0, 3).map(function (a) { return esc(a.ipo_name) + " · " + esc(a.applicant || "") + " · " + esc(a.status || ""); })));
      var L = lots(), h = L.filter(function (x) { return !x.sold; });
      set("port", '<p class="bn"><b>' + h.length + "</b> holding" + (h.length === 1 ? "" : "s") + " · <b>" + (L.length - h.length) + "</b> sold</p>" + (T.value ? '<p class="small">Value now <b>' + inr(T.value) + "</b>" + (T.gain != null ? ' · <span class="' + (T.gain >= 0 ? "g" : "r") + '">' + (T.gain >= 0 ? "+" : "−") + inr(Math.abs(T.gain)) + "</span> vs issue" : "") + "</p>" : '<p class="small">Mark an application as Allotted to see it here.</p>'));
    }
    var plan = { owner: "Owner access", plus: "Founding Plus", founding: "Founding Pass", chai: "Chai Pass", member: "Free member" }[QT.tier] || "Free member";
    set("bill", '<p class="bn"><b>' + esc(plan) + "</b></p>" + (me.paid_until ? '<p class="small">' + (me.autopay_status === "active" ? "Renews" : "Active until") + " <b>" + fd(new Date(me.paid_until)) + "</b>" + (me.autopay_status ? " · Autopay " + esc(me.autopay_status === "active" ? "on" : "off") : "") + "</p>" : "") + (me.card_no ? '<p class="small">Member No. ' + esc(me.card_no) + (me.founding_no ? " · Founding #" + esc(me.founding_no) : "") + "</p>" : ""));
    set("perks", '<p class="bn"><b>' + PK + "</b> Study Pack" + (PK === 1 ? "" : "s") + " downloaded</p>" + (QT.tier === "founding" && QT.packs_left != null ? '<p class="small">' + QT.packs_left + " of 5 left this month</p>" : QT.tier === "plus" || QT.tier === "owner" ? '<p class="small">Unlimited with your plan</p>' : ""));
  }
  function tiles() {
    var h = [["Watching", T.watch == null ? "–" : T.watch, "IPOs"], ["Money blocked", T.blocked == null ? "–" : inr(T.blocked), "in open applications"],
      ["Holdings value", T.value == null ? "–" : inr(T.value), T.gain == null ? "" : (T.gain >= 0 ? "▲ " : "▼ ") + inr(Math.abs(T.gain)) + " vs issue"], ["Alerts set", T.alerts == null ? "–" : T.alerts, "allotment & listing"]];
    $("tiles").innerHTML = h.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join("");
  }

  /* ---------- watchlist & alerts ---------- */
  var W = [], A = [];
  async function watchlist() {
    var a = await Promise.all([sb.from("member_watchlist").select("ipo_name,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      sb.from("alert_requests").select("ipo_name,kind,sent_at,listing_sent_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false })]);
    W = a[0].data || []; A = a[1].data || []; setTimeout(news, 0);
    T.watch = W.length; T.alerts = A.length; tiles();
    var alertOn = {}; A.forEach(function (x) { alertOn[x.ipo_name] = x; });
    var names = Object.keys(BY).sort(function (x, y) { return order(BY[x]) - order(BY[y]) || x.localeCompare(y); });
    var have = {}; W.forEach(function (w) { have[w.ipo_name] = 1; });
    var opts = names.filter(function (n) { return !have[n]; }).map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + " · " + esc(BY[n].kind === "calendar" ? BY[n].status : BY[n].kind === "listed" ? "Listed" : "Pipeline") + "</option>"; }).join("");
    var rows = W.map(function (w) {
      var i = BY[w.ipo_name], al = alertOn[w.ipo_name], canAlert = i && i.kind === "calendar" && i.listing && today() <= i.listing;
      return '<div class="wrow"><div><a href="/ipo/' + slug(w.ipo_name) + '/"><b>' + esc(w.ipo_name) + '</b></a><div class="small">' + (i ? nextStep(i) : "No longer tracked") + (i && i.kind === "listed" ? " · " + liveLink(i.name) : "") + "</div></div>" +
        '<div class="wact">' + (al ? '<span class="tag ok">' + (al.sent_at ? "Allotment sent" : "Alert on") + "</span>" + (!al.sent_at ? '<button class="lnk" type="button" data-unalert="' + esc(w.ipo_name) + '">turn off</button>' : "") : canAlert ? '<button class="jbtn sm" type="button" data-alert="' + esc(w.ipo_name) + '">Alert me</button>' : "") +
        '<button class="lnk" type="button" data-unwatch="' + esc(w.ipo_name) + '" aria-label="Remove ' + esc(w.ipo_name) + ' from watchlist">remove</button></div></div>';
    }).join("");
    var hist = A.filter(function (x) { return x.sent_at || x.listing_sent_at; }).map(function (x) {
      return "<li>" + esc(x.ipo_name) + ": " + (x.sent_at ? "allotment email " + fd(new Date(x.sent_at)) : "") + (x.listing_sent_at ? " · listing reminder " + fd(new Date(x.listing_sent_at)) : "") + "</li>";
    }).join("");
    $("watchbox").innerHTML = '<div class="addw"><label class="sr" for="wsel">Add an IPO to your watchlist</label><select id="wsel"><option value="">Add an IPO to watch…</option>' + opts + '</select><button class="jbtn" type="button" data-act="watch">Watch</button></div>' +
      (rows || '<p class="small">Nothing on your watchlist yet. Add an IPO above to see its dates here and switch on alerts.</p>') +
      '<p class="small">Alerts email you when allotment status is out (with the registrar link) and on listing morning. They are included in your pass.</p>' +
      (hist ? '<details><summary class="small">Alert history</summary><ul class="small">' + hist + "</ul></details>" : "");
  }
  function order(i) { return i.kind === "calendar" ? 0 : i.kind === "pipeline" ? 1 : 2; }

  /* ---------- applications & holdings ---------- */
  var APPS = [];
  function appCalc(a) {
    var i = BY[a.ipo_name] || {}, lot = a.lot_size || i.lot || null, price = a.price != null ? +a.price : (i.price || null);
    var amt = lot && price ? a.lots * lot * price : null, sh = a.shares_allotted || 0;
    var inv = sh && price ? sh * price : null, cmp = i.cmp != null ? i.cmp : null;
    var val = a.status === "allotted" && sh && cmp != null ? sh * cmp : null;
    var real = a.status === "sold" && sh && price && a.sold_price ? sh * (a.sold_price - price) : null;
    var blocked = a.status === "applied" && !(i.kind === "listed") && amt ? amt : 0;
    return { i: i, lot: lot, price: price, amt: amt, inv: inv, val: val, gain: val != null && inv != null ? val - inv : null, real: real, blocked: blocked };
  }
  async function applications() {
    var r = await sb.from("member_applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    APPS = r.data || [];
    var tb = 0, tv = 0, ti = 0, tr = 0, any = false, anyR = false;
    var rows = APPS.map(function (a) {
      var c = appCalc(a); tb += c.blocked; if (c.val != null) { tv += c.val; ti += c.inv; any = true; } if (c.real != null) { tr += c.real; anyR = true; }
      var when = c.i.kind === "calendar" ? (a.status === "applied" ? "Allotment " + fds(c.i.allot) + " · refund by " + fds(c.i.refund) : "Listing " + fds(c.i.listing)) : c.i.kind === "listed" ? "Listed " + fds(c.i.listing) : "";
      var res = a.status === "allotted" ? (a.shares_allotted || 0) + " shares" + (c.val != null ? " · now " + inr(c.val) + ' <span class="' + (c.gain >= 0 ? "g" : "r") + '">(' + (c.gain >= 0 ? "+" : "−") + inr(Math.abs(c.gain)) + ")</span>" : "")
        : a.status === "sold" ? (a.shares_allotted || 0) + " sold @ " + inr(a.sold_price, 2) + (c.real != null ? ' <span class="' + (c.real >= 0 ? "g" : "r") + '">(' + (c.real >= 0 ? "+" : "−") + inr(Math.abs(c.real)) + ")</span>" : "") : esc(ST[a.status]);
      return "<tr><td><a href=\"/ipo/" + slug(a.ipo_name) + '/">' + esc(a.ipo_name) + '</a><div class="small">' + esc(a.applicant) + " · " + esc(CAT[a.category] || a.category) + "</div></td>" +
        "<td>" + a.lots + " lot" + (a.lots > 1 ? "s" : "") + (c.lot ? '<div class="small">' + a.lots * c.lot + " shares</div>" : "") + "</td><td>" + inr(c.amt) + (c.price ? '<div class="small">@ ' + inr(c.price, 2) + "</div>" : "") + "</td>" +
        "<td>" + res + (when ? '<div class="small">' + when + "</div>" : "") + "</td>" +
        '<td class="nowrap"><button class="lnk" type="button" data-edit="' + a.id + '">edit</button> <button class="lnk" type="button" data-del="' + a.id + '">delete</button></td></tr>';
    }).join("");
    T.blocked = tb; T.value = any ? tv : 0; T.gain = any ? tv - ti : null; tiles(); portfolio(); news();
    $("appbox").innerHTML = (APPS.length ? '<div class="sumrow"><div><span>Money blocked</span><b>' + inr(tb) + '</b></div><div><span>Holdings at latest price</span><b>' + (any ? inr(tv) : "–") + '</b></div><div><span>Gain vs issue (unsold)</span><b class="' + (tv - ti >= 0 ? "g" : "r") + '">' + (any ? (tv - ti >= 0 ? "+" : "−") + inr(Math.abs(tv - ti)) : "–") + '</b></div><div><span>Booked (sold)</span><b class="' + (tr >= 0 ? "g" : "r") + '">' + (anyR ? (tr >= 0 ? "+" : "−") + inr(Math.abs(tr)) : "–") + "</b></div></div>" +
      '<div class="tw"><table><thead><tr><th>IPO · applicant</th><th>Bid</th><th>Amount</th><th>Result</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>"
      : '<p class="small">No applications yet. Add the IPOs you (or your family) applied for to see money blocked, refund dates, allotment results and gains in one place.</p>') +
      '<p class="small">Gains use the latest price (as of ' + esc(asOf()) + ", not live), before charges and tax. Use a label like \"Self\" or \"Mother\"; please don't enter PAN or bank details.</p>";
  }
  function appForm(a) {
    a = a || {};
    var names = Object.keys(BY).filter(function (n) { return BY[n].kind !== "pipeline"; }).sort(function (x, y) { return order(BY[x]) - order(BY[y]) || x.localeCompare(y); });
    var box = $("appform"); box.hidden = false;
    box.innerHTML = '<form id="af" class="af"><input type="hidden" id="afid" value="' + (a.id || "") + '">' +
      '<label>IPO<select id="afn" required><option value="">Choose…</option>' + names.map(function (n) { return '<option' + (n === a.ipo_name ? " selected" : "") + ' value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("") + "</select></label>" +
      '<label>Applicant<input id="afa" maxlength="40" value="' + esc(a.applicant || "Self") + '" required></label>' +
      '<label>Category<select id="afc">' + Object.keys(CAT).map(function (k) { return '<option value="' + k + '"' + (k === (a.category || "retail") ? " selected" : "") + ">" + CAT[k] + "</option>"; }).join("") + "</select></label>" +
      '<label>Lots<input id="afl" type="number" min="1" max="10000" value="' + (a.lots || 1) + '" required></label>' +
      '<label>Lot size (shares)<input id="afs" type="number" min="1" value="' + (a.lot_size || "") + '" placeholder="auto"></label>' +
      '<label>Price per share (₹)<input id="afp" type="number" min="0.01" step="0.01" value="' + (a.price || "") + '" placeholder="auto"></label>' +
      '<label>Status<select id="afst">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === (a.status || "applied") ? " selected" : "") + ">" + ST[k] + "</option>"; }).join("") + "</select></label>" +
      '<label>Shares allotted<input id="afsh" type="number" min="0" value="' + (a.shares_allotted == null ? "" : a.shares_allotted) + '"></label>' +
      '<label>Sold at (₹/share)<input id="afsp" type="number" min="0.01" step="0.01" value="' + (a.sold_price || "") + '"></label>' +
      '<label>Sold on (date)<input id="afso" type="date" value="' + (a.sold_on || "") + '"></label>' +
      '<label class="wide">Note<input id="afno" maxlength="120" value="' + esc(a.note || "") + '" placeholder="e.g. applied via my broker app"></label>' +
      '<div class="wide"><button class="jbtn" type="submit">' + (a.id ? "Save changes" : "Add application") + '</button> <button class="lnk" type="button" data-act="cancelapp">Cancel</button> <span class="small" id="afcalc"></span></div></form>';
    var calc = function () {
      var i = BY[$("afn").value] || {}, lot = +$("afs").value || i.lot || 0, pr = +$("afp").value || i.price || 0, l = +$("afl").value || 0;
      $("afs").placeholder = i.lot ? "auto: " + i.lot : "enter"; $("afp").placeholder = i.price ? "auto: " + i.price : "enter";
      var amt = lot * pr * l, cat = $("afc").value, warn = "";
      if (cat === "retail" && amt > 200000) warn = " · above ₹2 lakh: that's the HNI category";
      if (cat === "shni" && amt && (amt <= 200000 || amt > 1000000)) warn = " · small HNI is above ₹2 lakh up to ₹10 lakh";
      if (cat === "bhni" && amt && amt <= 1000000) warn = " · big HNI is above ₹10 lakh";
      $("afcalc").innerHTML = amt ? "Amount " + inr(amt) + ' <span class="r">' + warn + "</span>" : "";
    };
    ["afn", "afl", "afs", "afp", "afc"].forEach(function (k) { $(k).addEventListener("input", calc); $(k).addEventListener("change", calc); }); calc();
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  async function saveApp(e) {
    e.preventDefault();
    var num = function (id) { var v = $(id).value; return v === "" ? null : +v; };
    var i = BY[$("afn").value] || {};
    var row = { ipo_name: $("afn").value, applicant: $("afa").value.trim() || "Self", category: $("afc").value, lots: num("afl"), lot_size: num("afs") || i.lot || null, price: num("afp") || i.price || null,
      status: $("afst").value, shares_allotted: num("afsh"), sold_price: num("afsp"), sold_on: $("afso").value || null, note: $("afno").value.trim() || null };
    if (!row.ipo_name) return toast("Choose the IPO.", false);
    if (row.status === "allotted" || row.status === "sold") { if (!row.shares_allotted) return toast("Enter the number of shares allotted.", false); }
    if (row.status === "sold" && !row.sold_price) return toast("Enter the price you sold at.", false);
    if (row.status === "sold" && !row.sold_on) return toast("Enter the date you sold, so the statement can show the holding period.", false);
    var id = $("afid").value, r = id ? await sb.from("member_applications").update(row).eq("id", +id) : await sb.from("member_applications").insert(row);
    if (r.error) return toast("Couldn't save: " + esc(r.error.message), false);
    $("appform").hidden = true; toast("✓ Saved."); applications();
  }

  /* ---------- membership & billing ---------- */
  async function membership() {
    var a = await Promise.all([sb.from("rzp_payments").select("payment_id,item,ipo_name,amount,created_at,subscription_id").eq("user_id", user.id).order("created_at", { ascending: false }), sb.rpc("my_referral")]);
    var P = a[0].data || [], ref = a[1].data || {};
    var label = { founding: "Founding Pass (monthly)", founding_y: "Founding Pass (yearly)", plus: "Founding Plus (monthly)", chai: "Chai Pass (monthly)", pass: "Chai Pass", alert: "Allotment alert", pack: "Study Pack", card: "Member Card" };
    var price = { founding: "₹49/month", founding_y: "₹490/year", plus: "₹99/month", chai: "₹5/month" }[me.sub_plan] || "";
    var link = location.origin + "/join/?ref=" + (ref.code || "");
    $("billbox").innerHTML = '<div class="bgrid"><div><span>Plan</span><b>' + esc(QT.tier === "member" ? "Free member" : label[me.sub_plan] || (me.is_owner ? "Owner access" : "–")) + "</b><small>" + price + (me.founding_no ? " · early-bird price" : "") + "</small></div>" +
      "<div><span>Paid up to</span><b>" + (me.paid_until ? fd(new Date(me.paid_until)) : "–") + "</b><small>" + (me.rzp_subscription_id ? ({ active: "Autopay on: renews automatically (UPI Autopay / card / netbanking)", halted: "Autopay paused: the last renewal failed. Update your UPI or card from the payment app, or renew on the Join page", cancelled: "Autopay off: access runs until this date", paused: "Autopay paused" }[me.autopay_status || "active"] || "Renews automatically") : "Renew from the Join page") + (me.rzp_subscription_id && (me.autopay_status || "active") !== "cancelled" ? '<br><button type="button" class="apoff" id="apoff" style="margin-top:6px;border:1px solid #d9e4e0;background:#fff;border-radius:16px;padding:5px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer;color:#0d2b27">Turn off Autopay</button>' : "") + "</small></div>" +
      "<div><span>Member since</span><b>" + (me.created_at ? fd(new Date(me.created_at)) : "–") + "</b><small>" + esc(me.email || user.email) + "</small></div>" +
      "<div><span>Wallet</span><b>" + inr(ref.credit || 0) + "</b><small>" + (ref.joined || 0) + " friends joined with your link</small></div></div>" +
      '<div class="cardrow"><div class="mcard mini"><div class="mc1"><span>IPO <i>Atlas</i></span><small>MEMBER</small></div>' + (me.founding_no ? '<div class="mc4">★ FOUNDING #' + me.founding_no + "</div>" : "") +
      '<div class="mc2">' + '<small style="font-size:.42em;letter-spacing:.14em;opacity:.75;vertical-align:.35em">MEMBER </small>No. ' + (ref.card_no || me.card_no || "—") + '</div><div class="mc3"><span>' + esc((me.email || user.email).split("@")[0]) + "</span><span>ipoatlas.in</span></div></div>" +
      '<div><p class="small">Your numbered Member Card.' + (ref.card_no || me.card_no ? "" : " Claim your number on the Join page.") + '</p><a class="jbtn ghost" href="/join/#card">Download card</a>' +
      '<p class="small" style="margin-top:14px">Your invite link (₹5 to your wallet for each friend who joins, up to 20):</p><div class="refl"><input id="reflink" readonly value="' + esc(link) + '"><button class="jbtn" type="button" data-act="copyref">Copy</button></div></div></div>' +
      "<h3>Weekly email digest</h3><p class=\"small\">Every Sunday evening: your week ahead, your holdings, news on your IPOs and the market week.</p><label class=\"tgl\"><input type=\"checkbox\" id=\"dig\"" + (me.digest_opt_out ? "" : " checked") + "> <span>" + (me.digest_opt_out ? "Off" : "On") + "</span></label>" +
      "<h3>Payments &amp; receipts</h3>" + (P.length ? '<div class="tw"><table><thead><tr><th>Date</th><th>For</th><th>Amount</th><th>Payment ID</th><th></th></tr></thead><tbody>' + P.map(function (p, k) {
        return "<tr><td>" + fd(new Date(p.created_at)) + "</td><td>" + esc(label[p.item] || p.item) + (p.ipo_name ? " · " + esc(p.ipo_name) : "") + "</td><td>" + inr((p.amount || 0) / 100, 2) + '</td><td class="small">' + esc(p.payment_id) + '</td><td><button class="lnk" type="button" data-rcpt="' + k + '">receipt</button></td></tr>';
      }).join("") + "</tbody></table></div>" : '<p class="small">No payments yet.</p>') +
      '<p class="small">To change or cancel your plan, see the <a href="/join/">Join page</a>, or write to <a href="mailto:contact@ipoatlas.in">contact@ipoatlas.in</a>. Refunds follow our <a href="/refund/">refund policy</a>.</p>';
    membership.P = P; membership.label = label;
  }
  function receipt(k) {
    var p = membership.P[k], L = membership.label; if (!p) return;
    var w = window.open("", "_blank"); if (!w) return toast("Allow pop-ups to open the receipt.", false);
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>IPO Atlas receipt ' + esc(p.payment_id) + '</title><style>body{font:15px/1.6 Arial,sans-serif;color:#0d2b27;max-width:640px;margin:40px auto;padding:0 20px}h1{font:700 26px Georgia,serif}table{width:100%;border-collapse:collapse;margin:18px 0}td{padding:8px;border-bottom:1px solid #d9e4e0}td:first-child{color:#5b7a72;width:40%}.s{font-size:12px;color:#5b7a72}</style></head><body>' +
      '<h1>IPO <span style="color:#b8862b">Atlas</span> · Payment receipt</h1><table>' +
      "<tr><td>Received from</td><td>" + esc(me.email || user.email) + "</td></tr><tr><td>For</td><td>" + esc(L[p.item] || p.item) + (p.ipo_name ? " · " + esc(p.ipo_name) : "") + "</td></tr>" +
      "<tr><td>Amount</td><td><b>" + inr((p.amount || 0) / 100, 2) + "</b></td></tr><tr><td>Date</td><td>" + fd(new Date(p.created_at)) + "</td></tr><tr><td>Payment ID</td><td>" + esc(p.payment_id) + "</td></tr>" +
      (me.founding_no ? "<tr><td>Founding Member</td><td>#" + me.founding_no + "</td></tr>" : "") + "</table>" +
      '<p class="s">IPO Atlas, run by Sinha &amp; Sinha Associates, Kolkata · ipoatlas.in · contact@ipoatlas.in. Payment processed by Razorpay. This is a payment acknowledgement, not a tax invoice.</p>' +
      '<p><button onclick="print()">Print / Save as PDF</button></p></body></html>');
    w.document.close();
  }

  /* ---------- study pack picker (any IPO, unlimited for pass holders) ---------- */
  function packPicker() {
    var seen = {}, grp = function (lab, arr) { var o = arr.filter(function (x) { if (seen[x.name]) return false; seen[x.name] = 1; return true; }).map(function (x) { return '<option value="' + esc(x.name) + '">' + esc(x.name) + (F[x.name] ? "" : " (no financials yet)") + "</option>"; }).join(""); return o ? '<optgroup label="' + lab + '">' + o + "</optgroup>" : ""; };
    var mineL = mine().map(function (n) { return { name: n }; });
    var opts = grp("My watchlist &amp; applications", mineL) + grp("IPO calendar", (D.upcoming || [])) + grp("Listed IPOs", (D.listed || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })) + grp("Pipeline (DRHP filed)", (D.pipeline || []).filter(function (x) { return F[x.name]; }));
    return '<div class="pkpick"><h3>Download a Study Pack</h3><p class="small">' + (QT.tier === "plus" || QT.tier === "owner" ? "Unlimited with Founding Plus. " : QT.tier === "founding" && QT.packs_left != null ? QT.packs_left + " of 5 left this month on your Founding Pass (resets on the 1st); more with ₹9 pay as you go (2 IPOs). " : (QT.free_pack ? "Your first one is free; then " : "") + "₹9 pay as you go for 2 IPO picks (until they list), or 5 a month with the Founding Pass. ") + 'Each pack is a designed <b>PDF</b>: key facts, timeline, subscription, financials with charts, ratios, peers and sourced updates.</p>' +
      '<div class="addw"><label class="sr" for="pksel">Choose an IPO</label><select id="pksel"><option value="">Choose an IPO…</option>' + opts + '</select> <button class="jbtn" type="button" data-act="pack">⬇ Download PDF</button></div></div>';
  }
  function packLib() { return window.IPOPack ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "/js/pack.js?v=4"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  async function getPack(name, btn) {
    if (!name) return toast("Choose an IPO first.", false);
    if (btn) btn.disabled = true;
    try {
      var r = await sb.rpc("claim_free", { item: "pack", ipo: name });
      if (r.error) throw r.error;
      if (!r.data.ok) { toast((r.data.reason === "quota_used" ? "You've used this month's 5 Study Packs. Get it with <a href=\"/join/?duo=" + slug(name) + "#payg\">pay as you go (₹9 for this + 1 more IPO)</a>, or <a href=\"/join/#plans\">move to Founding Plus</a> for unlimited." : "You've used your free Study Pack. Get it with <a href=\"/join/?duo=" + slug(name) + "#payg\">pay as you go (₹9 for this + 1 more IPO)</a>, or 5 a month with the <a href=\"/join/#plans\">Founding Pass</a>."), false); return; }
      toast("Preparing the Study Pack PDF for " + esc(name) + "…");
      await packLib();
      await window.IPOPack.build(name, { member: me.card_no ? "Member No. " + String(me.card_no).padStart(5, "0") : (me.email || user.email) });
      toast("✓ Downloaded the Study Pack for " + esc(name) + ". Check your Downloads folder.");
      if (!r.data.already) { var q2 = await sb.rpc("my_quota"); if (!q2.error) QT = q2.data; perks(); }
    } catch (e) { console.error(e); toast("Couldn't build the pack. Please try again.", false); }
    finally { if (btn) btn.disabled = false; }
  }

  /* ---------- study packs & Founding Plus perks ---------- */
  async function perks() {
    var a = await Promise.all([sb.from("pack_claims").select("ipo_name,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      sb.from("service_enquiries").select("service,status,created_at,use_credit,credit_applied").eq("user_id", user.id).order("created_at", { ascending: false })]);
    var K = a[0].data || [], E = a[1].data || [], plus = me.sub_plan === "plus" || me.is_owner;
    PK = K.length;
    var yearAgo = new Date(Date.now() - 365 * 864e5), used = E.filter(function (e) { return e.credit_applied && new Date(e.created_at) > yearAgo; })[0];
    var pending = E.filter(function (e) { return e.use_credit && !e.credit_applied; })[0];
    var dq = await sb.rpc("my_duo"), DU = !dq.error && dq.data && dq.data.picks ? dq.data : { picks: [], passes: [] };
    var dleft = (DU.passes || []).reduce(function (a, p) { return a + p.left; }, 0), dpicks = (DU.picks || []).filter(function (k) { return k.live; });
    var duoH = dleft || dpicks.length ? '<div class="pkpick" style="background:#fff8e8;border-color:#ecd9a8"><h3>Pay as you go</h3>' +
      (dpicks.length ? dpicks.map(function (k) { return '<p class="small" style="margin:4px 0"><a href="/ipo/' + slug(k.ipo) + '/"><b>' + esc(k.ipo) + "</b></a> · Study Pack, full analysis and allotment alert " + (k.listed_at_pick ? "for 30 days from " + fd(new Date(k.picked_at)) : "until it lists") + "</p>"; }).join("") : "") +
      (dleft ? '<p class="small" style="margin:6px 0 0"><b>' + dleft + " pick" + (dleft > 1 ? "s" : "") + " left</b>, to use by " + fd(new Date(DU.passes[0].pick_until)) + ". Open any IPO page and tap <b>Use a pick here</b>. Picks are final.</p>" : "") + "</div>" : "";
    $("perkbox").innerHTML = duoH + packPicker() + "<h3>Your Study Packs</h3>" + (K.length ? "<ul class=\"plist\">" + K.map(function (k) {
      return '<li><a href="/ipo/' + slug(k.ipo_name) + '/#study">' + esc(k.ipo_name) + '</a> <span class="small">' + fd(new Date(k.created_at)) + '</span> <button class="lnk" type="button" data-pack="' + esc(k.ipo_name) + '">⬇ download again</button></li>';
    }).join("") + "</ul>" : '<p class="small">No Study Packs yet. Pick any IPO above, or tap <b>Study Pack</b> on an IPO page.</p>') +
      "<h3>Founding Plus: ₹500 off a Sinha &amp; Sinha service</h3>" +
      (plus ? "<p>" + (used ? "Used this year on <b>" + esc(used.service) + "</b> (" + fd(new Date(used.created_at)) + "). Your next credit comes with your next paid year." : pending ? "Credit requested for <b>" + esc(pending.service) + "</b>. Our team will apply it on your bill." : "Available: ₹500 off one service this paid year (GST, ROC, audit, IPO readiness and more).") + "</p>" +
        (!used && !pending ? '<a class="jbtn" href="/services/?credit=1#enquire">Request a service with my credit</a>' : "") +
        (E.length ? '<details><summary class="small">Your service enquiries</summary><ul class="small">' + E.map(function (e) { return "<li>" + esc(e.service) + " · " + fd(new Date(e.created_at)) + " · " + esc(e.status) + (e.use_credit ? " · ₹500 credit " + (e.credit_applied ? "applied" : "requested") : "") + "</li>"; }).join("") + "</ul></details>" : "")
        : '<p class="small">Founding Plus (₹99/month) adds ₹500 off one Sinha &amp; Sinha service every paid year. <a href="/join/">Upgrade on the Join page</a>.</p>');
  }


  /* ---------- my news & dates ---------- */
  function mine() { var m = {}; W.forEach(function (w) { m[w.ipo_name] = 1; }); APPS.forEach(function (a) { m[a.ipo_name] = 1; }); return Object.keys(m); }
  function news() {
    var box = $("newsbox"); if (!box) return;
    var names = mine(), t = today(), wk = new Date(t); wk.setDate(wk.getDate() + 7);
    var ev = [];
    names.forEach(function (n) {
      var i = BY[n]; if (!i || i.kind !== "calendar") return;
      [[i.open, "opens for bidding"], [i.close, "last day to bid"], [i.allot, "allotment status out"], [i.refund, "refunds / shares credited"], [i.listing, "lists on NSE/BSE"]].forEach(function (x) {
        if (x[0] && x[0] >= t && x[0] <= wk) ev.push({ d: x[0], n: n, t: x[1] });
      });
    });
    ev.sort(function (a, b) { return a.d - b.d; });
    NEWS.ev = ev;
    var since = new Date(t); since.setDate(since.getDate() - 30);
    var it = UPD.filter(function (x) { return names.indexOf(x.name) >= 0 && pd(x.time) >= since; }).slice(0, 12);
    NEWS.it = it;
    var dl = function (d) { var diff = Math.round((d - t) / 864e5); return diff === 0 ? "<b>Today</b>" : diff === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }); };
    box.innerHTML = (!names.length ? '<p class="small">Add IPOs to your watchlist or log an application, and their key dates and sourced news will appear here.</p>' :
      "<h3>Next 7 days</h3>" + (ev.length ? '<ul class="evl">' + ev.map(function (e) { return '<li><span class="evd">' + dl(e.d) + '</span><span><a href="/ipo/' + slug(e.n) + '/"><b>' + esc(e.n) + "</b></a> " + e.t + "</span></li>"; }).join("") + "</ul>" : '<p class="small">No key dates for your IPOs in the next 7 days.</p>') +
      "<h3>Latest updates on your IPOs</h3>" + (it.length ? '<ul class="nwl">' + it.map(function (x) {
        return '<li><div class="small">' + esc(String(x.time).replace("T", " ").slice(0, 16)) + " IST" + (x.kind ? " · " + esc(x.kind) : "") + '</div><a href="/ipo/' + slug(x.name) + '/"><b>' + esc(x.name) + "</b></a>: " + esc(x.text) + (x.url ? ' <span class="small">Source: <a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.src || "source") + " ↗</a></span>" : "") + "</li>";
      }).join("") + "</ul>" : '<p class="small">No updates on your IPOs in the last 30 days. <a href="/ipo-news/">See all IPO news →</a></p>')) +
      '<p class="small">Every update names its source. <a href="/ipo-news/">All IPO news →</a></p>';
  }

  /* ---------- portfolio ---------- */
  var fy = function (d) { if (!d) return ""; var y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return "FY" + String(y + 1).slice(2) + " (Apr " + y + "–Mar " + (y + 1) + ")"; };
  function lots() {
    return APPS.filter(function (a) { return (a.status === "allotted" || a.status === "sold") && a.shares_allotted; }).map(function (a) {
      var c = appCalc(a), i = c.i, sh = +a.shares_allotted, inv = c.price ? sh * c.price : null;
      var acq = i.allot || null, sold = a.status === "sold", sd = sold ? pd(a.sold_on) : null;
      var days = acq ? Math.round(((sd || today()) - acq) / 864e5) : null;
      var lt = acq ? (function () { var y = new Date(acq); y.setFullYear(y.getFullYear() + 1); return (sd || today()) > y; })() : null;
      var px = sold ? +a.sold_price : (i.cmp != null ? +i.cmp : null), val = px != null ? sh * px : null;
      return { a: a, i: i, sh: sh, price: c.price, inv: inv, px: px, val: val, gain: val != null && inv != null ? val - inv : null, pct: px != null && c.price ? (px / c.price - 1) * 100 : null, sold: sold, sd: sd, acq: acq, days: days, lt: lt };
    });
  }
  function portfolio() {
    var box = $("portbox"); if (!box) return;
    var L = lots(), open = L.filter(function (x) { return !x.sold; }), done = L.filter(function (x) { return x.sold; });
    if (!L.length) { box.innerHTML = '<p class="small">Once you mark an application as <b>Allotted</b> (with the shares you got) or <b>Sold</b>, it shows here with its value, gain and holding period. Use the export buttons for an Excel file or a PDF statement.</p>'; return; }
    var sum = function (a, k) { return a.reduce(function (s, x) { return s + (x[k] || 0); }, 0); };
    var oi = sum(open, "inv"), ov = sum(open.filter(function (x) { return x.val != null; }), "val"), oiv = sum(open.filter(function (x) { return x.val != null; }), "inv");
    var dg = sum(done, "gain");
    var bar = function (p) { if (p == null) return ""; var w = Math.min(100, Math.abs(p)); return '<span class="pbar"><i class="' + (p >= 0 ? "u" : "d") + '" style="width:' + w + '%"></i></span>'; };
    var row = function (x) {
      return "<tr><td><a href=\"/ipo/" + slug(x.a.ipo_name) + '/">' + esc(x.a.ipo_name) + '</a><div class="small">' + esc(x.a.applicant) + (x.i.kind === "listed" ? " · " + liveLink(x.a.ipo_name) : "") + "</div></td>" +
        "<td>" + x.sh + '<div class="small">@ ' + inr(x.price, 2) + "</div></td><td>" + inr(x.inv) + "</td>" +
        "<td>" + (x.px != null ? inr(x.px, 2) : "–") + '<div class="small">' + (x.sold ? "sold " + fd(x.sd) : "as of " + esc(asOf())) + "</div></td>" +
        "<td>" + inr(x.val) + "</td>" +
        '<td class="' + (x.gain >= 0 ? "g" : "r") + '">' + (x.gain == null ? "–" : (x.gain >= 0 ? "+" : "−") + inr(Math.abs(x.gain))) + "<div>" + sg(x.pct) + " " + bar(x.pct) + "</div></td>" +
        "<td>" + (x.days != null ? x.days + " days" : "–") + '<div class="small">' + (x.lt == null ? "" : x.lt ? "long term" : "short term") + (x.i.allotApprox ? " · approx." : "") + "</div></td></tr>";
    };
    var head = "<thead><tr><th>IPO · holder</th><th>Shares</th><th>Invested</th><th>Price</th><th>Value</th><th>Gain</th><th>Held</th></tr></thead>";
    var byFy = {}; done.forEach(function (x) { var k = fy(x.sd) || "Date not entered"; byFy[k] = byFy[k] || { st: 0, lt: 0, n: 0 }; byFy[k][x.lt ? "lt" : "st"] += x.gain || 0; byFy[k].n++; });
    box.innerHTML = '<div class="sumrow"><div><span>Invested (holding)</span><b>' + inr(oi) + '</b></div><div><span>Value now</span><b>' + (open.length ? inr(ov) : "–") + '</b></div><div><span>Unrealised gain</span><b class="' + (ov - oiv >= 0 ? "g" : "r") + '">' + (open.length ? (ov - oiv >= 0 ? "+" : "−") + inr(Math.abs(ov - oiv)) + " (" + sg(oiv ? (ov / oiv - 1) * 100 : null) + ")" : "–") + '</b></div><div><span>Realised gain (sold)</span><b class="' + (dg >= 0 ? "g" : "r") + '">' + (done.length ? (dg >= 0 ? "+" : "−") + inr(Math.abs(dg)) : "–") + "</b></div></div>" +
      (open.length ? "<h3>Holding</h3><div class=\"tw\"><table class=\"pt\">" + head + "<tbody>" + open.map(row).join("") + "</tbody></table></div>" : "") +
      (done.length ? "<h3>Sold</h3><div class=\"tw\"><table class=\"pt\">" + head + "<tbody>" + done.map(row).join("") + "</tbody></table></div>" +
        "<h3>Gains by financial year (for your CA)</h3><div class=\"tw\"><table><thead><tr><th>Financial year of sale</th><th>Short-term gain</th><th>Long-term gain</th><th>Sales</th></tr></thead><tbody>" +
        Object.keys(byFy).sort().map(function (k) { var v = byFy[k]; return "<tr><td>" + esc(k) + '</td><td class="' + (v.st >= 0 ? "g" : "r") + '">' + inr(v.st) + '</td><td class="' + (v.lt >= 0 ? "g" : "r") + '">' + inr(v.lt) + "</td><td>" + v.n + "</td></tr>"; }).join("") + "</tbody></table></div>" : "") +
      '<p class="small">Held for more than 12 months from allotment counts as long term for listed shares; otherwise short term. Allotment dates of older listings are approximate (two working days before listing). Figures are before brokerage, charges and tax, and are not tax advice. Need help with your return? <a href="/services/">Sinha &amp; Sinha Associates</a> can help.</p>';
  }

  /* ---------- exports ---------- */
  function exportCSV() {
    if (!APPS.length) return toast("Nothing to export yet. Add an application first.", false);
    var q = function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var iso = function (d) { return d ? d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") : ""; };
    var L = {}; lots().forEach(function (x) { L[x.a.id] = x; });
    var rows = [["IPO", "Applicant", "Category", "Lots", "Lot size", "Price per share", "Amount applied", "Status", "Shares allotted", "Allotment date", "Allotment date approx.", "Latest price", "Price as of", "Value at latest price", "Unrealised gain", "Sold price", "Sold on", "Realised gain", "Holding days", "Term", "Financial year of sale", "Note"]];
    APPS.forEach(function (a) {
      var c = appCalc(a), x = L[a.id] || {};
      rows.push([a.ipo_name, a.applicant, CAT[a.category] || a.category, a.lots, c.lot || "", c.price || "", c.amt != null ? Math.round(c.amt) : "", ST[a.status], a.shares_allotted || "", iso(x.acq), x.i && x.i.allotApprox ? "yes" : "", c.i.cmp != null ? c.i.cmp : "", asOf(),
        !x.sold && x.val != null ? Math.round(x.val) : "", !x.sold && x.gain != null ? Math.round(x.gain) : "", a.sold_price || "", a.sold_on || "", x.sold && x.gain != null ? Math.round(x.gain) : "", x.days != null ? x.days : "", x.lt == null ? "" : x.lt ? "Long term" : "Short term", x.sold ? fy(x.sd) : "", a.note || ""]);
    });
    var csv = "\ufeff" + rows.map(function (r) { return r.map(q).join(","); }).join("\r\n");
    var b = new Blob([csv], { type: "text/csv;charset=utf-8" }), u = URL.createObjectURL(b), el = document.createElement("a");
    el.href = u; el.download = "IPO Atlas applications " + iso(new Date()) + ".csv"; document.body.appendChild(el); el.click(); setTimeout(function () { URL.revokeObjectURL(u); el.remove(); }, 1000);
    toast("✓ Downloaded. It opens in Excel or Google Sheets.");
  }
  function statement() {
    if (!APPS.length) return toast("Nothing to put in a statement yet. Add an application first.", false);
    var w = window.open("", "_blank"); if (!w) return toast("Allow pop-ups to open the statement.", false);
    var port = $("portbox") ? $("portbox").innerHTML : "", apps = $("appbox") ? $("appbox").innerHTML : "";
    var clean = function (h) { return h.replace(/<button[^>]*>.*?<\/button>/g, "").replace(/<a [^>]*>(.*?)<\/a>/g, "$1"); };
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>IPO Atlas statement</title><style>body{font:13px/1.5 Arial,sans-serif;color:#0d2b27;max-width:900px;margin:30px auto;padding:0 18px}h1{font:700 24px Georgia,serif;margin:0}h2{font:700 17px Georgia,serif;margin:22px 0 8px;border-bottom:2px solid #d9a441;padding-bottom:4px}h3{font-size:14px;margin:14px 0 6px}table{width:100%;border-collapse:collapse;margin:6px 0}th{background:#0d2b27;color:#fff;text-align:left;padding:6px;font-size:12px}td{border-bottom:1px solid #d9e4e0;padding:6px;vertical-align:top}.small{font-size:11px;color:#5b7a72}.g{color:#1f7a63}.r{color:#b23a30}.sumrow{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.sumrow div{background:#f3f8f6;border-radius:8px;padding:8px}.sumrow span{display:block;font-size:11px;color:#5b7a72}.sumrow b{font-size:15px}.pbar{display:none}.top{display:flex;justify-content:space-between;align-items:flex-end}@media print{button{display:none}}</style></head><body>' +
      '<div class="top"><div><h1>IPO <span style="color:#b8862b">Atlas</span> · Member statement</h1><div class="small">' + esc(me.email || user.email) + (me.card_no ? " · Member No. " + esc(me.card_no) : "") + "</div></div><div class=\"small\">Prepared " + fd(new Date()) + "<br>Prices as of " + esc(asOf()) + "</div></div>" +
      "<h2>Portfolio</h2>" + clean(port) + "<h2>All applications</h2>" + clean(apps) +
      '<p class="small" style="margin-top:20px">Prepared from the details you entered on ipoatlas.in and public price data (not live). Before brokerage, charges and tax; not tax or investment advice. IPO Atlas, run by Sinha &amp; Sinha Associates, Kolkata · contact@ipoatlas.in.</p><p><button onclick="print()">Print / Save as PDF</button></p></body></html>');
    w.document.close();
  }

  /* ---------- actions ---------- */
  document.addEventListener("click", async function (e) {
    var t = e.target.closest("button,a"); if (!t || !root.contains(t)) return;
    var act = t.dataset.act;
    if (act === "watch") {
      var n = $("wsel").value; if (!n) return toast("Choose an IPO first.", false);
      var r = await sb.from("member_watchlist").insert({ ipo_name: n }); if (r.error) return toast("Couldn't add: " + esc(r.error.message), false);
      toast("✓ Added " + esc(n) + " to your watchlist."); return watchlist();
    }
    if (t.dataset.unwatch) { await sb.from("member_watchlist").delete().eq("user_id", user.id).eq("ipo_name", t.dataset.unwatch); return watchlist(); }
    if (t.dataset.alert) {
      var a = await sb.rpc("claim_free", { item: "alert", ipo: t.dataset.alert });
      if (a.error || !a.data) return toast("Couldn't switch on the alert. Please try again.", false);
      if (!a.data.ok) return toast(a.data.reason === "quota_used" ? "You've used this month's 5 allotment alerts. Use <a href=\"/join/?duo=" + slug(t.dataset.alert) + "#payg\">pay as you go (₹9 for 2 IPOs)</a>, or <a href=\"/join/#plans\">move to Founding Plus</a> for unlimited." : "Allotment alerts come with the Founding Pass (5 a month), or use <a href=\"/join/?duo=" + slug(t.dataset.alert) + "#payg\">pay as you go (₹9 for 2 IPO picks)</a>.", false);
      toast("✓ We'll email you when " + esc(t.dataset.alert) + "'s allotment is out, and on listing morning."); return watchlist();
    }
    if (t.dataset.unalert) { await sb.rpc("drop_alert", { ipo: t.dataset.unalert }); toast("Alert turned off."); return watchlist(); }
    if (act === "newapp") return appForm();
    if (act === "cancelapp") { $("appform").hidden = true; return; }
    if (t.dataset.edit) return appForm(APPS.filter(function (a) { return a.id === +t.dataset.edit; })[0]);
    if (t.dataset.del) { if (!confirm("Delete this application from your list?")) return; await sb.from("member_applications").delete().eq("id", +t.dataset.del); toast("Deleted."); return applications(); }
    if (act === "copyref") { var inp = $("reflink"); inp.select(); try { await navigator.clipboard.writeText(inp.value); } catch (er) { document.execCommand("copy"); } return toast("✓ Invite link copied."); }
    if (t.dataset.rcpt != null) return receipt(+t.dataset.rcpt);
    if (act === "csv") return exportCSV();
    if (act === "pdf") return statement();
    if (act === "pack") return getPack(($("pksel") || {}).value, t);
    if (t.dataset.pack) return getPack(t.dataset.pack, t);
  });
  document.addEventListener("submit", function (e) { if (e.target.id === "af") saveApp(e); });
  document.addEventListener("change", async function (e) {
    if (e.target.id !== "dig") return;
    var on = e.target.checked, r = await sb.rpc("set_digest", { p_on: on });
    if (r.error) { e.target.checked = !on; return toast("Couldn't change the digest setting. Please try again.", false); }
    me.digest_opt_out = !on; e.target.nextElementSibling.textContent = on ? "On" : "Off"; toast(on ? "✓ Weekly digest switched on." : "Weekly digest switched off.");
  });
  sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_IN" && !user) load(); if (ev === "SIGNED_OUT") { user = null; root.innerHTML = signedOut(); } });
  load();
})();
