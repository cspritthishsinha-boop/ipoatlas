/* IPO Atlas app (preview build). Reads the same public data as ipoatlas.in: /data.json, /financials.json, /lead-managers.json.
   No GMP. Every calculation shows its method. Personal entries (My IPOs) stay on this phone only. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var slug = function (s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var inr = function (v, d) { return v == null || !isFinite(v) ? "–" : "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 0 : d }); };
  var num = function (v, d) { return v == null || !isFinite(v) ? "–" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 0 : d }); };
  var cr = function (v) { if (v == null || !isFinite(v)) return "–"; var a = Math.abs(v); return (v < 0 ? "−" : "") + "₹" + (a >= 100 ? Math.round(a).toLocaleString("en-IN") : a.toLocaleString("en-IN", { maximumFractionDigits: 1 })) + " cr"; };
  var pc = function (v, sign) { return v == null || !isFinite(v) ? "–" : (sign && v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; };
  var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MO = {}; MN.forEach(function (m, i) { MO[m] = i; });
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var SITE = "https://ipoatlas.in", VER = "0.2 (preview)";
  var RETAIL_CAP = 200000, SNII_CAP = 1000000; // SEBI ICDR: retail up to ₹2 lakh; small NII above ₹2 lakh up to ₹10 lakh; big NII above ₹10 lakh
  var REGURL = { kfin: "https://ipostatus.kfintech.com/", mufg: "https://in.mpms.mufg.com/Initial_Offer/public-issues.html", "link intime": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
    bigshare: "https://ipo.bigshareonline.com/ipo_status.html", skyline: "https://www.skylinerta.com/ipo.php", cameo: "https://ipostatus1.cameoindia.com/", purva: "https://www.purvashare.com/investor-service/ipo-query", maashitla: "https://maashitla.com/allotment-status/public-issues" };
  var D = null, F = {}, LM = {}, SY = {}, UP = [], ALL = [], BY = {};

  /* ---------- dates (all in IST) ---------- */
  function ist() { var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() + 330) * 60000); }
  function today() { var t = ist(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function pd(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = /([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})/.exec(s); if (m && MO[m[1]] != null) return new Date(+m[3], MO[m[1]], +m[2]);
    return null;
  }
  // Exchange holidays on weekdays. 2026: NSE circular NSE/FAOP/71777. 2027: only the fixed national holiday; add the rest when NSE publishes its 2027 circular.
  var HOL = { "2026-12-25": "Christmas", "2027-01-26": "Republic Day" };
  var iso = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  function isWD(d) { return d.getDay() % 6 !== 0 && !HOL[iso(d)]; }
  function addWD(d, n) { var x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (isWD(x)) n--; } return x; }
  function hourIST() { var t = ist(); return t.getHours() + t.getMinutes() / 60; }
  var fd = function (d) { return d ? d.getDate() + " " + MN[d.getMonth()] : "TBA"; };
  var fdw = function (d) { return d ? WD[d.getDay()] + ", " + d.getDate() + " " + MN[d.getMonth()] : "TBA"; };
  var dayDiff = function (a, b) { return Math.round((b - a) / 864e5); };
  function rel(d) { if (!d) return ""; var k = dayDiff(today(), d); return k === 0 ? "today" : k === 1 ? "tomorrow" : k === -1 ? "yesterday" : k > 1 ? "in " + k + " days" : -k + " days ago"; }

  /* ---------- model ---------- */
  function timeline(u) {
    var t = (F[u.name] || {}).t || {};
    var o = pd(t.O) || pd(u.open), c = pd(t.C) || pd(u.close);
    var a = pd(t.A) || (c ? addWD(c, 1) : null), l = pd(t.L) || pd(u.listing) || (c ? addWD(c, 3) : null);
    var r = a ? addWD(a, 1) : c ? addWD(c, 2) : null; // T+2: refunds / unblocking and share credit
    return { O: o, C: c, A: a, R: r, L: l, official: !!(t.A || t.L) };
  }
  function stage(u) {
    var T = u.T, d = today();
    if (T.L && d >= T.L) return "listed";
    if (T.C && (d > T.C || (dayDiff(d, T.C) === 0 && hourIST() >= 17))) return "closed"; // UPI mandates stop at 5 pm on the closing day
    if (T.O && d >= T.O) return "open";
    return "upcoming";
  }
  function regOf(name) {
    var r = (LM[name] || {}).reg || ""; var k = Object.keys(REGURL).filter(function (k) { return r.toLowerCase().indexOf(k) >= 0; })[0];
    return { name: r, url: k ? REGURL[k] : null };
  }
  /* Sales vs other income (see js/study.js prepIncome): ratios and growth use sales when known for every full year, else total income. */
  function prepIncome(f) {
    if (!f || !f.R) return f;
    var g = {}, k; for (k in f) g[k] = f[k];
    var O = f.O || null, T = [], S = [], X = [], fy = String(f.p || "").split(",").map(function (p) { return /-Mar-/.test(p); });
    f.R.forEach(function (r, i) { var o = O && O[i] != null ? O[i] : null, t = f.I && f.I[i] != null ? f.I[i] : null;
      if (t == null) t = (O && o != null && r === o) ? null : r; S.push(o); T.push(t); X.push(o != null && t != null ? Math.round((t - o) * 100) / 100 : null); });
    g.S = S; g.T = T; g.X = X; g.hasSplit = !!O;
    g.useS = !!O && S.every(function (o, i) { return !fy[i] || o != null || T[i] == null; });
    g.R = S.map(function (o, i) { return g.useS ? (o != null ? o : T[i]) : (T[i] != null ? T[i] : o); });
    return g;
  }
  function fin(name) {
    var f = F[name]; if (!f || !f.p || !f.R) return null;
    f = prepIncome(f);
    var per = f.p.split(",").map(function (s) { var m = /(\d{2})-([A-Z][a-z]{2})-(\d{2})/.exec(s) || []; return { m: MO[m[2]], y: 2000 + (+m[3]), raw: s }; });
    var cnt = {}; per.forEach(function (p) { cnt[p.m] = (cnt[p.m] || 0) + 1; });
    var fyM = per.some(function (p) { return p.m === 2; }) ? 2 : +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (+b === per[per.length - 1].m) - (+a === per[per.length - 1].m); })[0];
    var full = []; per.forEach(function (p, i) { if (p.m === fyM) full.push(i); });
    if (!full.length) return null;
    var v = function (k, i) { return f[k] && f[k][i] != null ? +f[k][i] : null; };
    var L = full[0], O = full[full.length - 1], yrs = full.length - 1;
    var lab = function (i) { return (fyM === 2 ? "FY" : "CY") + String(per[i].y).slice(2); };
    var tiny = v("R", O) != null && v("R", L) > 0 && v("R", O) < v("R", L) * 0.05; // early year too small a base
    var cagr = function (k) { var a = v(k, O), b = v(k, L); return !tiny && yrs > 0 && a > 0 && b > 0 ? (Math.pow(b / a, 1 / yrs) - 1) * 100 : null; };
    var R = v("R", L), P = v("P", L), N = v("N", L), B = v("B", L), A = v("A", L);
    var x = { useS: f.useS, hasSplit: f.hasSplit, S: v("S", L), T: v("T", L), X: v("X", L), oi: f.oi || "", lab: lab(L), span: lab(O) + "–" + lab(L), yrs: yrs, R: R, P: P, N: N, B: B, A: A,
      pm: R ? P / R * 100 : null, roe: N > 0 && P != null ? P / N * 100 : null, de: N > 0 && B != null ? B / N : null, roa: A && P != null ? P / A * 100 : null,
      rc: cagr("R"), pcg: cagr("P"), allP: full.every(function (i) { return v("P", i) > 0; }),
      years: full.slice().reverse().map(function (i) { return { l: lab(i), R: v("R", i), P: v("P", i) }; }),
      stub: L > 0 ? { l: per[0].raw, R: v("R", 0), P: v("P", 0) } : null, d: f.d || null, pe: f.pe || null };
    var pmO = v("R", O) ? v("P", O) / v("R", O) * 100 : null;
    x.ck = [["Revenue growing", x.rc != null ? x.rc > 0 : null], ["Profitable every year shown", x.allP], ["Profit growing faster than revenue", x.pcg != null && x.rc != null ? x.pcg > x.rc : null],
      ["Return on equity 15% or more", x.roe != null ? x.roe >= 15 : null], ["Debt below 1× net worth", x.de != null ? x.de < 1 : null], ["Margin better than " + lab(O), !tiny && x.pm != null && pmO != null && yrs > 0 ? x.pm > pmO : null]];
    x.pass = x.ck.filter(function (c) { return c[1] === true; }).length; x.known = x.ck.filter(function (c) { return c[1] !== null; }).length;
    return x;
  }
  // SEBI category planner for one IPO at the upper price
  function plan(lot, price) {
    if (!lot || !price) return null;
    var lv = lot * price, rMax = Math.floor(RETAIL_CAP / lv), sMin = rMax + 1, sMax = Math.floor(SNII_CAP / lv), bMin = sMax + 1;
    return { lv: lv, rMin: 1, rMax: Math.max(rMax, 1), rOk: rMax >= 1, sMin: sMin, sMax: sMax, sOk: sMax >= sMin, bMin: bMin };
  }

  function build() {
    ALL = []; BY = {};
    (D.upcoming || []).forEach(function (u) { var x = Object.assign({ kind: "issue" }, u); x.T = timeline(x); x.st = stage(x); ALL.push(x); });
    (D.listed || []).forEach(function (u) { if (ALL.some(function (a) { return a.name === u.name; })) return; var x = Object.assign({ kind: "listed", st: "listed" }, u); x.T = { L: pd(u.date) }; ALL.push(x); });
    (D.pipeline || []).forEach(function (u) { if (ALL.some(function (a) { return a.name === u.name; })) return; ALL.push(Object.assign({ kind: "pipe", st: "pipe", T: {} }, u)); });
    ALL.forEach(function (x) { x.slug = slug(x.name); BY[x.slug] = x; });
    // a listed issue that is still in "upcoming" gets its listing price from the listed table
    (D.listed || []).forEach(function (l) { var x = BY[slug(l.name)]; if (x && x.kind === "issue") x.lst = l; });
  }

  /* ---------- my IPOs (this phone only) ---------- */
  var store = { get: function () { try { return JSON.parse(localStorage.getItem("ia_my") || "[]"); } catch (e) { return []; } },
    set: function (v) { try { localStorage.setItem("ia_my", JSON.stringify(v)); } catch (e) { toast("Couldn't save on this phone"); } } };

  // Waiting applications count as blocked until the release date; after it, the money should already be free.
  function released(m) { var u = BY[m.slug], T = u && u.T || {}; if (!u) return true; if (T.R) return today() > T.R; return u.st === "listed"; }
  function blockedSum(my) { return my.reduce(function (t, m) { return t + (m.res || !m.amt || released(m) ? 0 : m.amt); }, 0); }
  // Value of an allotted holding at the last price. adj = shares now held for each share allotted (bonus or split).
  // Lots allotted unless the user says otherwise: one lot for retail, the smallest HNI application above ₹2 lakh.
  function gotLots(m) { var lv = (m.lot || 0) * (m.price || 0), g = m.got || (lv && m.amt > RETAIL_CAP ? Math.floor(RETAIL_CAP / lv) + 1 : 1); return Math.max(1, Math.min(m.lots, g)); }
  function holding(m, lst) {
    if (m.res !== "yes" || !lst || lst.cmp == null || !m.lot) return null;
    var got = gotLots(m), sh = got * m.lot, issue = lst.issue || m.price; if (!issue) return null;
    var now = sh * (lst.adj || 1) * lst.cmp, cost = sh * issue;
    return { got: got, sh: sh * (lst.adj || 1), now: now, cost: cost, pnl: now - cost, note: lst.adj_note || "" };
  }
  function actions(my) {
    var d = today(), out = [];
    my.forEach(function (m) {
      var u = BY[m.slug]; if (!u) return; var T = u.T || {}, who = m.who + " · " + m.lots + " lot" + (m.lots > 1 ? "s" : ""), rg = regOf(m.name);
      if (u.st === "open" && T.C && dayDiff(d, T.C) === 0) out.push({ o: 0, t: "Last day: approve the UPI mandate by 5 pm: " + m.name, s: who, href: "#/ipo/" + m.slug });
      else if (!m.res && T.A && d >= T.A) out.push({ o: 1, t: "Check allotment: " + m.name, s: who + (rg.name ? " · " + rg.name : "") + " · then mark the result in My IPOs", href: rg.url || "#/my", ext: !!rg.url });
      else if (m.res === "yes" && T.L && dayDiff(d, T.L) >= 0 && dayDiff(d, T.L) <= 1 && u.kind === "issue") out.push({ o: 2, t: m.name + " lists " + rel(T.L), s: who + " · trading starts at 10 am", href: "#/ipo/" + m.slug });
      else if (m.res === "no" && T.R && dayDiff(T.R, d) >= 0 && dayDiff(T.R, d) <= 2) out.push({ o: 3, t: "Check your money is released: " + m.name, s: who + (m.amt ? " · " + inr(m.amt) : "") + " · due by " + fdw(T.R), href: "#/my" });
    });
    return out.sort(function (a, b) { return a.o - b.o; });
  }

  /* ---------- calendar reminders (.ics file, no server or account needed) ---------- */
  function icsEvents(u) {
    var T = u.T, reg = regOf(u.name), now = ist(), ev = [];
    var add = function (d, h, mi, t, x) { if (!d) return; var w = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi); if (w > now) ev.push({ w: w, t: t, x: x }); };
    if (u.st === "upcoming") add(T.O, 10, 0, u.name + " IPO opens", "Bidding opens at 10 am.");
    if (u.st !== "listed") {
      add(T.C, 11, 0, u.name + " IPO: last day to apply", "Approve the UPI mandate before 5 pm today.");
      add(T.A, 18, 0, u.name + " IPO: check allotment", "Registrar: " + (reg.name || "see prospectus") + (reg.url ? " " + reg.url : "") + ". Keep your PAN ready.");
      add(T.R, 18, 0, u.name + " IPO: refund or shares due", "Blocked money should be released and allotted shares credited by today.");
      add(T.L, 9, 45, u.name + " lists today", "Trading starts at 10 am.");
    }
    return ev;
  }
  function icsText(u) {
    var p2 = function (n) { return ("0" + n).slice(-2); };
    var utc = function (d) { var x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) - 330 * 60000); return x.getUTCFullYear() + p2(x.getUTCMonth() + 1) + p2(x.getUTCDate()) + "T" + p2(x.getUTCHours()) + p2(x.getUTCMinutes()) + "00Z"; };
    var q = function (t) { return String(t).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n"); };
    var fold = function (l) { var o = "", n = 0; Array.from(l).forEach(function (c) { var b = unescape(encodeURIComponent(c)).length; if (n + b > 73) { o += "\r\n "; n = 1; } o += c; n += b; }); return o; };
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IPO Atlas//App//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    icsEvents(u).forEach(function (e, i) {
      L.push("BEGIN:VEVENT", "UID:" + u.slug + "-" + iso(e.w) + "-" + i + "@ipoatlas.in", "DTSTAMP:" + utc(ist()), "DTSTART:" + utc(e.w), "DURATION:PT30M", "SUMMARY:" + q(e.t),
        "DESCRIPTION:" + q(e.x + " Dates can change; check " + SITE + "/ipo/" + u.slug + "/ before you act."), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + q(e.t), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR"); return L.map(fold).join("\r\n") + "\r\n";
  }
  function saveICS(u) {
    var name = u.slug + "-ipo-dates.ics", blob = new Blob([icsText(u)], { type: "text/calendar;charset=utf-8" }), f = null;
    try { f = new File([blob], name, { type: "text/calendar" }); } catch (e) {}
    var dl = function () { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); toast("Open the file to add the dates to your calendar"); };
    // installed iPhone apps can't download files, so use the share sheet there
    if (f && standalone() && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== "AbortError") dl(); }); else dl();
  }

  /* ---------- UI helpers ---------- */
  var main = $("#main"), titleEl = $("#title");
  function toast(t, act, fn) { var e = $("#toast"); e.textContent = t; e.style.display = "block"; clearTimeout(toast.t);
    if (act) { var b = document.createElement("button"); b.type = "button"; b.textContent = act; b.onclick = fn; e.appendChild(b); return; }
    toast.t = setTimeout(function () { e.style.display = "none"; }, 2600); }
  var PILL = { open: ["p-open", "Open now"], upcoming: ["p-up", "Opens soon"], closed: ["p-closed", "Closed"], listed: ["p-list", "Listed"], pipe: ["p-pipe", "In the pipeline"] };
  var pill = function (st) { var p = PILL[st]; return '<span class="pill ' + p[0] + '">' + p[1] + "</span>"; };
  function priceOf(u) { return u.upper || (u.band ? +String(u.band).replace(/,/g, "").split(/[–-]/).pop().replace(/[^\d.]/g, "") : null) || null; }
  function lstOf(u) { return u ? (u.kind === "listed" ? u : u.lst) || null : null; }
  function hasPrice(u) { var l = lstOf(u); return !!(l && l.lg != null); }
  function whenLine(u) {
    var T = u.T, d = today();
    if (u.st === "open" && T.O && dayDiff(d, T.O) === 0 && hourIST() < 10) return '<span class="when">⏱ Opens today at 10 am</span>';
    if (u.st === "listed" && !hasPrice(u) && T.L) return '<span class="when urgent">🔔 ' + (dayDiff(d, T.L) === 0 ? (hourIST() < 10 ? "Lists today · trading starts at 10 am" : "Listed today · price awaited") : "Listing was due " + fdw(T.L) + " · price awaited") + "</span>";
    if (u.st === "open") { var k = dayDiff(d, T.C); return '<span class="when' + (k === 0 ? " urgent" : "") + '">⏱ ' + (k === 0 ? "Last day — UPI mandate by 5 pm" : "Closes " + rel(T.C) + " · " + fdw(T.C)) + "</span>"; }
    if (u.st === "upcoming") return '<span class="when">📅 Opens ' + rel(T.O) + " · " + fdw(T.O) + "</span>";
    if (u.st === "closed") {
      if (T.C && dayDiff(d, T.C) === 0) return '<span class="when">Bidding closed · allotment ' + rel(T.A) + "</span>";
      if (T.A && dayDiff(d, T.A) === 0) return '<span class="when urgent">🎯 Allotment today</span>';
      if (T.A && d < T.A) return '<span class="when">🎯 Allotment ' + rel(T.A) + "</span>";
      return '<span class="when">🔔 Lists ' + rel(T.L) + " · " + fdw(T.L) + "</span>";
    }
    return "";
  }
  // progress towards 1× (fully subscribed)
  function subBar(x) { return '<div class="cov"><div class="bar" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(1, x * 100)).toFixed(0) + '%"></i></div><span>' + (x >= 1 ? "Fully subscribed" : Math.floor(x * 100) + "% of shares bid for") + "</span></div>"; }
  function issueCard(u) {
    var p = priceOf(u), pl = plan(u.lot, p);
    return '<a class="card" href="#/ipo/' + u.slug + '"><div class="row"><div><div class="nm">' + esc(u.name) + '</div><div class="sub">' + esc(u.ind || u.sector || "") + "</div></div>" + (u.st === "listed" && !hasPrice(u) ? '<span class="pill p-list">Listing</span>' : pill(u.st)) + "</div>" +
      '<div class="facts"><div><span>Price</span><b>' + (p ? inr(p) : "TBA") + '</b></div><div><span>Min. invest</span><b>' + (pl ? inr(pl.lv) : "TBA") + '</b></div><div><span>' + (u.sub != null ? "Subscribed" : "Issue size") + "</span><b>" + (u.sub != null ? num(u.sub, 2) + "×" : u.size ? cr(u.size) : "–") + "</b></div></div>" +
      (u.st === "open" && u.sub != null ? subBar(u.sub) : "") + '<div style="margin-top:10px">' + whenLine(u) + "</div></a>";
  }
  function listedRow(u) {
    var lst = u.kind === "listed" ? u : u.lst;
    if (!lst) return issueCard(u);
    return '<a class="card" href="#/ipo/' + u.slug + '"><div class="row"><div><div class="nm">' + esc(u.name) + '</div><div class="sub">Listed ' + fd(pd(lst.date)) + " · issue " + inr(lst.issue, 2) + '</div></div><div style="text-align:right"><b class="' + (lst.lg == null ? "" : lst.lg >= 0 ? "g" : "r") + '">' + (lst.lg == null ? (dayDiff(today(), pd(lst.date)) === 0 ? "Listed today" : "Listed") : pc(lst.lg, 1)) + '</b><div class="sub">' + (lst.lg == null ? "price awaited" : "on listing") + '</div></div></div></a>';
  }
  function setTitle(t, back) { titleEl.innerHTML = t; $("#back").hidden = !back; document.title = (t.replace(/<[^>]+>/g, "") || "IPO Atlas") + " · IPO Atlas"; }
  function setTab(t) { $$(".tabs a").forEach(function (a) { if (a.dataset.tab === t) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
  function asOf() { var u = D.updated_at || D.as_of; var m = u ? new Date(u) : null; return m && !isNaN(m) ? m.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST" : esc(D.as_of || ""); }

  /* ---------- screens ---------- */
  function vToday() {
    setTitle("IPO <span>Atlas</span>"); setTab("today");
    var issues = ALL.filter(function (x) { return x.kind === "issue"; }), d = today();
    var open = issues.filter(function (x) { return x.st === "open"; }).sort(function (a, b) { return a.T.C - b.T.C; });
    var allotToday = issues.filter(function (x) { return x.T.A && dayDiff(d, x.T.A) === 0; });
    var listToday = ALL.filter(function (x) { return x.T.L && dayDiff(d, x.T.L) === 0; });
    var lists = issues.filter(function (x) { return x.T.L && dayDiff(d, x.T.L) >= 1 && dayDiff(d, x.T.L) <= 5; }).sort(function (a, b) { return a.T.L - b.T.L; });
    var soon = issues.filter(function (x) { return x.st === "upcoming"; }).sort(function (a, b) { return (a.T.O || 0) - (b.T.O || 0); });
    var recent = (D.listed || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).filter(function (l) { return dayDiff(pd(l.date), d) !== 0; }).slice(0, 4).map(function (l) { return BY[slug(l.name)]; });
    var my = store.get();
    var h = d.getHours ? ist().getHours() : 9, greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    var bits = []; if (open.length) bits.push(open.length + " open"); if (allotToday.length) bits.push(allotToday.length + " allotment" + (allotToday.length > 1 ? "s" : "") + " today"); if (listToday.length) bits.push(listToday.length + " listing today"); else if (lists.length) bits.push(lists.length + " listing soon");
    var s = '<div class="hello"><b>' + greet + "</b><p>" + fdw(d) + " · " + (bits.join(" · ") || "A quiet day for IPOs") + "</p></div>";
    s += '<div class="chips" role="navigation" aria-label="Jump to">' +
      '<a class="chip" href="#/ipos?f=open">Open <span class="n">' + open.length + '</span></a><a class="chip" href="#/allotment">Check allotment</a><a class="chip" href="#/tool/amount">How much to invest</a><a class="chip" href="#/tool/odds">My allotment chances</a><a class="chip" href="#/ipos?f=pipe">Pipeline</a></div>';
    var todo = actions(my);
    if (todo.length) s += '<h2>Your next steps</h2><div class="card todo">' + todo.slice(0, 6).map(function (a) { return '<a href="' + a.href + '"' + (a.ext ? ' target="_blank" rel="noopener"' : "") + '><span><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></span><span aria-hidden="true">' + (a.ext ? "↗" : "›") + "</span></a>"; }).join("") + "</div>";
    if (HOL[iso(d)]) s += '<div class="card"><b>Markets are closed today</b><div class="sub">' + HOL[iso(d)] + ". No bidding, allotment or listing.</div></div>";
    if (installHint()) s += installHint();
    if (listToday.length) s += "<h2>Listing today</h2>" + listToday.map(listedRow).join("");
    s += "<h2>Open to apply</h2>" + (open.length ? open.map(issueCard).join("") : '<div class="card empty">No IPO is open today.</div>');
    if (allotToday.length) s += "<h2>Allotment today</h2>" + allotToday.map(allotCard).join("");
    if (lists.length) s += "<h2>Listing soon</h2>" + lists.map(issueCard).join("");
    if (my.length) s += '<h2>My IPOs</h2><a class="card" href="#/my"><div class="row"><div><div class="nm">' + my.length + " application" + (my.length > 1 ? "s" : "") + '</div><div class="sub">' + inr(blockedSum(my)) + ' blocked or pending</div></div><span class="pill p-open">Open ›</span></div></a>';
    if (soon.length) s += "<h2>Opening soon</h2>" + soon.map(issueCard).join("");
    s += "<h2>Recently listed</h2>" + recent.filter(Boolean).map(listedRow).join("") + '<a class="btn gh full" href="#/ipos?f=listed">All listed IPOs</a>';
    s += '<p class="note" style="margin-top:18px">Data updated ' + asOf() + ". Issue facts come from the prospectus, exchanges and registrars. Subscription during bidding and news come from the sources named in each update. We don't publish grey market premium (GMP). Not investment advice; IPO Atlas is not a SEBI-registered adviser. App version " + VER + ".</p>";
    main.innerHTML = s;
  }
  function allotCard(u) {
    var r = regOf(u.name);
    return '<div class="card"><div class="row"><div><div class="nm">' + esc(u.name) + '</div><div class="sub">Registrar: ' + esc(r.name || "see prospectus") + "</div></div>" + pill(u.st) + '</div><div class="cta">' +
      (r.url ? '<a class="btn sm" href="' + r.url + '" target="_blank" rel="noopener">Check on registrar ↗</a>' : "") +
      '<a class="btn sm gh" href="https://www.bseindia.com/investors/appli_check.aspx" target="_blank" rel="noopener">BSE ↗</a><a class="btn sm gh" href="https://www.nseindia.com/products/dynaContent/equities/ipos/ipo_login.jsp" target="_blank" rel="noopener">NSE ↗</a></div>' +
      '<p class="note" style="margin:10px 0 0">Keep your PAN ready. Results often appear in the evening of the allotment day. Money for unallotted bids is released on the next working day.</p></div>';
  }
  function vAllotment() {
    setTitle("Check allotment", true); setTab("today");
    var d = today(), list = ALL.filter(function (x) { return x.kind === "issue" && x.T.A && dayDiff(x.T.A, d) >= 0 && dayDiff(x.T.A, d) <= 10; }).sort(function (a, b) { return b.T.A - a.T.A; });
    var next = ALL.filter(function (x) { return x.kind === "issue" && x.T.A && d < x.T.A; }).sort(function (a, b) { return a.T.A - b.T.A; });
    main.innerHTML = "<h2>Allotment today and recent</h2>" + (list.length ? list.map(allotCard).join("") : '<div class="card empty">No recent allotments.</div>') +
      (next.length ? "<h2>Coming up</h2>" + next.map(function (u) { return '<a class="card" href="#/ipo/' + u.slug + '"><div class="row"><div class="nm">' + esc(u.name) + '</div><span class="when">' + fdw(u.T.A) + "</span></div></a>"; }).join("") : "");
  }

  var FILTERS = [["open", "Open"], ["upcoming", "Upcoming"], ["closed", "Closed"], ["listed", "Listed"], ["pipe", "Pipeline"]];
  function vList(q) {
    setTitle("IPOs"); setTab("ipos");
    var f = q.f || (ALL.some(function (x) { return x.st === "open"; }) ? "open" : "upcoming"), sec = q.s || "";
    var pool = ALL.filter(function (x) { return x.st === f; });
    var secs = Array.from(new Set(pool.map(function (x) { return x.sector; }).filter(Boolean))).sort();
    var items = pool.filter(function (x) { return !sec || x.sector === sec; });
    if (f === "listed") items.sort(function (a, b) { return (b.T.L || 0) - (a.T.L || 0); });
    else if (f === "pipe") { var po = { "SEBI approved": 0, "DRHP filed": 1 }; items.sort(function (a, b) { return (po[a.stage] ?? 2) - (po[b.stage] ?? 2) || (b.size || 0) - (a.size || 0); }); }
    else items.sort(function (a, b) { return (a.T.C || a.T.O || 0) - (b.T.C || b.T.O || 0); });
    var s = '<div class="chips" role="group" aria-label="Status">' + FILTERS.map(function (x) { var n = ALL.filter(function (a) { return a.st === x[0]; }).length; return '<a class="chip' + (x[0] === f ? " on" : "") + '" href="#/ipos?f=' + x[0] + '"' + (x[0] === f ? ' aria-current="true"' : "") + ">" + x[1] + ' <span class="n">' + n + "</span></a>"; }).join("") + "</div>";
    if (secs.length > 1) s += '<label class="sr" for="sec">Sector</label><select class="f" id="sec" style="margin-top:10px"><option value="">All sectors (' + pool.length + ")</option>" + secs.map(function (x) { return "<option" + (x === sec ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>";
    s += '<div style="margin-top:12px">' + (items.length ? items.map(function (u) { return u.st === "listed" ? listedRow(u) : u.st === "pipe" ? pipeCard(u) : issueCard(u); }).join("") : '<div class="card empty">Nothing here right now.</div>') + "</div>";
    main.innerHTML = s;
    var se = $("#sec"); if (se) se.onchange = function () { location.hash = "#/ipos?f=" + f + (se.value ? "&s=" + encodeURIComponent(se.value) : ""); };
  }
  function pipeCard(u) {
    return '<a class="card" href="#/ipo/' + u.slug + '"><div class="row"><div><div class="nm">' + esc(u.name) + '</div><div class="sub">' + esc(u.sector || "") + " · " + esc(u.stage || "") + (u.date ? " " + fd(pd(u.date)) : "") + "</div></div>" + pill("pipe") + '</div><div class="facts"><div><span>Size</span><b>' + (u.size ? cr(u.size) : "–") + '</b></div><div><span>Fresh issue</span><b>' + (u.fresh_pct != null ? u.fresh_pct + "%" : "–") + '</b></div><div><span>Expected</span><b>' + esc(u.expected || "TBA") + "</b></div></div></a>";
  }

  /* ----- IPO detail ----- */
  function vIPO(sl) {
    var u = BY[sl]; if (!u) { setTitle("Not found", true); main.innerHTML = '<div class="card empty">We couldn\'t find that IPO.</div>'; return; }
    setTitle(esc(u.name), true); setTab("ipos");
    if (u.kind === "issue" && hasPrice(u)) u = Object.assign({}, u, u.lst, { kind: "listed" });
    var s = '<div class="card"><div class="row"><div><div class="nm" style="font-size:1.15rem">' + esc(u.name) + '</div><div class="sub">' + esc([u.ind, u.sector].filter(Boolean).join(" · ")) + "</div></div>" + pill(u.st) + "</div>";
    if (u.kind === "pipe") {
      s += '<div class="facts"><div><span>Stage</span><b>' + esc(u.stage) + '</b></div><div><span>Size</span><b>' + (u.size ? cr(u.size) : "–") + '</b></div><div><span>Fresh issue</span><b>' + (u.fresh_pct != null ? u.fresh_pct + "%" : "–") + "</b></div></div>" +
        (u.note ? '<p style="margin:12px 0 0">' + esc(u.note) + "</p>" : "") + '<p class="note">Filed ' + (u.date ? fd(pd(u.date)) : "") + (u.source ? ' · <a href="' + esc(u.source) + '" target="_blank" rel="noopener">source ↗</a>' : "") + "</p></div>";
      s += '<div class="card"><h3>What happens next</h3><p class="note" style="margin:0">After the draft prospectus (DRHP) is filed, SEBI reviews it and may give observations. Once approved, the company has 12 months to launch. Price band, dates and lot size come only in the final prospectus (RHP).</p></div>';
      s += updBlock(u) + finBlock(u) + footLinks(u); main.innerHTML = s; return;
    }
    if (u.kind === "listed") {
      var L = u;
      s += '<div class="facts"><div><span>Issue price</span><b>' + inr(L.issue, 2) + '</b></div><div><span>Listing gain</span><b class="' + (L.lg == null ? "" : L.lg >= 0 ? "g" : "r") + '">' + (L.lg == null ? "Awaited" : pc(L.lg, 1)) + '</b></div><div><span>Last price</span><b>' + inr(L.cmp, 2) + "</b>" + (L.adj ? '<span style="text-transform:none;letter-spacing:0">' + esc(L.adj_note) + "</span>" : "") + "</div></div>" +
        (L.ret == null ? '<p class="note" style="margin:12px 0 0">Listing price and return will appear once trading confirms them.</p>' : '<div class="result"><span class="note">Return since issue</span><b class="' + (L.ret >= 0 ? "g" : "r") + '">' + pc(L.ret, 1) + '</b><span class="note">₹10,000 at issue price would now be worth about ' + inr(10000 * (1 + L.ret / 100)) + " (before charges and tax).</span></div>") +
        '<p class="note">Listed ' + fdw(pd(L.date)) + ". Last price as of " + asOf() + " (not live). " + liveLink(u) + '</p></div>';
      s += updBlock(u) + finBlock(u) + footLinks(u); main.innerHTML = s; return;
    }
    var p = priceOf(u), pl = plan(u.lot, p), T = u.T;
    s += '<div class="facts"><div><span>Price band</span><b>' + esc((u.band || "TBA").replace(/^Rs\s*/, "₹")) + '</b></div><div><span>Lot</span><b>' + (u.lot ? u.lot + " shares" : "TBA") + '</b></div><div><span>Issue size</span><b>' + (u.size ? cr(u.size) : "–") + "</b></div></div>" +
      '<div style="margin-top:12px">' + whenLine(u) + "</div>" +
      '<div class="cta"><button class="btn" id="addmy" type="button" aria-expanded="false" aria-controls="myform">★ ' + (u.st === "open" || u.st === "upcoming" ? "I applied / will apply" : "I applied") + '</button>' + (icsEvents(u).length ? '<button class="btn gh" id="cal" type="button">Remind me</button>' : "") + ' <button class="btn gh" id="share" type="button">Share</button></div>' +
      '<form id="myform" hidden style="margin-top:6px"><label class="f" for="mwho">Whose application?</label><input class="f" id="mwho" value="Me" maxlength="30" autocomplete="off"><label class="f" for="mlots">Lots</label><input class="f" id="mlots" type="number" inputmode="numeric" min="1" value="1"><p class="note" id="mamt"></p><button class="btn full" type="submit">Save to My IPOs</button></form></div>';
    // how much to invest
    if (pl) {
      s += '<div class="card"><h3>How much to invest</h3><table><thead><tr><th>Category</th><th class="n">Lots</th><th class="n">Shares</th><th class="n">Amount</th></tr></thead><tbody>' +
        (pl.rOk ? '<tr><td>Retail · min</td><td class="n">1</td><td class="n">' + num(u.lot) + '</td><td class="n">' + inr(pl.lv) + '</td></tr><tr><td>Retail · max</td><td class="n">' + pl.rMax + '</td><td class="n">' + num(pl.rMax * u.lot) + '</td><td class="n">' + inr(pl.rMax * pl.lv) + "</td></tr>" : '<tr><td colspan="4">One lot is above ₹2 lakh, so there is no retail slot.</td></tr>') +
        (pl.sOk ? '<tr><td>Small HNI · min</td><td class="n">' + pl.sMin + '</td><td class="n">' + num(pl.sMin * u.lot) + '</td><td class="n">' + inr(pl.sMin * pl.lv) + '</td></tr><tr><td>Small HNI · max</td><td class="n">' + pl.sMax + '</td><td class="n">' + num(pl.sMax * u.lot) + '</td><td class="n">' + inr(pl.sMax * pl.lv) + '</td></tr>' : '<tr><td colspan="4">One lot is above ₹10 lakh, so there is no small HNI slot.</td></tr>') + '<tr><td>Big HNI · min</td><td class="n">' + pl.bMin + '</td><td class="n">' + num(pl.bMin * u.lot) + '</td><td class="n">' + inr(pl.bMin * pl.lv) + "</td></tr></tbody></table>" +
        '<div class="formula">At the upper price ' + inr(p) + ". Retail: up to ₹2,00,000. Small HNI: above ₹2 lakh to ₹10 lakh. Big HNI: above ₹10 lakh. Applying at cut-off blocks the upper-price amount; any difference is refunded.</div></div>";
    }
    // timeline
    var steps = [["Opens", T.O], ["Closes (UPI mandate by 5 pm)", T.C], ["Allotment", T.A], ["Refunds & shares to demat", T.R], ["Listing", T.L]], d = today();
    s += '<div class="card"><h3>Timeline</h3><ol class="tl">' + steps.map(function (x) { var cls = x[1] && x[1] < d ? "done" : x[1] && dayDiff(d, x[1]) === 0 ? "now" : ""; return '<li class="' + cls + '"><span class="dot" aria-hidden="true">' + (cls === "done" ? "✓" : "") + "</span><span>" + x[0] + (cls === "now" ? " · <b>today</b>" : "") + '</span><span class="d">' + fdw(x[1]) + "</span></li>"; }).join("") + "</ol>" +
      '<p class="note" style="margin:8px 0 0">' + (T.official ? "Dates from the prospectus. Refunds and share credit are due one working day after allotment." : "Allotment, refund and listing dates follow SEBI's T+3 schedule (T = closing day, working days, skipping exchange holidays we know of).") + "</p></div>";
    // demand and odds
    var fx = fin(u.name), dd = fx && fx.d;
    if (u.sub != null || dd) {
      var rows = dd ? [["Institutions (QIB)", dd[0]], ["HNI (NII)", dd[1]], ["Retail", dd[2]], ["Overall", dd[3]]] : [["Overall", u.sub]];
      var mx = Math.max.apply(null, rows.map(function (r) { return +r[1] || 0; }).concat([1]));
      s += '<div class="card"><h3>Demand</h3>' + rows.map(function (r) { var w = Math.max(2, Math.sqrt((+r[1] || 0) / mx) * 100); return '<div class="sbar"><span>' + r[0].replace(" (", "<br><small>(").replace(")", ")</small>") + '</span><div class="bar" role="img" aria-label="' + r[0] + " " + r[1] + ' times"><i style="width:' + w.toFixed(1) + '%"></i></div><b>' + num(r[1], 2) + "×</b></div>"; }).join("");
      if (dd && dd[2] != null) { var odds = dd[2] <= 1 ? 100 : 100 / dd[2]; s += '<div class="result"><span class="note">Your retail allotment chance (estimate)</span><b>' + (odds >= 100 ? "Very likely" : "About " + (odds >= 10 ? Math.round(odds) : odds.toFixed(1)) + "%") + '</b><span class="note">' + (odds >= 100 ? "Retail was not fully subscribed, so every valid bid should get shares." : "Roughly 1 in " + Math.round(dd[2]) + " minimum-lot applications. Applying for more lots doesn't improve retail odds when it's oversubscribed.") + '</span></div><div class="formula">Method: SEBI gives each successful retail applicant one minimum lot by lottery. If everyone applied for one lot, chance = 1 ÷ retail subscription. Many apply for more, so the real figure is usually a little better.</div>'; }
      s += '<p class="note" style="margin:8px 0 0">' + (dd ? "Final-day subscription." : "Overall subscription, data updated " + asOf() + " (not live). The category split appears after close.") + "</p></div>";
    }
    s += updBlock(u) + finBlock(u) + regBlock(u) + footLinks(u);
    main.innerHTML = s;
    var fm = $("#myform"), amt = function () { var n = Math.floor(+$("#mlots").value); $("#mamt").textContent = pl && n >= 1 ? n * u.lot + " shares · " + inr(n * pl.lv) + " blocked at the upper price" + (pl.rOk && n > pl.rMax ? " · above the retail limit of " + pl.rMax + " lots" : "") : ""; };
    $("#addmy").onclick = function () { fm.hidden = !fm.hidden; this.setAttribute("aria-expanded", !fm.hidden); if (!fm.hidden) { amt(); $("#mwho").focus(); } };
    $("#mlots").oninput = amt;
    fm.onsubmit = function (e) { e.preventDefault(); addMy(u, p, $("#mwho").value, $("#mlots").value); fm.hidden = true; };
    $("#share").onclick = function () { share(u); };
    if ($("#cal")) $("#cal").onclick = function () { saveICS(u); };
  }
  function regBlock(u) {
    var r = regOf(u.name); if (!r.name) return "";
    var lms = ((LM[u.name] || {}).lm || []).slice(0, 6);
    return '<div class="card"><h3>Registrar & bankers</h3><p style="margin:0">' + esc(r.name) + (r.url ? ' · <a href="' + r.url + '" target="_blank" rel="noopener">allotment page ↗</a>' : "") + "</p>" + (lms.length ? '<p class="note" style="margin:6px 0 0">Lead managers: ' + lms.map(esc).join(", ") + '. <a href="' + SITE + '/lead-managers/">Track records ↗</a></p>' : "") + "</div>";
  }
  function footLinks(u) {
    return '<div class="cta" style="margin:4px 0 8px"><a class="btn gold" href="' + SITE + "/ipo/" + u.slug + '/">Full analysis on ipoatlas.in ↗</a><a class="btn gh" href="' + SITE + "/compare/?a=" + u.slug + '">Compare ↗</a></div><p class="note">Not investment advice. Figures from the prospectus and exchange filings.</p>';
  }
  var EXPL = { pm: "Of every ₹100 the company earns, how much is profit.", roe: "Profit earned on the owners' money. 15%+ is generally strong.", de: "Borrowings compared with net worth. Below 1× is comfortable.", rc: "Average yearly growth in revenue / total income." };
  function updBlock(u) {
    var its = (UP || []).filter(function (x) { return x.name === u.name; }).slice(0, 8);
    if (!its.length) return "";
    return '<div class="card"><h3>Latest updates</h3>' + its.map(function (x) {
      var t = String(x.time || "").replace("T", " ").slice(0, 16), src = x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.src || "source") + " ↗</a>" : esc(x.src || "");
      return '<div style="margin:0 0 12px"><div class="sub">' + esc(t) + " IST" + (x.kind ? " · " + esc(x.kind) : "") + '</div><div>' + esc(x.text) + '</div>' + (src ? '<div class="note">Source: ' + src + "</div>" : "") + "</div>";
    }).join("") + '<p class="note" style="margin:0">Every update names its source. Intraday prices are indicative.</p></div>';
  }
  // Official quote page: NSE symbol, or BSE scrip code for BSE-only companies; a search only when we have neither.
  function liveLink(u) {
    var y = SY[u.name], nse = typeof y === "string" && y ? y : null, bse = y && y.bse ? y.bse : null;
    var url = nse ? "https://www.nseindia.com/get-quotes/equity?symbol=" + encodeURIComponent(nse) : bse ? "https://www.bseindia.com/stock-share-price/x/y/" + encodeURIComponent(bse) + "/" : "https://www.google.com/search?q=" + encodeURIComponent(u.name + " share price NSE");
    return '<a href="' + url + '" target="_blank" rel="noopener nofollow">' + (nse ? "Live price on NSE" : bse ? "Live price on BSE" : "Check live price") + " ↗</a>";
  }
  function finBlock(u) {
    var x = fin(u.name); if (!x) return "";
    var s = '<div class="card"><h3>Financial health <span class="sub">' + esc(x.lab) + "</span></h3>" +
      '<div class="health">' + (x.hasSplit && x.S != null ? '<div><span>Sales</span><b>' + cr(x.S) + '</b><small>Revenue from operations</small></div><div><span>Other income</span><b>' + (x.X != null ? cr(x.X) : "–") + "</b><small>" + (x.X != null && x.T > 0 ? (x.X / x.T * 100).toFixed(1) + "% of total income" + (x.P > 0 ? " · " + (x.X / x.P * 100).toFixed(0) + "% of profit" : "") + (x.X / x.T >= 0.1 || (x.P > 0 && x.X / x.P >= 0.25) ? " · large share" : "") : "Not split out") + "</small></div>" : '<div><span>Revenue / total income</span><b>' + cr(x.R) + "</b></div>") + "<div><span>Net profit</span><b class=\"" + (x.P >= 0 ? "" : "r") + '">' + cr(x.P) + "</b></div>" +
      '<div><span>Profit margin</span><b>' + pc(x.pm) + "</b><small>" + EXPL.pm + '</small></div><div><span>Return on equity</span><b>' + pc(x.roe) + "</b><small>" + EXPL.roe + "</small></div>" +
      '<div><span>Debt to equity</span><b>' + (x.de == null ? "–" : x.de.toFixed(2) + "×") + "</b><small>" + EXPL.de + '</small></div><div><span>' + (x.useS ? "Sales" : "Income") + ' growth a year</span><b>' + pc(x.rc, 1) + "</b><small>" + EXPL.rc + " (" + esc(x.span) + ")</small></div></div>";
    if (x.oi) s += '<p class="note" style="margin:10px 0 0"><b>About other income:</b> ' + esc(x.oi) + "</p>";
    if (x.years.length > 1) s += chart(x.years, x.useS ? "Sales" : "Revenue");
    s += '<h3 style="margin-top:14px">Health checks · ' + x.pass + " of " + x.known + '</h3><ul style="list-style:none;padding:0;margin:0">' + x.ck.map(function (c) { return '<li style="padding:5px 0;display:flex;gap:8px"><span aria-hidden="true" class="' + (c[1] === true ? "g" : c[1] === false ? "r" : "") + '">' + (c[1] === true ? "●" : c[1] === false ? "○" : "–") + "</span><span>" + c[0] + '<span class="sr">: ' + (c[1] === true ? "yes" : c[1] === false ? "no" : "not enough data") + "</span></span></li>"; }).join("") + "</ul>";
    if (x.stub) s += '<p class="note">Latest part-year (' + esc(x.stub.l) + "): revenue " + cr(x.stub.R) + ", profit " + cr(x.stub.P) + ". Ratios above use full years only so they compare fairly.</p>";
    if (x.pe && x.pe.length) s += '<h3 style="margin-top:12px">Listed peers</h3><div class="scroll"><table><thead><tr><th>Company</th><th class="n">P/E</th><th class="n">RoNW</th></tr></thead><tbody>' + x.pe.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="n">' + esc(r[1]) + '</td><td class="n">' + esc(r[2]) + "%</td></tr>"; }).join("") + "</tbody></table></div>";
    return s + "</div>";
  }
  function chart(ys, lab) {
    var W = 320, H = 150, pad = 26, vals = []; ys.forEach(function (y) { vals.push(y.R || 0, y.P || 0); });
    var mx = Math.max.apply(null, vals.concat([1])), mn = Math.min.apply(null, vals.concat([0])), rng = mx - mn || 1;
    var bw = (W - pad) / ys.length, y0 = H - 20 - ((0 - mn) / rng) * (H - 40);
    var bars = ys.map(function (y, i) {
      var x = pad / 2 + i * bw, hR = ((y.R || 0) / rng) * (H - 40), hP = ((y.P || 0) / rng) * (H - 40);
      return '<rect x="' + (x + bw * .14).toFixed(1) + '" y="' + (y0 - hR).toFixed(1) + '" width="' + (bw * .34).toFixed(1) + '" height="' + Math.abs(hR).toFixed(1) + '" rx="3" fill="#3FA586"><title>' + y.l + " revenue " + cr(y.R) + "</title></rect>" +
        '<rect x="' + (x + bw * .52).toFixed(1) + '" y="' + (hP >= 0 ? y0 - hP : y0).toFixed(1) + '" width="' + (bw * .34).toFixed(1) + '" height="' + Math.abs(hP).toFixed(1) + '" rx="3" fill="' + (hP >= 0 ? "#d9a441" : "#b8442f") + '"><title>' + y.l + " profit " + cr(y.P) + "</title></rect>" +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + y.l + "</text>";
    }).join("");
    return '<figure style="margin:12px 0 0"><svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Revenue and profit by year: ' + ys.map(function (y) { return y.l + " revenue " + cr(y.R) + ", profit " + cr(y.P); }).join("; ") + '"><line x1="0" x2="' + W + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="currentColor" stroke-opacity=".15"/>' + bars + '</svg><figcaption class="note"><span style="color:#3FA586">■</span> ' + (lab || "Revenue") + '  <span style="color:#d9a441">■</span> Net profit</figcaption></figure>';
  }
  function share(u) {
    var url = SITE + "/ipo/" + u.slug + "/", text = u.name + " IPO: dates, price, lot and financial health on IPO Atlas";
    if (navigator.share) navigator.share({ title: u.name + " IPO", text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Link copied"); });
  }
  function addMy(u, p, who, lots) {
    lots = Math.floor(+lots); if (!(lots >= 1)) { toast("Enter at least 1 lot"); return; }
    var my = store.get();
    my.push({ id: Date.now(), slug: u.slug, name: u.name, who: String(who || "").trim().slice(0, 30) || "Me", lots: lots, lot: u.lot || null, price: p || null, amt: u.lot && p ? lots * u.lot * p : null, res: "" });
    store.set(my); toast("Saved to My IPOs");
  }

  /* ----- Tools ----- */
  function vTools() {
    setTitle("Tools"); setTab("tools");
    var t = [["amount", "🧮", "How much to invest", "Lots, shares and amount for retail, small HNI and big HNI"], ["odds", "🎯", "Allotment chances", "Estimate from subscription, with the method shown"], ["gain", "📈", "Listing profit", "Profit and return at any selling price"], ["allot", "🔔", "Check allotment", "Registrar links for recent issues"]];
    main.innerHTML = '<div class="tools">' + t.map(function (x) { return '<a class="card" href="' + (x[0] === "allot" ? "#/allotment" : "#/tool/" + x[0]) + '"><div class="em" aria-hidden="true">' + x[1] + '</div><div class="nm" style="margin-top:6px">' + x[2] + '</div><div class="sub">' + x[3] + "</div></a>"; }).join("") + "</div>" +
      '<p class="note" style="margin-top:14px">All calculations run on your phone. Results are estimates to help you plan, not advice.</p>';
  }
  function ipoPicker(id, onlyLot) {
    var list = ALL.filter(function (x) { return x.kind === "issue" && (!onlyLot || x.lot); }).sort(function (a, b) { var o = { open: 0, upcoming: 1, closed: 2, listed: 3 }; return o[a.st] - o[b.st]; });
    return '<label class="f" for="' + id + '">Pick an IPO (or enter your own below)</label><select class="f" id="' + id + '"><option value="">— Enter my own numbers —</option>' + list.map(function (x) { return '<option value="' + x.slug + '">' + esc(x.name) + " · " + PILL[x.st][1] + "</option>"; }).join("") + "</select>";
  }
  function vTool(k) {
    setTab("tools");
    if (k === "amount") {
      setTitle("How much to invest", true);
      main.innerHTML = '<div class="card">' + ipoPicker("pk", true) + '<label class="f" for="lot">Lot size (shares)</label><input class="f" id="lot" type="number" inputmode="numeric" min="1"><label class="f" for="pr">Upper price (₹)</label><input class="f" id="pr" type="number" inputmode="decimal" min="0.01" step="0.01"><div id="out"></div></div>';
      var go = function () { var lot = +$("#lot").value, p = +$("#pr").value, pl = plan(lot, p); if (!pl) { $("#out").innerHTML = ""; return; }
        $("#out").innerHTML = '<div class="result"><span class="note">One lot costs</span><b>' + inr(pl.lv, 2) + '</b></div><table style="margin-top:10px"><thead><tr><th>Category</th><th class="n">Lots</th><th class="n">Amount</th></tr></thead><tbody>' +
          (pl.rOk ? '<tr><td>Retail</td><td class="n">1 – ' + pl.rMax + '</td><td class="n">' + inr(pl.lv) + " – " + inr(pl.rMax * pl.lv) + "</td></tr>" : '<tr><td>Retail</td><td colspan="2">Not possible: one lot is above ₹2 lakh</td></tr>') +
          (pl.sOk ? '<tr><td>Small HNI</td><td class="n">' + pl.sMin + " – " + pl.sMax + '</td><td class="n">' + inr(pl.sMin * pl.lv) + " – " + inr(pl.sMax * pl.lv) + '</td></tr>' : '<tr><td>Small HNI</td><td colspan="2">Not possible: one lot is above ₹10 lakh</td></tr>') + '<tr><td>Big HNI</td><td class="n">' + pl.bMin + '+</td><td class="n">' + inr(pl.bMin * pl.lv) + "+</td></tr></tbody></table>" +
          '<div class="formula">Lot value = lot × price. Retail maximum = whole lots that fit in ₹2,00,000 (' + num(RETAIL_CAP) + " ÷ " + num(pl.lv, 2) + " → " + pl.rMax + "). Small HNI starts one lot above that and runs to ₹10,00,000.</div>"; };
      $("#pk").onchange = function () { var u = BY[this.value]; if (u) { $("#lot").value = u.lot || ""; $("#pr").value = priceOf(u) || ""; } go(); };
      $("#lot").oninput = $("#pr").oninput = go; return;
    }
    if (k === "odds") {
      setTitle("Allotment chances", true);
      main.innerHTML = '<div class="card"><div class="seg" role="group" aria-label="Method"><button type="button" aria-pressed="true" data-m="sub">From subscription</button><button type="button" aria-pressed="false" data-m="exact">From official counts</button></div><div id="mf"></div><div id="out"></div></div>' +
        '<div class="card"><h3>How retail allotment works</h3><p class="note" style="margin:0">When retail is oversubscribed, SEBI rules say as many applicants as possible get one minimum lot, picked by computerised lottery. So two applications (from two family members\' PANs and demat accounts) give two chances; one bigger application does not. Duplicate PANs are rejected.</p></div>';
      var mode = "sub", form = function () {
        $("#mf").innerHTML = mode === "sub" ? '<label class="f" for="rs">Retail subscription (times)</label><input class="f" id="rs" type="number" inputmode="decimal" min="0" step="0.01" placeholder="e.g. 45.2"><label class="f" for="fam">Applications from your family (different PANs)</label><input class="f" id="fam" type="number" inputmode="numeric" min="1" value="1">'
          : '<label class="f" for="sh">Shares reserved for retail</label><input class="f" id="sh" type="number" inputmode="numeric" min="1"><label class="f" for="ml">Minimum lot (shares)</label><input class="f" id="ml" type="number" inputmode="numeric" min="1"><label class="f" for="ap">Valid retail applications</label><input class="f" id="ap" type="number" inputmode="numeric" min="1"><label class="f" for="fam">Applications from your family (different PANs)</label><input class="f" id="fam" type="number" inputmode="numeric" min="1" value="1">';
        $$("#mf input").forEach(function (i) { i.oninput = calc; }); calc();
      }, calc = function () {
        var fam = Math.max(1, Math.floor(+($("#fam") || {}).value || 1)), p, how;
        if (mode === "sub") { var r = +$("#rs").value; if (!(r > 0)) { $("#out").innerHTML = ""; return; } p = r <= 1 ? 1 : 1 / r; how = "Chance per application ≈ 1 ÷ " + r + " = " + (p * 100).toFixed(2) + "% (assumes everyone bid one lot, so real odds are usually a little better)."; }
        else { var sh = +$("#sh").value, ml = +$("#ml").value, ap = +$("#ap").value; if (!(sh > 0 && ml > 0 && ap > 0)) { $("#out").innerHTML = ""; return; } var w = Math.floor(sh / ml); p = Math.min(1, w / ap); how = "Winners = " + num(sh) + " ÷ " + num(ml) + " = " + num(w) + " lots. Chance = " + num(w) + " ÷ " + num(ap) + " = " + (p * 100).toFixed(2) + "%."; }
        var any = 1 - Math.pow(1 - p, fam);
        $("#out").innerHTML = '<div class="result"><span class="note">Chance one application gets shares</span><b>' + (p * 100 >= 99.95 ? "100%" : (p * 100).toFixed(p < .1 ? 2 : 1) + "%") + "</b>" + (fam > 1 ? '<span class="note">Chance at least one of your ' + fam + " applications gets shares: <b>" + (any * 100).toFixed(1) + "%</b></span>" : "") + '</div><div class="formula">' + how + (fam > 1 ? " With " + fam + " applications: 1 − (1 − p)<sup>" + fam + "</sup>." : "") + "</div>";
      };
      $$(".seg button").forEach(function (b) { b.onclick = function () { mode = b.dataset.m; $$(".seg button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); form(); }; });
      form(); return;
    }
    if (k === "gain") {
      setTitle("Listing profit", true);
      main.innerHTML = '<div class="card">' + ipoPicker("pk", true) + '<label class="f" for="ip">Issue price (₹)</label><input class="f" id="ip" type="number" inputmode="decimal" min="0.01" step="0.01"><label class="f" for="sh">Shares allotted</label><input class="f" id="sh" type="number" inputmode="numeric" min="1"><label class="f" for="sp">Selling price (₹)</label><input class="f" id="sp" type="number" inputmode="decimal" min="0" step="0.05"><label class="f" for="ch">Charges (brokerage, taxes on the trade) ₹ — optional</label><input class="f" id="ch" type="number" inputmode="decimal" min="0" step="1" value="0"><div id="out"></div></div>';
      var go2 = function () { var ip = +$("#ip").value, sh = Math.floor(+$("#sh").value), sp = +$("#sp").value, ch = +$("#ch").value || 0; if (!(ip > 0 && sh > 0 && sp >= 0 && $("#sp").value !== "")) { $("#out").innerHTML = ""; return; }
        var cost = ip * sh, val = sp * sh, pr = val - cost - ch, rt = pr / cost * 100, be = (cost + ch) / sh;
        $("#out").innerHTML = '<div class="result"><span class="note">' + (pr >= 0 ? "Profit" : "Loss") + '</span><b class="' + (pr >= 0 ? "g" : "r") + '">' + inr(Math.abs(pr), 2) + " · " + pc(rt, 1) + '</b><span class="note">Invested ' + inr(cost, 2) + " · sale value " + inr(val, 2) + " · break-even price " + inr(be, 2) + '</span></div><div class="formula">Profit = (selling price − issue price) × shares − charges = (' + num(sp, 2) + " − " + num(ip, 2) + ") × " + num(sh) + " − " + num(ch, 2) + ". Income tax on the gain is extra and depends on how long you hold.</div>"; };
      $("#pk").onchange = function () { var u = BY[this.value]; if (u) { $("#ip").value = priceOf(u) || ""; $("#sh").value = u.lot || ""; $("#sp").value = u.lst && u.lst.lg != null ? (u.lst.issue * (1 + u.lst.lg / 100)).toFixed(2) : ""; } go2(); };
      $$("#main input").forEach(function (i) { i.oninput = go2; }); return;
    }
    location.hash = "#/tools";
  }

  /* ----- My IPOs ----- */
  function vMy() {
    setTitle("My IPOs"); setTab("my");
    var my = store.get();
    if (!my.length) { main.innerHTML = '<div class="card empty"><div style="font-size:2rem" aria-hidden="true">★</div><p><b>Track every application in one place</b></p><p class="note">Add an IPO you (or family) applied for. See money blocked, allotment day, refund day and listing — with one tap to the registrar.</p><a class="btn" href="#/ipos">Browse IPOs</a></div><p class="note">Saved only on this phone. Nothing is sent to us.</p>'; return; }
    var blocked = blockedSum(my), s = "";
    var rows = my.map(function (m, i) {
      var u = BY[m.slug] || { T: {}, st: "listed" }, T = u.T || {}, lst = u.kind === "listed" ? u : u.lst;
      var next = u.st === "open" || u.st === "upcoming" ? "Closes " + fdw(T.C) : T.A && today() <= T.A ? "Allotment " + fdw(T.A) : T.L && today() < T.L ? "Lists " + fdw(T.L) : lst && lst.cmp == null ? "Listed " + rel(pd(lst.date)) + " · price awaited" : "";
      if (!m.res && u.T && released(m)) next = "Result not marked. Check allotment, then tap Allotted or Not allotted.";
      var hd = holding(m, lst);
      return '<div class="card"><div class="row"><div><div class="nm"><a href="#/ipo/' + m.slug + '" style="color:inherit">' + esc(m.name) + '</a></div><div class="sub">' + esc(m.who) + " · " + m.lots + " lot" + (m.lots > 1 ? "s" : "") + (m.amt ? " · " + inr(m.amt) : "") + "</div></div>" + (u.st ? pill(u.st) : "") + "</div>" +
        (next ? '<div style="margin-top:8px" class="when">' + next + "</div>" : "") +
        '<div class="seg" style="margin-top:10px" role="group" aria-label="Allotment result for ' + esc(m.name) + ", " + esc(m.who) + '"><button type="button" data-i="' + i + '" data-r="" aria-pressed="' + (!m.res) + '">Waiting</button><button type="button" data-i="' + i + '" data-r="yes" aria-pressed="' + (m.res === "yes") + '">Allotted</button><button type="button" data-i="' + i + '" data-r="no" aria-pressed="' + (m.res === "no") + '">Not allotted</button></div>' +
        (m.res === "yes" && m.lots > 1 ? '<label class="f" for="got' + i + '">Lots allotted (of ' + m.lots + ')</label><input class="f" id="got' + i + '" data-got="' + i + '" type="number" inputmode="numeric" min="1" max="' + m.lots + '" value="' + gotLots(m) + '">' : "") +
        (hd ? '<p style="margin:10px 0 0">' + num(hd.sh) + " shares now worth " + inr(hd.now) + ' · <b class="' + (hd.pnl >= 0 ? "g" : "r") + '">' + (hd.pnl >= 0 ? "+" : "−") + inr(Math.abs(hd.pnl)) + '</b></p><p class="note" style="margin:2px 0 0">Last price ' + inr(lst.cmp, 2) + " as of " + asOf() + " (not live), against cost of " + inr(hd.cost) + (hd.note ? "; " + esc(hd.note) : "") + ". Before charges and tax.</p>" : m.res === "no" ? '<p class="note" style="margin:10px 0 0">Blocked money should be released ' + (T.R ? "by " + fdw(T.R) : "within a working day of allotment") + ".</p>" : "") +
        '<div class="cta">' + (regOf(m.name).url ? '<a class="btn sm gh" href="' + regOf(m.name).url + '" target="_blank" rel="noopener">Registrar ↗</a>' : "") + '<button class="btn sm gh" type="button" data-del="' + i + '">Remove</button></div></div>';
    }).join("");
    s += '<div class="result" style="margin-top:0"><span class="note">Money blocked or pending</span><b>' + inr(blocked) + '</b><span class="note">' + my.length + " application" + (my.length > 1 ? "s" : "") + "</span></div><h2>Applications</h2>" + rows + '<p class="note">Saved only on this phone. Nothing is sent to us.</p>';
    main.innerHTML = s;
    $$("[data-r]").forEach(function (b) { b.onclick = function () { var a = store.get(); a[+b.dataset.i].res = b.dataset.r; store.set(a); vMy(); }; });
    $$("[data-got]").forEach(function (b) { b.onchange = function () { var a = store.get(), m = a[+b.dataset.got]; m.got = Math.max(1, Math.min(m.lots, Math.floor(+b.value) || 1)); store.set(a); vMy(); }; });
    $$("[data-del]").forEach(function (b) { b.onclick = function () { if (!confirm("Remove this application from My IPOs?")) return; var a = store.get(); a.splice(+b.dataset.del, 1); store.set(a); vMy(); }; });
  }

  /* ---------- search ---------- */
  function initSearch() {
    var bar = $("#searchbar"), q = $("#q"), res = $("#qres");
    $("#searchbtn").onclick = function () { bar.hidden = !bar.hidden; if (!bar.hidden) q.focus(); else { q.value = ""; res.innerHTML = ""; } };
    q.oninput = function () {
      var t = q.value.trim().toLowerCase(); if (t.length < 2) { res.innerHTML = ""; return; }
      var hits = ALL.filter(function (x) { return (x.name + " " + (x.sector || "") + " " + (x.ind || "")).toLowerCase().indexOf(t) >= 0; }).slice(0, 8);
      res.innerHTML = hits.length ? hits.map(function (x) { return '<a href="#/ipo/' + x.slug + '"><span>' + esc(x.name) + "</span>" + pill(x.st) + "</a>"; }).join("") : '<p class="nomatch">No match</p>';
    };
    res.onclick = function (e) { if (e.target.closest("a[href]")) { bar.hidden = true; q.value = ""; res.innerHTML = ""; } };
  }

  /* ---------- install ---------- */
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; if (route.cur === "today") route(); });
  function standalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone; }
  function installHint() {
    if (standalone()) return "";
    var dismissed; try { dismissed = localStorage.getItem("ia_inst_x"); } catch (e) {}
    if (dismissed) return "";
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferred) return '<div class="install"><span aria-hidden="true">📲</span><span style="flex:1">Add IPO Atlas to your home screen</span><button class="btn sm" type="button" id="inst">Install</button><button class="icon" type="button" id="instx" aria-label="Dismiss" style="color:inherit;background:none;width:36px;height:36px">×</button></div>';
    if (ios) return '<div class="install"><span aria-hidden="true">📲</span><span style="flex:1">To install: tap Share, then <b>Add to Home Screen</b></span><button class="icon" type="button" id="instx" aria-label="Dismiss" style="color:inherit;background:none;width:36px;height:36px">×</button></div>';
    return "";
  }
  document.addEventListener("click", function (e) {
    if (e.target.id === "inst" && deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; route(); }); }
    if (e.target.id === "instx") { try { localStorage.setItem("ia_inst_x", "1"); } catch (x) {} route(); }
  });

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, "") || "today", parts = h.split("?"), path = parts[0].split("/"), q = {};
    (parts[1] || "").split("&").forEach(function (kv) { if (kv) { var p = kv.split("="); try { q[p[0]] = decodeURIComponent(p[1] || ""); } catch (e) {} } });
    route.cur = path[0];
    if (!D) return;
    if (path[0] === "ipos") vList(q); else if (path[0] === "ipo") vIPO(path[1]); else if (path[0] === "tools") vTools(); else if (path[0] === "tool") vTool(path[1]);
    else if (path[0] === "my") vMy(); else if (path[0] === "allotment") vAllotment(); else vToday();
    if (route.nav) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    route.nav = true;
  }
  $("#back").onclick = function () { if (history.length > 1) history.back(); else location.hash = "#/today"; };
  window.addEventListener("hashchange", route);
  initSearch();

  /* ---------- data ---------- */
  function j(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  Promise.all([j("/data.json"), j("/financials.json").catch(function () { return {}; }), j("/lead-managers.json").catch(function () { return {}; }), j("/updates.json").catch(function () { return {}; }), j("/symbols.json").catch(function () { return {}; })])
    .then(function (r) { D = r[0]; F = r[1] || {}; LM = r[2] || {}; UP = sortUp(r[3]); SY = r[4] || {}; build(); route(); })
    .catch(function () { main.innerHTML = '<div class="card empty"><p><b>Can\'t load IPO data</b></p><p class="note">Check your connection and try again.</p><button class="btn" type="button" onclick="location.reload()">Retry</button></div>'; });
  // refresh every 5 minutes while open
  function sortUp(o) { return ((o && o.items) || []).slice().sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); }); }
  // Never redraw while someone is typing or on a calculator: that would wipe their numbers.
  function busy() { var a = document.activeElement, f = $("#myform"); return route.cur === "tool" || (f && !f.hidden) || (a && main.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); }
  function key() { return iso(today()) + "|" + (hourIST() >= 17 ? 2 : hourIST() >= 10 ? 1 : 0); }
  var last = Date.now(), seen = key(), pending = false;
  function redraw() { build(); if (busy()) { pending = true; return; } pending = false; route.nav = false; route(); }
  function refresh() {
    if (!D) return; last = Date.now();
    Promise.all([j("/data.json"), j("/updates.json").catch(function () { return null; })]).then(function (r) {
      var changed = r[0].updated_at !== D.updated_at, up = r[1] ? sortUp(r[1]) : UP, k = key();
      if (!changed && k === seen && !pending && JSON.stringify(up) === JSON.stringify(UP)) return;
      seen = k; UP = up;
      return (changed ? Promise.all([j("/financials.json").catch(function () { return F; }), j("/symbols.json").catch(function () { return SY; })]) : Promise.resolve([F, SY])).then(function (x) { D = r[0]; F = x[0]; SY = x[1]; redraw(); });
    }).catch(function () {});
  }
  setInterval(function () { if (document.visibilityState === "visible") refresh(); }, 300000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && Date.now() - last > 60000) refresh(); });
  function net() { $("#offline").hidden = navigator.onLine !== false; }
  window.addEventListener("online", function () { net(); refresh(); }); window.addEventListener("offline", net); net();
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", function () { toast("A new version is ready", "Refresh", function () { location.reload(); }); });
  if ("serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("/app/sw.js", { scope: "/app/" }).catch(function () {}); });
})();
