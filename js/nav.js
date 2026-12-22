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
  /* bottom tab bar (phones) */
  if (!document.querySelector(".btab")) {
    var p = location.pathname, h = location.hash;
    var tabs = [["⌂", "Home", "/"], ["📋", "IPOs", "/#ipos"], ["📈", "Live", "/subscription/"], ["✅", "Allotment", "/ipo-allotment-status/"], ["🧮", "Tools", "/calculators/"]];
    var nav = document.createElement("nav"); nav.className = "btab"; nav.setAttribute("aria-label", "Quick links");
    nav.innerHTML = tabs.map(function (t) { var on = (t[2] === "/" && p === "/" && h !== "#ipos") || (t[2] !== "/" && t[2].indexOf("#") < 0 && p.indexOf(t[2]) === 0); return '<a href="' + t[2] + '"' + (on ? ' class="on"' : "") + "><span>" + t[0] + "</span>" + t[1] + "</a>"; }).join("");
    document.body.appendChild(nav);
  }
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
