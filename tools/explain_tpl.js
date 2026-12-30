/* IPO Atlas explainers: for every ratio and test, what it is, how it is worked out (with the company's own figures)
   and why it matters. Built by tools/make_explain.py from content/metrics.json: edit that file, not the definitions here.
   Pages call IAX.wire(root, builder); builder(key, el) returns {work:[html lines], here:html, co:name} or a Promise of it.
   A builder returns {ok:false} when its figures do not reproduce the number on screen; the panel then shows the
   definition only, and tools/explaincheck.js fails the build so Dobbie fixes the data. */
(function () {
  var M = __METRICS__;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var MO = { Jan: "Jan", Feb: "Feb", Mar: "Mar", Apr: "Apr", May: "May", Jun: "Jun", Jul: "Jul", Aug: "Aug", Sep: "Sep", Oct: "Oct", Nov: "Nov", Dec: "Dec" };
  /* numbers: n(v, d) fixed decimals with Indian grouping; cr(v) rupees crore as stored (up to 2 decimals) */
  var n = function (v, d) { d = d == null ? 1 : d; return (+v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var sgn = function (v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v), d); };
  var cr = function (v) { return "₹" + (+v).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " cr"; };
  var rs = function (v, d) { return "₹" + (+v).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 2 : d }); };
  var rd = function (v, d) { var f = Math.pow(10, d); return Math.round(v * f + (v >= 0 ? 1e-9 : -1e-9)) / f; };
  var same = function (a, b, d) { return a != null && b != null && isFinite(a) && isFinite(b) && Math.abs(rd(a, d) - rd(b, d)) < Math.pow(10, -d) / 2; };
  var dec = function (v) { var s = String(v); return s.indexOf(".") < 0 ? 0 : s.split(".")[1].length; };
  var med = function (a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  /* "31-Mar-26" -> "31 Mar 2026"; fy("31-Mar-26") -> "FY26" */
  var pdate = function (s) { var m = /(\d{2})-([A-Z][a-z]{2})-(\d{2})/.exec(s || ""); return m ? (+m[1]) + " " + MO[m[2]] + " 20" + m[3] : ""; };
  var isFY = function (s) { return /-Mar-/.test(s || ""); };
  var fy = function (s) { var m = /-([A-Z][a-z]{2})-(\d{2})/.exec(s || ""); return m ? (m[1] === "Mar" ? "FY" + m[2] : m[1] + " " + "20" + m[2]) : ""; };
  var b = function (s) { return '<b class="xr">' + s + "</b>"; };

  function panel(key, o) {
    var m = M[key]; if (!m) return ""; o = o || {};
    var ok = o.ok !== false, w = ok && o.work && o.work.length;
    return '<div class="xpc"><h5>What it is</h5><p>' + esc(m.what) + "</p></div>" +
      '<div class="xpc"><h5>How it is worked out</h5><p class="xf">' + esc(m.formula) + "</p>" + (w ? '<div class="xw">' + o.work.map(function (l) { return "<div>" + l + "</div>"; }).join("") + "</div>" : "") + "</div>" +
      '<div class="xpc"><h5>Why it matters</h5><p>' + esc(m.why) + '</p><p class="xu"><b>How IPO Atlas uses it.</b> ' + esc(m.use) + "</p>" +
      (ok && o.here ? '<p class="xh"><b>' + esc(o.co ? "For " + o.co : "Here") + ".</b> " + o.here + "</p>" : "") + "</div>";
  }

  var uid = 0;
  /* Wires every [data-x] control under root. Modes (data-xm): "row" inserts the panel after the closest [data-xrow];
     "tile" inserts it after the last tile on the same visual row of a grid; "tr" inserts a table row. One panel open per container. */
  function wire(root, builder) {
    if (!root || root.__iax) return; root.__iax = 1;
    root.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-x]") : null; if (!el || !root.contains(el)) return;
      e.preventDefault();
      var open = el.getAttribute("aria-expanded") === "true", mode = el.getAttribute("data-xm") || "row";
      var box = mode === "tile" ? el.parentNode : mode === "tr" ? el.closest("tbody") : el.closest("[data-xbox]") || root;
      /* close this control's panel and any other open in the same container */
      var shut = function (c) { if (c.__xp && c.__xp.parentNode) c.__xp.parentNode.removeChild(c.__xp); c.__xp = null; c.setAttribute("aria-expanded", "false"); };
      shut(el); [].slice.call(box.querySelectorAll('[data-x][aria-expanded="true"]')).forEach(shut);
      if (open) return;
      var key = el.getAttribute("data-x"), id = "xp" + (++uid), wrap;
      if (mode === "tr") {
        var tr = el.closest("tr"); wrap = document.createElement("tr"); wrap.className = "xpw xtr";
        wrap.innerHTML = '<td colspan="' + tr.children.length + '"><div class="xp" id="' + id + '" role="region"></div></td>'; tr.parentNode.insertBefore(wrap, tr.nextSibling);
        /* keep the panel inside the visible part of a sideways-scrolling table */
        var sc = el.closest(".scroll") || tr.closest("table").parentNode; if (sc && sc.scrollWidth > sc.clientWidth + 2) { var px = wrap.querySelector(".xp"); px.style.width = (sc.clientWidth - 14) + "px"; px.style.position = "sticky"; px.style.left = "6px"; }
      } else if (mode === "tile") {
        var tiles = [].slice.call(box.children).filter(function (c) { return c.hasAttribute("data-x"); }), top = el.offsetTop, last = el;
        tiles.forEach(function (t) { if (Math.abs(t.offsetTop - top) < 4) last = t; });
        wrap = document.createElement("div"); wrap.className = "xpw xtile"; wrap.innerHTML = '<div class="xp" id="' + id + '" role="region"></div>'; last.parentNode.insertBefore(wrap, last.nextSibling);
      } else {
        var row = el.closest("[data-xrow]") || el; wrap = document.createElement("div"); wrap.className = "xpw";
        wrap.innerHTML = '<div class="xp" id="' + id + '" role="region"></div>'; row.parentNode.insertBefore(wrap, row.nextSibling);
      }
      el.__xp = wrap; el.setAttribute("aria-expanded", "true"); el.setAttribute("aria-controls", id);
      var pn = document.getElementById(id); pn.setAttribute("aria-label", (M[key] ? M[key].name : "") + " explained");
      pn.innerHTML = panel(key, { ok: false });
      var fill = function (o) { try { pn.innerHTML = panel(key, o || {}); } catch (x) { pn.innerHTML = panel(key, { ok: false }); } };
      var r; try { r = builder ? builder(key, el) : null; } catch (x) { r = { ok: false }; if (window.console) console.warn("IAX", key, x); }
      if (r && typeof r.then === "function") r.then(fill, function () { fill({ ok: false }); }); else fill(r);
      if (pn.getBoundingClientRect().bottom > innerHeight) pn.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    var lw = innerWidth;
    addEventListener("resize", function () { if (innerWidth === lw) return; lw = innerWidth; [].slice.call(root.querySelectorAll('[data-xm="tile"][aria-expanded="true"]')).forEach(function (c) { if (c.__xp && c.__xp.parentNode) c.__xp.parentNode.removeChild(c.__xp); c.__xp = null; c.setAttribute("aria-expanded", "false"); }); });
  }

  var finP = null;
  var fin = function () { return finP || (finP = fetch("/financials.json").then(function (r) { return r.json(); }).catch(function () { finP = null; return {}; })); };
  var ICON = '<svg class="xi" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 7v4.2M8 4.6v.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  window.IAX = { M: M, panel: panel, wire: wire, fin: fin, esc: esc, n: n, sgn: sgn, cr: cr, rs: rs, rd: rd, same: same, dec: dec, med: med, pdate: pdate, fy: fy, isFY: isFY, b: b, ICON: ICON };
})();
