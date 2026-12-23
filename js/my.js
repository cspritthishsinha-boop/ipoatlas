/* IPO Atlas: personal member dashboard (/my/) for Founding / Atlas Pass and Founding Plus members.
   Data: Supabase (own rows only, enforced by row-level security) + public data.json / financials.json / symbols.json. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var root = $("my"); if (!root) return;
  if (!window.supabase) { root.innerHTML = '<div class="card">Could not load sign-in. Please refresh.</div>'; return; }
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var user = null, me = {}, D = null, F = {}, SY = {}, BY = {}, PASS = false;
  var CAT = { retail: "Retail (up to ₹2 lakh)", shni: "Small HNI (₹2–10 lakh)", bhni: "Big HNI (above ₹10 lakh)", employee: "Employee", shareholder: "Shareholder", policyholder: "Policyholder" };
  var ST = { applied: "Applied", allotted: "Allotted", not_allotted: "Not allotted", withdrawn: "Withdrawn", sold: "Sold" };

  var inr = function (v, d) { if (v == null || !isFinite(v)) return "–"; var a = Math.abs(v); return (v < 0 ? "−" : "") + "₹" + a.toLocaleString("en-IN", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }); };
  var sg = function (v) { return v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; };
  var pd = function (s) { if (!s) return null; var p = String(s).slice(0, 10).split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; };
  var fd = function (d) { return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–"; };
  var fds = function (d) { return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "–"; };
  var today = function () { var t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  var HOL = ["01-26", "05-01", "08-15", "10-02", "12-25"]; /* fixed-date exchange holidays */
  var nextwd = function (d, n) { var x = new Date(d); n = n || 1; while (n > 0) { x.setDate(x.getDate() + 1); var md = String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); if (x.getDay() % 6 && HOL.indexOf(md) < 0) n--; } return x; };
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
    (D.listed || []).forEach(function (l) { if (!BY[l.name]) BY[l.name] = { name: l.name, kind: "listed", status: "Listed", listing: pd(l.date), price: l.issue, issue: l.issue, lg: l.lg, cmp: l.cmp, ret: l.ret }; });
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
  async function load() {
    root.innerHTML = '<div class="card">Loading your dashboard…</div>';
    var s = await sb.auth.getSession(); user = s.data.session && s.data.session.user;
    if (!user) { root.innerHTML = signedOut(); return; }
    var r = await sb.from("subscribers").select("email,plan,sub_plan,paid_until,is_owner,card_no,founding_no,credit,rzp_subscription_id,created_at").eq("user_id", user.id).maybeSingle();
    me = r.data || { email: user.email };
    PASS = !!me.is_owner || (["founding", "founding_y", "plus"].indexOf(me.sub_plan) >= 0 && me.paid_until && new Date(me.paid_until) > new Date());
    if (!PASS) { root.innerHTML = locked(); return; }
    var j = function (u) { return fetch(u, { cache: "no-cache" }).then(function (x) { return x.json(); }); };
    var got = await Promise.all([j("/data.json"), j("/financials.json").catch(function () { return {}; }), j("/symbols.json").catch(function () { return {}; })]);
    D = got[0]; F = got[1] || {}; SY = got[2] || {}; buildIndex();
    root.innerHTML = shell();
    await Promise.all([membership(), watchlist(), applications(), perks()]);
  }
  function signedOut() {
    return '<div class="card mylock"><h2>Your IPO Atlas dashboard</h2><p>Sign in with your email to open your dashboard. No password needed.</p><a class="jbtn big" href="/?signin=1&next=%2Fmy%2F">Sign in</a></div>';
  }
  function locked() {
    return '<div class="card mylock"><h2>Your personal dashboard comes with the Founding Pass</h2>' +
      '<p>Founding / Atlas Pass and Founding Plus members get one place for everything:</p>' +
      '<div class="lockgrid">' +
      '<div><b>🪪 Membership &amp; billing</b><span>Plan, renewal date, numbered Member Card, payment receipts, referral wallet</span></div>' +
      '<div><b>👀 Watchlist &amp; alerts</b><span>Follow IPOs, see every key date, allotment and listing alerts by email</span></div>' +
      '<div><b>🧾 Applications &amp; holdings</b><span>Track applications for you and family, money blocked, refunds, allotment and gain since issue</span></div>' +
      '<div><b>📄 Study Packs &amp; perks</b><span>Your Study Packs in one list; Founding Plus ₹500 service credit</span></div></div>' +
      '<p><a class="jbtn big" href="/join/">See the Founding Pass · ₹19/month</a></p>' +
      '<p class="small">Signed in as ' + esc(user.email) + '. Already paid? It can take a minute to show; refresh this page.</p></div>';
  }
  function shell() {
    var plan = me.is_owner && !me.sub_plan ? "Owner access" : me.sub_plan === "plus" ? "⭐ Founding Plus" : me.sub_plan === "founding_y" ? "🎟️ Founding Pass (yearly)" : "🎟️ Founding Pass";
    return '<section class="myhero"><div><div class="small" style="color:#cfe3dc">Welcome back</div><h2>' + esc((me.email || user.email).split("@")[0]) + '</h2>' +
      '<div class="chips"><span class="chip gold">' + plan + '</span>' + (me.founding_no ? '<span class="chip">Founding #' + me.founding_no + '</span>' : "") + (me.card_no ? '<span class="chip">Member No. ' + me.card_no + '</span>' : "") +
      (me.paid_until ? '<span class="chip">Active till ' + fd(new Date(me.paid_until)) + '</span>' : "") + '</div></div>' +
      '<div class="mytiles" id="tiles"></div></section>' +
      '<nav class="mytabs" aria-label="Dashboard sections"><a href="#watch">Watchlist</a><a href="#apps">Applications</a><a href="#bill">Membership</a><a href="#perks">Study Packs &amp; perks</a></nav>' +
      '<section class="card" id="watch"><div class="sechd"><h2>👀 Watchlist &amp; alerts</h2></div><div id="watchbox">Loading…</div></section>' +
      '<section class="card" id="apps"><div class="sechd"><h2>🧾 My applications &amp; holdings</h2><button class="jbtn" type="button" data-act="newapp">+ Add application</button></div><div id="appform" hidden></div><div id="appbox">Loading…</div></section>' +
      '<section class="card" id="bill"><div class="sechd"><h2>🪪 Membership &amp; billing</h2></div><div id="billbox">Loading…</div></section>' +
      '<section class="card" id="perks"><div class="sechd"><h2>📄 Study Packs &amp; perks</h2></div><div id="perkbox">Loading…</div></section>' +
      '<p class="hint">Prices are as of ' + esc(asOf()) + ' and not live. Your applications and watchlist are private to your account. Information and education only; not investment advice. IPO Atlas is not SEBI-registered.</p>';
  }
  var T = {};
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
    W = a[0].data || []; A = a[1].data || [];
    T.watch = W.length; T.alerts = A.length; tiles();
    var alertOn = {}; A.forEach(function (x) { alertOn[x.ipo_name] = x; });
    var names = Object.keys(BY).sort(function (x, y) { return order(BY[x]) - order(BY[y]) || x.localeCompare(y); });
    var have = {}; W.forEach(function (w) { have[w.ipo_name] = 1; });
    var opts = names.filter(function (n) { return !have[n]; }).map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + " · " + esc(BY[n].kind === "calendar" ? BY[n].status : BY[n].kind === "listed" ? "Listed" : "Pipeline") + "</option>"; }).join("");
    var rows = W.map(function (w) {
      var i = BY[w.ipo_name], al = alertOn[w.ipo_name], canAlert = i && i.kind === "calendar" && i.listing && today() <= i.listing;
      return '<div class="wrow"><div><a href="/ipo/' + slug(w.ipo_name) + '/"><b>' + esc(w.ipo_name) + '</b></a><div class="small">' + (i ? nextStep(i) : "No longer tracked") + (i && i.kind === "listed" ? " · " + liveLink(i.name) : "") + "</div></div>" +
        '<div class="wact">' + (al ? '<span class="tag ok">🔔 ' + (al.sent_at ? "Allotment sent" : "Alert on") + "</span>" + (!al.sent_at ? '<button class="lnk" type="button" data-unalert="' + esc(w.ipo_name) + '">turn off</button>' : "") : canAlert ? '<button class="jbtn sm" type="button" data-alert="' + esc(w.ipo_name) + '">🔔 Alert me</button>' : "") +
        '<button class="lnk" type="button" data-unwatch="' + esc(w.ipo_name) + '" aria-label="Remove ' + esc(w.ipo_name) + ' from watchlist">remove</button></div></div>';
    }).join("");
    var hist = A.filter(function (x) { return x.sent_at || x.listing_sent_at; }).map(function (x) {
      return "<li>" + esc(x.ipo_name) + ": " + (x.sent_at ? "allotment email " + fd(new Date(x.sent_at)) : "") + (x.listing_sent_at ? " · listing reminder " + fd(new Date(x.listing_sent_at)) : "") + "</li>";
    }).join("");
    $("watchbox").innerHTML = '<div class="addw"><label class="sr" for="wsel">Add an IPO to your watchlist</label><select id="wsel"><option value="">Add an IPO to watch…</option>' + opts + '</select><button class="jbtn" type="button" data-act="watch">Watch</button></div>' +
      (rows || '<p class="small">Nothing on your watchlist yet. Add an IPO above to see its dates here and switch on alerts.</p>') +
      '<p class="small">🔔 Alerts email you when allotment status is out (with the registrar link) and on listing morning. They are included in your pass.</p>' +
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
    T.blocked = tb; T.value = any ? tv : 0; T.gain = any ? tv - ti : null; tiles();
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
      status: $("afst").value, shares_allotted: num("afsh"), sold_price: num("afsp"), note: $("afno").value.trim() || null };
    if (!row.ipo_name) return toast("Choose the IPO.", false);
    if (row.status === "allotted" || row.status === "sold") { if (!row.shares_allotted) return toast("Enter the number of shares allotted.", false); }
    if (row.status === "sold" && !row.sold_price) return toast("Enter the price you sold at.", false);
    var id = $("afid").value, r = id ? await sb.from("member_applications").update(row).eq("id", +id) : await sb.from("member_applications").insert(row);
    if (r.error) return toast("Couldn't save: " + esc(r.error.message), false);
    $("appform").hidden = true; toast("✓ Saved."); applications();
  }

  /* ---------- membership & billing ---------- */
  async function membership() {
    var a = await Promise.all([sb.from("rzp_payments").select("payment_id,item,ipo_name,amount,created_at,subscription_id").eq("user_id", user.id).order("created_at", { ascending: false }), sb.rpc("my_referral")]);
    var P = a[0].data || [], ref = a[1].data || {};
    var label = { founding: "Founding Pass (monthly)", founding_y: "Founding Pass (yearly)", plus: "Founding Plus (monthly)", pass: "Chai Pass", alert: "Allotment alert", pack: "Study Pack", card: "Member Card" };
    var price = { founding: "₹19/month", founding_y: "₹190/year", plus: "₹59/month" }[me.sub_plan] || "";
    var link = location.origin + "/join/?ref=" + (ref.code || "");
    $("billbox").innerHTML = '<div class="bgrid"><div><span>Plan</span><b>' + esc(label[me.sub_plan] || (me.is_owner ? "Owner access" : "–")) + "</b><small>" + price + (me.founding_no ? " · price locked for life" : "") + "</small></div>" +
      "<div><span>Paid up to</span><b>" + (me.paid_until ? fd(new Date(me.paid_until)) : "–") + "</b><small>" + (me.rzp_subscription_id ? "Renews automatically (UPI Autopay / card)" : "Renew from the Join page") + "</small></div>" +
      "<div><span>Member since</span><b>" + (me.created_at ? fd(new Date(me.created_at)) : "–") + "</b><small>" + esc(me.email || user.email) + "</small></div>" +
      "<div><span>Wallet</span><b>" + inr(ref.credit || 0) + "</b><small>" + (ref.joined || 0) + " friends joined with your link</small></div></div>" +
      '<div class="cardrow"><div class="mcard mini"><div class="mc1"><span>IPO <i>Atlas</i></span><small>MEMBER</small></div>' + (me.founding_no ? '<div class="mc4">★ FOUNDING #' + me.founding_no + "</div>" : "") +
      '<div class="mc2">' + (ref.card_no || me.card_no ? "No. " + (ref.card_no || me.card_no) : "No. —") + '</div><div class="mc3"><span>' + esc((me.email || user.email).split("@")[0]) + "</span><span>ipoatlas.in</span></div></div>" +
      '<div><p class="small">Your numbered Member Card.' + (ref.card_no || me.card_no ? "" : " Claim your number on the Join page.") + '</p><a class="jbtn ghost" href="/join/#card">Download card</a>' +
      '<p class="small" style="margin-top:14px">Your invite link (₹5 to your wallet for each friend who joins, up to 20):</p><div class="refl"><input id="reflink" readonly value="' + esc(link) + '"><button class="jbtn" type="button" data-act="copyref">Copy</button></div></div></div>' +
      "<h3>Payments &amp; receipts</h3>" + (P.length ? '<div class="tw"><table><thead><tr><th>Date</th><th>For</th><th>Amount</th><th>Payment ID</th><th></th></tr></thead><tbody>' + P.map(function (p, k) {
        return "<tr><td>" + fd(new Date(p.created_at)) + "</td><td>" + esc(label[p.item] || p.item) + (p.ipo_name ? " · " + esc(p.ipo_name) : "") + "</td><td>" + inr((p.amount || 0) / 100, 2) + '</td><td class="small">' + esc(p.payment_id) + '</td><td><button class="lnk" type="button" data-rcpt="' + k + '">receipt</button></td></tr>';
      }).join("") + "</tbody></table></div>" : '<p class="small">No payments yet.</p>') +
      '<p class="small">To change or cancel your plan, see the <a href="/join/">Join page</a>, or write to <a href="mailto:snsassociates845@gmail.com">snsassociates845@gmail.com</a>. Refunds follow our <a href="/refund/">refund policy</a>.</p>';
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
      '<p class="s">IPO Atlas, run by Sinha &amp; Sinha Associates, Kolkata · ipoatlas.in · snsassociates845@gmail.com. Payment processed by Razorpay. This is a payment acknowledgement, not a tax invoice.</p>' +
      '<p><button onclick="print()">Print / Save as PDF</button></p></body></html>');
    w.document.close();
  }

  /* ---------- study packs & Founding Plus perks ---------- */
  async function perks() {
    var a = await Promise.all([sb.from("pack_claims").select("ipo_name,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      sb.from("service_enquiries").select("service,status,created_at,use_credit,credit_applied").eq("user_id", user.id).order("created_at", { ascending: false })]);
    var K = a[0].data || [], E = a[1].data || [], plus = me.sub_plan === "plus" || me.is_owner;
    var yearAgo = new Date(Date.now() - 365 * 864e5), used = E.filter(function (e) { return e.credit_applied && new Date(e.created_at) > yearAgo; })[0];
    var pending = E.filter(function (e) { return e.use_credit && !e.credit_applied; })[0];
    $("perkbox").innerHTML = "<h3>Your Study Packs</h3>" + (K.length ? "<ul class=\"plist\">" + K.map(function (k) {
      return '<li><a href="/ipo/' + slug(k.ipo_name) + '/#study">' + esc(k.ipo_name) + '</a> <span class="small">' + fd(new Date(k.created_at)) + '</span> <a class="lnk" href="/ipo/' + slug(k.ipo_name) + '/?pack=1">download again</a></li>';
    }).join("") + "</ul>" : '<p class="small">No Study Packs yet. Open any IPO page and tap <b>📄 Study Pack</b>: PDF + Excel of the financials, ratios, timeline and peers. Unlimited with your pass.</p>') +
      "<h3>⭐ Founding Plus: ₹500 off a Sinha &amp; Sinha service</h3>" +
      (plus ? "<p>" + (used ? "Used this year on <b>" + esc(used.service) + "</b> (" + fd(new Date(used.created_at)) + "). Your next credit comes with your next paid year." : pending ? "Credit requested for <b>" + esc(pending.service) + "</b>. Our team will apply it on your bill." : "Available: ₹500 off one service this paid year (GST, ROC, audit, IPO readiness and more).") + "</p>" +
        (!used && !pending ? '<a class="jbtn" href="/services/?credit=1#enquire">Request a service with my credit</a>' : "") +
        (E.length ? '<details><summary class="small">Your service enquiries</summary><ul class="small">' + E.map(function (e) { return "<li>" + esc(e.service) + " · " + fd(new Date(e.created_at)) + " · " + esc(e.status) + (e.use_credit ? " · ₹500 credit " + (e.credit_applied ? "applied" : "requested") : "") + "</li>"; }).join("") + "</ul></details>" : "")
        : '<p class="small">Founding Plus (₹59/month) adds ₹500 off one Sinha &amp; Sinha service every paid year. <a href="/join/">Upgrade on the Join page</a>.</p>');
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
      if (a.error || !a.data || !a.data.ok) return toast("Couldn't switch on the alert. Please try again.", false);
      toast("✓ We'll email you when " + esc(t.dataset.alert) + "'s allotment is out, and on listing morning."); return watchlist();
    }
    if (t.dataset.unalert) { await sb.rpc("drop_alert", { ipo: t.dataset.unalert }); toast("Alert turned off."); return watchlist(); }
    if (act === "newapp") return appForm();
    if (act === "cancelapp") { $("appform").hidden = true; return; }
    if (t.dataset.edit) return appForm(APPS.filter(function (a) { return a.id === +t.dataset.edit; })[0]);
    if (t.dataset.del) { if (!confirm("Delete this application from your list?")) return; await sb.from("member_applications").delete().eq("id", +t.dataset.del); toast("Deleted."); return applications(); }
    if (act === "copyref") { var inp = $("reflink"); inp.select(); try { await navigator.clipboard.writeText(inp.value); } catch (er) { document.execCommand("copy"); } return toast("✓ Invite link copied."); }
    if (t.dataset.rcpt != null) return receipt(+t.dataset.rcpt);
  });
  document.addEventListener("submit", function (e) { if (e.target.id === "af") saveApp(e); });
  sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_IN" && !user) load(); if (ev === "SIGNED_OUT") { user = null; root.innerHTML = signedOut(); } });
  load();
})();
