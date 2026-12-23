/* IPO Atlas "Join us": Founding Member reservations, Member Card, referral wallet, ₹5 allotment alerts and ₹9 study packs. */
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
          done && done(v.data);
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
  }
  async function joinPage() {
    if (!$("joinpage")) return;
    counter();
    var st = $("fstate"), ref = $("refbox");
    if (!user) {
      st.innerHTML = '<button class="jbtn big" id="freserve" type="button">Reserve my Founding spot, free</button><p class="small">Sign in with your email (no password). You pay ₹19 only when payments open, and the price stays locked for life.</p>';
      ref.innerHTML = '<p class="small">Sign in to get your invite link and wallet.</p>'; cardBox(null); return;
    }
    var s = await sb.from("subscribers").select("founding_no,plan,sub_plan,paid_until,unlimited,card_paid").eq("user_id", user.id).maybeSingle();
    me = s.data || {}; var active = me.paid_until && new Date(me.paid_until) > new Date();
    var n = s.data && s.data.founding_no;
    if (payOn) {
      var paidPlan = active && ["founding", "founding_y", "plus"].indexOf(me.sub_plan) >= 0;
      st.innerHTML = paidPlan ? '<div class="fdone"><span class="badge">★ Founding Member #' + n + (me.sub_plan === "plus" ? " · Plus" : "") + ' · Active</span><p>Price locked for life. Paid up to ' + new Date(me.paid_until).toLocaleDateString("en-IN") + '.</p></div>'
        : '<button class="jbtn big" data-sub="founding" type="button">' + (n ? "Confirm Founding #" + n + " · ₹19/month" : "Become a Founding Member · ₹19/month") + '</button> <button class="jbtn ghost" data-sub="founding_y" type="button" style="background:transparent;color:#f3c56b;border-color:#d9a441">or ₹190/year</button><p class="small">UPI Autopay, card or netbanking. Cancel any time. Price locked for life.</p>';
      var pb = $("plusbtn"); if (pb) pb.innerHTML = (active && me.sub_plan === "plus") ? '<span class="jbtn ghost">⭐ Active</span>' : '<button class="jbtn" data-sub="plus" type="button">Get Founding Plus</button>';
    } else
    st.innerHTML = n ? '<div class="fdone"><span class="badge">★ Founding Member #' + n + '</span><p>Your spot is reserved at <b>₹19 a month, for life</b>. We\'ll email you the day payments open; until then everything stays free.</p></div>'
      : '<button class="jbtn big" id="freserve" type="button">Reserve my Founding spot, free</button><p class="small">Signed in as ' + esc(user.email) + ". You pay ₹19 only when payments open.</p>";
    var r = await sb.rpc("my_referral");
    if (r.data) {
      var d = r.data, link = "https://ipoatlas.in/?ref=" + d.code, k = d.joined || 0, cr = d.credit || 0;
      var msg = encodeURIComponent("I use IPO Atlas to study every IPO before I bid: scores, financials, timelines. Join with my link: " + link);
      ref.innerHTML = '<div class="wal"><div><span class="small">Your wallet</span><b>₹' + cr + '</b></div><div><span class="small">Friends joined</span><b>' + k + '</b></div><div><span class="small">Next goal</span><b>' + (cr >= 20 ? "🎉 A Founding month covered" : "₹" + (20 - cr) + " to a free month") + '</b></div></div>' +
        '<div class="refl"><input readonly value="' + link + '" id="reflink"><button class="jbtn" id="refcopy" type="button">Copy</button><a class="jbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + msg + '">WhatsApp</a></div>' +
        '<p class="small" style="margin:10px 0 0">Spend your wallet on ⚡ alerts (₹5) and 📄 Study Packs (₹9) right now; later on the Pass. Credited when a new friend signs in with your link (up to 20 friends).</p>';
      cardBox(d);
    }
  }
  function cardBox(d) {
    var cb = $("cardbox"); if (!cb) return;
    if (!d) { cb.innerHTML = '<button class="jbtn big" id="getcard" type="button">Get my Member Card, free at launch</button><p class="small">Sign in with your email. No password, no card details.</p>'; return; }
    if (payOn && !d.card_no) {
      cb.innerHTML = '<p style="margin:0 0 10px">Your numbered card comes with the <b>Founding Pass</b>.</p><button class="jbtn big" data-sub="founding" type="button">Founding Pass · ₹19/month</button> <button class="jbtn ghost" data-sub="founding_y" type="button">or ₹190/year</button>' + (me.unlimited ? "" : '<p style="margin-top:10px"><button class="jbtn ghost" data-pay="chai" type="button">Just reading? ☕ Chai Pass · ₹5 once</button></p>');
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
    box.innerHTML = '<div class="ji"><div><b>⚡ Allotment alert</b><span class="small">Email the moment allotment status is out, with the direct link. Listing-morning reminder too.</span></div><button class="jbtn" data-jalert type="button">₹5 · first one free</button></div>' +
      '<div class="ji"><div><b>📄 Study Pack</b><span class="small">This company study as a PDF and an Excel sheet: financials, ratios, timeline, peers.</span></div><button class="jbtn" data-jpack type="button">₹9 · first one free</button></div>' +
      '<p class="small" style="margin:6px 0 0">Or get them all with the <a href="/join/">Founding Member Pass at ₹19 a month for life</a>.</p>';
  }
  async function claim(item) {
    if (!user) return signin();
    var name = (window.__IPO || {}).name; if (!name) return;
    var r = await sb.rpc("claim_free", { item: item, ipo: name });
    if (r.error) return toast("Something went wrong. Please try again.", false);
    if (!r.data.ok && payOn) return toast("You've used your free " + (item === "alert" ? "alert" : "Study Pack") + '. <button class="jbtn" data-pay="' + item + '" type="button" style="margin-left:6px">Pay ₹' + (item === "alert" ? 5 : 9) + '</button>', false);
    if (!r.data.ok) return toast("You've used your free " + (item === "alert" ? "alert" : "Study Pack") + ' and your wallet is short. <a href="/join/#wallet">Invite friends: ₹5 each</a>, or <a href="/join/">reserve the ₹19 Founding Pass</a>.', false);
    var paid = r.data.paid_with === "credit" ? " Paid ₹" + (item === "alert" ? 5 : 9) + " from your wallet; ₹" + r.data.credit + " left." : "";
    if (item === "alert") toast(r.data.already ? "You're already on the allotment alert for " + esc(name) + "." : "✓ Done. We'll email you when " + esc(name) + "'s allotment is out." + paid);
    else makePack(name);
  }
  async function makePack(name) {
    toast("Preparing your Study Pack…");
    try {
      var F = (await fetch("/financials.json").then(function (r) { return r.json(); }))[name];
      if (F && F.p) {
        if (!window.XLSX) await new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
        var P = F.p.split(","), rows = [["IPO Atlas Study Pack", name], ["Source", "Restated financials from the offer document; ₹ crore"], [], ["Item"].concat(P)];
        var tot = F.R.map(function (r, i) { return F.I && F.I[i] != null ? F.I[i] : (F.O && F.O[i] === r ? null : r); });
        if (F.O) { rows.push(["Sales (revenue from operations)"].concat(F.O.map(function (x) { return x == null ? "" : x; })));
          rows.push(["Other income"].concat(F.O.map(function (o, i) { return o != null && tot[i] != null ? +(tot[i] - o).toFixed(2) : ""; })));
          rows.push(["Total income"].concat(tot.map(function (x) { return x == null ? "" : x; }))); }
        [[F.O ? null : "Revenue / total income", "R"], ["Profit after tax", "P"], ["Net worth", "N"], ["Total borrowing", "B"], ["Total assets", "A"]].forEach(function (x) { if (x[0] && F[x[1]]) rows.push([x[0]].concat(F[x[1]].map(function (v) { return v == null ? "" : v; }))); });
        if (F.oi) rows.push(["About other income", F.oi]);
        rows.push([], ["Ratio"].concat(P));
        rows.push([F.O ? "Profit margin % (on sales)" : "Profit margin %"].concat(P.map(function (_, i) { var b = F.O && F.O[i] != null ? F.O[i] : F.R[i]; return b ? +(F.P[i] / b * 100).toFixed(1) : ""; })));
        rows.push(["Debt to equity ×"].concat(P.map(function (_, i) { return F.N && F.B && F.N[i] > 0 ? +(F.B[i] / F.N[i]).toFixed(2) : ""; })));
        if (F.d) rows.push([], ["Final-day subscription", "QIB", "NII", "Retail", "Total"], ["Times"].concat(F.d));
        if (F.pe) { rows.push([], ["Listed peer", "P/E", "RoNW %"]); F.pe.forEach(function (p) { rows.push(p); }); }
        rows.push([], ["ipoatlas.in · information and education only; not investment advice"]);
        var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = [{ wch: 28 }].concat(P.map(function () { return { wch: 14 }; }));
        XLSX.utils.book_append_sheet(wb, ws, "Study"); XLSX.writeFile(wb, "IPO-Atlas-" + name.replace(/[^A-Za-z0-9]+/g, "-") + "-Study.xlsx");
      }
      setTimeout(function () { document.body.classList.add("printpack"); window.print(); setTimeout(function () { document.body.classList.remove("printpack"); }, 500); }, 400);
      toast("✓ Excel downloaded. Choose <b>Save as PDF</b> in the print window for the PDF.");
    } catch (e) { toast("Couldn't build the pack. Please try again.", false); }
  }

  document.addEventListener("click", async function (e) {
    var t = e.target;
    if (t.id === "freserve") {
      if (!user) return signin();
      t.disabled = true; var r = await sb.rpc("reserve_founding"); t.disabled = false;
      if (r.error) return toast(esc(r.error.message), false);
      toast("🎉 You're Founding Member #" + r.data + ". Price locked at ₹19 a month for life."); joinPage();
    }
    if (t.id === "getcard") {
      if (!user) return signin();
      t.disabled = true; var c = await sb.rpc("issue_card"); t.disabled = false;
      if (c.error) return toast(esc(c.error.message), false);
      toast("🪪 Welcome! You're IPO Atlas Member No. " + String(c.data).padStart(5, "0") + "."); joinPage();
    }
    var ps = t.closest("[data-pay]"), ss = t.closest("[data-sub]");
    if (ps) { var it = ps.getAttribute("data-pay"); pay({ action: "order", item: it, ipo: (window.__IPO || {}).name || "" }, function (d) {
      if (it === "chai") toast("☕ Done! Unlimited analysis is yours for life.");
      else if (it === "alert") toast("⚡ Paid. We'll email you when " + esc(d.ipo) + "'s allotment is out.");
      else if (it === "pack") { toast("📄 Paid. Building your Study Pack…"); makePack(d.ipo); }
      joinPage(); }); }
    if (ss) { var pl = ss.getAttribute("data-sub"); pay({ action: "subscribe", plan: pl }, function (d) {
      toast((pl === "plus" ? "⭐ Founding Plus is active. " : "★ You're Founding Member #" + d.founding_no + ". ") + "Your Member Card is No. " + String(d.card_no || "").padStart(5, "0") + "." + (pl === "plus" ? " Quote it for ₹500 off a Sinha & Sinha service." : ""));
      joinPage(); }); }
    if (t.id === "dlcard") { var cb = $("cardbox"); if (cb && cb._d) drawCard(cb._d); }
    if (t.id === "refcopy") { var i = $("reflink"); i.select(); try { navigator.clipboard.writeText(i.value); } catch (x) { document.execCommand("copy"); } t.textContent = "Copied ✓"; }
    if (t.closest("[data-jalert]")) claim("alert");
    if (t.closest("[data-jpack]")) claim("pack");
  });

  ipoButtons();
  sb.auth.getSession().then(async function (s) {
    user = s.data.session ? s.data.session.user : null;
    if (user) { var c = null; try { c = localStorage.getItem("ipoatlas_ref"); } catch (e) {} if (c) { await sb.rpc("set_referrer", { code: c }); try { localStorage.removeItem("ipoatlas_ref"); } catch (e) {} } }
    await loadPayCfg();
    joinPage();
    try { if (user && (window.__IPO || {}).name && new URLSearchParams(location.search).get("pack") === "1") claim("pack"); } catch (e) {}
    var tb = document.querySelector(".mbar .join");
    if (tb && $("joinpage")) {
      if (user) { tb.textContent = "Signed in"; tb.title = user.email; tb.href = "/premium.html"; }
      else { tb.textContent = "Sign in"; tb.addEventListener("click", function (e) { e.preventDefault(); signin(); }); }
    }
  });
})();
