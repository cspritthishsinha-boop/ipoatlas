/* IPO Atlas owner dashboard: footfall + members + subscriptions. Owner-only (checked again on the server by every RPC). */
(function () {
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var $ = function (id) { return document.getElementById(id); };
  var app = $("app"), user = null, timer = null, members = [];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var num = function (n) { return Number(n || 0).toLocaleString("en-IN"); };
  var rs = function (paise) { return "₹" + (Number(paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }); };
  var dt = function (s) { return s ? new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" }) : "–"; };
  var toast = function (m) { var t = $("toast"); t.textContent = m; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = "none"; }, 3000); };
  var ITEM = { chai: "☕ Chai Pass (monthly)", alert: "⚡ Alert", pack: "📄 Study Pack", founding: "🎟️ Founding (monthly)", founding_y: "🎟️ Founding (yearly)", plus: "⭐ Founding Plus" };

  /* ---------- sign-in (email code) ---------- */
  function gate(msg) {
    app.innerHTML = '<div class="gate"><h2>Owner dashboard</h2><p class="note">For the firm\'s account only. Sign in with the firm\'s email to continue.</p>' +
      (msg ? '<p style="color:#a3402f">' + msg + "</p>" : "") +
      '<div id="g1"><input id="em" type="email" placeholder="Firm email" autocomplete="email"><button class="btn" id="send" type="button">Send sign-in code</button></div>' +
      '<div id="g2" hidden><input id="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code"><button class="btn" id="verify" type="button">Sign in</button></div></div>';
  }
  app.addEventListener("click", async function (e) {
    var t = e.target;
    if (t.id === "send") {
      var em = $("em").value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return toast("Enter a valid email");
      t.disabled = true; var r = await sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false } }); t.disabled = false;
      if (r.error) return toast(r.error.message);
      $("g1").hidden = true; $("g2").hidden = false; $("code").focus(); toast("Code sent. Check the inbox.");
    }
    if (t.id === "verify") {
      t.disabled = true; var v = await sb.auth.verifyOtp({ email: $("em").value.trim(), token: $("code").value.trim(), type: "email" }); t.disabled = false;
      if (v.error) return toast(v.error.message);
    }
    var a = t.closest("[data-act]");
    if (a) {
      var uid = a.getAttribute("data-uid"), act = a.getAttribute("data-act"), days = +a.getAttribute("data-days") || 30;
      var m = members.find(function (x) { return x.user_id === uid; }) || {};
      var label = { extend: "add " + days + " days of paid access for", cancel: "end paid access now for", unlimited_on: "give unlimited reading to", unlimited_off: "remove unlimited reading from" }[act];
      if (!confirm("Confirm: " + label + " " + (m.email || "this member") + "?")) return;
      var u = await sb.rpc("admin_member_update", { p_uid: uid, p_action: act, p_days: days });
      if (u.error) return toast(u.error.message);
      toast("Updated " + (m.email || "")); loadMembers();
    }
    if (t.id === "csv") exportCsv();
  });
  app.addEventListener("input", function (e) { if (e.target.id === "q") drawMembers(); });

  /* ---------- charts (plain SVG) ---------- */
  function lineChart(rows, keys, colors, h) {
    h = h || 200; var W = 760, P = { l: 36, r: 10, t: 10, b: 24 }, n = rows.length || 1;
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return Math.max.apply(null, keys.map(function (k) { return +r[k] || 0; })); })));
    var x = function (i) { return P.l + (n === 1 ? 0 : i * (W - P.l - P.r) / (n - 1)); }, y = function (v) { return P.t + (h - P.t - P.b) * (1 - v / max); };
    var g = "";
    [0, .5, 1].forEach(function (f) { var yy = y(max * f); g += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="#eef3f1"/><text x="' + (P.l - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + Math.round(max * f) + "</text>"; });
    var step = Math.max(1, Math.ceil(n / 8));
    rows.forEach(function (r, i) { if (i % step === 0 || (i === n - 1 && i % step >= step / 2)) g += '<text x="' + x(i) + '" y="' + (h - 6) + '" text-anchor="middle">' + new Date(r.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + "</text>"; });
    keys.forEach(function (k, j) {
      var pts = rows.map(function (r, i) { return x(i) + "," + y(+r[k] || 0); }).join(" ");
      if (j === 0) g += '<polygon points="' + P.l + "," + y(0) + " " + pts + " " + x(n - 1) + "," + y(0) + '" fill="' + colors[j] + '" opacity=".12"/>';
      g += '<polyline points="' + pts + '" fill="none" stroke="' + colors[j] + '" stroke-width="2.2" stroke-linejoin="round"/>';
    });
    rows.forEach(function (r, i) { g += '<rect x="' + (x(i) - (W / n) / 2) + '" y="0" width="' + (W / n) + '" height="' + h + '" fill="transparent"><title>' + r.day + ": " + keys.map(function (k) { return k + " " + (r[k] || 0); }).join(", ") + "</title></rect>"; });
    return '<svg viewBox="0 0 ' + W + " " + h + '" width="100%" role="img">' + g + "</svg>";
  }
  function barChart(rows, key, color, h) {
    h = h || 150; var W = 760, P = { l: 30, r: 6, t: 8, b: 22 }, n = rows.length || 1;
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return +r[key] || 0; })));
    var bw = (W - P.l - P.r) / n, g = "", step = Math.max(1, Math.ceil(n / 8));
    g += '<text x="' + (P.l - 6) + '" y="' + (P.t + 8) + '" text-anchor="end">' + max + "</text>";
    rows.forEach(function (r, i) {
      var v = +r[key] || 0, bh = (h - P.t - P.b) * v / max, xx = P.l + i * bw;
      g += '<rect x="' + (xx + bw * .15) + '" y="' + (h - P.b - bh) + '" width="' + Math.max(1, bw * .7) + '" height="' + bh + '" rx="2" fill="' + color + '"><title>' + r.day + ": " + v + "</title></rect>";
      if (i % step === 0) g += '<text x="' + (xx + bw / 2) + '" y="' + (h - 6) + '" text-anchor="middle">' + new Date(r.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + "</text>";
    });
    return '<svg viewBox="0 0 ' + W + " " + h + '" width="100%" role="img">' + g + "</svg>";
  }
  function listTable(rows, cols, barKey) {
    if (!rows || !rows.length) return '<p class="note">No data yet.</p>';
    var max = Math.max.apply(null, rows.map(function (r) { return +r[barKey] || 0; })) || 1;
    return "<table><tr>" + cols.map(function (c) { return '<th class="' + (c[2] || "") + '">' + c[1] + "</th>"; }).join("") + "<th></th></tr>" +
      rows.map(function (r) { return "<tr>" + cols.map(function (c) { return '<td class="' + (c[2] || "") + '">' + (c[2] === "n" ? num(r[c[0]]) : esc(r[c[0]])) + "</td>"; }).join("") + '<td style="width:30%"><div class="bar"><i style="width:' + (100 * (+r[barKey] || 0) / max) + '%"></i></div></td></tr>'; }).join("") + "</table>";
  }

  /* ---------- dashboard ---------- */
  async function load() {
    var days = +$("range").value;
    var r = await sb.rpc("admin_stats", { p_days: days });
    if (r.error) { if (/owner only/i.test(r.error.message)) { await sb.auth.signOut(); return gate("This dashboard is only for the firm's account (" + esc(user && user.email) + " is not it)."); } return toast(r.error.message); }
    try { localStorage.setItem("ipoatlas_owner", "1"); } catch (e) {}
    var d = r.data, k = d.kpi, m = d.members;
    $("live").hidden = false; $("liven").textContent = d.live;
    var ppv = k.sessions_n ? (k.views_n / k.sessions_n).toFixed(1) : "0";
    var live = (d.revenue_all || {}).live || 0, test = (d.revenue_all || {}).test || 0;
    var rev = (d.revenue || []).reduce(function (a, x) { return a + (x.mode === "live" ? +x.paise : 0); }, 0);
    app.innerHTML =
      '<div class="kpis">' +
      kp("Visitors today", num(k.visitors_today), num(k.views_today) + " page views") +
      kp("Visitors · " + days + " days", num(k.visitors_n), num(k.new_n) + " new") +
      kp("Page views · " + days + " days", num(k.views_n), ppv + " pages per visit") +
      kp("Visitors · 7 days", num(k.visitors_7), num(k.views_7) + " views") +
      kp("Members", num(m.total), "+" + num(m.new_today) + " today · +" + num(m.new_7) + " this week") +
      kp("Founding spots", num(m.founding_reserved) + " / 1,000", num(1000 - m.founding_reserved) + " left") +
      kp("Paying now", num(m.paid_active), num(m.plus_active) + " on Founding Plus") +
      kp("Revenue · " + days + " days", rs(rev), "All-time live " + rs(live) + (test ? " · test " + rs(test) : "")) +
      "</div>" +
      '<h2 class="s">Footfall</h2><div class="card"><div class="legend"><span><i style="background:#3FA586"></i>Visitors</span><span><i style="background:#d9a441"></i>Page views</span></div>' + lineChart(d.daily, ["visitors", "views"], ["#3FA586", "#d9a441"]) + "</div>" +
      '<div class="grid2" style="margin-top:14px"><div class="card"><h3>Top pages</h3>' + listTable(d.pages, [["path", "Page"], ["visitors", "Visitors", "n"], ["views", "Views", "n"]], "views") + "</div>" +
      '<div class="card"><h3>Where visitors come from</h3>' + listTable(d.refs, [["src", "Source"], ["visits", "Visits", "n"]], "visits") +
      (d.utm && d.utm.length ? '<h3 style="margin-top:14px">Campaign tags</h3>' + listTable(d.utm, [["src", "Tag"], ["visits", "Visits", "n"]], "visits") : "") +
      '<h3 style="margin-top:14px">Devices</h3>' + listTable(d.devices, [["device", "Device"], ["visitors", "Visitors", "n"]], "visitors") + "</div></div>" +
      '<h2 class="s">Members &amp; subscriptions</h2><div class="grid2"><div class="card"><h3>New members per day</h3>' + barChart(d.signups, "n", "#3FA586") +
      '<p class="note">Unlimited reading: ' + num(m.unlimited) + " · Member Cards: " + num(m.cards) + " · Joined by referral: " + num(m.referred) + " · Wallet credit outstanding: ₹" + num(m.wallet_total) + "</p></div>" +
      '<div class="card"><h3>Revenue by item · ' + days + ' days</h3>' + ((d.revenue || []).length ? "<table><tr><th>Item</th><th>Mode</th><th class=n>Sales</th><th class=n>Amount</th></tr>" + d.revenue.map(function (x) { return "<tr><td>" + esc(ITEM[x.item] || x.item) + '</td><td><span class="tag ' + (x.mode === "test" ? "test" : "paid") + '">' + x.mode + '</span></td><td class="n">' + num(x.n) + '</td><td class="n">' + rs(x.paise) + "</td></tr>"; }).join("") + "</table>" : '<p class="note">No payments yet.</p>') +
      '<h3 style="margin-top:14px">Latest payments</h3>' + ((d.payments || []).length ? "<table><tr><th>When</th><th>Member</th><th>Item</th><th class=n>Amount</th></tr>" + d.payments.map(function (p) { return "<tr><td>" + dt(p.created_at) + "</td><td>" + esc(p.email) + "</td><td>" + esc(ITEM[p.item] || p.item) + (p.ipo_name ? " · " + esc(p.ipo_name) : "") + (p.mode === "test" ? ' <span class="tag test">test</span>' : "") + '</td><td class="n">' + rs(p.amount) + "</td></tr>"; }).join("") + "</table>" : '<p class="note">None yet.</p>') + "</div></div>" +
      '<div class="card ops" style="margin-top:14px"><h3>To do</h3>⚡ Alerts waiting to send: <b>' + num(d.alerts.pending) + "</b> of " + num(d.alerts.total) + " · 📩 Open service enquiries: <b>" + num(d.enquiries.open) + "</b> (" + num(d.enquiries.n) + ' in this period) · ⭐ Reviews to approve: <b>' + num(d.reviews_pending) + '</b> <a href="/user-reviews/">open reviews</a></div>' +
      '<h2 class="s">All members</h2><div class="card"><div class="tools"><input id="q" type="search" placeholder="Search by email"><button class="btn gh" id="csv" type="button">Download CSV</button></div><div id="mtab"><p class="note">Loading…</p></div>' +
      '<p class="note">Footfall is counted anonymously: a random visitor number kept in the browser, no cookies, no IP addresses. Your own visits on this browser are not counted.</p></div>';
    loadMembers();
  }
  function kp(label, big, small) { return '<div class="k"><span>' + label + "</span><b>" + big + "</b><small>" + small + "</small></div>"; }
  async function loadMembers() {
    var r = await sb.rpc("admin_members", { p_search: null, p_limit: 1000 });
    if (r.error) return toast(r.error.message);
    members = r.data || []; drawMembers();
  }
  function planTag(x) {
    var active = x.paid_until && new Date(x.paid_until) > new Date();
    if (x.is_owner) return '<span class="tag">Owner</span>';
    if (active && x.sub_plan === "plus") return '<span class="tag plus">⭐ Plus</span>';
    if (active && x.sub_plan === "chai") return '<span class="tag paid">☕ Chai</span>';
    if (active && x.sub_plan) return '<span class="tag paid">🎟️ ' + (x.sub_plan === "founding_y" ? "Founding yearly" : "Founding") + "</span>";
    if (x.founding_no) return '<span class="tag">Reserved #' + x.founding_no + "</span>";
    return '<span class="tag">Free</span>';
  }
  function drawMembers() {
    var q = (($("q") || {}).value || "").toLowerCase(), rows = members.filter(function (x) { return !q || (x.email || "").toLowerCase().indexOf(q) >= 0; });
    var el = $("mtab"); if (!el) return;
    el.innerHTML = "<p class=note>" + rows.length + " of " + members.length + " members</p><table><tr><th>Email</th><th>Joined</th><th>Plan</th><th>Paid until</th><th class=n>Founding</th><th class=n>Card</th><th class=n>Wallet</th><th>Unlimited</th><th class=n>Friends</th><th>Last sign-in</th><th>Manage</th></tr>" +
      rows.map(function (x) {
        var b = function (act, label, days) { return '<button type="button" data-act="' + act + '" data-uid="' + x.user_id + '"' + (days ? ' data-days="' + days + '"' : "") + ">" + label + "</button>"; };
        return "<tr><td>" + esc(x.email) + "</td><td>" + dt(x.created_at) + "</td><td>" + planTag(x) + "</td><td>" + dt(x.paid_until) + '</td><td class="n">' + (x.founding_no || "–") + '</td><td class="n">' + (x.card_no || "–") + '</td><td class="n">₹' + num(x.credit) + "</td><td>" + (x.unlimited ? "Yes" : "–") + '</td><td class="n">' + num(x.friends) + "</td><td>" + dt(x.last_seen) + '</td><td class="act">' +
          (x.is_owner ? "" : b("extend", "+30 days", 30) + b("extend", "+1 year", 365) + b("cancel", "End") + (x.unlimited ? b("unlimited_off", "Unlimited off") : b("unlimited_on", "Unlimited on"))) + "</td></tr>";
      }).join("") + "</table>";
  }
  function exportCsv() {
    var head = ["email", "joined", "plan", "sub_plan", "paid_until", "founding_no", "card_no", "wallet", "unlimited", "friends", "last_sign_in"];
    var lines = [head.join(",")].concat(members.map(function (x) { return [x.email, x.created_at, x.plan, x.sub_plan, x.paid_until, x.founding_no, x.card_no, x.credit, x.unlimited, x.friends, x.last_seen].map(function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }));
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" })); a.download = "ipo-atlas-members-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click();
  }

  /* ---------- session ---------- */
  async function start(session) {
    user = session && session.user;
    $("out").hidden = !user;
    clearInterval(timer);
    if (!user) { $("live").hidden = true; return gate(); }
    await load();
    timer = setInterval(function () { if (!document.hidden) load(); }, 60000);
  }
  $("range").addEventListener("change", load);
  $("refresh").addEventListener("click", load);
  $("out").addEventListener("click", async function () { await sb.auth.signOut(); });
  sb.auth.onAuthStateChange(function (_e, s) { setTimeout(function () { start(s); }, 0); });
  sb.auth.getSession().then(function (r) { start(r.data.session); });
})();
