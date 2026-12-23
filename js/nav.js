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
  /* members: swap Join for the dashboard, and add a quick bar under the menu */
  var bar = document.querySelector(".mbar");
  if (member && bar && P !== "/my/" && P !== "/my/index.html") {
    var j = bar.querySelector("a.join"); if (j) { j.href = "/my/"; j.textContent = "My dashboard"; j.classList.add("mem"); }
    var links = [["📰", "My news & dates", "/my/#news"], ["👀", "Watchlist", "/my/#watch"], ["🧾", "Applications", "/my/#apps"], ["📈", "Portfolio", "/my/#port"], ["📄", "Study Packs", "/my/#perks"], ["🪪", "Membership", "/my/#bill"]];
    var qb = document.createElement("div"); qb.className = "membar"; qb.setAttribute("role", "navigation"); qb.setAttribute("aria-label", "My account");
    qb.innerHTML = '<div class="w"><span class="mtag">My account</span>' + links.map(function (l) { var on = P === "/my/" && location.hash === "#" + l[2].split("#")[1]; return '<a href="' + l[2] + '"' + (on ? ' class="on" aria-current="page"' : "") + "><span>" + l[0] + "</span>" + l[1] + "</a>"; }).join("") + "</div>";
    bar.parentNode.insertBefore(qb, bar.nextSibling);
  }
  /* ---------- "your stage" bar: everyone except Founding Plus (Rs 59) members and the owner ---------- */
  (function () {
    if (!bar || /^\/(join|admin|app)\//.test(P)) return;
    var ses = null, uid = null;
    try { for (var k2 in localStorage) if (/^sb-.*-auth-token$/.test(k2)) { ses = JSON.parse(localStorage.getItem(k2) || "null"); } } catch (e) {}
    if (member && ses && ses.user) uid = ses.user.id;
    var LADDER = [["guest", "Guest"], ["member", "Free member"], ["chai", "Chai Pass"], ["founding", "Founding ₹19"], ["plus", "Plus ₹59"]];
    function stageOf(r) {
      if (!r) return "member";
      var active = r.paid_until && new Date(r.paid_until) > new Date();
      if (r.is_owner || (r.sub_plan === "plus" && active)) return "none";
      if (/^founding/.test(r.sub_plan || "") && active) return "founding";
      if (r.sub_plan && !active) return "lapsed";
      if (r.founding_no) return "reserved";
      if (r.unlimited) return "chai";
      return "member";
    }
    var fd = function (d) { try { return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } };
    var MSG = {
      guest: ["You're browsing as a guest.", "Join free to save a watchlist, get your first Study Pack free and read the full analysis free during launch.", "Join free", "/join/"],
      member: ["You're a free member.", "The Founding Pass, ₹19 a month for life for the first 1,000, unlocks unlimited allotment alerts, every Study Pack and watchlist alerts.", "See the Founding Pass", "/join/#plans"],
      chai: ["You have the Chai Pass: unlimited analysis.", "Add unlimited allotment alerts, every Study Pack and watchlist alerts with the Founding Pass at ₹19 a month.", "Upgrade to Founding", "/join/#plans"],
      reserved: ["Your Founding Pass is reserved at ₹19 a month for life.", "Payments open soon; until then everything is unlocked. Founding Plus (₹59) also gives ₹500 off a Sinha & Sinha service every year.", "See Founding Plus", "/join/#plans"],
      founding: ["You're a Founding Member.", "Founding Plus (₹59 a month) adds ₹500 off a Sinha & Sinha service every year and priority replies on service enquiries.", "See Founding Plus", "/join/#plans"],
      lapsed: ["Your pass has ended.", "Renew to keep unlimited allotment alerts, every Study Pack and watchlist alerts.", "Renew my pass", "/join/#plans"]
    };
    function show(stage, row) {
      var old = document.querySelector(".stagebar"); if (old) old.remove();
      if (!stage || stage === "none" || !MSG[stage]) return;
      var key = "ipoatlas_sb_hide_" + stage, until = +(localStorage.getItem(key) || 0); if (until > Date.now()) return;
      var m = MSG[stage].slice(); if (stage === "lapsed" && row && row.paid_until) m[0] = "Your pass ended on " + fd(row.paid_until) + ".";
      if (stage === "reserved" && row && row.founding_no) m[0] = "Founding Member #" + row.founding_no + ": reserved at ₹19 a month for life.";
      var at = { guest: 0, member: 1, chai: 2, reserved: 3, founding: 3, lapsed: 1 }[stage];
      var lad = LADDER.map(function (l, i) { return '<li class="' + (i < at ? "done" : i === at ? "here" : "") + '"' + (i === at ? ' aria-current="step"' : "") + "><i></i>" + l[1] + (i === at ? '<em>You are here</em>' : "") + "</li>"; }).join("");
      var el = document.createElement("div"); el.className = "stagebar"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Your IPO Atlas plan");
      el.innerHTML = '<div class="w"><ol class="ladder" aria-label="Plans, from guest to Founding Plus">' + lad + '</ol><p><b>' + m[0] + "</b> " + m[1] + '</p><a class="sbcta" href="' + m[3] + '">' + m[2] + ' →</a><button class="sbx" type="button" aria-label="Hide for 3 days">×</button></div>';
      el.querySelector(".sbx").addEventListener("click", function () { try { localStorage.setItem(key, String(Date.now() + 3 * 864e5)); } catch (e) {} el.remove(); });
      bar.parentNode.insertBefore(el, bar.nextSibling);
    }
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
    var tabs = [["⌂", "Home", "/"], ["📋", "IPOs", "/upcoming-ipo/"], ["📈", "Live", "/subscription/"], ["✅", "Allotment", "/ipo-allotment-status/"], member ? ["★", "Analysis", "/premium.html"] : ["🧮", "Tools", "/calculators/"]];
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
    "@media(max-width:760px){.mbar .join.mem{display:none}.membar .w{padding:6px 12px}.membar a{padding:8px 12px;min-height:36px}}" +
    ".mbar a.mlink.on,.mbar .dd>summary.on{color:#f3c56b;box-shadow:inset 0 -2px 0 #d9a441}.mbar .dd .menu a.on{background:#e4f3ee;font-weight:700}.mbar .mlink.star{color:#f3c56b}.mbar .join.mem{background:#d9a441;color:#0d2b27}.mbar .join.mem:hover{background:#f3c56b}" +
    ".gsh{padding:8px 10px 4px;font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5b6f69}" +
    ".rprog{position:fixed;left:0;top:0;height:3px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#3FA586,#d9a441);z-index:100;pointer-events:none}" +
    ".totop{position:fixed;right:18px;bottom:22px;z-index:55;width:44px;height:44px;border-radius:50%;border:1px solid rgba(217,164,65,.6);background:#0d2b27;color:#f3c56b;font:700 18px Inter,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(7,32,28,.28);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}.totop.show{opacity:1;transform:none;pointer-events:auto}.totop:hover{background:#174a42}" +
    ".stagebar{background:linear-gradient(90deg,#fff8e8,#fdf1d6);border-bottom:1px solid #ecd9a8;color:#3d3420}.stagebar .w{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:8px 20px}" +
    ".stagebar p{margin:0;flex:1;font:400 13.5px/1.4 Inter,sans-serif;min-width:0}.stagebar p b{color:#0d2b27}" +
    ".stagebar .ladder{list-style:none;margin:0;padding:0;display:flex;gap:2px;flex:none}.stagebar .ladder li{position:relative;display:flex;align-items:center;gap:5px;font:600 11.5px Inter,sans-serif;color:#9a8a64;padding:4px 8px;border-radius:14px;white-space:nowrap}.stagebar .ladder li i{width:8px;height:8px;border-radius:50%;border:2px solid #d4c29a;background:#fff}" +
    ".stagebar .ladder li.done{color:#3FA586}.stagebar .ladder li.done i{background:#3FA586;border-color:#3FA586}.stagebar .ladder li.here{background:#0d2b27;color:#f3c56b}.stagebar .ladder li.here i{background:#d9a441;border-color:#d9a441;box-shadow:0 0 0 3px rgba(217,164,65,.3)}.stagebar .ladder li em{position:absolute;left:0;right:0;top:100%;text-align:center;font:700 9.5px Inter,sans-serif;font-style:normal;color:#b0822a;letter-spacing:.04em;text-transform:uppercase;margin-top:1px}" +
    ".stagebar .sbcta{flex:none;background:#0d2b27;color:#f3c56b;text-decoration:none;font:700 13px Inter,sans-serif;padding:8px 14px;border-radius:20px;white-space:nowrap}.stagebar .sbcta:hover{background:#174a42}.stagebar .sbx{flex:none;background:none;border:0;color:#8a7a52;font-size:20px;line-height:1;cursor:pointer;padding:4px 6px}" +
    "@media(max-width:1100px){.stagebar .ladder{display:none}}@media(max-width:760px){.stagebar .w{padding:8px 12px;gap:8px;flex-wrap:wrap}.stagebar p{flex-basis:calc(100% - 34px);font-size:12.5px}.stagebar .sbcta{padding:9px 14px}.stagebar .sbx{position:absolute;right:6px}.stagebar{position:relative}}" +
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
})();
