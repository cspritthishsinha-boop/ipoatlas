/* IPO Atlas company analysis: renders one company's full analysis for members.
   The scoring mirrors premium.html exactly (same tests, weights, regime, valuation, outlook). If you change one, change both. */
(function () {
  var box = document.getElementById("ana");
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var med = function (a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var sg1 = function (v) { return (v > 0 ? "+" : "") + v; };
  var pct = function (v, d) { return v == null ? "n/a" : (v > 0 ? "+" : "") + (v * 100).toFixed(d == null ? 0 : d) + "%"; };
  var num = function (v, d) { return v == null ? "n/a" : (+v).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 1 : d }); };
  var TN = ["Sector momentum", "Valuation (P/E and P/B)", "Return on equity", "Profit growth", "Low debt", "Money to company", "Demand", "Earnings quality", "Concentration & governance"];
  var TIP = ["Do recent IPOs from this sector trade above their issue price?", "Is the price fair compared with listed peers?", "How much profit the company makes on shareholders' money.", "Is profit growing?", "How much the company has borrowed compared with its own funds.", "Share of the IPO money that goes to the company rather than to selling shareholders.", "How strongly institutions and the public have bid.", "Quality of reported profits (cash backing, one-offs), judged from the offer document.", "Dependence on few customers or related parties, and governance."];
  var PRE = { "Risk-on": [2, 1, 1, 1.5, .5, .5, 2, 1, .5], "Selective": [1, 1.5, 1, 1, 1, 1, 1, 1.25, 1], "Defensive": [.5, 2, 1, .5, 1.5, 1.5, .5, 2, 1.5] };
  var ERP = 6, GG = 10, LOOK = 183;
  var LV = [["Stretched on price", "r"], ["Demand-led, thin fundamentals", "a"], ["Mixed: fundamentals vs price", "a"], ["Strong on fundamentals and price", "g"]];
  var TW = { A: 1, B: .8, C: .4 };
  var TK = ["t_sector", "t_val", "t_roe", "t_growth", "t_debt", "t_fresh", "t_demand", "t_eq", "t_conc"];
  var FIN = null;

  function compute(D, u) {
    var asOf = new Date(D.as_of + "T00:00:00"), cut = new Date(asOf - LOOK * 864e5), g = {};
    D.listed.filter(function (r) { return new Date(r.date + "T00:00:00") >= cut; }).forEach(function (r) { (g[r.sector] = g[r.sector] || []).push(r); });
    var SS = Object.keys(g).map(function (s) { var v = g[s]; return { s: s, n: v.length, m: r1(med(v.map(function (x) { return x.ret; }))) }; }).sort(function (a, b) { return b.m - a.m; });
    /* market regime */
    var c6 = new Date(asOf - 183 * 864e5), six = D.listed.filter(function (r) { return new Date(r.date + "T00:00:00") >= c6; });
    var br = Math.round(100 * six.filter(function (r) { return r.ret > 0; }).length / (six.length || 1)), md = r1(med(six.map(function (r) { return r.ret; })));
    var c2 = new Date(asOf - 60 * 864e5), rec = D.listed.filter(function (r) { return new Date(r.date + "T00:00:00") >= c2; }), rm = r1(med(rec.map(function (r) { return r.ret; })));
    var S2 = SS.filter(function (x) { return x.n >= 3 && x.s !== "Other"; }), lead = S2.length ? S2[0].m - S2[S2.length - 1].m : 0;
    var mt = [br >= 60 ? 1 : br >= 45 ? .5 : 0, md >= 10 ? 1 : md >= 0 ? .5 : 0, lead >= 30 && S2[0] && S2[0].m >= 20 ? 1 : lead >= 15 ? .5 : 0, rm >= 10 ? 1 : rm >= 0 ? .5 : 0].concat((D.market.manual || []).map(function (m) { return m.v; }));
    var msum = mt.reduce(function (a, b) { return a + b; }, 0), regime = msum >= 6 ? "Risk-on" : msum >= 4 ? "Selective" : "Defensive", W = PRE[regime];
    /* ratios */
    var gsec = D.market.gsec || 7.2, ke = gsec + ERP, x = {};
    x.prem = u.pe != null && u.peer_pe != null ? u.pe / u.peer_pe - 1 : null;
    x.fair = u.upper && x.prem != null ? u.upper * u.peer_pe / u.pe : null; x.head = x.fair != null ? x.fair / u.upper - 1 : null;
    x.jpb = u.roe != null && ke - GG > .5 ? Math.max((u.roe - GG) / (ke - GG), .5) : null; x.pbx = u.pb != null && x.jpb != null ? u.pb / x.jpb : null;
    x.peg = u.pe != null && u.growth != null && u.growth > 0 ? u.pe / u.growth : null; x.ey = u.pe ? 100 / u.pe : null; x.gap = x.ey != null ? x.ey - gsec : null;
    x.ps = u.mcap && u.sales ? u.mcap / u.sales : null; x.pm = u.pat && u.sales ? 100 * u.pat / u.sales : null;
    var fl = [(x.peg != null && x.peg > 3) || (u.growth != null && u.growth < 0), x.prem != null && x.prem > .5, x.pbx != null && x.pbx > 3].filter(Boolean).length;
    x.verdict = fl >= 2 ? "Stretched" : fl === 1 ? "Full" : (x.head != null && x.head >= .2 && x.pbx != null && x.pbx <= 1) ? "Cheap" : (x.prem == null && x.pbx == null) ? "Not enough data" : "Fair";
    var a = []; if (x.prem != null) a.push(x.prem <= -.1 ? 1 : x.prem <= .2 ? .5 : 0); if (x.pbx != null) a.push(x.pbx <= 1 ? 1 : x.pbx <= 2 ? .5 : 0);
    x.t2 = a.length ? Math.round(2 * a.reduce(function (p, q) { return p + q; }, 0) / a.length) / 2 : .5;
    /* tests */
    var sec = SS.filter(function (s) { return s.s === u.sector; })[0], t = [];
    t.push(!sec || sec.n < 3 ? .5 : sec.m >= 10 ? 1 : sec.m >= 0 ? .5 : 0); /* fewer than 3 recent listings: too few to judge */ t.push(x.t2);
    t.push(u.roe == null ? .5 : u.roe >= 20 ? 1 : u.roe >= 15 ? .5 : 0);
    var gr = u.growth == null ? .5 : u.growth >= 20 ? 1 : u.growth >= 0 ? .5 : 0; if (gr === 1 && u.pat && u.sales && u.pat / u.sales < .03) gr = .5; t.push(gr);
    t.push(u.de == null ? .5 : u.de <= .5 ? 1 : u.de <= 1 ? .5 : 0);
    t.push(u.fresh_pct == null ? .5 : u.fresh_pct >= 50 ? 1 : u.fresh_pct >= 20 ? .5 : 0);
    t.push(u.sub == null ? .5 : (u.qib || 0) >= 1 && u.sub >= 3 ? 1 : u.sub >= 1 ? .5 : 0); /* neutral until bidding opens; scored from live bids after that (owner, 30 Dec 2026) */
    t.push(u.eq == null ? .5 : u.eq); t.push(u.conc == null ? .5 : u.conc);
    var tw = W.reduce(function (p, q) { return p + q; }, 0), score = Math.round(100 * t.reduce(function (p, v, i) { return p + v * W[i]; }, 0) / tw);
    /* analysts */
    var V = u.views || [], w = V.reduce(function (p, v) { return p + (TW[v.tier] || .4); }, 0), c = w ? V.reduce(function (p, v) { return p + (TW[v.tier] || .4) * v.stance; }, 0) / w : null;
    var k = { c: c, w: w, n: V.length, lab: c == null ? "No coverage yet" : c >= .5 ? "Positive" : c >= .15 ? "Mildly positive" : c > -.15 ? "Mixed" : c > -.5 ? "Cautious" : "Negative" };
    /* assessment */
    var l = score >= 65 ? 3 : score >= 55 ? 2 : score >= 45 ? 1 : 0, adj = [];
    if (x.verdict === "Stretched" && l > 0) { l--; adj.push("lowered one level for valuation"); } else if (x.verdict === "Cheap" && l < 3) { l++; adj.push("raised one level for valuation"); }
    if (k.w >= 1.5 && k.c <= -.4 && l > 0) { l--; adj.push("lowered one level for analyst views"); }
    else if (k.w >= 1.5 && k.c >= .5 && (x.verdict === "Cheap" || x.verdict === "Fair") && !(u.qib != null && u.qib < 1) && l < 3) { l++; adj.push("raised one level for analyst views"); }
    /* outlook */
    var p = 0, d = [];
    if (u.qib != null) { var q = u.qib >= 5 ? 2 : u.qib >= 1 ? 1 : -1; p += q; d.push("QIB demand " + u.qib + "× (" + sg1(q) + ")"); }
    if (u.sub != null) { var s2 = u.sub >= 10 ? 1 : u.sub < 1 ? -2 : 0; if (s2) { p += s2; d.push("Overall subscription " + u.sub + "× (" + sg1(s2) + ")"); } }
    var vv = x.verdict === "Cheap" ? 1 : x.verdict === "Stretched" ? -1 : 0; if (vv) { p += vv; d.push("Valuation " + x.verdict.toLowerCase() + " (" + sg1(vv) + ")"); }
    var mm = regime === "Risk-on" ? 1 : regime === "Defensive" ? -1 : 0; if (mm) { p += mm; d.push(regime + " market (" + sg1(mm) + ")"); }
    if (u.news_adj) { p += u.news_adj; d.push("News: " + (u.news_note || "") + " (" + sg1(u.news_adj) + ")"); }
    var ol = { p: p, lab: p >= 3 ? "Positive" : p >= 1 ? "Neutral" : "Weak", d: d };
    var reads = [
      sec ? sec.s + ": median " + sg1(sec.m) + "% from issue across " + sec.n + " recent IPO" + (sec.n === 1 ? "" : "s") + (sec.n < 3 ? ". Too few to judge, so this test is scored neutral" : sec.n < 5 ? " (small sample, read with care)" : "") : "Too few recent IPOs in this sector",
      "P/E " + num(u.pe) + " vs peers " + num(u.peer_pe) + " (" + pct(x.prem) + "); P/B " + num(u.pb, 2) + " vs justified " + num(x.jpb, 2),
      u.roe == null ? "Not disclosed" : "ROE " + u.roe + "%",
      u.growth == null ? "Not disclosed" : "Profit growth " + u.growth + "%" + (x.pm != null ? " · PAT margin " + x.pm.toFixed(1) + "%" : ""),
      u.de == null ? "Not disclosed" : "Debt to equity " + u.de,
      u.fresh_pct == null ? "Not disclosed" : u.fresh_pct + "% fresh issue" + (u.fresh_pct === 0 ? " (all offer for sale)" : ""),
      u.sub == null ? "Bidding not started: scored neutral until bids come in" : "Overall " + u.sub + "×" + (u.qib != null ? " · QIB " + u.qib + "×" : ""),
      "Assessed from the offer document", "Assessed from the offer document"];
    return { t: t, W: W, score: score, x: x, k: k, l: l, adj: adj, ol: ol, regime: regime, reads: reads, sec: sec, gsec: gsec };
  }


  /* ---------- worked explanations (js/explain.js). Each one recomputes the figure shown from the stored inputs and
     returns ok:false if it does not match, so a wrong number is never "explained". tools/explaincheck.js runs these for every IPO. ---------- */
  var RES = function (v) { return v === 1 ? "Pass" : v === .5 ? "Partial" : "Fail"; };
  function WK(key, D, u, R, F) {
    var X = window.IAX, x = R.x, co = u.name, w = [], here = "", g = D.market.gsec || 7.2, gd = D.market.gsec_date ? fmtD(new Date(D.market.gsec_date.slice(0, 10) + "T00:00:00")) : "";
    var P = F.P || [], N = F.N || [], B = F.B || [], O = F.O || [], I = F.I || F.R || [], ps = String(F.p || "").split(",");
    var fi = -1; for (var i = 0; i < P.length; i++) if (X.isFY(ps[i]) && P[i] != null && u.pat != null && Math.abs(P[i] - u.pat) < 0.051) { fi = i; break; }
    var pj = -1; if (fi >= 0) for (var j = fi + 1; j < ps.length; j++) if (X.isFY(ps[j])) { pj = j; break; }
    var FYL = fi >= 0 ? X.fy(ps[fi]) : "", cr = X.cr, n = X.n, b = X.b, bad = { ok: false };
    var fresh = u.size != null && u.fresh_pct != null ? Math.round(u.size * u.fresh_pct / 100) : null;
    var sal = null; if (fi >= 0) { if (O[fi] != null && u.sales != null && Math.abs(O[fi] - u.sales) <= 0.51) sal = O[fi]; else if (I[fi] != null && u.sales != null && Math.abs(I[fi] - u.sales) <= 0.51) sal = I[fi]; }
    var peers = (F.pe || []).map(function (p) { return { nm: p[0], v: parseFloat(p[1]) }; }).filter(function (p) { return isFinite(p.v); });
    switch (key) {
      case "mcap":
        if (!u.mcap || !u.upper) return bad;
        w.push("Total shares after the IPO × upper band " + X.rs(u.upper) + " = " + b("₹" + num(u.mcap, 0) + " cr"));
        if (u.size) here = "The IPO itself is " + cr(u.size) + ", about " + Math.round(100 * u.size / u.mcap) + "% of this value; the rest of the shares stay with existing holders.";
        break;
      case "pe":
        if (fi < 0 || !u.mcap || !X.same(u.mcap / P[fi], u.pe, 1)) return bad;
        w.push("Market cap ₹" + num(u.mcap, 0) + " cr ÷ " + FYL + " profit after tax " + cr(P[fi]) + " = " + b(n(u.mcap / P[fi], 1)));
        here = "At the upper band you pay about ₹" + Math.round(u.pe) + " for every ₹1 of " + FYL + " profit" + (u.peer_pe ? ", against about ₹" + Math.round(u.peer_pe) + " for its listed peers." : ".");
        break;
      case "peer_pe":
        if (!peers.length) { w.push("The offer document does not list comparable listed peers."); break; }
        w.push("Peer P/Es in the offer document: " + peers.map(function (p) { return X.esc(p.nm) + " " + n(p.v, 1); }).join(", ") + ".");
        var srt = peers.map(function (p) { return p.v; }).sort(function (a, c) { return a - c; }), m = X.med(srt);
        if (u.peer_pe == null) { w.push("They range from " + n(srt[0], 1) + " to " + n(srt[srt.length - 1], 1) + ", too far apart to give a fair middle value, so no premium is worked out."); here = "Without a fair peer P/E, judge the price on the other measures, especially P/B against justified P/B."; break; }
        if (!X.same(m, u.peer_pe, 1)) return bad;
        w.push("In order: " + srt.map(function (v) { return n(v, 1); }).join(", ") + ". " + (srt.length % 2 ? "The middle value is " : "The average of the two middle values is ") + b(n(m, 1)) + ".");
        here = "Half of the peers trade above " + n(m, 1) + "× earnings and half below.";
        break;
      case "prem":
        if (x.prem == null) { w.push("Not worked out, because there is no fair peer P/E for this IPO."); break; }
        w.push("(" + n(u.pe, 1) + " ÷ " + n(u.peer_pe, 1) + " − 1) × 100 = " + b(X.sgn(x.prem * 100, 0) + "%"));
        here = (x.prem >= 0 ? "The issue is priced " + Math.round(x.prem * 100) + "% above its peers on P/E." : "The issue is priced " + Math.round(-x.prem * 100) + "% below its peers on P/E.") + " In the valuation test this part scores " + (x.prem <= -.1 ? "1" : x.prem <= .2 ? "0.5" : "0") + (x.prem > .5 ? ", and a premium above 50% counts as a 'stretched' flag." : ".");
        break;
      case "fair":
        if (x.fair == null) { w.push("Not worked out, because there is no fair peer P/E for this IPO."); break; }
        w.push(X.rs(u.upper) + " × " + n(u.peer_pe, 1) + " ÷ " + n(u.pe, 1) + " = " + b(X.rs(X.rd(x.fair, 1), 1)));
        w.push("(" + X.rs(X.rd(x.fair, 1), 1) + " ÷ " + X.rs(u.upper) + " − 1) × 100 = " + X.sgn(x.head * 100, 0) + "%, so this price is " + Math.abs(Math.round(x.head * 100)) + "% " + (x.head < 0 ? "below" : "above") + " the upper band.");
        here = x.head < 0 ? "Valued like its peers, the share would cost about ₹" + Math.round(x.fair) + ", so the issue is priced above its peers, not below." : "Valued like its peers, the share would cost about ₹" + Math.round(x.fair) + ", so the issue is priced below its peers." + (x.head >= .2 ? " That is one condition for a 'Cheap' verdict." : "");
        break;
      case "pb":
        if (!N.length || N[0] == null || fresh == null || !u.mcap || !X.same(u.mcap / (N[0] + fresh), u.pb, X.dec(u.pb))) return bad;
        w.push("Net worth at " + X.pdate(ps[0]) + " " + cr(N[0]) + " + fresh issue " + cr(fresh) + " = " + cr(X.rd(N[0] + fresh, 2)));
        w.push("Market cap ₹" + num(u.mcap, 0) + " cr ÷ " + cr(X.rd(N[0] + fresh, 2)) + " = " + b(n(u.mcap / (N[0] + fresh), X.dec(u.pb) || 1)));
        here = "You pay ₹" + n(u.pb, X.dec(u.pb) || 1) + " for every ₹1 of net worth the company will have after the IPO." + (fresh === 0 ? " The whole issue is an offer for sale, so no new money is added to net worth." : "");
        break;
      case "jpb":
        if (x.jpb == null) { w.push(u.roe == null ? "Not worked out, because ROE is not available." : "Not worked out for these inputs."); break; }
        var ke = g + 6, raw = (u.roe - 10) / (ke - 10);
        if (!X.same(Math.max(raw, .5), x.jpb, 2)) return bad;
        w.push("r = 10-year G-sec " + n(g, 2) + "%" + (gd ? " (" + gd + ")" : "") + " + 6% = " + n(ke, 2) + "%; g = 10%");
        w.push("(" + n(u.roe, 1) + " − 10) ÷ (" + n(ke, 2) + " − 10) = " + n(u.roe - 10, 1) + " ÷ " + n(ke - 10, 2) + " = " + b(n(Math.max(raw, .5), 2)) + (raw < .5 ? " (raised to the 0.5 floor)" : ""));
        if (x.pbx != null) w.push("Actual P/B " + n(u.pb, X.dec(u.pb) || 1) + " ÷ justified " + n(x.jpb, 2) + " = " + n(x.pbx, 2) + "×");
        if (x.pbx != null) here = "P/B is " + n(x.pbx, 2) + "× what an ROE of " + u.roe + "% supports. " + (x.pbx <= 1 ? "That is within the justified level, scoring 1 in the valuation test." : x.pbx <= 2 ? "That is up to twice the justified level, scoring 0.5 in the valuation test." : "That is more than twice the justified level, scoring 0 in the valuation test" + (x.pbx > 3 ? ", and above 3× counts as a 'stretched' flag." : "."));
        break;
      case "peg":
        if (x.peg == null) { w.push(u.growth == null ? "Not worked out, because profit growth is not available." : "Profit " + (u.growth < 0 ? "fell " + n(-u.growth, 1) + "%" : "did not grow") + " in " + (FYL || "the latest year") + ", so PEG has no meaning here."); if (u.growth != null && u.growth < 0) here = "Falling profit counts as one of the three 'stretched' flags."; break; }
        w.push(n(u.pe, 1) + " ÷ " + n(u.growth, 1) + " = " + b(n(x.peg, 2)));
        here = "A PEG of " + n(x.peg, 2) + (x.peg <= 1 ? " means the P/E is no higher than the growth rate." : x.peg <= 1.5 ? " is within the usual comfort range of 1.5." : " means you pay a lot for each point of growth.") + (x.peg > 3 ? " Above 3, it counts as a 'stretched' flag." : "");
        break;
      case "ey":
        if (x.ey == null) return bad;
        w.push("100 ÷ " + n(u.pe, 1) + " = " + b(n(x.ey, 2) + "%") + " (shown rounded to " + x.ey.toFixed(1) + "%)");
        w.push(n(x.ey, 2) + "% − 10-year G-sec " + n(g, 2) + "%" + (gd ? " (" + gd + ")" : "") + " = " + X.sgn(x.gap, 1) + " points");
        here = "Each ₹100 paid buys about ₹" + n(x.ey, 2) + " of yearly profit, against ₹" + n(g, 2) + " a year of interest from a 10-year government bond." + (x.gap < 0 ? " The price relies on profit growing to close that gap." : "");
        break;
      case "ps":
        if (sal == null || !X.same(u.mcap / sal, x.ps, 1) || !X.same(100 * P[fi] / sal, x.pm, 1)) return bad;
        w.push("Market cap ₹" + num(u.mcap, 0) + " cr ÷ " + FYL + " sales " + cr(sal) + " = " + b(n(u.mcap / sal, 1)));
        w.push("PAT margin: " + cr(P[fi]) + " ÷ " + cr(sal) + " × 100 = " + n(100 * P[fi] / sal, 1) + "%");
        here = "Every ₹100 of sales left about ₹" + n(100 * P[fi] / sal, 1) + " of profit in " + FYL + ", and the issue values the company at " + n(u.mcap / sal, 1) + " times a year's sales.";
        break;
      case "t_sector":
        var asOf = new Date(D.as_of + "T00:00:00"), cut = new Date(asOf - LOOK * 864e5);
        var L = D.listed.filter(function (r) { return r.sector === u.sector && new Date(r.date + "T00:00:00") >= cut; });
        if (!L.length) { w.push("No IPOs from " + X.esc(u.sector) + " listed in the last 183 days."); here = "Too few to judge, so the test is scored neutral (Partial)."; break; }
        var mm = r1(med(L.map(function (r) { return r.ret; })));
        if (!R.sec || !X.same(mm, R.sec.m, 1) || L.length !== R.sec.n) return bad;
        w.push(L.length + " IPO" + (L.length === 1 ? "" : "s") + " from " + X.esc(u.sector) + " listed between " + fmtD(cut) + " and " + fmtD(asOf) + ". Return from issue price, at the latest close:" + '<span class="xc">' + L.slice().sort(function (a, c) { return c.ret - a.ret; }).map(function (r) { return "<span>" + X.esc(r.name) + " " + X.sgn(r.ret, 1) + "%</span>"; }).join("") + "</span>");
        w.push("Median (middle value) = " + b(X.sgn(mm, 1) + "%") + " → " + RES(R.t[0]));
        here = (L.length < 3 ? "Fewer than 3 listings is too few to judge, so the test is scored neutral." : mm >= 10 ? "A median of +10% or more passes." : mm >= 0 ? "A median between 0% and +10% is partial." : "A median below 0% fails.") + (L.length >= 3 && L.length < 5 ? " With only " + L.length + " listings, read it with care." : "") + " This reflects the sector's recent IPOs, not " + co + " itself.";
        break;
      case "t_val":
        var parts = [], sc = [];
        if (x.prem != null) { var a1 = x.prem <= -.1 ? 1 : x.prem <= .2 ? .5 : 0; sc.push(a1); parts.push("Part 1: premium to peers " + X.sgn(x.prem * 100, 0) + "% → " + a1); } else parts.push("Part 1: no fair peer P/E, so this part is left out");
        if (x.pbx != null) { var a2 = x.pbx <= 1 ? 1 : x.pbx <= 2 ? .5 : 0; sc.push(a2); parts.push("Part 2: P/B " + n(u.pb, X.dec(u.pb) || 1) + " ÷ justified " + n(x.jpb, 2) + " = " + n(x.pbx, 2) + "× → " + a2); } else parts.push("Part 2: justified P/B not available, so this part is left out");
        var av = sc.length ? sc.reduce(function (p, q) { return p + q; }, 0) / sc.length : .5, rr = Math.round(2 * av) / 2;
        if (rr !== R.t[1]) return bad;
        w = parts; w.push((sc.length > 1 ? "Average " + n(av, 2) + ", rounded to the nearest half = " : sc.length ? "Score = " : "No part can be worked out, so neutral = ") + b(rr + " (" + RES(rr) + ")"));
        var fl = []; if (x.peg != null && x.peg > 3) fl.push("a PEG above 3"); else if (u.growth != null && u.growth < 0) fl.push("falling profit"); if (x.prem != null && x.prem > .5) fl.push("a premium above 50% to peers"); if (x.pbx != null && x.pbx > 3) fl.push("a P/B more than 3× justified");
        here = "Valuation verdict: " + x.verdict + ". " + (fl.length ? (fl.length === 1 ? "One 'stretched' flag was raised: " : fl.length + " 'stretched' flags were raised: ") + fl.join(" and ") + "." : "No 'stretched' flag was raised.") + (x.verdict === "Stretched" ? " Two or more flags make the valuation Stretched." : x.verdict === "Full" ? " One flag makes it Full." : x.verdict === "Cheap" ? " The price at peer P/E is at least 20% above the upper band and P/B is within the justified level, so it reads Cheap." : "");
        break;
      case "t_roe":
        if (u.roe == null) { here = "Not disclosed, so scored neutral (Partial)."; break; }
        if (fi < 0 || N[fi] == null || !X.same(100 * P[fi] / N[fi], u.roe, 1)) return bad;
        w.push(FYL + " PAT " + cr(P[fi]) + " ÷ net worth " + cr(N[fi]) + " at " + X.pdate(ps[fi]) + " × 100 = " + b(n(100 * P[fi] / N[fi], 1) + "%") + " → " + RES(R.t[2]));
        here = u.roe >= 20 ? "20% or more passes." : u.roe >= 15 ? "Between 15% and 20% is partial." : "Below 15% fails.";
        break;
      case "t_growth":
        if (u.growth == null) { here = "Not disclosed, so scored neutral (Partial)."; break; }
        if (fi < 0 || pj < 0 || !(P[pj] > 0) || !X.same(100 * (P[fi] / P[pj] - 1), u.growth, 1)) return bad;
        w.push("(" + FYL + " PAT " + cr(P[fi]) + " ÷ " + X.fy(ps[pj]) + " PAT " + cr(P[pj]) + " − 1) × 100 = " + b(X.sgn(100 * (P[fi] / P[pj] - 1), 1) + "%") + " → " + RES(R.t[3]));
        here = (u.growth >= 20 ? "20% or more passes" + (R.t[3] === .5 ? ", but the profit margin is below 3%, so it is cut to partial." : ".") : u.growth >= 0 ? "Growth between 0% and 20% is partial." : "Falling profit fails.") + (pj >= 0 && fi > 0 && P[0] != null && !X.isFY(ps[0]) ? " The latest part year (" + X.pdate(ps[0]) + ") is not used here, because it covers fewer months." : "");
        break;
      case "t_debt":
        if (u.de == null) { here = "Not disclosed, so scored neutral (Partial)."; break; }
        if (fi < 0 || B[fi] == null || !(N[fi] > 0) || !X.same(B[fi] / N[fi], u.de, X.dec(u.de))) return bad;
        w.push(FYL + " borrowings " + cr(B[fi]) + " ÷ net worth " + cr(N[fi]) + " = " + b(n(B[fi] / N[fi], 2) + "×") + " → " + RES(R.t[4]));
        here = u.de <= .5 ? "Up to 0.5× passes." : u.de <= 1 ? "Between 0.5× and 1× is partial." : "Above 1× fails: the company owes more than its own funds.";
        break;
      case "t_fresh":
        if (u.fresh_pct == null) { here = "Not disclosed, so scored neutral (Partial)."; break; }
        w.push(u.fresh_pct === 0 ? "The whole " + cr(u.size) + " issue is an offer for sale: fresh issue " + b("0%") + " → " + RES(R.t[5]) : "Fresh issue about " + cr(fresh) + " ÷ total issue " + cr(u.size) + " × 100 = " + b(u.fresh_pct + "%") + " → " + RES(R.t[5]) + ". The other " + cr(u.size - fresh) + (u.fresh_pct === 100 ? "" : " is an offer for sale by existing shareholders."));
        if (u.fresh_pct === 100) w[0] = "The whole " + cr(u.size) + " issue is fresh: " + b("100%") + " → Pass";
        here = u.fresh_pct >= 50 ? "50% or more passes." : u.fresh_pct >= 20 ? "Between 20% and 50% is partial." : "Below 20% fails" + (u.fresh_pct === 0 ? ": the company itself receives none of the IPO money." : ".");
        break;
      case "t_demand":
        if (u.sub == null) { w.push("Bidding has not started, so there is no subscription data yet: scored neutral, " + b("0.5 (Partial)") + "."); here = "The test is re-scored from live exchange data as soon as bidding opens, and the score updates through the bidding days."; break; }
        w.push("Overall subscription " + b(u.sub + "×") + (u.qib != null ? ", QIB " + b(u.qib + "×") : "") + ", from stock exchange data" + (D.updated_at ? " as of " + X.esc(window.IA && IA.fmtTime ? IA.fmtTime(D.updated_at) : D.updated_at) : "") + " → " + RES(R.t[6]));
        here = (u.qib || 0) >= 1 && u.sub >= 3 ? "QIB at 1× or more with overall at 3× or more passes." : u.sub >= 1 ? "Overall is at least 1×, but " + ((u.qib || 0) < 1 ? "QIB is below 1×" : "overall is below 3×") + ", so the test is partial." : "Overall below 1× fails: fewer shares were bid for than offered.";
        break;
      case "t_eq": case "t_conc":
        var v = key === "t_eq" ? u.eq : u.conc;
        w.push(v == null ? "Not yet assessed, so scored neutral: " + b("0.5 (Partial)") : "Our reviewers' assessment from the offer document: " + b(v + " (" + RES(v) + ")"));
        here = u.note ? "What we found is summarised in 'Our notes' below." : "";
        break;
      case "score":
        var tw = 0, tot = 0; R.t.forEach(function (v, k) { tw += R.W[k]; tot += v * R.W[k]; });
        if (Math.round(100 * tot / tw) !== R.score) return bad;
        w.push('<span class="xc">' + R.t.map(function (v, k) { return "<span>" + TN[k] + ": " + v + " × " + R.W[k] + " = " + X.rd(v * R.W[k], 3) + "</span>"; }).join("") + "</span>");
        w.push("Total " + X.rd(tot, 3) + " ÷ total weight " + X.rd(tw, 3) + " × 100 = " + b(R.score));
        var base = R.score >= 65 ? 3 : R.score >= 55 ? 2 : R.score >= 45 ? 1 : 0;
        here = "Weights follow today's " + R.regime + " market. A score of " + R.score + " falls in the " + ["below 45", "45 to 54", "55 to 64", "65 or more"][base] + " band: '" + LV[base][0] + "'." + (R.adj.length ? " It was then " + R.adj.join(" and ") + ", giving '" + LV[R.l][0] + "'." : "");
        break;
      case "outlook":
        w = R.ol.d.length ? R.ol.d.map(function (z) { return X.esc(z); }) : ["No signals yet."];
        w.push("Total = " + b((R.ol.p > 0 ? "+" : "") + R.ol.p) + " → " + (R.ol.p >= 3 ? "3 or more: Positive" : R.ol.p >= 1 ? "1 to 2: Neutral" : "below 1: Weak"));
        here = "Signals that score zero (for example overall subscription between 1× and 10×, a Fair valuation or a Selective market) are not listed.";
        break;
      default: return bad;
    }
    return { work: w, here: here, co: co };
  }
  var fmtD = function (d) { return d.getDate() + " " + "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[d.getMonth()] + " " + d.getFullYear(); };
  window.__ipoWK = WK; window.__ipoCompute = function (D, u) { return compute(D, u); };

  function ring(s) {
    var r = 46, c = 2 * Math.PI * r, col = s >= 65 ? "#3FA586" : s >= 55 ? "#7fb38a" : s >= 45 ? "#D9962B" : "#c0493f";
    return '<svg viewBox="0 0 110 110" width="118" height="118" aria-label="Score ' + s + ' of 100"><circle cx="55" cy="55" r="' + r + '" fill="none" stroke="#e3ece8" stroke-width="10"/><circle cx="55" cy="55" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * s / 100) + " " + c + '" transform="rotate(-90 55 55)"/><text x="55" y="58" text-anchor="middle" font-family="Source Serif 4,Georgia,serif" font-size="32" font-weight="700" fill="#12302b">' + s + '</text><text x="55" y="76" text-anchor="middle" font-size="10" fill="#5b6f69">of 100</text></svg>';
  }
  var tag = function (t, c) { return '<span class="atag ' + c + '">' + esc(t) + "</span>"; };
  var dot = function (v) { return '<span class="tdot ' + (v === 1 ? "p" : v === .5 ? "h" : "f") + '">' + (v === 1 ? "Pass" : v === .5 ? "Partial" : "Fail") + "</span>"; };

  function render(D, u) {
    var R = compute(D, u), x = R.x, L = LV[R.l];
    var vc = x.verdict === "Cheap" || x.verdict === "Fair" ? "g" : x.verdict === "Stretched" ? "r" : "a";
    var kc = R.k.c == null ? "a" : R.k.c >= .15 ? "g" : R.k.c > -.15 ? "a" : "r";
    var oc = R.ol.lab === "Positive" ? "g" : R.ol.lab === "Neutral" ? "a" : "r";
    var passes = R.t.filter(function (v) { return v === 1; }).length, fails = R.t.filter(function (v) { return v === 0; }).length;
    var SD = '<div class="sdisc" style="margin:12px 0;padding:10px 14px;border-radius:10px;background:#fff8e8;border:1px solid #f0d9a4;color:#5a4612;font:400 13px/1.5 Inter,sans-serif"><b>Educational scores only.</b> The scores, levels and listing outlooks on IPO Atlas are learning tools. They apply a fixed, published method to public information so readers can see how an IPO may be studied. They are not investment research, a rating, a recommendation or advice of any kind, and must not be read, relied on or used as a reason to apply for, buy, hold or sell any security. IPO Atlas is not registered with SEBI as a research analyst or investment adviser. Read the offer document, make your own decision and, if you need advice, consult a SEBI-registered adviser.</div>';
    var h = '<div class="ahero"><div class="aring">' + ring(R.score) + '</div><div><div class="small" style="letter-spacing:.06em;text-transform:uppercase">IPO Atlas assessment</div><h2 class="ah">' + esc(L[0]) + "</h2>" +
      '<p class="small" style="margin:4px 0 10px">Passes ' + passes + " of 9 tests" + (fails ? ", fails " + fails : "") + ". Weights follow today's <b>" + R.regime + "</b> market." + (R.adj.length ? " Assessment " + R.adj.join(" and ") + "." : "") + "</p>" +
      '<div class="atags">' + tag("Valuation: " + x.verdict, vc) + tag("Analysts: " + R.k.lab + (R.k.n ? " (" + R.k.n + ")" : ""), kc) + tag("Listing outlook: " + R.ol.lab, oc) + "</div></div></div><div data-xbox data-xrow class='xsc'><button type='button' class='xbtn' data-x='score' aria-expanded='false'>How the score of " + R.score + " is worked out</button></div>";
    h += SD;
    h += "<h3>The nine tests, in plain words</h3><div class='atests' data-xbox>" + TN.map(function (n, i) {
      return '<div class="at" data-xrow><div><b>' + n + '</b><span class="small">' + TIP[i] + '</span><span class="ard">' + esc(R.reads[i]) + '</span><button type="button" class="xbtn" data-x="' + TK[i] + '" aria-expanded="false">How it\'s worked out</button></div><div style=\'text-align:right\'>' + dot(R.t[i]) + '<span class="small">weight ' + R.W[i] + "</span></div></div>";
    }).join("") + "</div>";
    h += "<h3>Is the price fair?</h3><p class='xhint'>Tap any figure to see what it is, how it is worked out with " + esc(u.name) + "'s own numbers, and why it matters.</p><div class='agrid'>" + [
      ["pe", "P/E at upper band", num(u.pe), "Market cap ÷ yearly profit"], ["peer_pe", "Peer P/E", num(u.peer_pe), u.peer_pe != null ? "Median of the listed peers in the offer document" : esc(u.peer || "No comparable listed peers")],
      ["prem", "Premium to peers", pct(x.prem), x.prem == null ? "Needs a peer P/E" : x.prem >= 0 ? "Costlier than peers on P/E" : "Cheaper than peers on P/E"], ["fair", "Price at peer P/E", x.fair ? "₹" + num(x.fair, 0) : "n/a", "Upper band ₹" + num(u.upper, 0) + (x.head != null ? " · " + Math.abs(Math.round(x.head * 100)) + "% " + (x.head < 0 ? "below" : "above") + " it" : "")],
      ["pb", "P/B", num(u.pb, 2), "Market cap ÷ net worth after the IPO"], ["jpb", "Justified P/B", num(x.jpb, 2), "What an ROE of " + (u.roe == null ? "n/a" : u.roe + "%") + " supports"],
      ["peg", "PEG", num(x.peg, 2), x.peg == null && u.growth != null && u.growth <= 0 ? "Not worked out: profit did not grow" : "P/E ÷ profit growth"], ["ey", "Earnings yield", x.ey == null ? "n/a" : x.ey.toFixed(1) + "%", x.gap == null ? "" : (x.gap >= 0 ? "+" : "−") + Math.abs(x.gap).toFixed(1) + " points against the " + (+R.gsec).toFixed(2) + "% 10-year G-sec"],
      ["mcap", "Market cap", u.mcap ? "₹" + num(u.mcap, 0) + " cr" : "n/a", "At the upper band, after the IPO"], ["ps", "Price to sales", num(x.ps, 1), x.pm != null ? "PAT margin " + x.pm.toFixed(1) + "%" : ""]
    ].map(function (c) { return '<button type="button" class="ac" data-x="' + c[0] + '" data-xm="tile" aria-expanded="false"><span class="small">' + c[1] + "</span><b>" + c[2] + '</b><span class="small">' + c[3] + "</span>" + (window.IAX ? IAX.ICON : "") + "</button>"; }).join("") + "</div>";
    h += "<h3>Listing outlook: " + tag(R.ol.lab, oc) + "</h3><p class='small'>Built from demand, valuation, market mood and news. No grey market figures are used.</p><ul class='adl'>" + (R.ol.d.length ? R.ol.d.map(function (z) { return "<li>" + esc(z) + "</li>"; }).join("") : "<li>Not enough signals yet. This fills in as bidding progresses.</li>") + "</ul><div data-xbox data-xrow><button type='button' class='xbtn' data-x='outlook' aria-expanded='false'>How the listing outlook is worked out</button></div>";
    var V = u.views || [];
    h += "<h3>What brokerages and analysts say</h3>" + (V.length ? '<div class="aviews">' + V.map(function (v) {
      return '<div class="av"><div><b>' + esc(v.src) + '</b> <span class="small">· tier ' + esc(v.tier) + " · " + esc(v.date || "") + '</span><p>' + esc(v.gist || "") + '</p></div><div style="text-align:right">' + tag(v.label || "", v.stance > 0 ? "g" : v.stance < 0 ? "r" : "a") + (v.url ? '<br><a class="small" href="' + esc(v.url) + '" target="_blank" rel="noopener nofollow">Source ↗</a>' : "") + "</div></div>";
    }).join("") + "</div><p class='small'>Weighted by each source's track record (tier A counts most). Shown for information; IPO Atlas does not endorse any view.</p>" : "<p class='small'>No published views collected yet.</p>");
    if (u.note) h += "<h3>Our notes</h3><div class='anote'>" + esc(u.note) + "</div>";
    h += "<p class='small' style='margin-top:14px'>Data as of " + esc(window.IA ? IA.fmtTime(D.updated_at || D.as_of) : (D.updated_at || D.as_of)) + ". Analysis for information and education, not a recommendation to apply. <a href='/premium.html'>Compare with all IPOs →</a></p>";
    h += SD;
    h += "<p class='small'>Every ratio and test is explained, with a worked example, in <a href='/guides/ipo-ratios-explained/'>IPO ratios explained</a>.</p>";
    box.innerHTML = h; box.classList.add("on");
    if (window.IAX) IAX.wire(box, function (key) { return IAX.fin().then(function (FA) { FIN = FA; return WK(key, D, u, R, FA[u.name] || {}); }); });
  }

  window.__ipoScore = function (D, u) { var R = compute(D, u); return { score: R.score, lvl: R.l, lab: LV[R.l][0], val: R.x.verdict, cons: R.k.lab }; };
  addEventListener("pageshow", function (e) { if (e.persisted && document.querySelector("#ana .wall")) location.reload(); });
  /* one free score a day for visitors (data.json -> free_sample) */
  function freeSample() {
    fetch("/data.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (D) {
      var fs = D.free_sample; if (!fs || !box) return;
      var NAME2 = box.dataset.name, slugOf = function (n) { return String(n).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
      if (fs.name !== NAME2) {
        box.insertAdjacentHTML("afterbegin", '<p class="fsnote">Today\'s free score is <a href="/ipo/' + slugOf(fs.name) + '/#ana"><b>' + esc(fs.name) + '</b></a>. See it in full, then decide whether the Founding Pass is worth it for you.</p>');
        return;
      }
      var D2 = JSON.parse(JSON.stringify(D)); D2.market.gsec = fs.market.gsec || D2.market.gsec; D2.market.manual = fs.market.manual || D2.market.manual;
      D2.upcoming = (D2.upcoming || []).map(function (z) { return z.name === fs.name ? fs.row : z; });
      try { render(D2, fs.row); } catch (e) { return; }
      box.insertAdjacentHTML("afterbegin", '<div class="fsban"><div><b>Today\'s free score</b><span>This is the full members\' analysis for ' + esc(fs.name) + ', open to everyone today. ' + (fs.others > 0 ? "The other " + fs.others + " IPOs on the calendar are scored for members." : "") + '</span></div><a class="fsbtn" href="/join/">Founding Pass · ₹49/month</a></div>');
      box.insertAdjacentHTML("beforeend", '<div class="fsban"><div><b>Liked this?</b><span>Get every IPO scored like this, plus IPO comparison, Study Packs and allotment alerts. Early-bird price until 31 March 2027.</span></div><a class="fsbtn" href="/join/">See the Founding Pass</a></div>');
    }).catch(function () {});
  }
  var fsCss = document.createElement("style");
  fsCss.textContent = ".fsban{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#FEF3F0;border:1px solid #F7C9BF;border-radius:14px;padding:14px 16px;margin:0 0 16px}.fsban b{display:block;font:600 16px 'IBM Plex Sans',sans-serif;color:#122B30}.fsban span{font-size:14px;color:#47636A}.fsban + .ahero{margin-top:0}.fsbtn{background:#0E7C86;color:#fff!important;padding:10px 16px;border-radius:10px;font-weight:600;text-decoration:none;white-space:nowrap}.fsnote{background:#E8F6F7;border:1px solid #CFE9EB;border-radius:10px;padding:10px 14px;margin:0 0 12px;font-size:14px}";
  document.head.appendChild(fsCss);
  if (!box || !window.supabase) return;
  var NAME = box.dataset.name;
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  sb.auth.getSession().then(async function (s) {
    if (!s.data.session) { freeSample(); return; } /* visitors keep the preview, except today's free score */
    box.innerHTML = '<p class="small">Loading the analysis…</p>';
    var r = await sb.from("premium_data").select("data").eq("id", "full").maybeSingle();
    var D = r.data && r.data.data;
    if (!D) { box.innerHTML = '<p class="small">The analysis could not load. Please refresh, or open <a href="/premium.html">the full analysis page</a>.</p>'; return; }
    var u = (D.upcoming || []).filter(function (z) { return z.name === NAME; })[0];
    if (!u) { box.innerHTML = '<p class="small">This company is not on the current IPO calendar, so there is no live score. <a href="/premium.html">See the IPOs being scored now →</a></p>'; return; }
    try {
      var slug = (location.pathname.match(/\/ipo\/([a-z0-9-]+)\//) || [])[1];
      if (slug) {
        var m = await sb.rpc("record_view", { slug: slug }); window.__RV = m.data || null;
        if (m.data && !m.data.unlocked) {
          box.innerHTML = '<div class="wall"><b>You\'ve read your ' + m.data.free + ' free analyses.</b><p>Keep reading every IPO:</p><p><a class="jbtn" href="/join/#plans">Chai Pass · ₹5/month</a> <a class="jbtn" style="background:#d9a441;color:#0d2b27" href="/join/#plans">Founding Pass · ₹49/month</a></p><p class="small">Just this IPO? <a href="/join/?duo=' + slug + '#payg">₹9 one time</a> gives 2 IPO picks: this one and one more, each unlocked until it lists, with Study Packs and allotment alerts.</p></div>';
          return;
        }
      }
    } catch (e) {}
    try { render(D, u); } catch (e) { box.innerHTML = '<p class="small">The analysis could not be shown. Please open <a href="/premium.html">the full analysis page</a>.</p>'; }
    try { if (window.__RV && window.__RV.launch_until && !window.__RV.lifetime && new Date() <= new Date(window.__RV.launch_until)) box.insertAdjacentHTML("afterbegin", '<p class="small" style="background:#fff8e8;border:1px solid #ecd9a8;border-radius:10px;padding:8px 12px;margin:0 0 12px">Launch offer: full analysis is free for everyone until <b>31 March 2027</b>. After that, members get 3 free, then any plan or a ₹9 pay-as-you-go pick.</p>'); } catch (e) {}
  });
})();
