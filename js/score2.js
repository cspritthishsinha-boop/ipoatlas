/* IPO Atlas score: 14 power points in 4 groups of 25 (owner's decision, 31 Dec 2026).
   The single source of the score for the IPO pages (js/analysis.js), the members' page (premium.html) and compare.
   Each power point turns one figure into 0-10 points on a straight line between a zero-point and a ten-point,
   kept between 0 and 10. A figure we do not have scores a neutral 5 and says so. A group = average x 2.5 (out of 25).
   Inputs: u = the IPO's row in the full data (pe, peer_pe, pb, roe, de, fresh_pct, sub, qib), F = financials.json entry,
   I = issues.json entry (ROCE, cash flow, top-10 customers, anchors, promoter holding). Call IAS.load() once first. */
(function () {
  var lin = function (v, z, t) { return v == null || !isFinite(v) ? null : Math.max(0, Math.min(10, (v - z) / (t - z) * 10)); };
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var BANDS = [[80, "Strong", "g"], [65, "Sound", "g"], [50, "Mixed", "a"], [35, "Weak", "r"], [0, "Fragile", "r"]];
  var GROUPS = [
    ["biz", "Business strength", "Strong, growing businesses earn well on their capital and turn profit into cash."],
    ["safe", "Safety", "Low debt, healthy margins and many customers make a business harder to knock over."],
    ["price", "Price", "Even a strong company can be a weak buy if the price is too high."],
    ["back", "Demand and backing", "Institutions, good anchors, owners who stay in and money that funds growth back the issue."]];
  /* [key, group, name, one-line meaning, unit, zero-point, ten-point] */
  /* each calculation row ends by naming its ratio, e.g. "Profit ÷ net worth = return on equity (ROE)" */
  var RN = { roe: "return on equity (ROE)", roce: "return on capital (ROCE)", growth: "yearly sales growth (CAGR)", cash: "cash from profit", debt: "debt to equity", margin: "profit margin", prem: "P/E premium (+) or discount (−) to peers", peg: "PEG ratio", pb: "P/B ratio (price to book)", anchor: "share of the anchor book from long-term funds", fresh: "new-money share of the issue" };
  function nm(k, w) { if (!w || !RN[k] || !/÷|→/.test(w[0])) return w; return [w[0] + " = " + RN[k], w[1]]; }
  var PP = [
    ["roe", "biz", "Return on equity", "Profit for every ₹100 the owners have put in", "%", 5, 25],
    ["roce", "biz", "Return on capital", "Profit for every ₹100 of all money used, owners' and borrowed", "%", 8, 25],
    ["growth", "biz", "Sales growth", "How fast sales grew each year, over the full years shown", "%", 0, 25],
    ["cash", "biz", "Cash from profit", "Cash the business actually brought in, for every ₹100 of profit", "%", 0, 80],
    ["debt", "safe", "Debt", "Borrowing for every ₹1 the owners have put in", "×", 2, 0.3],
    ["margin", "safe", "Profit margin", "Profit kept from every ₹100 of sales", "%", 2, 15],
    ["cust", "safe", "Customer spread", "Share of sales from the ten biggest customers", "%", 80, 30],
    ["prem", "price", "P/E against peers", "How much dearer (or cheaper) than listed peers on price ÷ profit", "%", 50, -20],
    ["peg", "price", "P/E against growth", "Price ÷ profit, divided by profit growth (PEG)", "×", 3, 0.8],
    ["pb", "price", "Price to book", "Company value ÷ net worth", "×", 8, 2],
    ["qib", "back", "Institutions' demand", "How many times institutions (QIBs) bid for their shares", "×", 0.5, 20],
    ["anchor", "back", "Anchor quality", "Share of the anchor book taken by mutual funds and insurers", "%", 0, 70],
    ["stake", "back", "Family stake", "Promoters' holding after the IPO", "%", 50, 75],
    ["fresh", "back", "New money", "Share of the IPO that is new money for the company", "%", 0, 70]];

  function periods(F) { return String(F && F.p || "").split(",").map(function (s) { var m = /(\d+)-([A-Z][a-z]{2})-(\d+)/.exec(s) || []; return { raw: s, mon: m[2], yr: +m[3] }; }); }
  function inputs(u, F, I) {
    F = F || {}; I = I || {};
    var P = periods(F), full = []; P.forEach(function (p, i) { if (p.mon === "Mar") full.push(i); });
    var S = F.O && full.every(function (i) { return F.O[i] != null; }) ? F.O : F.R, sl = S ? "sales" : null;
    var L = full[0], O0 = full[full.length - 1], yrs = full.length > 1 ? P[L].yr - P[O0].yr : 0;
    var v = {}, w = {};
    v.roe = u.roe; w.roe = u.roe != null ? ["Profit ÷ net worth (offer document basis)", u.roe + "%"] : null;
    var k = I.kpi; if (k) { var j = -1; k.p.forEach(function (p, i) { if (/^FY/.test(p)) j = i; }); if (j >= 0) { v.roce = k.roce[j]; w.roce = ["ROCE " + k.p[j] + ", as stated in the offer document", k.roce[j] + "%"]; } }
    if (S && yrs > 0 && S[L] > 0 && S[O0] > 0) { v.growth = (Math.pow(S[L] / S[O0], 1 / yrs) - 1) * 100; w.growth = [P[O0].raw.replace(/^\d+-Mar-/, "FY") + " sales ₹" + S[O0] + " cr → " + P[L].raw.replace(/^\d+-Mar-/, "FY") + " ₹" + S[L] + " cr, over " + yrs + " year" + (yrs > 1 ? "s" : ""), r1(v.growth) + "% a year"]; }
    var pat = L != null && F.P ? F.P[L] : null;
    if (I.ocf && I.ocf.v != null && pat) { v.cash = pat > 0 ? I.ocf.v / pat * 100 : (I.ocf.v > 0 ? 80 : 0); w.cash = ["Operating cash flow " + I.ocf.p + " ₹" + I.ocf.v + " cr ÷ profit ₹" + pat + " cr", r1(v.cash) + "%"]; }
    v.debt = u.de; w.debt = u.de != null ? ["Borrowing ÷ net worth", u.de + "×"] : null;
    if (S && pat != null && S[L]) { v.margin = pat / S[L] * 100; w.margin = ["Profit ₹" + pat + " cr ÷ " + sl + " ₹" + S[L] + " cr (" + P[L].raw.replace(/^\d+-Mar-/, "FY") + ")", r1(v.margin) + "%"]; }
    if (I.top10 && I.top10.v != null) { v.cust = I.top10.v; w.cust = ["Top 10 customers' share of sales, " + I.top10.p, I.top10.v + "%"]; }
    if (u.pe != null && u.peer_pe != null) { v.prem = (u.pe / u.peer_pe - 1) * 100; w.prem = ["P/E " + u.pe + "× ÷ peer median " + u.peer_pe + "× − 1", (v.prem >= 0 ? "+" : "") + r1(v.prem) + "%"]; }
    /* profit growth for PEG: the slower of the average over the full years and the latest year, so one good year cannot hide a fall */
    var Pf = F.P, pg = null, pgl = "";
    if (Pf && yrs > 0 && Pf[L] > 0 && Pf[O0] > 0) { var ca = (Math.pow(Pf[L] / Pf[O0], 1 / yrs) - 1) * 100, j1 = full[1], ly = j1 != null && Pf[j1] > 0 ? (Pf[L] / Pf[j1] - 1) * 100 : null; pg = ly != null ? Math.min(ca, ly) : ca; pgl = ly != null && ly < ca ? "latest year profit growth" : "profit growth a year"; }
    else if (Pf && Pf[L] != null && Pf[L] <= 0) pg = -1;
    if (u.pe != null && pg != null) { v.peg = pg > 0 ? u.pe / pg : Infinity; w.peg = pg > 0 ? ["P/E " + u.pe + "× ÷ " + pgl + " " + r1(pg) + "%", (Math.round(v.peg * 100) / 100) + "×"] : ["Profit fell in the latest year" + (pg === -1 ? " (or was a loss)" : " (" + r1(pg) + "%)") + ", so any P/E is dear for the growth", "no growth"]; }
    v.pb = u.pb; w.pb = u.pb != null ? ["Company value ÷ net worth after the IPO", u.pb + "×"] : null;
    if (u.sub != null && u.qib != null) { v.qib = u.qib; w.qib = ["QIB times subscribed (exchanges' count)", u.qib + "×"]; }
    var A = I.anchor; if (A && A.cat && A.cr) { var mf = A.cat.filter(function (c) { return /mutual|insur/i.test(c[0]); }).reduce(function (a, c) { return a + c[1]; }, 0); v.anchor = mf / A.cr * 100; w.anchor = ["Mutual funds and insurers ₹" + r1(mf) + " cr ÷ anchor book ₹" + A.cr + " cr", r1(v.anchor) + "%"]; }
    if (I.prom && I.prom.post != null) { v.stake = I.prom.post; w.stake = ["Promoter holding before " + I.prom.pre + "% → after", I.prom.post + "%"]; }
    v.fresh = u.fresh_pct; w.fresh = u.fresh_pct != null ? ["Fresh issue ÷ issue size", u.fresh_pct + "%"] : null;
    return { v: v, w: w, why: { qib: u.sub == null ? "Bidding has not started" : null, anchor: I && I.anchor === null ? "No anchor book in this issue" : null } };
  }
  function score(u, F, I) {
    var X = inputs(u, F, I), pts = {}, G = {};
    PP.forEach(function (p) {
      var val = X.v[p[0]], s = p[0] === "peg" && val === Infinity ? 0 : lin(val, p[5], p[6]);
      pts[p[0]] = { key: p[0], g: p[1], name: p[2], one: p[3], unit: p[4], zero: p[5], ten: p[6], value: val, pts: s == null ? 5 : s, missing: s == null, work: nm(p[0], X.w[p[0]]), note: X.why[p[0]] || null };
    });
    var total = 0;
    GROUPS.forEach(function (g) { var a = PP.filter(function (p) { return p[1] === g[0]; }).map(function (p) { return pts[p[0]].pts; }); G[g[0]] = { key: g[0], name: g[1], why: g[2], n: a.length, s: a.reduce(function (x, y) { return x + y; }, 0) / a.length * 2.5 }; total += G[g[0]].s; });
    var t = Math.round(total), b = BANDS.filter(function (x) { return t >= x[0]; })[0];
    return { total: t, raw: total, band: b[1], cls: b[2], groups: G, pts: pts, order: PP.map(function (p) { return p[0]; }) };
  }
  var cache = { fin: null, iss: null }, P = null;
  function load() { return P || (P = Promise.all([fetch("/financials.json").then(function (r) { return r.json(); }), fetch("/issues.json").then(function (r) { return r.json(); })]).then(function (a) { cache.fin = a[0]; cache.iss = a[1]; return cache; }).catch(function () { P = null; return cache; })); }
  function of(u) { return score(u, (cache.fin || {})[u.name], (cache.iss || {})[u.name]); }
  window.IAS = { PP: PP, GROUPS: GROUPS, BANDS: BANDS, lin: lin, inputs: inputs, score: score, load: load, of: of, cache: cache };
})();
