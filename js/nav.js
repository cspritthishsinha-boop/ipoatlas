/* IPO Atlas shared navigation: global search, mobile menu toggle, dropdown close, bottom tab bar. */
(function () {
  try { var rq = new URLSearchParams(location.search).get("ref"); if (rq && /^[A-F0-9]{6}$/i.test(rq)) localStorage.setItem("ipoatlas_ref", rq.toUpperCase()); } catch (e) {}
  var PAGES = [
    ["IPO calendar", "/#ipos"], ["Live subscription", "/subscription/"], ["IPO reviews", "/reviews/"],
    ["Listed IPO tracker", "/#listed"], ["Lead manager track record", "/lead-managers/"], ["Anchor investor unlocks", "/anchor-investors/"],
    ["Allotment status / registrars", "/registrars/"], ["How to apply / brokers", "/brokers/"], ["Compare two IPOs", "/compare/"], ["Calculators", "/calculators/"],
    ["IPO market report", "/reports/"], ["Buyback", "/buyback/"], ["Rights issue", "/rights-issue/"], ["NCD issues", "/ncd/"],
    ["Offer for sale (OFS)", "/ofs/"], ["Full analysis (members)", "/premium.html"], ["Upcoming IPOs", "/upcoming-ipo/"], ["IPOs this week", "/ipos-this-week/"], ["IPO allotment status", "/ipo-allotment-status/"], ["IPO listing gains", "/ipo-listing-performance/"], ["Join / Founding Members", "/join/"], ["Refund policy", "/refund/"],
    ["Briefings and podcast", "/podcast/"], ["Services", "/services/"], ["User reviews", "/user-reviews/"], ["About", "/about/"], ["Contact", "/contact/"], ["Disclaimer", "/disclaimer/"]
  ];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  /* report website errors (no personal data) so they land on the Bugs sheet */
  (function () {
    if (location.hostname !== "ipoatlas.in") return;
    var n = 0, seen = {};
    var send = function (msg, src, line) {
      msg = String(msg || "").slice(0, 600); if (!msg || n >= 3 || seen[msg]) return; if (/ResizeObserver|Script error\.?$|extension:\/\/|chrome-extension/i.test(msg + " " + (src || ""))) return;
      seen[msg] = 1; n++;
      try { fetch("https://ykxbypjgkrcfuddtkwks.supabase.co/rest/v1/site_errors", { method: "POST", keepalive: true, headers: { apikey: "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK", "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ page: (location.pathname + location.search).slice(0, 300), message: msg, source: String(src || "").slice(0, 300), line: line || null, ua: navigator.userAgent.slice(0, 300) }) }).catch(function () {}); } catch (e) {}
    };
    addEventListener("error", function (e) { if (e && e.message) send(e.message, e.filename, e.lineno); });
    addEventListener("unhandledrejection", function (e) { var r = e && e.reason; send("Unhandled: " + (r && (r.message || r)) , r && r.stack ? String(r.stack).split("\n")[1] : "", null); });
  })();
  /* "Keep me signed in" unticked = sign out once the browser is closed (session cookie ia_live is gone) */
  (function () { try { if (localStorage.getItem("ia_keep") === "0" && !/(?:^|; )ia_live=1/.test(document.cookie)) { var ks = []; for (var i = 0; i < localStorage.length; i++) { var kk = localStorage.key(i); if (/^sb-.*-auth-token$/.test(kk)) ks.push(kk); } ks.concat(["ipoatlas_stage", "ipoatlas_name", "ia_keep"]).forEach(function (x) { localStorage.removeItem(x); }); } } catch (e) {} })();
  (function () { var e = document.createElement("style"); e.id = "navfit"; e.textContent = "@media(min-width:961px){.mbar .w{max-width:1320px;flex-wrap:nowrap}.mbar .nplan,.mbar .who,.mbar .brand,.mbar .join,.mbar .mtog{flex:none}.mbar .mitems{flex:0 0 auto}.mbar .gs{flex:1 1 200px;width:auto!important;min-width:96px;max-width:240px}}@media(max-width:1600px) and (min-width:961px){.mbar .mlink,.mbar .dd>summary{padding:8px 7px;font-size:13.5px}.mbar .w{gap:6px}}"; (document.body || document.head).appendChild(e); })();
  var slug = function (s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var items = null;
  function load(cb) {
    if (items) return cb();
    var build = function (D) {
      items = [];
      (D.upcoming || []).forEach(function (u) { items.push({ t: u.name, s: (u.status || "IPO") + " · " + (u.sector || ""), h: "/ipo/" + slug(u.name) + "/" }); });
      (D.listed || []).forEach(function (r) { items.push({ t: r.name, s: "Listed " + r.date + " · " + (r.ret > 0 ? "+" : "") + r.ret + "% since issue", h: "/ipo/" + slug(r.name) + "/" }); });
      (D.pipeline || []).forEach(function (p) { items.push({ t: p.name, s: (p.stage || "Pipeline") + " · " + (p.sector || ""), h: "/ipo/" + slug(p.name) + "/" }); });
      PAGES.forEach(function (p) { items.push({ t: p[0], s: "Page", h: p[1], pg: 1 }); });
      cb();
    };
    if (window.__D) return build(window.__D);
    fetch("/data.json").then(function (r) { return r.json(); }).then(build).catch(function () { items = PAGES.map(function (p) { return { t: p[0], s: "Page", h: p[1], pg: 1 }; }); cb(); });
  }
  function initSearch(box) {
    var inp = box.querySelector("input"), out = box.querySelector(".gsr"), sel = -1;
    if (matchMedia("(max-width:760px)").matches) inp.placeholder = "Search";
    function render() {
      var q = inp.value.trim().toLowerCase();
      if (!q) { out.hidden = true; return; }
      load(function () {
        var seen = {}, res = items.filter(function (i) { var k = i.h; if (seen[k]) return false; var m = i.t.toLowerCase().indexOf(q) > -1; if (m) seen[k] = 1; return m; })
          .sort(function (a, b) { return (a.t.toLowerCase().indexOf(q) - b.t.toLowerCase().indexOf(q)) || ((a.pg || 0) - (b.pg || 0)); }).slice(0, 8);
        sel = -1;
        out.innerHTML = res.length ? res.map(function (r, i) { return '<a href="' + r.h + '" data-i="' + i + '"><b>' + esc(r.t) + "</b><small>" + esc(r.s) + "</small></a>"; }).join("") : '<div class="gse">No match. Try a company name, or "allotment".</div>';
        out.hidden = false;
      });
    }
    inp.addEventListener("input", render);
    inp.addEventListener("focus", render);
    inp.addEventListener("keydown", function (e) {
      var a = out.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(a.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); a.forEach(function (x, i) { x.classList.toggle("on", i === sel); }); }
      else if (e.key === "Enter" && a.length) { e.preventDefault(); location.href = a[Math.max(0, sel)].getAttribute("href"); }
      else if (e.key === "Escape") { out.hidden = true; inp.blur(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) out.hidden = true; });
  }
  document.querySelectorAll(".gs").forEach(initSearch);
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { var i = document.querySelector(".gs input"); if (i) { e.preventDefault(); i.focus(); } }
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll("details.dd[open]").forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute("open"); });
    var t = e.target.closest(".mtog");
    if (t) { var bar = t.closest(".mbar"); bar.classList.toggle("mopen"); t.setAttribute("aria-expanded", bar.classList.contains("mopen")); }
  });
  /* ---------- signed-in member? (Supabase keeps the session in localStorage) ---------- */
  var member = false, memEmail = "";
  try { for (var k in localStorage) { if (/^sb-.*-auth-token$/.test(k)) { var ses = JSON.parse(localStorage.getItem(k) || "null"); if (ses && (ses.refresh_token || (ses.expires_at && ses.expires_at * 1000 > Date.now()))) { member = true; memEmail = (ses.user && ses.user.email) || ""; } } } } catch (e) {}
  var P = location.pathname;
  /* highlight where you are in the top menu */
  document.querySelectorAll(".mbar a.mlink, .mbar .dd .menu a").forEach(function (a) {
    var hr = a.getAttribute("href") || ""; if (hr.indexOf("#") > -1 || hr === "/") return;
    if (P === hr || (hr.length > 1 && P.indexOf(hr) === 0 && hr.slice(-1) === "/")) { a.classList.add("on"); a.setAttribute("aria-current", "page"); var dd = a.closest(".dd"); if (dd) dd.querySelector("summary").classList.add("on"); }
  });
  /* Home tab is lit on the homepage */
  if (P === "/" || P === "/index.html") document.querySelectorAll(".mbar a.mlink.home").forEach(function (a) { a.classList.add("on"); a.setAttribute("aria-current", "page"); });
  var bar = document.querySelector(".mbar");
  /* "Sign in" / "Signed in as <name>" beside search, on every page */
  if (bar) {
    var who, gs = bar.querySelector(".gs"), w0 = bar.querySelector(".w");
    if (member) {
      var sesU = null; try { for (var k3 in localStorage) if (/^sb-.*-auth-token$/.test(k3)) sesU = (JSON.parse(localStorage.getItem(k3) || "null") || {}).user; } catch (e) {}
      var nm = memEmail || "member", nc = null;
      try { nc = JSON.parse(localStorage.getItem("ipoatlas_name") || "null"); } catch (e) {}
      if (nc && sesU && nc.uid === sesU.id && nc.name) nm = nc.name;
      var onP = /^\/my\/profile\//.test(P), onD = /^\/my\/(index\.html)?$/.test(P);
      who = document.createElement("div"); who.className = "whodd";
      who.innerHTML = '<button class="who" type="button" aria-haspopup="menu" aria-expanded="false" title="Signed in as ' + esc(memEmail) + '"><small>Signed in as</small><b>' + esc(nm) + '</b></button>' +
        '<div class="whom" role="menu" hidden><div class="whohd">' + esc(memEmail) + '</div>' +
        '<a role="menuitem" href="/my/profile/"' + (onP ? ' class="on" aria-current="page"' : "") + '><span></span>My profile</a>' +
        '<a role="menuitem" href="/my/"' + (onD ? ' class="on" aria-current="page"' : "") + '><span></span>My dashboard</a>' +
        '<div class="whoplan"></div><button class="whoout" type="button" role="menuitem">Sign out</button></div>';
      var wb = who.querySelector(".who"), wm = who.querySelector(".whom");
      wb.addEventListener("click", function (e) { e.stopPropagation(); var o = wm.hidden; wm.hidden = !o; wb.setAttribute("aria-expanded", String(o)); });
      document.addEventListener("click", function (e) { if (!who.contains(e.target)) { wm.hidden = true; wb.setAttribute("aria-expanded", "false"); } });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { wm.hidden = true; wb.setAttribute("aria-expanded", "false"); } });
      who.querySelector(".whoout").addEventListener("click", function () {
        var tk = null, ks = []; try { for (var i = 0; i < localStorage.length; i++) { var kk = localStorage.key(i); if (/^sb-.*-auth-token$/.test(kk)) { ks.push(kk); tk = (JSON.parse(localStorage.getItem(kk) || "null") || {}).access_token; } } } catch (e) {}
        var done = function () { try { ks.concat(["ipoatlas_stage", "ipoatlas_name", "ia_keep"]).forEach(function (x) { localStorage.removeItem(x); }); document.cookie = "ia_live=; path=/; max-age=0"; sessionStorage.removeItem("ia_rl"); } catch (e) {} location.href = "/"; };
        if (!tk) return done();
        fetch("https://ykxbypjgkrcfuddtkwks.supabase.co/auth/v1/logout", { method: "POST", headers: { apikey: "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK", Authorization: "Bearer " + tk } }).then(done, done);
      });
      window.__setWhoName = function (n) { var b0 = who.querySelector(".who b"); if (b0 && n) b0.textContent = n; };
      try { if (localStorage.getItem("ia_keep") === "0") document.cookie = "ia_live=1; path=/; SameSite=Lax; Secure"; } catch (e) {}
    } else {
      who = document.createElement("a"); who.className = "who in"; who.textContent = "Sign in";
      who.href = "/?signin=1&next=" + encodeURIComponent(P);
      if (P === "/" || P === "/index.html") who.addEventListener("click", function (e) { var s0 = document.getElementById("signin"); if (s0) { e.preventDefault(); s0.click(); } });
    }
    if (gs && gs.parentNode === w0) w0.insertBefore(who, gs.nextSibling); else if (w0) w0.insertBefore(who, w0.querySelector(".mtog"));
    bar.classList.add("haswho");
    /* refresh the name from the member's profile, quietly */
    if (member && sesU && sesU.id) {
      var tk0 = null; try { for (var k4 in localStorage) if (/^sb-.*-auth-token$/.test(k4)) tk0 = (JSON.parse(localStorage.getItem(k4) || "null") || {}).access_token; } catch (e) {}
      if (tk0) fetch("https://ykxbypjgkrcfuddtkwks.supabase.co/rest/v1/profiles?select=first_name,last_name&user_id=eq." + encodeURIComponent(sesU.id),
        { headers: { apikey: "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK", Authorization: "Bearer " + tk0 } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (a) { var r0 = a && a[0], f = r0 ? [r0.first_name, r0.last_name].filter(Boolean).join(" ") : ""; window.__setWhoName(f || memEmail); try { if (f) localStorage.setItem("ipoatlas_name", JSON.stringify({ uid: sesU.id, name: f })); else localStorage.removeItem("ipoatlas_name"); } catch (e) {} })
        .catch(function () {});
    }
  }
  /* the member's own pages (/my/...) get the second header: the member bar */
  if (member && bar && /^\/my\//.test(P)) {
    var links = [["", "My profile", "/my/profile/"], ["", "My news & dates", "/my/news/"], ["", "Watchlist", "/my/watchlist/"], ["", "Applications", "/my/applications/"], ["", "Portfolio", "/my/portfolio/"], ["", "Study Packs", "/my/study-packs/"], ["", "Membership", "/my/membership/"]];
    var qb = document.createElement("div"); qb.className = "membar"; qb.setAttribute("role", "navigation"); qb.setAttribute("aria-label", "My account");
    qb.innerHTML = '<div class="w">' + [["", "My dashboard", "/my/"]].concat(links).map(function (l) { return '<a href="' + l[2] + '"><span>' + l[0] + "</span>" + l[1] + "</a>"; }).join("") + "</div>";
    var mark = function () { var h = location.hash, onDash = /^\/my\/(index\.html)?$/.test(P); qb.querySelectorAll("a").forEach(function (x) { var hr = x.getAttribute("href"), on = hr.indexOf("#") > -1 ? (onDash && h === "#" + hr.split("#")[1]) : hr === "/my/" ? (onDash && !h) : P.indexOf(hr) === 0; x.classList.toggle("on", on); if (on) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }); };
    mark(); addEventListener("hashchange", mark); qb.addEventListener("click", function () { setTimeout(mark, 0); });
    bar.parentNode.insertBefore(qb, bar.nextSibling);
    bar.classList.add("hasmb");
  }
  /* ---------- "your stage" bar: everyone except Founding Plus (Rs 59) members and the owner ---------- */
  (function () {
    if (!bar || /^\/(join|admin|app)\//.test(P)) return;
    var ses = null, uid = null;
    try { for (var k2 in localStorage) if (/^sb-.*-auth-token$/.test(k2)) { ses = JSON.parse(localStorage.getItem(k2) || "null"); } } catch (e) {}
    if (member && ses && ses.user) uid = ses.user.id;
    var LADDER = [["guest", "Guest"], ["member", "Free member"], ["chai", "Chai Pass"], ["founding", "Founding ₹49"], ["plus", "Plus ₹99"]];
    function stageOf(r) {
      if (!r) return "member";
      var active = r.paid_until && new Date(r.paid_until) > new Date();
      if (r.is_owner || (r.sub_plan === "plus" && active)) return "none";
      if (/^founding/.test(r.sub_plan || "") && active) return "founding";
      if (r.sub_plan === "chai" && active) return "chai";
      if (r.sub_plan && !active) return "lapsed";
      if (r.founding_no) return "reserved";
      if (r.unlimited) return "chai";
      return "member";
    }
    var fd = function (d) { try { return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } };
    /* plans, in order; what each adds over the one before */
    var PLANS = {
      guest: ["Guest", "Free", "IPO pages, calendars, market reports"],
      member: ["Free member", "Free", "Calculators, watchlist, 1 Study Pack, full analysis free during the launch offer"],
      chai: ["Chai Pass", "₹5 / mo", "Unlimited analysis"],
      founding: ["Founding Pass", "₹49 / mo", "Unlimited analysis, compare, 5 Study Packs + 5 alerts a month"],
      plus: ["Founding Plus", "₹99 / mo", "Everything unlimited, ₹500 off our services"]
    };
    var AT = { guest: 0, member: 1, chai: 2, reserved: 3, founding: 3, lapsed: 1 };
    function show(stage, row) {
      var old = document.querySelector(".nplan"); if (old) old.remove();
      if (!stage || stage === "none" || AT[stage] == null) return;
      var key = stage === "reserved" ? "founding" : stage === "lapsed" ? "member" : stage;
      var nextKey = key === "guest" ? "member" : key === "founding" ? "plus" : "founding";
      var label = stage === "reserved" ? "Founding (reserved)" : stage === "lapsed" ? "Pass ended" : PLANS[key][0];
      var note = stage === "reserved" ? "Reserved" + (row && row.founding_no ? " as #" + row.founding_no : "") + " at the early-bird price of ₹49 a month. Confirm it on the Join page to keep the price."
        : stage === "lapsed" ? "Your pass ended" + (row && row.paid_until ? " on " + fd(row.paid_until) : "") + ". Renew to keep alerts and Study Packs." : "";
      var cta = stage === "guest" ? ["Join free", "/join/"] : stage === "lapsed" ? ["Renew my pass", "/join/#plans"] : ["Get " + PLANS[nextKey][0] + " · " + PLANS[nextKey][1], "/join/#plans"];
      var main = key === "guest" ? ["member", "founding"] : [key, nextKey];
      var rowh = function (k) { var cls = k === key ? "here" : k === nextKey ? "next" : "";
        return '<li class="' + cls + '"><i></i><div><b>' + PLANS[k][0] + (k === key ? ' <u>You</u>' : "") + '</b><span class="pr">' + PLANS[k][1] + '</span><small>' + PLANS[k][2] + "</small></div></li>"; };
      var steps = (key === "guest" ? '<p class="pyou">You are browsing as a <b>guest</b>: IPO pages, calendars and market reports.</p>' : "") + "<ol>" + main.map(rowh).join("") + "</ol>";
      var others = ["chai", "plus"].filter(function (k) { return main.indexOf(k) < 0 && k !== key; });
      var more = '<p class="pgo">More options: ' + others.map(function (k) { return PLANS[k][0] + " <b>" + PLANS[k][1] + "</b>"; }).join(" · ") + (others.length ? " · " : "") + '<b>₹9 once</b> for 2 IPO picks. <a href="/join/#more">See all</a></p>';
      var wp = document.querySelector(".whoplan");
      if (stage !== "guest" && wp) { wp.innerHTML = '<div class="wpl"><small>Your plan</small><b>' + esc(label) + "</b></div>" + (note ? '<p class="wpn">' + note + "</p>" : "") + '<a class="wcta" href="' + cta[1] + '">★ ' + esc(cta[0]) + ' →</a><a class="wall" href="/join/#plans">Compare all plans</a>'; return; }
      var el = document.createElement("div"); el.className = "nplan";
      el.innerHTML = '<button class="pchip" type="button" aria-expanded="false" aria-haspopup="dialog"><i></i>' + (stage === "guest" ? "" : '<span class="pl">' + label + "</span>") + '<span class="up">' + (stage === "guest" ? "Plans" : "Upgrade") + "</span></button>" +
        '<div class="ppop" role="dialog" aria-label="Your plan" hidden><div class="phd">Your plan</div>' + steps + (note ? '<p class="pnote">' + note + "</p>" : "") + more +
        '<a class="pcta" href="' + cta[1] + '">' + cta[0] + ' →</a><div class="plinks"><a href="/join/#plans">Compare all plans</a>' + (stage !== "guest" ? '<a href="/my/">My dashboard</a>' : "") + "</div></div>";
      var chip = el.querySelector(".pchip"), pop = el.querySelector(".ppop");
      chip.addEventListener("click", function (e) { e.stopPropagation(); var o = pop.hidden; pop.hidden = !o; chip.setAttribute("aria-expanded", String(o)); });
      document.addEventListener("click", function (e) { if (!el.contains(e.target)) { pop.hidden = true; chip.setAttribute("aria-expanded", "false"); } });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { pop.hidden = true; chip.setAttribute("aria-expanded", "false"); } });
      var w = bar.querySelector(".w");
      if (stage !== "guest") { var jm0 = w.querySelector("a.join.mem"); if (jm0) jm0.style.display = "none"; }
      var before = w.querySelector(".join") || w.querySelector(".mtog"), h0 = bar.offsetHeight;
      w.insertBefore(el, before);
      /* never let the chip push the menu onto a second line */
      if (bar.offsetHeight > h0 + 6) { el.classList.add("t1"); if (bar.offsetHeight > h0 + 6) { el.classList.add("t2"); if (bar.offsetHeight > h0 + 6) { el.remove(); return; } } }
      if (stage !== "guest") { var tag = document.querySelector(".membar .mtag"); if (tag && tag.tagName !== "A") { var a2 = document.createElement("a"); a2.className = "mtag"; a2.href = "/my/"; a2.textContent = "My dashboard"; tag.replaceWith(a2); } }
    }
    var pv = new URLSearchParams(location.search).get("plan"); /* preview: ?plan=guest|member|chai|reserved|founding|lapsed */
    if (pv && AT[pv] != null) return show(pv, { founding_no: 42, paid_until: "2026-11-30" });
    if (!member) return show("guest");
    var cache = null; try { cache = JSON.parse(localStorage.getItem("ipoatlas_stage") || "null"); } catch (e) {}
    if (cache && cache.uid === uid) show(cache.stage, cache.row);
    if (!uid || !ses.access_token) return;
    fetch("https://ykxbypjgkrcfuddtkwks.supabase.co/rest/v1/subscribers?select=sub_plan,paid_until,is_owner,unlimited,founding_no&user_id=eq." + encodeURIComponent(uid) + "&limit=1",
      { headers: { apikey: "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK", Authorization: "Bearer " + ses.access_token } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (a) { var row = a && a[0] || null, st = stageOf(row); try { localStorage.setItem("ipoatlas_stage", JSON.stringify({ uid: uid, stage: st, row: row, t: Date.now() })); } catch (e) {} if (!cache || cache.stage !== st) show(st, row); })
      .catch(function () {});
  })();
  /* calculators and reports are for signed-in members (free); visitors see a join card */
  (function () {
    if (member || !/^\/calculators\//.test(P)) return;
    var main = document.querySelector("main"); if (!main) return;
    var what = "IPO calculators";
    main.classList.add("vlock"); main.setAttribute("aria-hidden", "true"); main.setAttribute("inert", "");
    var c = document.createElement("div"); c.className = "vcard";
    c.innerHTML = '<div class="vic"></div><h3>' + what + ' are free for members</h3><p>Join free with your email in a few seconds to use every calculator, save a watchlist and get your first Study Pack free.</p><p><a class="vbtn" href="/?signin=1&next=' + encodeURIComponent(P) + '">Join free</a> <a class="vlnk" href="/join/#plans">See all plans</a></p>';
    main.parentNode.insertBefore(c, main);
    var st2 = document.createElement("style");
    st2.textContent = "main.vlock{filter:blur(5px);opacity:.45;max-height:420px;overflow:hidden;user-select:none;-webkit-mask-image:linear-gradient(#000 45%,transparent);mask-image:linear-gradient(#000 45%,transparent)}.vcard{max-width:560px;margin:28px auto 16px;text-align:center;background:linear-gradient(180deg,#fffaf0,#fff);border:1px solid #ecd9a8;border-radius:16px;padding:26px 22px;box-shadow:0 18px 40px rgba(7,32,28,.10)}.vcard .vic{font-size:28px}.vcard h3{margin:6px 0 8px;font:700 21px 'Source Serif 4',Georgia,serif;color:#0d2b27}.vcard p{color:#3d5550;font:400 15px/1.5 Inter,sans-serif}.vbtn{display:inline-block;background:#0d2b27;color:#f3c56b;text-decoration:none;font:700 14px Inter,sans-serif;padding:11px 22px;border-radius:22px}.vbtn:hover{background:#174a42}.vlnk{margin-left:12px;color:#1f7a63;font:600 14px Inter,sans-serif}";
    document.head.appendChild(st2);
  })();
  /* recently viewed IPOs (kept on this device only) */
  var RV = []; try { RV = JSON.parse(localStorage.getItem("ipoatlas_rv") || "[]"); } catch (e) {}
  var m = /^\/ipo\/([a-z0-9-]+)\/?$/.exec(P), h1 = document.querySelector("h1");
  if (m && h1) { var nm = (h1.textContent || "").replace(/\s*IPO\b.*$/i, "").trim() || m[1]; RV = [{ n: nm, h: "/ipo/" + m[1] + "/" }].concat(RV.filter(function (r) { return r.h !== "/ipo/" + m[1] + "/"; })).slice(0, 6); try { localStorage.setItem("ipoatlas_rv", JSON.stringify(RV)); } catch (e) {} }
  document.querySelectorAll(".gs").forEach(function (box) {
    var inp = box.querySelector("input"), out = box.querySelector(".gsr");
    inp.addEventListener("focus", function () { if (inp.value.trim() || !RV.length) return; out.innerHTML = '<div class="gsh">Recently viewed</div>' + RV.map(function (r) { return '<a href="' + r.h + '"><b>' + esc(r.n) + "</b><small>IPO page</small></a>"; }).join("") + (member ? '<div class="gsh">Members</div><a href="/premium.html"><b>★ Full analysis</b><small>Scores, outlook and analyst views</small></a>' : ""); out.hidden = false; });
  });
  /* bottom tab bar (phones) */
  if (!document.querySelector(".btab")) {
    var hs = location.hash;
    var tabs = [["⌂", "Home", "/"], ["", "IPOs", "/upcoming-ipo/"], ["", "Live", "/subscription/"], ["", "Allotment", "/ipo-allotment-status/"], member ? ["★", "Analysis", "/premium.html"] : ["", "Tools", "/calculators/"]];
    var nav = document.createElement("nav"); nav.className = "btab"; nav.setAttribute("aria-label", "Quick links");
    nav.innerHTML = tabs.map(function (t) { var on = (t[2] === "/" && P === "/") || (t[2] !== "/" && P.indexOf(t[2]) === 0); return '<a href="' + t[2] + '"' + (on ? ' class="on" aria-current="page"' : "") + "><span>" + t[0] + "</span>" + t[1] + "</a>"; }).join("");
    document.body.appendChild(nav);
  }
  /* reading progress bar and back-to-top button */
  var pr = document.createElement("div"); pr.className = "rprog"; pr.setAttribute("aria-hidden", "true"); document.body.appendChild(pr);
  var tt = document.createElement("button"); tt.className = "totop"; tt.type = "button"; tt.setAttribute("aria-label", "Back to top"); tt.textContent = "↑"; document.body.appendChild(tt);
  tt.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });
  var tick = false, onScroll = function () { if (tick) return; tick = true; requestAnimationFrame(function () { var d = document.documentElement, mx = d.scrollHeight - d.clientHeight, y = window.scrollY || d.scrollTop; pr.style.transform = "scaleX(" + (mx > 0 ? Math.min(1, y / mx) : 0) + ")"; tt.classList.toggle("show", y > 900); tick = false; }); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  /* styles for the above (kept here so every page, including static ones, gets them) */
  var st = document.createElement("style");
  st.textContent = ".membar{background:linear-gradient(90deg,#123b35,#0d2b27 60%,#1a3f2f);border-bottom:1px solid rgba(217,164,65,.35)}.membar .w{max-width:1180px;margin:0 auto;display:flex;gap:6px;align-items:center;padding:6px 20px;overflow-x:auto;scrollbar-width:none}.membar .w::-webkit-scrollbar{display:none}" +
    ".membar .mtag{flex:none;font:700 10.5px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#0d2b27;background:linear-gradient(135deg,#f3c56b,#d9a441);border-radius:20px;padding:4px 10px;margin-right:4px}" +
    ".membar a{flex:none;display:inline-flex;gap:6px;align-items:center;color:#e6f2ee;text-decoration:none;font:600 13px Inter,sans-serif;padding:6px 12px;border-radius:20px;border:1px solid rgba(255,255,255,.12);transition:background .15s,border-color .15s}.membar a span{font-size:13px}.membar a:hover{background:rgba(255,255,255,.08);border-color:rgba(217,164,65,.5)}.membar a.on{background:#d9a441;color:#0d2b27;border-color:#d9a441}" +
    ".mbar.hasmb .join.mem,.mbar.hasmb #signin{display:none}.membar~main .mytabs,body:has(.membar) .mytabs{display:none}" +
    ".mbar .dd.star>summary{color:#f3c56b}.mlink .soon{font:700 9px Inter,sans-serif;font-style:normal;letter-spacing:.05em;text-transform:uppercase;background:#f3c56b;color:#0d2b27;border-radius:8px;padding:1px 5px;margin-left:3px;vertical-align:2px}.mlink.on,.mbar .dd>summary.on{background:rgba(255,255,255,.1);box-shadow:inset 0 -2px 0 #d9a441}" +
    ".mbar .who{display:inline-flex;flex-direction:column;justify-content:center;line-height:1.15;color:#fff;text-decoration:none;font:600 13.5px Inter,sans-serif;padding:6px 14px;border-radius:20px;border:1px solid rgba(217,164,65,.6);white-space:nowrap;max-width:210px;text-align:left}.mbar .who:hover{background:rgba(255,255,255,.08)}.mbar .who small{font:500 10px Inter,sans-serif;color:#9fc5b9}.mbar .who b{overflow:hidden;text-overflow:ellipsis}.mbar .who.in{background:#3FA586;border-color:#3FA586}.mbar.haswho .join{display:none!important}" +
    "@media(max-width:960px){.mbar .who small{display:none}.mbar .who{padding:7px 12px;margin-left:auto}}" +
    ".whodd{position:relative;flex:none}.whodd .who{cursor:pointer;background:transparent;font-family:Inter,sans-serif}.whodd .who b:after{content:' ▾';color:#d9a441}.whom{position:absolute;right:0;top:calc(100% + 8px);min-width:240px;background:#fff;border:1px solid #d9e4e0;border-radius:14px;box-shadow:0 14px 34px rgba(7,32,28,.22);padding:6px;z-index:70;text-align:left}" +
    ".whohd{font:500 12px Inter,sans-serif;color:#5b6f69;padding:8px 12px 6px;border-bottom:1px solid #eef2f0;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis}.whom a{display:flex;gap:8px;align-items:center;padding:9px 12px;border-radius:8px;color:#12302b;text-decoration:none;font:600 14px Inter,sans-serif}.whom a:hover{background:#e4f3ee}.whom a.on{background:#e4f3ee}.whom a.on:after{content:'●';margin-left:auto;color:#3FA586;font-size:11px}" +
    ".whoplan:not(:empty){margin:6px 0;padding:10px 12px;border-top:1px solid #eef2f0;border-bottom:1px solid #eef2f0}.wpl small{display:block;font:600 10.5px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5b6f69}.wpl b{font:700 15px Inter,sans-serif;color:#0d2b27}.wpn{margin:6px 0 0;font:400 12.5px Inter,sans-serif;color:#5b6f69;text-align:left}.whom a.wcta{margin-top:8px;justify-content:center;background:linear-gradient(135deg,#f3c56b,#d9a441);color:#0d2b27}.whom a.wall{padding:6px 0 0;font-weight:500;font-size:12.5px;color:#1f7a63;justify-content:center}.whom a.wall:hover{background:none;text-decoration:underline}" +
    ".whoout{display:block;width:100%;text-align:left;background:none;border:0;padding:9px 12px;border-radius:8px;font:600 14px Inter,sans-serif;color:#b4412f;cursor:pointer}.whoout:hover{background:#fbeeea}" +
    ".mbar .mitems>*{flex:none}@media(max-width:1260px) and (min-width:961px){.mbar .w{gap:4px;padding:8px 12px}.mbar .mlink,.mbar .dd>summary{padding:8px 6px;font-size:13px}.mbar .gs{width:130px}.mbar .who small{display:none}.mbar .who{padding:7px 12px}}" +
    "@media(max-width:1120px) and (min-width:961px){.mbar .brand{font-size:16px;margin-right:2px}.mbar .gs{width:96px}.mbar .mlink .soon{display:none}.mbar .mlink,.mbar .dd>summary{padding:8px 5px;font-size:12.5px}}" +
    "@media(max-width:760px){.mbar .join.mem{display:none}.membar .w{padding:6px 12px}.membar a{padding:8px 12px;min-height:36px}}" +
    ".mbar a.mlink.on,.mbar .dd>summary.on{color:#f3c56b;box-shadow:inset 0 -2px 0 #d9a441}.mbar .dd .menu a.on{background:#e4f3ee;font-weight:700}.mbar .mlink.star{color:#f3c56b}.mbar .join.mem{background:#d9a441;color:#0d2b27}.mbar .join.mem:hover{background:#f3c56b}" +
    ".mbar .w:has(.nplan) .gs{width:170px}@media(max-width:1380px) and (min-width:961px){.mbar .w:has(.nplan) .gs{width:140px}}.nplan{position:relative;flex:none}.nplan.t1 .pl{display:none}.nplan.t2 .pchip{padding:5px}.nplan.t2 .up{font-size:0;padding:3px 7px}.nplan.t2 .up:after{content:'★';font-size:12px}.pchip{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.06);border:1px solid rgba(217,164,65,.45);color:#e8f2ee;border-radius:20px;padding:6px 6px 6px 11px;font:600 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}.pchip:hover{border-color:#d9a441;background:rgba(255,255,255,.1)}" +
    ".pchip i{width:7px;height:7px;border-radius:50%;background:#d9a441;box-shadow:0 0 0 3px rgba(217,164,65,.22)}.pchip .up{background:#d9a441;color:#0d2b27;border-radius:14px;padding:3px 9px;font-size:12px;font-weight:700}" +
    ".ppop{position:absolute;right:0;top:calc(100% + 10px);width:330px;background:#fff;border:1px solid #d9e4e0;border-radius:14px;box-shadow:0 18px 40px rgba(7,32,28,.22);padding:14px 16px 16px;z-index:80;color:#12302b;max-height:calc(100vh - 150px);overflow:auto}" +
    ".ppop .phd{font:700 11px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#5b6f69;margin-bottom:8px}.ppop ol{list-style:none;margin:0;padding:0}" +
    ".ppop li{position:relative;display:flex;gap:10px;padding:7px 0 7px 0}.ppop li+li:before{content:'';position:absolute;left:8px;top:-7px;height:14px;width:2px;background:#e2ebe8}.ppop li.done+li:before{background:#3FA586}" +
    ".ppop li i{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid #cfdcd7;background:#fff;font:700 10px/14px Inter,sans-serif;font-style:normal;text-align:center;color:#fff;margin-top:1px}.ppop li.done i{background:#3FA586;border-color:#3FA586}.ppop li.here i{border-color:#d9a441;background:#d9a441;box-shadow:0 0 0 4px rgba(217,164,65,.2)}" +
    ".ppop li div{flex:1;min-width:0;font:400 13px/1.35 Inter,sans-serif}.ppop li b{font-weight:700}.ppop li .pr{float:right;color:#5b6f69;font-size:12px;font-weight:600}.ppop li small{display:block;color:#5b6f69;font-size:12px;margin-top:2px}.ppop li.done div{color:#7d918b}" +
    ".ppop li u{text-decoration:none;font:700 9.5px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;background:#f3c56b;color:#0d2b27;border-radius:9px;padding:1px 6px;margin-left:4px;vertical-align:1px}.ppop .pyou{margin:0 0 8px;font:400 12.5px/1.4 Inter,sans-serif;color:#3d5550}.ppop li.next{background:#f6fbf9;border-radius:10px;margin:2px -8px;padding:7px 8px}.ppop li em{display:inline-block;margin-top:4px;font:700 9.5px Inter,sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:#0d2b27;background:#f3c56b;border-radius:10px;padding:2px 7px}.membar a.mtag{text-decoration:none;border:0}" +
    ".ppop .pgo{margin:10px 0 0;font:400 12.5px/1.4 Inter,sans-serif;color:#3d5550;border-top:1px dashed #d9e4e0;padding-top:9px}.ppop .pgo a{color:#1f7a63;font-weight:700}.ppop .pnote{margin:10px 0 0;font:400 12.5px/1.4 Inter,sans-serif;color:#3d5550;background:#fff8e8;border-radius:8px;padding:8px 10px}.ppop .pcta{display:block;text-align:center;margin-top:12px;background:#0d2b27;color:#f3c56b;text-decoration:none;font:700 14px Inter,sans-serif;padding:10px;border-radius:22px}.ppop .pcta:hover{background:#174a42}.ppop .plinks{display:flex;justify-content:center;gap:18px;margin-top:9px}.ppop .plinks a{color:#1f7a63;font:600 12.5px Inter,sans-serif}" +
    "@media(max-width:1240px){.pchip .pl{display:none}.pchip{padding:5px 6px}}@media(max-width:760px){.ppop{position:fixed;left:10px;right:10px;top:auto;bottom:76px;width:auto;max-height:70vh;overflow:auto}}" +
    ".gsh{padding:8px 10px 4px;font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5b6f69}" +
    ".rprog{position:fixed;left:0;top:0;height:3px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#3FA586,#d9a441);z-index:100;pointer-events:none}" +
    ".totop{position:fixed;right:18px;bottom:22px;z-index:55;width:44px;height:44px;border-radius:50%;border:1px solid rgba(217,164,65,.6);background:#0d2b27;color:#f3c56b;font:700 18px Inter,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(7,32,28,.28);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}.totop.show{opacity:1;transform:none;pointer-events:auto}.totop:hover{background:#174a42}" +
    "@media(max-width:760px){.totop{bottom:80px;right:12px}}@media(prefers-reduced-motion:reduce){.totop,.membar a{transition:none}}";
  document.head.appendChild(st);
  /* ---------- anonymous footfall counter (no cookies, no IP, no personal data) ---------- */
  try {
    var ua = navigator.userAgent || "";
    if (location.hostname === "ipoatlas.in" && !navigator.webdriver && !/bot|crawl|spider|slurp|preview|lighthouse|headless/i.test(ua) && !localStorage.getItem("ipoatlas_owner")) {
      var rnd = function () { return ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 32); };
      var vid = localStorage.getItem("ipoatlas_vid"), isNew = !vid;
      if (!vid) { vid = rnd(); localStorage.setItem("ipoatlas_vid", vid); }
      var sid = sessionStorage.getItem("ipoatlas_sid");
      if (!sid) { sid = rnd(); sessionStorage.setItem("ipoatlas_sid", sid); }
      var ref = ""; try { var rh = new URL(document.referrer).hostname; if (rh && rh !== location.hostname) ref = rh.replace(/^www\./, ""); } catch (e) {}
      var cl = document.documentElement.classList, dev = cl.contains("phone") ? "phone" : cl.contains("touch") ? "tablet" : "desktop";
      var qs = new URLSearchParams(location.search), utm = qs.get("utm_source") || (qs.get("ref") ? "referral link" : "");
      var K = "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK";
      fetch("https://ykxbypjgkrcfuddtkwks.supabase.co/rest/v1/rpc/track", { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: K },
        body: JSON.stringify({ p_path: location.pathname, p_ref: ref, p_utm: utm, p_device: dev, p_vid: vid, p_sid: sid, p_new: isNew }) }).catch(function () {});
    }
  } catch (e) {}

  /* show ₹ instead of "Rs" in prices drawn by page scripts */
  (function () {
    var RX = /(^|[^A-Za-z])Rs\.? ?(?=\d)/g;
    function fix(root) {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) { if (n.nodeValue.indexOf("Rs") > -1 && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) { var v = n.nodeValue.replace(RX, "$1₹"); if (v !== n.nodeValue) n.nodeValue = v; } }
    }
    /* batch changes and only look at new content that contains "Rs", so busy pages stay fast */
    var Q = [], qd = false;
    function flush() { qd = false; var q = Q; Q = []; for (var i = 0; i < q.length; i++) if (q[i].isConnected) fix(q[i]); }
    function go() { fix(document.body); try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var ad = ms[i].addedNodes; for (var j = 0; j < ad.length; j++) { var a = ad[j], el = a.nodeType === 1 ? a : a.nodeType === 3 ? a.parentNode : null; if (el && (a.textContent || "").indexOf("Rs") > -1) Q.push(el); } } if (Q.length && !qd) { qd = true; requestAnimationFrame(flush); } }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  })();

  /* page-by-page Back / Forward for this browsing session */
  (function () {
    if (/^\/(admin|app)\//.test(location.pathname)) return;
    var K = "ia_trail", here = location.pathname + location.search;
    var name = function () { var t = (document.title || "").split(" | ")[0].split(/: | — | – /)[0].trim(); return t.length > 34 ? t.slice(0, 32) + "…" : t || "previous page"; };
    var esc2 = function (x) { return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
    var load = function () { var T; try { T = JSON.parse(sessionStorage.getItem(K) || "null"); } catch (e) {} return T && Array.isArray(T.s) ? T : { s: [], i: -1 }; };
    var save = function (T) { try { sessionStorage.setItem(K, JSON.stringify(T)); } catch (e) {} };
    /* work out where this page sits in the trail; restored = came back from the browser's page cache */
    function place(T, histNav) {
      here = location.pathname + location.search;
      var cur = T.s[T.i];
      if (cur && cur.u === here) { cur.t = name(); return T; }
      if (histNav) {
        for (var d = 1; d < T.s.length; d++) {
          if (T.s[T.i - d] && T.s[T.i - d].u === here) { T.i -= d; return T; }
          if (T.s[T.i + d] && T.s[T.i + d].u === here) { T.i += d; return T; }
        }
      }
      T.s = T.s.slice(0, T.i + 1); T.s.push({ u: here, t: name() }); if (T.s.length > 40) T.s.shift(); T.i = T.s.length - 1; return T;
    }
    var st = document.createElement("style");
    st.textContent = ".pgnav{position:fixed;left:18px;bottom:22px;z-index:55;display:flex;border-radius:24px;background:#0d2b27;border:1px solid rgba(217,164,65,.6);box-shadow:0 8px 22px rgba(7,32,28,.28);overflow:hidden}" +
      ".pgnav button{border:0;background:none;color:#f3c56b;cursor:pointer;display:flex;align-items:center;gap:6px;font:600 13px Inter,sans-serif;padding:0 12px;height:42px}.pgnav button span{font:700 22px/1 Inter,sans-serif;margin-top:-2px}" +
      ".pgnav button em{font-style:normal;color:#e8f4f0;max-width:230px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pgnav .pgf{border-left:1px solid rgba(255,255,255,.14)}.pgnav button:hover:not([disabled]){background:#174a42}.pgnav button[disabled]{opacity:.35;cursor:default}.pgnav.mini em{display:none}.pgnav.mini:hover em{display:inline}.pgnav.mini{opacity:.92}" +
      "@media(max-width:760px){.pgnav{left:10px;bottom:78px;opacity:.9}.pgnav button{height:38px;padding:0 9px}.pgnav button em{display:none!important}}nav .join,#signin,.nav .join{display:inline-flex;align-items:center;justify-content:center;line-height:1.1}@media print{.pgnav{display:none}}";
    document.head.appendChild(st);
    function draw(T) {
      var old = document.querySelector(".pgnav"); if (old) old.remove();
      var prev = T.s[T.i - 1], next = T.s[T.i + 1];
      /* removed 29 Dec 2026 (platform review): it covered table text, and the browser's own Back/Forward already does this */
      return;
      var b = document.createElement("div"); b.className = "pgnav"; b.setAttribute("role", "navigation"); b.setAttribute("aria-label", "Page history");
      b.innerHTML = '<button type="button" class="pgb" ' + (prev ? 'title="Back to ' + esc2(prev.t) + '"' : "disabled") + '><span>‹</span><em>' + (prev ? esc2(prev.t) : "Back") + '</em></button>' +
        '<button type="button" class="pgf" ' + (next ? 'title="Forward to ' + esc2(next.t) + '"' : "disabled") + ' aria-label="Forward"><span>›</span>' + (next && !prev ? "<em>" + esc2(next.t) + "</em>" : "") + '</button>';
      /* go straight to the saved address: works whether or not the browser's own history matches */
      var go = function (d) { var L = load(); var t = L.s[L.i + d]; if (!t) return; L.i += d; save(L); location.href = t.u; };
      b.querySelector(".pgb").onclick = function () { go(-1); };
      b.querySelector(".pgf").onclick = function () { go(1); };
      document.body.appendChild(b);
      var sm = function () { b.classList.toggle("mini", scrollY > 250); }; sm(); addEventListener("scroll", sm, { passive: true });
    }
    var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type;
    var T = place(load(), nav === "back_forward"); save(T); draw(T);
    /* the browser's Back/Forward can show a cached copy of the page without re-running scripts: refresh the pill */
    window.addEventListener("pageshow", function (e) { if (e.persisted) { var T2 = place(load(), true); save(T2); draw(T2); } });
  })();

  /* members must accept the disclaimer and terms once per version (stored in the database) */
  (function () {
    var TV = 1, URL = "https://ykxbypjgkrcfuddtkwks.supabase.co", KEY = "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK";
    if (/^\/(admin|app)\//.test(location.pathname) || /^\/(disclaimer|terms|privacy)\//.test(location.pathname)) return;
    var tok = null; try { var s0 = JSON.parse(localStorage.getItem("sb-ykxbypjgkrcfuddtkwks-auth-token") || "null"); if (s0 && s0.access_token && s0.expires_at * 1000 > Date.now()) tok = s0.access_token; } catch (e) {}
    if (!tok) return;
    try { if (+localStorage.getItem("ia_terms_v") >= TV) return; } catch (e) {}
    var rpc = function (fn, body) { return fetch(URL + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }).then(function (r) { if (!r.ok) throw r; return r.json(); }); };
    var done = function () { try { localStorage.setItem("ia_terms_v", String(TV)); localStorage.removeItem("ia_terms_pre"); } catch (e) {} };
    rpc("my_terms").then(function (v) {
      if (+v >= TV) return done();
      var pre = 0; try { pre = +localStorage.getItem("ia_terms_pre") || 0; } catch (e) {}
      if (pre && Date.now() - pre < 864e5) { return rpc("accept_terms", { p_version: TV, p_ua: navigator.userAgent }).then(done); } /* ticked the box on the sign-in form */
      show();
    }).catch(function () {});
    function show() {
      var w = document.createElement("div"); w.className = "tmod"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "tmh");
      w.innerHTML = '<div class="tbox"><h3 id="tmh">Before you continue</h3><p>Please read and accept how IPO Atlas works. You only need to do this once.</p><ul>' +
        "<li><b>Education only.</b> IPO Atlas is an investor-education platform on IPOs and other listed securities, prepared in good faith from public documents, laws, regulations and published expert views.</li>" +
        "<li><b>Scores are learning tools.</b> Scores, levels and outlooks are not research, ratings, recommendations or advice, and are not a reason to apply for, buy, hold or sell any security.</li>" +
        "<li><b>Not registered with SEBI</b> as a research analyst or investment adviser. Your investment decisions are your own; consult a SEBI-registered adviser if you need advice.</li>" +
        "<li><b>Data can be delayed or wrong.</b> Always check the offer document and exchange notices before you act.</li></ul>" +
        '<label class="tck"><input type="checkbox" id="tagree"><span>I have read and understood the <a href="/disclaimer/" target="_blank" rel="noopener">Disclaimer</a>, <a href="/terms/" target="_blank" rel="noopener">Terms of use</a> and <a href="/privacy/" target="_blank" rel="noopener">Privacy policy</a>, and I agree to them.</span></label>' +
        '<div class="tbtn"><button type="button" class="tok" id="tok" disabled>Agree and continue</button><button type="button" class="tno" id="tno">Sign out</button></div><p class="terr" id="terr" role="status"></p></div>';
      document.body.appendChild(w); document.documentElement.style.overflow = "hidden";
      var st = document.createElement("style");
      st.textContent = ".tmod{position:fixed;inset:0;z-index:200;background:rgba(7,25,22,.72);display:flex;align-items:center;justify-content:center;padding:16px}.tbox{background:#fff;color:#12302b;max-width:560px;width:100%;max-height:calc(100vh - 32px);overflow:auto;border-radius:16px;padding:22px 24px;box-shadow:0 24px 60px rgba(0,0,0,.35);border-top:4px solid #d9a441;font:400 14.5px/1.55 Inter,sans-serif}" +
        ".tbox h3{font:700 22px 'Source Serif 4',Georgia,serif;margin:0 0 6px}.tbox ul{padding-left:18px;margin:10px 0 14px}.tbox li{margin:0 0 8px}.tck{display:flex;gap:10px;align-items:flex-start;background:#f6fbf9;border:1px solid #cfe6dd;border-radius:10px;padding:12px;cursor:pointer}.tck input{width:18px;height:18px;margin-top:2px;flex:none;accent-color:#1f7a63}.tck a{color:#1f7a63;font-weight:600}" +
        ".tbtn{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}.tok{flex:1;border:0;border-radius:22px;padding:11px 18px;background:#0d2b27;color:#f3c56b;font:700 14.5px Inter,sans-serif;cursor:pointer}.tok[disabled]{opacity:.4;cursor:not-allowed}.tno{border:1px solid #d9e4e0;border-radius:22px;padding:11px 18px;background:#fff;color:#0d2b27;font:600 14px Inter,sans-serif;cursor:pointer}.terr{color:#c0392b;font-size:13px;margin:8px 0 0}";
      document.head.appendChild(st);
      var cb = w.querySelector("#tagree"), ok = w.querySelector("#tok");
      cb.onchange = function () { ok.disabled = !cb.checked; };
      ok.onclick = function () { ok.disabled = true; ok.textContent = "Saving…";
        rpc("accept_terms", { p_version: TV, p_ua: navigator.userAgent }).then(function () { done(); w.remove(); document.documentElement.style.overflow = ""; })
          .catch(function () { ok.disabled = false; ok.textContent = "Agree and continue"; w.querySelector("#terr").textContent = "Couldn't save just now. Check your connection and try again."; }); };
      w.querySelector("#tno").onclick = function () { try { for (var k in localStorage) if (/^sb-.*-auth-token$/.test(k)) localStorage.removeItem(k); localStorage.removeItem("ia_terms_v"); } catch (e) {} location.href = "/"; };
      setTimeout(function () { cb.focus(); }, 50);
    }
  })();

  /* press reading: homepage runner + "From the press" on topic pages (data: /content/press_feed.json) */
  (function () {
    var P = location.pathname;
    var MAP = { "/ipo-news/": ["news", "gmp"], "/subscription/": ["subscription"], "/ipo-listing-performance/": ["listing", "performance"], "/ipo-allotment-status/": ["allotment"],
      "/reviews/": ["reviews"], "/anchor-investors/": ["anchor"], "/brokers/": ["apply", "allotment"], "/upcoming-ipo/": ["news", "subscription"], "/reports/": ["performance", "listing"], "/learn/": [] };
    var home = P === "/" || P === "/index.html";
    if (!home && !MAP[P] && !document.getElementById("pressnow") && !document.getElementById("presslearn") && !document.getElementById("rbites")) return;
    var e = function (x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var dm = function (d) { if (!/^\d{4}-\d\d-\d\d$/.test(d || "")) return ""; var x = new Date(d + "T00:00:00"); return x.getDate() + " " + ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][x.getMonth()] + (x.getFullYear() !== new Date().getFullYear() ? " " + x.getFullYear() : ""); };
    fetch("/content/press_feed.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (F) {
      var it = (F.items || []).filter(function (x) { return x.url && x.title; }).sort(function (a, b) { return String(b.date || "0").localeCompare(String(a.date || "0")); });
      /* freshness: the news shows only the last 7 days, newest first; older items become "Learnings" */
      var ist = new Date(Date.now() + (new Date().getTimezoneOffset() + 330) * 60000); ist.setDate(ist.getDate() - 7);
      var CUT = ist.getFullYear() + "-" + String(ist.getMonth() + 1).padStart(2, "0") + "-" + String(ist.getDate()).padStart(2, "0");
      var fresh = it.filter(function (x) { return x.date && x.date >= CUT; }), older = it.filter(function (x) { return !x.date || x.date < CUT; });
      var li = function (x) { return '<li><a href="' + e(x.url) + '" target="_blank" rel="noopener">' + e(x.title) + '</a><span class="pm2">' + e(x.outlet) + (x.date ? " · " + dm(x.date) : "") + '</span><span class="pw">' + e(x.why) + "</span></li>"; };
      var learnBox = function (arr, n) { return arr.length ? '<details class="plearn"><summary>Learnings from earlier coverage (' + Math.min(arr.length, n) + ')</summary><p class="small" style="margin:6px 0 0">Older than a week, kept because they explain how things work.</p><ul>' + arr.slice(0, n).map(li).join("") + "</ul></details>" : ""; };
      var st = document.createElement("style");
      st.textContent = ".prun{background:#0b2420;border-top:1px solid rgba(217,164,65,.35);border-bottom:1px solid rgba(217,164,65,.35);display:flex;align-items:stretch;overflow:hidden;font:500 13.5px Inter,sans-serif}" +
        ".prun .pl{flex:none;display:flex;align-items:center;gap:6px;padding:0 14px;background:#d9a441;color:#0d2b27;font:800 11px Inter,sans-serif;letter-spacing:.08em}.prun .pv{flex:1;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent);mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}" +
        ".prun .pt{display:inline-flex;gap:34px;white-space:nowrap;padding:11px 0;animation:prun 90s linear infinite}.prun:hover .pt,.prun.paused .pt{animation-play-state:paused}.prun a{color:#e8f4f0;text-decoration:none}.prun a:hover{color:#f3c56b;text-decoration:underline}.prun a b{color:#f3c56b;font-weight:700;margin-right:6px}.prun a small{color:#8fb5aa;margin-left:6px}" +
        ".prun .pm{flex:none;display:flex;align-items:center;gap:4px;padding:0 10px;border-left:1px solid rgba(255,255,255,.1)}.prun .pm a,.prun .pm button{color:#f3c56b;background:none;border:0;font:600 12.5px Inter,sans-serif;cursor:pointer;padding:6px}" +
        "@keyframes prun{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media(prefers-reduced-motion:reduce){.prun .pt{animation:none}.prun .pv{overflow-x:auto}}@media(max-width:760px){.prun .pl span{display:none}.prun .pm a{display:none}}" +
        ".pcard{max-width:1100px;margin:22px auto;padding:0 20px}.pcard>div{background:#fff;border:1px solid #d9e4e0;border-radius:14px;padding:16px 18px}.pcard h3{font:700 19px 'Source Serif 4',Georgia,serif;margin:0 0 2px;color:#0d2b27}.pcard ul{list-style:none;padding:0;margin:8px 0 0}.pcard li{padding:10px 0;border-bottom:1px solid #eef3f1}.pcard li:last-child{border:0}" +
        ".plearn{margin:10px 0 0;border-top:1px solid #DDEDEF;padding-top:10px}.plearn summary{cursor:pointer;font:600 14px 'IBM Plex Sans',sans-serif;color:#0A5F67}" +
        ".lpress{margin:26px 0 0}.lpress,.lpress *{text-align:left!important;-webkit-hyphens:none!important;hyphens:none!important;word-spacing:normal!important}.lpress h2{font:600 26px/1.25 'Source Serif 4',Georgia,serif!important;color:#122B30;margin:0 0 6px}.lpress h3{font:600 15px 'IBM Plex Sans',sans-serif!important;color:#0A5F67!important;margin:22px 0 10px!important}.lpress .lin{margin:0;color:#3E5559;max-width:72ch;line-height:1.6}" +
        ".lpg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.lpc{display:flex;flex-direction:column;gap:5px;background:#fff;border:1px solid #D7E7E9;border-radius:12px;padding:14px 15px;text-decoration:none;color:#122B30;transition:border-color .15s}.lpc:hover{border-color:#0E7C86}.lpc b{font:600 15.5px/1.4 'IBM Plex Sans',sans-serif}.lpc .lt{font:600 12px 'IBM Plex Sans',sans-serif;color:#B83A28}" +
        ".lpress .lm{display:block;font:500 12.5px 'IBM Plex Sans',sans-serif;color:#4F676D}.lpress .lw{display:block;font-size:14px;line-height:1.55;color:#3E5559}.lnew{display:inline-block;margin-left:8px;background:#E3F3F4;color:#0A5F67;border-radius:10px;padding:0 7px;font:600 11.5px 'IBM Plex Sans',sans-serif}" +
        ".ltabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;border-bottom:1px solid #D7E7E9;margin-bottom:12px;scrollbar-width:thin}.ltabs button{flex:none;background:none;border:0;border-bottom:3px solid transparent;padding:9px 12px;font:600 14px 'IBM Plex Sans',sans-serif;color:#3E5559;cursor:pointer;white-space:nowrap}.ltabs button span{display:inline-block;min-width:20px;margin-left:4px;background:#EEF4F5;border-radius:10px;padding:0 6px;font-size:12px;color:#4F676D}" +
        ".ltabs button[aria-selected=true]{color:#0A5F67;border-bottom-color:#0E7C86}.ltabs button[aria-selected=true] span{background:#0E7C86;color:#fff}.ltabs button:focus-visible{outline:2px solid #0E7C86;outline-offset:-2px;border-radius:6px}" +
        ".lpress .ld{margin:0 0 6px;color:#4F676D;font-size:14px}.ll{list-style:none;margin:0;padding:0;background:#fff;border:1px solid #D7E7E9;border-radius:12px}.ll li{padding:12px 15px;border-bottom:1px solid #EAF2F3}.ll li:last-child{border:0}.ll a{font:600 15px/1.45 'IBM Plex Sans',sans-serif;color:#122B30;text-decoration:none}.ll a:hover{text-decoration:underline;color:#0A5F67}.ll a::after,.lpc b::after{content:' \\2197';color:#0E7C86;font-weight:400}.lpress .lf{font-size:12.5px;color:#4F676D;margin:12px 0 0}" +
        ".pcard li a{font-weight:700;color:#0d2b27;text-decoration:none}.pcard li a:hover{text-decoration:underline}.pcard li a:after{content:' \\2197';color:#3FA586;font-weight:400}.pcard .pm2{display:block;font:600 12px Inter,sans-serif;color:#1f7a63;margin-top:2px}.pcard .pw{display:block;color:#5b6f69;font-size:13.5px;margin-top:2px}.pcard .pf{font-size:12.5px;color:#5b6f69;margin:10px 0 0}";
      document.head.appendChild(st);
      if (home) {
        var top = fresh.slice(0, 10); if (!top.length) return;
        var one = top.map(function (x) { return '<a href="' + e(x.url) + '" target="_blank" rel="noopener" title="' + e(x.why) + '"><b>' + e(x.outlet) + '</b>' + e(x.title) + "<small>" + dm(x.date) + "</small></a>"; }).join("");
        var bar = document.createElement("div"); bar.className = "prun"; bar.setAttribute("aria-label", "In the press");
        bar.innerHTML = '<div class="pl"><span>In the press</span></div><div class="pv"><div class="pt">' + one + one + '</div></div><div class="pm"><button type="button" aria-label="Pause">❚❚</button><a href="/guides/">More reading →</a></div>';
        bar.querySelector("button").onclick = function () { var p = bar.classList.toggle("paused"); this.textContent = p ? "▶" : "❚❚"; this.setAttribute("aria-label", p ? "Play" : "Pause"); };
        var h = document.querySelector("header") || document.querySelector("nav.mbar") || document.querySelector("nav"); if (h && h.parentNode) h.parentNode.insertBefore(bar, h.nextSibling); else document.body.insertBefore(bar, document.body.firstChild); /* home page v2 has no <header> (L31) */
        return;
      }
      var pn = document.getElementById("pressnow"), pl = document.getElementById("presslearn"), rb = document.getElementById("rbites");
      if (pn) pn.innerHTML = fresh.length ? '<section class="pcard" style="padding:0;margin:18px 0"><div><h3>In the press this week</h3><p class="small" style="margin:0">Reporting from the last 7 days, newest first. Links open the original source.</p><ul>' + fresh.slice(0, 12).map(li).join("") + "</ul></div></section>" : "";
      if (pl && it.length) {
        /* Learn page: a few recent pointers, then every stored article grouped by what a reader learns from it (topic) */
        var TP = F.topics || [], TG = { trends: ["performance"], rules: ["gmp"], apply: ["apply", "allotment"], issues: ["news"], demand: ["subscription", "anchor"], listing: ["listing"], views: ["reviews"] };
        var tOf = function (x) { if (x.topic) return x.topic; for (var k in TG) if ((x.tags || []).some(function (t) { return TG[k].indexOf(t) >= 0; })) return k; return "issues"; };
        var wk = function (x) { return x.date && x.date >= CUT ? '<span class="lnew">This week</span>' : ""; };
        var meta = function (x) { return e(x.outlet) + " · " + (x.date ? dm(x.date) : "Help article"); };
        var row = function (x) { return '<li><a href="' + e(x.url) + '" target="_blank" rel="noopener">' + e(x.title) + '</a><span class="lm">' + meta(x) + wk(x) + '</span><span class="lw">' + e(x.why) + "</span></li>"; };
        var groups = TP.map(function (t) { return { id: t[0], name: t[1], desc: t[2], items: it.filter(function (x) { return tOf(x) === t[0]; }) }; }).filter(function (g) { return g.items.length; });
        var prev = it.slice(0, 4).map(function (x) { var g = TP.filter(function (t) { return t[0] === tOf(x); })[0]; return '<a class="lpc" href="' + e(x.url) + '" target="_blank" rel="noopener"><span class="lt">' + e(g ? g[1] : "") + '</span><b>' + e(x.title) + '</b><span class="lm">' + meta(x) + wk(x) + '</span><span class="lw">' + e(x.why) + "</span></a>"; }).join("");
        var tabs = groups.map(function (g, i) { return '<button type="button" role="tab" id="lt-' + g.id + '" aria-controls="lp-' + g.id + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + e(g.name) + ' <span>' + g.items.length + "</span></button>"; }).join("");
        var panes = groups.map(function (g, i) { return '<div role="tabpanel" id="lp-' + g.id + '" aria-labelledby="lt-' + g.id + '"' + (i ? " hidden" : "") + '><p class="ld">' + e(g.desc) + '</p><ul class="ll">' + g.items.map(row).join("") + "</ul></div>"; }).join("");
        pl.innerHTML = '<section class="lpress"><h2>Learning from the press</h2><p class="lin">Hand-picked reporting that explains how Indian IPOs work, from SEBI notices to listing-day results. Each link opens the original article; the line beneath it says what you can learn from it.</p>' +
          '<h3>Latest</h3><div class="lpg">' + prev + '</div><h3>Browse by topic</h3><div class="ltabs" role="tablist" aria-label="Press articles by topic">' + tabs + "</div>" + panes +
          '<p class="lf">' + it.length + " articles, newest first in each topic. Views in these articles are the publishers' and the people they quote, not IPO Atlas's. Headlines are shown as published.</p></section>";
        var tl = pl.querySelector(".ltabs"), bt = [].slice.call(tl.querySelectorAll("button"));
        var sel = function (b) { bt.forEach(function (x) { var on = x === b; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; }); };
        tl.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) sel(b); });
        tl.addEventListener("keydown", function (ev) { var i = bt.indexOf(document.activeElement); if (i < 0) return; var j = ev.key === "ArrowRight" ? (i + 1) % bt.length : ev.key === "ArrowLeft" ? (i - 1 + bt.length) % bt.length : ev.key === "Home" ? 0 : ev.key === "End" ? bt.length - 1 : -1; if (j < 0) return; ev.preventDefault(); bt[j].focus(); sel(bt[j]); });
      }
      if (rb) rb.setAttribute("data-press", JSON.stringify(fresh.slice(0, 8).map(function (x) { return { t: x.title, o: x.outlet, d: x.date, u: x.url }; })));
      if (rb) document.dispatchEvent(new Event("pressready"));
      if (!MAP[P] || pn || pl || rb) return;
      var tags = MAP[P], match = function (x) { return (x.tags || []).some(function (t) { return tags.indexOf(t) >= 0; }); };
      var pick = fresh.filter(match).slice(0, 4), pold = older.filter(match);
      if (!pick.length && !pold.length) return;
      var c = document.createElement("section"); c.className = "pcard";
      c.innerHTML = '<div><h3>From the press</h3><p class="small" style="margin:0;color:#5b6f69">' + (pick.length ? "Reporting from the last 7 days, newest first. Links open the original source." : "Nothing new on this topic in the last 7 days.") + '</p>' + (pick.length ? "<ul>" + pick.map(li).join("") + "</ul>" : "") + learnBox(pold, 6) +
        '<p class="pf">Views in these articles are the publishers\' and the people they quote, not IPO Atlas\'s. <a href="/guides/">More reading in IPO guides →</a></p></div>';
      var f = document.querySelector("footer"); if (f && f.parentNode) f.parentNode.insertBefore(c, f);
    }).catch(function () {});
  })();

  /* back arrow beside the breadcrumb on every page except the homepage (owner request, 29 Dec 2026) */
  (function () {
    if (location.pathname === "/" || location.pathname === "/index.html" || document.querySelector(".bkarr")) return;
    var st = document.createElement("style");
    st.textContent = ".bkwrap{display:flex;align-items:center;gap:12px}.bkarr{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;border:1.5px solid #0E7C86;background:#fff;color:#0E7C86;cursor:pointer;padding:0;transition:background .15s}" +
      ".bkarr:hover,.bkarr:focus-visible{background:#0E7C86;color:#fff;outline:none}.bkarr svg{width:20px;height:20px}" +
      "@media(min-width:1200px){.bkwrap{position:relative}.bkwrap .bkarr{position:absolute;left:-60px;top:50%;transform:translateY(-50%)}}";
    document.head.appendChild(st);
    var up = function () { var p = location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""); var i = p.lastIndexOf("/"); return i > 0 ? p.slice(0, i + 1) : "/"; };
    var b = document.createElement("button"); b.type = "button"; b.className = "bkarr"; b.setAttribute("aria-label", "Go back"); b.title = "Back";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>';
    b.onclick = function () {
      var same = false; try { same = document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
      if (same && history.length > 1) history.back(); else location.href = up() === "/ipo/" ? "/" : up();
    };
    var anchor = document.querySelector(".crumb") || document.querySelector('header .w > a[href="/"]') || document.querySelector("header .wrap > .brand") || document.querySelector("main h1, h1");
    if (!anchor || !anchor.parentNode) return;
    var w = document.createElement("div"); w.className = "bkwrap";
    anchor.parentNode.insertBefore(w, anchor); w.appendChild(b); w.appendChild(anchor);
  })();
})();
