/* IPO Atlas "Join us": plans, Founding reservations, Member Card, referral wallet, ₹9 pay-as-you-go (2 IPOs for 30 days) and plan allowances. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var here = location.pathname;
  var signin = function () { location.href = "/?signin=1&next=" + encodeURIComponent(here); };
  try { var q = new URLSearchParams(location.search).get("ref"); if (q && /^[A-F0-9]{6}$/i.test(q)) localStorage.setItem("ipoatlas_ref", q.toUpperCase()); } catch (e) {}
  if (!window.supabase) return;
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var user = null;

  function toast(t, ok) {
    var el = $("jtoast"); if (!el) { el = document.createElement("div"); el.id = "jtoast"; document.body.appendChild(el); }
    el.className = ok === false ? "bad" : ""; el.innerHTML = t; el.style.display = "block"; clearTimeout(el._t); el._t = setTimeout(function () { el.style.display = "none"; }, 6000);
  }

  /* ---------- payments (Razorpay) ---------- */
  var payOn = false, me = {};
  async function loadPayCfg() {
    try { var c = await sb.from("site_config").select("value").eq("key", "payments").maybeSingle(); var v = (c.data && c.data.value) || {};
      payOn = !!user && (v.live || (v.testers || []).indexOf(user.email) >= 0); } catch (e) { payOn = false; }
  }
  function loadRzp() {
    return new Promise(function (ok, bad) { if (window.Razorpay) return ok(); var sc = document.createElement("script"); sc.src = "https://checkout.razorpay.com/v1/checkout.js"; sc.onload = ok; sc.onerror = bad; document.head.appendChild(sc); });
  }
  async function pay(body, done) {
    if (!user) return signin();
    toast("Opening secure payment…");
    try {
      await loadRzp();
      var r = await sb.functions.invoke("pay", { body: body });
      var d = r.data; if (r.error || !d || d.error) { var msg = (d && d.error) || "Payment could not start."; try { var j = await r.error.context.json(); msg = j.error || msg; } catch (x) {} return toast(esc(msg), false); }
      var o = { key: d.key, name: "IPO Atlas", description: d.description, prefill: { email: d.email }, theme: { color: "#0d2b27" },
        notes: {}, modal: { ondismiss: function () { toast("Payment cancelled. Nothing was charged.", false); } },
        handler: async function (resp) {
          toast("Confirming your payment…");
          var v = await sb.functions.invoke("pay", { body: Object.assign({ action: "verify" }, resp) });
          if (v.error || !v.data || !v.data.ok) return toast("We received the payment but couldn't confirm it yet. It will be activated shortly; if not, write to us with the payment ID " + esc(resp.razorpay_payment_id) + ".", false);
          try { localStorage.removeItem("ipoatlas_stage"); } catch (x) {}
          done && done(v.data);
          /* unlock straight away: anything that was locked on this page re-checks access */
          if (!document.getElementById("joinpage") && (document.querySelector("#ana .wall, .wall, .lockpill, .vlock") || /^\/(ipo|premium|compare)/.test(location.pathname))) setTimeout(function () { location.reload(); }, 1800);
        } };
      if (d.order_id) { o.order_id = d.order_id; o.amount = d.amount; o.currency = "INR"; } else o.subscription_id = d.subscription_id;
      var rz = new window.Razorpay(o);
      rz.on("payment.failed", function (e) { toast("Payment failed: " + esc((e.error && e.error.description) || "please try again") + ". Nothing was charged.", false); });
      rz.open();
    } catch (e) { toast("Payment could not start. Please try again.", false); }
  }
  window.__atlasPay = pay;

  /* ---------- /join/ page ---------- */
  async function counter() {
    var el = $("fcount"); if (!el) return;
    var r = await sb.rpc("founding_count"); var n = r.data || 0, left = Math.max(0, 1000 - n);
    el.textContent = left.toLocaleString("en-IN"); var bar = $("fbar"); if (bar) bar.style.width = Math.min(100, n / 10) + "%";
    var tk = $("ftaken"); if (tk) tk.textContent = n.toLocaleString("en-IN");
    var w = $("fbarw"); if (w) w.hidden = n < 200; /* show the counter only once 200 spots are taken */
    if (n >= 200) showCard();
  }
  async function joinPage() {
    if (!$("joinpage")) return;
    counter();
    var st = $("fstate"), ref = $("refbox");
    if (!user) {
      st.innerHTML = '<button class="jbtn big" id="freserve" type="button">Become a Founding Member · ₹49/month</button><p class="small">Sign in with your email (no password), then pay by UPI Autopay, card or netbanking. Cancel any time. The early-bird price is open to everyone who joins by 31 March 2027.</p>';
      ref.innerHTML = '<p class="small">Sign in to get your invite link and wallet.</p>'; cardBox(null); return;
    }
    var s = await sb.from("subscribers").select("founding_no,plan,sub_plan,paid_until,unlimited,card_paid").eq("user_id", user.id).maybeSingle();
    me = s.data || {}; var active = me.paid_until && new Date(me.paid_until) > new Date();
    var n = s.data && s.data.founding_no;
    if (payOn) {
      var paidPlan = active && ["founding", "founding_y", "plus"].indexOf(me.sub_plan) >= 0;
      st.innerHTML = paidPlan ? '<div class="fdone"><span class="badge">★ Founding Member #' + n + (me.sub_plan === "plus" ? " · Plus" : "") + ' · Active</span><p>Early-bird price. Paid up to ' + new Date(me.paid_until).toLocaleDateString("en-IN") + '.</p></div>'
        : '<button class="jbtn big" data-sub="founding" type="button">' + (n ? "Confirm Founding #" + n + " · ₹49/month" : "Become a Founding Member · ₹49/month") + '</button><p class="small">Billed monthly by UPI Autopay, card or netbanking. Cancel any time.</p>';
      var pb = $("plusbtn"); if (pb) pb.innerHTML = (active && me.sub_plan === "plus") ? '<span class="jbtn ghost">⭐ Active</span>' : '<button class="jbtn" data-sub="plus" type="button">Get Founding Plus</button><p class="small" style="margin:6px 0 0">Monthly Autopay (UPI, card or netbanking). Cancel any time.</p>';
    } else
    st.innerHTML = n ? '<div class="fdone"><span class="badge">★ Founding Member #' + n + '</span><p>Your spot is reserved at the <b>early-bird price of ₹49 a month</b>. Refresh this page to confirm it with a payment.</p></div>'
      : '<button class="jbtn big" id="freserve" type="button">Reserve my Founding spot, free</button><p class="small">Signed in as ' + esc(user.email) + ". Refresh this page if the payment button doesn't appear.</p>";
    var r = await sb.rpc("my_referral");
    if (r.data) {
      var d = r.data, link = "https://ipoatlas.in/?ref=" + d.code, k = d.joined || 0, cr = d.credit || 0; DUOWALLET = cr; duoBox();
      var msg = encodeURIComponent("I use IPO Atlas to study every IPO before I bid: scores, financials, timelines. Join with my link: " + link);
      ref.innerHTML = '<div class="wal"><div><span class="small">Your wallet</span><b>₹' + cr + '</b></div><div><span class="small">Friends joined</span><b>' + k + '</b></div><div><span class="small">Next goal</span><b>' + (cr >= 19 ? "🎉 A Founding month covered" : "₹" + (19 - cr) + " to a free month") + '</b></div></div>' +
        '<div class="refl"><input readonly value="' + link + '" id="reflink"><button class="jbtn" id="refcopy" type="button">Copy</button><a class="jbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + msg + '">WhatsApp</a></div>' +
        '<p class="small" style="margin:10px 0 0">Spend your wallet on ⚡ alerts (₹5) and 📄 Study Packs (₹9) right now, and on a month of the ☕ Chai Pass (₹5) or 🎟️ Founding Pass (₹49). Credited when a new friend signs in with your link (up to 20 friends).</p>' +
        (payOn ? '<p style="margin:10px 0 0">' + (cr >= 5 ? '<button class="jbtn ghost" type="button" data-wallet="chai">Use ₹5 for a month of Chai Pass</button> ' : "") + (cr >= 19 ? '<button class="jbtn" type="button" data-wallet="founding">Use ₹49 for a month of Founding Pass</button>' : "") + "</p>" : "");
      cardBox(d);
    }
  }
  /* Member Card section stays hidden until 200 members, except for members who already hold a card or arrive via #card */
  function showCard() { var cw = $("cardwrap"); if (cw) cw.hidden = false; }
  if (/^#card/.test(location.hash)) showCard();
  function cardBox(d) {
    var cb = $("cardbox"); if (!cb) return;
    if (d && d.card_no) showCard();
    if (!d) { cb.innerHTML = '<button class="jbtn big" id="getcard" type="button">Get my Member Card, free at launch</button><p class="small">Sign in with your email. No password, no card details.</p>'; return; }
    if (payOn && !d.card_no) {
      cb.innerHTML = '<p style="margin:0 0 10px">Your numbered card comes with the <b>Founding Pass</b>.</p><button class="jbtn big" data-sub="founding" type="button">Founding Pass · ₹49/month</button>' + (me.sub_plan === "chai" && me.paid_until && new Date(me.paid_until) > new Date() ? "" : '<p style="margin-top:10px"><button class="jbtn ghost" data-sub="chai" type="button">Just reading? ☕ Chai Pass · ₹5 a month</button><p class="small" style="margin:6px 0 0">Monthly Autopay (UPI, card or netbanking). Cancel any time.</p></p>');
      return;
    }
    if (!d.card_no) { cb.innerHTML = '<button class="jbtn big" id="getcard" type="button">Get my Member Card, free at launch</button><p class="small">Signed in as ' + esc(user.email) + '.</p>'; return; }
    var dm = document.querySelector(".mcard.demo"); if (dm) dm.style.display = "none";
    var no = String(d.card_no).padStart(5, "0"), nm = (user.email || "").split("@")[0];
    cb.innerHTML = '<div class="mcard" id="mcard"><div class="mc1"><span>IPO <i>Atlas</i></span><small>MEMBER</small></div><div class="mc2">No. ' + no + '</div><div class="mc3"><span>' + esc(nm) + '</span><span>Since ' + new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }) + '</span></div>' + (d.founding_no ? '<div class="mc4">★ FOUNDING #' + d.founding_no + '</div>' : '') + '</div>' +
      '<p style="margin:12px 0 6px"><button class="jbtn" id="dlcard" type="button">Download card</button> <a class="jbtn ghost" href="/services/">Use my ₹500 voucher</a></p><p class="small">Quote <b>Member No. ' + no + '</b> when you enquire about any Sinha &amp; Sinha service to get ₹500 off.</p>';
    cb._d = { no: no, nm: nm, f: d.founding_no };
  }
  function drawCard(c) {
    var cv = document.createElement("canvas"); cv.width = 1012; cv.height = 638; var x = cv.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1012, 638); g.addColorStop(0, "#0d2b27"); g.addColorStop(1, "#1d5a50"); x.fillStyle = g;
    x.beginPath(); x.roundRect(0, 0, 1012, 638, 40); x.fill(); x.strokeStyle = "#d9a441"; x.lineWidth = 6; x.beginPath(); x.roundRect(14, 14, 984, 610, 30); x.stroke();
    x.fillStyle = "#fff"; x.font = "700 56px Georgia,serif"; x.fillText("IPO", 60, 110); x.fillStyle = "#f3c56b"; x.fillText("Atlas", 175, 110);
    x.fillStyle = "#d9a441"; x.font = "700 26px Arial"; x.fillText("M E M B E R", 760, 100);
    x.fillStyle = "#fff"; x.font = "700 84px Georgia,serif"; x.fillText("No. " + c.no, 60, 360);
    x.fillStyle = "#cfe3dc"; x.font = "30px Arial"; x.fillText(c.nm, 60, 540); x.fillText("ipoatlas.in", 760, 540);
    if (c.f) { x.fillStyle = "#d9a441"; x.font = "700 28px Arial"; x.fillText("★ FOUNDING #" + c.f, 60, 440); }
    var a = document.createElement("a"); a.download = "IPO-Atlas-Member-" + c.no + ".png"; a.href = cv.toDataURL("image/png"); a.click();
  }

  /* ---------- company-page buttons ---------- */
  function ipoButtons() {
    var box = $("jitems"); if (!box) return;
    var me2 = window.__IPO || {}, sl = String(me2.name || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    var t = Q && Q.tier, unl = t === "plus" || t === "owner", fnd = t === "founding";
    var pick = (DUO.picks || []).filter(function (k) { return k.ipo === me2.name && k.live; })[0], left = (DUO.passes || []).reduce(function (a, p) { return a + p.left; }, 0);
    var payg = '<a class="jbtn" style="text-decoration:none" href="/join/?duo=' + sl + '#payg">₹9 · this + 1 more IPO</a>';
    if (pick) { box.innerHTML = '<div class="ji"><div><b>⚡ You picked this IPO with pay as you go</b><span class="small">Study Pack, full analysis and allotment alert ' + (pick.listed_at_pick ? "for 30 days from your pick" : "until it lists") + '.</span></div><button class="jbtn" data-jpack type="button">Download Study Pack</button></div>'; return; }
    if (left > 0 && !unl) { var pu = new Date(DUO.passes[0].pick_until).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      box.innerHTML = '<div class="ji payg-ji"><div><b>⚡ You have ' + left + ' pay-as-you-go pick' + (left > 1 ? "s" : "") + ' left</b><span class="small">Use one on this IPO: Study Pack, full analysis and allotment alert until it lists. Picks are final. Use by ' + pu + '.</span></div><button class="jbtn" data-duopick type="button">Use a pick here</button></div>'; return; }
    if (unl || (fnd && (Q.alerts_left > 0 || Q.packs_left > 0))) {
      box.innerHTML = '<div class="ji"><div><b>⚡ Allotment alert</b><span class="small">Email the moment allotment status is out, with the direct link. Listing-morning reminder too.</span></div>' + (unl || Q.alerts_left > 0 ? '<button class="jbtn" data-jalert type="button">Set alert' + (unl ? "" : " · " + Q.alerts_left + " left") + "</button>" : payg) + "</div>" +
        '<div class="ji"><div><b>📄 Study Pack</b><span class="small">This company study as a designed PDF: financials, charts, ratios, timeline, peers.</span></div>' + (unl || Q.packs_left > 0 ? '<button class="jbtn" data-jpack type="button">Download' + (unl ? "" : " · " + Q.packs_left + " left") + "</button>" : payg) + "</div>" +
        (fnd ? '<p class="small" style="margin:6px 0 0">Your Founding Pass includes 5 of each a month. <a href="/join/#plans">Founding Plus</a> makes them unlimited.</p>' : "");
      return;
    }
    box.innerHTML = '<div class="ji payg-ji"><div><b>⚡ Pay as you go · ₹9 one time</b><span class="small">2 IPO picks: this one and one more of your choice. Each gets the Study Pack, full analysis and allotment alert until it lists.</span></div>' + payg + "</div>" +
      (Q && Q.free_pack ? '<div class="ji"><div><b>📄 Your free Study Pack</b><span class="small">Every free member gets one Study Pack free.</span></div><button class="jbtn ghost" data-jpack type="button">Use it here</button></div>' : "") +
      '<p class="small" style="margin:6px 0 0">' + (fnd ? 'You have used this month\'s 5 on your Founding Pass. <a href="/join/#plans">Founding Plus</a> makes them unlimited.' : '5 Study Packs and 5 alerts a month come with the <a href="/join/#plans">₹49 Founding Pass</a>.') + "</p>";
  }
  var DUO = {};
  async function loadDuo() { if (!user) { DUO = {}; return; } var d = await sb.rpc("my_duo"); DUO = !d.error && d.data && d.data.picks ? d.data : {}; }
  var Q = null;
  async function loadQuota() { if (!user) { Q = null; return; } var q = await sb.rpc("my_quota"); Q = q.error ? null : q.data; await loadDuo(); }
  /* ---------- Join page: pay as you go (2 IPOs, 30 days) ---------- */
  var DUOWALLET = 0;
  async function duoBox() {
    var a = $("pga"), b = $("pgb"); if (!a || !b) return;
    var note0 = function () { var note = $("pgnote"); if (note) note.innerHTML = payOn ? (DUOWALLET >= 9 ? 'You have ₹' + DUOWALLET + ' in your wallet. <button class="lnk" type="button" data-duo-wallet style="color:#f3c56b">Pay from my wallet</button>' : "") : "Sign in to pay. The full analysis is free for everyone during launch."; };
    if (a.dataset.done) return note0(); a.dataset.done = "1";
    var D = window.__D || await fetch("/data.json").then(function (r) { return r.json(); }).catch(function () { return {}; });
    var sl = function (x) { return String(x).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
    var cal = (D.upcoming || []).map(function (u) { return u.name; }), pip = (D.pipeline || []).map(function (u) { return u.name; }), lst = (D.listed || []).slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }).slice(0, 40).map(function (l) { return l.name; });
    var og = function (lab, arr) { return arr.length ? '<optgroup label="' + lab + '">' + arr.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("") + "</optgroup>" : ""; };
    var opts = '<option value="">Pick later…</option>' + og("IPO calendar (until listing)", cal) + og("Pipeline (until listing)", pip) + og("Recently listed (30 days)", lst);
    a.innerHTML = opts; b.innerHTML = opts;
    var pre = new URLSearchParams(location.search).get("duo"); if (pre) { var hit = cal.concat(pip, lst).filter(function (n) { return sl(n) === pre; })[0]; if (hit) a.value = hit; }
    note0();
  }
  async function claim(item) {
    if (!user) return signin();
    var name = (window.__IPO || {}).name; if (!name) return;
    var r = await sb.rpc("claim_free", { item: item, ipo: name });
    if (r.error) return toast("Something went wrong. Please try again.", false);
    if (!r.data.ok) {
      var what = item === "alert" ? "allotment alert" : "Study Pack", price = item === "alert" ? 5 : 9;
      var why = r.data.reason === "quota_used" ? "You've used this month's 5 " + what + "s on the Founding Pass." : item === "alert" ? "Allotment alerts come with the Founding Pass (5 a month) and Founding Plus (unlimited)." : "You've used your free Study Pack.";
      var up = r.data.reason === "quota_used" ? ' Or <a href="/join/#plans">move to Founding Plus</a> for unlimited.' : ' Or <a href="/join/#plans">get the ₹49 Founding Pass</a>: 5 a month.';
      var sl2 = String(name).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return toast(why + ' <a class="jbtn" style="text-decoration:none" href="/join/?duo=' + sl2 + '#payg" style="margin-left:6px">₹9 · this + 1 more IPO</a>' + up, false);
    }
    var paid = r.data.paid_with === "credit" ? " Paid ₹" + (item === "alert" ? 5 : 9) + " from your wallet; ₹" + r.data.credit + " left." : r.data.left != null ? " " + r.data.left + " left this month on your Founding Pass." : "";
    if (item === "alert") toast(r.data.already ? "You're already on the allotment alert for " + esc(name) + "." : "✓ Done. We'll email you when " + esc(name) + "'s allotment is out." + paid);
    else { if (paid) toast(paid.trim()); makePack(name); }
    loadQuota().then(ipoButtons);
  }
  function packLib() { return window.IPOPack ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "/js/pack.js?v=4"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  async function makePack(name) {
    toast("Preparing your Study Pack PDF…");
    try {
      await packLib();
      await window.IPOPack.build(name, { member: me && me.card_no ? "Member No. " + String(me.card_no).padStart(5, "0") : (user && user.email) || "" });
      toast("✓ Downloaded the Study Pack PDF for " + esc(name) + ". Check your Downloads folder.");
    } catch (e) { console.error(e); toast("Couldn't build the pack. Please try again.", false); }
  }

  document.addEventListener("click", async function (e) {
    var t = e.target;
    if (t.id === "freserve") {
      if (!user) return signin();
      t.disabled = true; var r = await sb.rpc("reserve_founding"); t.disabled = false;
      if (r.error) return toast(esc(r.error.message), false);
      toast("🎉 You're Founding Member #" + r.data + ". Early-bird price: ₹49 a month."); joinPage();
    }
    if (t.id === "getcard") {
      if (!user) return signin();
      t.disabled = true; var c = await sb.rpc("issue_card"); t.disabled = false;
      if (c.error) return toast(esc(c.error.message), false);
      toast("🪪 Welcome! You're IPO Atlas Member No. " + String(c.data).padStart(5, "0") + "."); joinPage();
    }
    var ps = t.closest("[data-pay]"), ss = t.closest("[data-sub]");
    if (ps) { var it = ps.getAttribute("data-pay"); pay({ action: "order", item: it, ipo: (window.__IPO || {}).name || "" }, function (d) {
      if (it === "alert") toast("⚡ Paid. We'll email you when " + esc(d.ipo) + "'s allotment is out.");
      else if (it === "pack") { toast("📄 Paid. Building your Study Pack…"); makePack(d.ipo); }
      joinPage(); }); }
    if (ss) { var pl = ss.getAttribute("data-sub"); pay({ action: "subscribe", plan: pl }, function (d) {
      if (pl === "chai") { toast("☕ Chai Pass is active: unlimited analysis, renewed monthly."); joinPage(); return; }
      toast((pl === "plus" ? "⭐ Founding Plus is active. " : "★ You're Founding Member #" + d.founding_no + ". ") + "Your Member Card is No. " + String(d.card_no || "").padStart(5, "0") + "." + (pl === "plus" ? " Quote it for ₹500 off a Sinha & Sinha service." : ""));
      joinPage(); }); }
    if (t.id === "dlcard") { var cb = $("cardbox"); if (cb && cb._d) drawCard(cb._d); }
    if (t.id === "refcopy") { var i = $("reflink"); i.select(); try { navigator.clipboard.writeText(i.value); } catch (x) { document.execCommand("copy"); } t.textContent = "Copied ✓"; }
    var wb = t.closest("[data-wallet]");
    if (wb) {
      var plw = wb.getAttribute("data-wallet"); wb.disabled = true;
      var w = await sb.rpc("wallet_plan", { p_plan: plw }); wb.disabled = false;
      if (w.error) return toast("Something went wrong. Please try again.", false);
      if (!w.data.ok) return toast(w.data.reason === "short" ? "Your wallet doesn't have enough yet." : w.data.reason === "higher_plan" ? "You're already on a higher plan." : "Couldn't use your wallet just now. Please try again.", false);
      try { localStorage.removeItem("ipoatlas_stage"); } catch (x) {}
      toast((plw === "chai" ? "☕ Chai Pass" : "🎟️ Founding Pass") + " active till " + new Date(w.data.paid_until).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + ". ₹" + w.data.credit + " left in your wallet.");
      return joinPage();
    }
    var dz = t.closest("[data-duo],[data-duo-wallet]");
    if (dz) {
      var A = ($("pga") || {}).value, B = ($("pgb") || {}).value;
      if (A && A === B) return toast("Choose two different IPOs, or leave one for later.", false);
      var chosen = [A, B].filter(Boolean);
      if (chosen.length && !confirm("Your pick" + (chosen.length > 1 ? "s" : "") + ": " + chosen.join(" and ") + ".\n\nPicks are final and can't be changed later. Continue?")) return;
      if (!user) return signin();
      if (!payOn) return toast("Please sign in first to pay. The full analysis is free for everyone during launch.", false);
      if (dz.hasAttribute("data-duo-wallet")) {
        var w2 = await sb.rpc("buy_duo", { p_a: A, p_b: B });
        if (w2.error || !w2.data.ok) return toast(w2.data && w2.data.reason === "short" ? "Your wallet doesn't have ₹9 yet." : "Couldn't complete it. Please try again.", false);
        toast("⚡ Done. " + (chosen.length ? esc(chosen.join(" and ")) + " unlocked until listing. " : "") + (2 - chosen.length ? (2 - chosen.length) + " pick" + (2 - chosen.length > 1 ? "s" : "") + " left to use within 30 days. " : "") + "₹" + w2.data.credit + " left in your wallet.");
        await loadQuota(); return joinPage();
      }
      return pay({ action: "order", item: "duo", ipo: (A || "") + "||" + (B || "") }, function () { toast("⚡ Done. " + (chosen.length ? esc(chosen.join(" and ")) + " unlocked until listing. " : "") + (2 - chosen.length ? "Use your " + (2 - chosen.length) + " remaining pick" + (2 - chosen.length > 1 ? "s" : "") + " on any IPO page within 30 days." : "")); loadQuota().then(ipoButtons); joinPage(); });
    }
    if (t.closest("[data-duopick]")) {
      var nm = (window.__IPO || {}).name; if (!nm) return;
      if (!confirm("Use one pay-as-you-go pick on " + nm + "?\n\nPicks are final and can't be changed later.")) return;
      var pk = await sb.rpc("pick_duo", { p_ipo: nm });
      if (pk.error || !pk.data || !pk.data.ok) return toast(pk.data && pk.data.reason === "no_picks" ? "You have no picks left. A new ₹9 payment gives 2 more." : "Couldn't use the pick. Please try again.", false);
      toast("⚡ " + esc(nm) + " is unlocked until it lists: Study Pack, full analysis and allotment alert." + (pk.data.left ? " " + pk.data.left + " pick left." : ""));
      await loadQuota(); ipoButtons(); return;
    }
    if (t.closest("[data-jalert]")) claim("alert");
    if (t.closest("[data-jpack]")) claim("pack");
  });

  ipoButtons(); duoBox();
  (function () { var mp = $("more"); if (mp && (/^#(payg|more)/.test(location.hash) || /[?&]duo=/.test(location.search))) { mp.open = true; setTimeout(function () { var t = $("payg"); if (t) t.scrollIntoView({ block: "center" }); }, 300); } })();
  sb.auth.getSession().then(async function (s) {
    user = s.data.session ? s.data.session.user : null;
    if (user) { var c = null; try { c = localStorage.getItem("ipoatlas_ref"); } catch (e) {} if (c) { await sb.rpc("set_referrer", { code: c }); try { localStorage.removeItem("ipoatlas_ref"); } catch (e) {} } }
    await loadPayCfg();
    await loadQuota(); ipoButtons();
    joinPage(); duoBox();
    try { if (user && (window.__IPO || {}).name && new URLSearchParams(location.search).get("pack") === "1") claim("pack"); } catch (e) {}
    var tb = document.querySelector(".mbar .join");
    if (tb && $("joinpage")) {
      if (user) { tb.textContent = "Signed in"; tb.title = user.email; tb.href = "/premium.html"; }
      else { tb.textContent = "Sign in"; tb.addEventListener("click", function (e) { e.preventDefault(); signin(); }); }
    }
  });
})();
