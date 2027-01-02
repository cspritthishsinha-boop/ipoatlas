/* IPO Atlas company study: IPO timeline (line graph), yearly financials with ratios, charts, plain-language summary,
   subscription by category and peers. Reads window.__IPO (set by the page) and /financials.json. Free for everyone. */
(function () {
  var I = window.__IPO, box = document.getElementById("study");
  if (!I || !box) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var MO = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var iso = function (s) { /* "Dec 17 2026" | "Dec 17, 2026" | "2026-12-17" -> Date (UTC) */
    if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    m = /([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})/.exec(s); return m ? new Date(Date.UTC(+m[3], MO[m[1]], +m[2])) : null; };
  var today = new Date(new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10) + "T00:00:00Z");
  var fd = function (d) { return d ? d.getUTCDate() + " " + MN[d.getUTCMonth()] + " " + String(d.getUTCFullYear()).slice(2) : "TBA"; };
  var HOLS = {}; (window.IA_HOL || []).forEach(function (h) { HOLS[h] = 1; });
  /* trading days: skips weekends and NSE holidays (js/when.js, from the NSE circular) */
  var wday = function (d, n) { var x = new Date(d); var s = n > 0 ? 1 : -1; n = Math.abs(n); while (n > 0) { x.setUTCDate(x.getUTCDate() + s); var w = x.getUTCDay(); if (w !== 0 && w !== 6 && !HOLS[x.toISOString().slice(0, 10)]) n--; } return x; };
  var cr = function (v) { if (v == null) return "–"; var a = Math.abs(v); return (v < 0 ? "−" : "") + "₹" + (a >= 100 ? Math.round(a).toLocaleString("en-IN") : a.toLocaleString("en-IN", { maximumFractionDigits: 1 })); };
  var pc = function (v, d) { return v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d == null ? 1 : d) + "%"; };
  /* margins keep one decimal (on the charts only below 10%), so 6.5% and 6.48% never read as 7 against 6 (LESSONS L40) */
  var r1 = function (x) { return Math.abs(x) < 10 ? x.toFixed(1).replace(/\.0$/, "") : x.toFixed(0); };
  var d1 = function (x) { return x.toFixed(1).replace(/\.0$/, ""); };
  var samePm = function (a, b) { return a != null && b != null && Math.abs(a - b) < 0.1; };
  var pl = function (v, d) { return v == null || !isFinite(v) ? "–" : v.toFixed(d == null ? 1 : d) + "%"; };

  /* ---------- 1. IPO timeline ---------- */
  function timeline(F) {
    var t = (F && F.t) || {}, st = [];
    if (I.kind === "pipeline") {
      var fil = iso(I.date), stg = String(I.stage || "").toLowerCase(), appr = /approv|observ/.test(stg), rhp = /(^|[^d])rhp|price band/.test(stg);
      st = [["Draft filed with SEBI", fil, true], ["SEBI approval", appr ? null : null, appr], ["Price band & RHP", null, rhp], ["Bidding", null, false], ["Listing", null, false]];
      st = st.map(function (s, i) { return { l: s[0], d: s[1], done: i === 0 ? true : s[2], est: !s[1] && i > 0 }; });
    } else {
      var O = iso(t.O) || iso(I.open), C = iso(t.C) || iso(I.close), L = iso(t.L) || iso(I.listing) || iso(I.date), A = iso(t.A) || (C ? wday(C, 1) : null);
      var est = function (x, base, n) { return x || (base ? wday(base, n) : null); };
      var anc = iso(t.anc) || (O ? wday(O, -1) : null), cred = A ? wday(A, 1) : null;
      if (!L && C) L = wday(C, 3);
      var guessOC = false; if (!C && L) { C = wday(L, -3); guessOC = true; } if (!O && C) { O = wday(C, -2); guessOC = true; } if (!A && C) A = wday(C, 1); if (!anc && O) anc = wday(O, -1); if (!cred && A) cred = wday(A, 1);
      st = [{ l: "Anchor bidding", d: anc, e: !t.anc, h: 17 }, { l: "Opens", d: O, e: guessOC, h: 10 }, { l: "Closes", d: C, e: guessOC, h: 17 }, { l: "Allotment", d: A, e: !t.A, h: 18 }, { l: "Refunds & demat credit", d: cred, e: true, h: 18 }, { l: "Listing", d: L, e: !(t.L || I.listing || I.date), h: 10 }];
      /* a step counts as done only after its IST cut-off on the day (SEBI T+3 timetable: close 5 pm, basis of allotment by 6 pm, demat credit by 6 pm, listing 10 am) */
      var istH = (Date.now() + 5.5 * 36e5) % 864e5 / 36e5;
      st.forEach(function (s) { s.done = s.d && (s.d < today || (+s.d === +today && istH >= s.h)); s.est = s.e; });
    }
    var n = st.length, W = 800, H = 150, x0 = 70, x1 = W - 70, step = (x1 - x0) / (n - 1), y = 64;
    var lastDone = -1; st.forEach(function (s, i) { if (s.done) lastDone = i; });
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" class="tlsvg" role="img" aria-label="IPO timeline">';
    g += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#d9e4e0" stroke-width="6" stroke-linecap="round"/>';
    if (lastDone >= 0) g += '<line x1="' + x0 + '" y1="' + y + '" x2="' + (x0 + step * lastDone + (lastDone < n - 1 ? step * .5 : 0)) + '" y2="' + y + '" stroke="url(#tlg)" stroke-width="6" stroke-linecap="round"/>';
    g += '<defs><linearGradient id="tlg"><stop offset="0" stop-color="#3FA586"/><stop offset="1" stop-color="#d9a441"/></linearGradient></defs>';
    st.forEach(function (s, i) {
      var cx = x0 + step * i, cur = i === lastDone + 1;
      g += '<circle cx="' + cx + '" cy="' + y + '" r="' + (cur ? 11 : 9) + '" fill="' + (s.done ? "#3FA586" : "#fff") + '" stroke="' + (s.done ? "#3FA586" : cur ? "#d9a441" : "#b9cbc5") + '" stroke-width="3"/>';
      if (s.done) g += '<path d="M' + (cx - 4) + " " + y + "l3 3 5-6" + '" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      if (cur) g += '<circle cx="' + cx + '" cy="' + y + '" r="16" fill="none" stroke="#d9a441" stroke-opacity=".45" stroke-width="2"><animate attributeName="r" values="12;19;12" dur="2.4s" repeatCount="indefinite"/></circle>';
      g += '<text x="' + cx + '" y="' + (y - 26) + '" text-anchor="middle" class="tll">' + esc(s.l) + "</text>";
      g += '<text x="' + cx + '" y="' + (y + 34) + '" text-anchor="middle" class="tld' + (s.done ? " on" : "") + '">' + (s.d ? (s.est && !s.done ? "~" : "") + fd(s.d) : I.kind === "pipeline" && i > 0 ? "Awaited" : "TBA") + "</text>";
    });
    g += "</svg>";
    var stage = lastDone === n - 1 ? (I.kind === "listed" ? "Listed" : "Listing done") : lastDone < 0 ? "Not started" : "Now: " + st[Math.min(lastDone + 1, n - 1)].l;
    var h = '<div class="sc"><div class="sch"><h3>IPO timeline</h3><span class="pill">' + esc(I.kind === "pipeline" ? (I.stage || "In the pipeline") : stage) + "</span></div><div class='tlwrap'>" + g + "</div>";
    h += '<p class="small">Green = done, gold ring = next step. "~" marks a date worked out from the standard SEBI timetable (T+3 listing); the offer document has the exact dates.' + (I.kind === "pipeline" && I.expected ? " Expected: " + esc(I.expected) + "." : "") + "</p>";
    if (I.kind === "listed" && I.issue && I.cmp) {
      var lp = I.issue * (1 + (I.lg || 0) / 100), pts = [["Issue price", I.issue], ["Listing price", lp], [I.adj ? "Today (adjusted)" : "Today", I.cmp * (I.adj || 1)]], mx = Math.max.apply(0, pts.map(function (p) { return p[1]; })) * 1.08, mn = Math.min.apply(0, pts.map(function (p) { return p[1]; })) * .9;
      var PW = 760, PH = 170, px = function (i) { return 70 + i * (PW - 140) / 2; }, py = function (v) { return 20 + (PH - 50) * (1 - (v - mn) / (mx - mn)); };
      var sv = '<svg viewBox="0 0 ' + PW + " " + PH + '" class="tlsvg" role="img" aria-label="Price since IPO"><line x1="40" x2="' + (PW - 40) + '" y1="' + py(I.issue) + '" y2="' + py(I.issue) + '" stroke="#c7d6d1" stroke-dasharray="5 5"/>';
      sv += '<polyline fill="none" stroke="' + (I.cmp * (I.adj || 1) >= I.issue ? "#1f9d6b" : "#d4553f") + '" stroke-width="4" stroke-linejoin="round" points="' + pts.map(function (p, i) { return px(i) + "," + py(p[1]); }).join(" ") + '"/>';
      pts.forEach(function (p, i) { sv += '<circle cx="' + px(i) + '" cy="' + py(p[1]) + '" r="7" fill="#fff" stroke="#0f5c4e" stroke-width="3"/><text x="' + px(i) + '" y="' + (py(p[1]) - 14) + '" text-anchor="middle" class="tll">' + (i === 1 ? "~₹" : "₹") + (+p[1]).toLocaleString("en-IN", { maximumFractionDigits: i === 1 ? 1 : 2 }) + '</text><text x="' + px(i) + '" y="' + (PH - 8) + '" text-anchor="middle" class="tld">' + p[0] + "</text>"; });
      sv += "</svg>";
      h += '<h4 style="margin:14px 0 4px">Price since the IPO</h4><div class="tlwrap">' + sv + '</div><p class="small">Listing gain ' + pc(I.lg) + " (on the NSE opening price) · return to date " + pc(I.ret) + ". Dashed line = issue price; ~ = listing price worked out from the listing gain." + (I.adj ? " Today's price is shown per original IPO share (actual price ₹" + I.cmp + ", " + esc(I.adj_note) + ")." : "") + "</p>";
    }
    return h + "</div>";
  }

  /* Sales vs other income. O = revenue from operations (sales), I = total income. R (legacy) is used only when no split is known.
     Ratios and growth use sales whenever known. */
  function prepIncome(F) {
    if (!F || !F.R) return F;
    var n = F.R.length, G = {}; for (var k in F) G[k] = F[k];
    var O = F.O || null, T = [], S = [], X = [];
    for (var i = 0; i < n; i++) {
      var o = O && O[i] != null ? O[i] : null, t = F.I && F.I[i] != null ? F.I[i] : null;
      if (t == null) t = (O && o != null && F.R[i] === o) ? null : F.R[i]; /* R was sales only when it equals O */
      S.push(o); T.push(t); X.push(o != null && t != null ? Math.round((t - o) * 100) / 100 : null);
    }
    G.S = S; G.T = T; G.X = X; G.hasSplit = !!O;
    /* use sales for every year only if sales are known for every full year; otherwise use total income throughout, so growth compares like with like */
    var fy = String(F.p || "").split(",").map(function (p) { return /-Mar-/.test(p); });
    G.useS = !!O && S.every(function (o, i) { return !fy[i] || o != null || T[i] == null; });
    G.R = S.map(function (o, i) { return G.useS ? (o != null ? o : T[i]) : (T[i] != null ? T[i] : o); });
    return G;
  }

  /* ---------- 2. Financials ---------- */
  function finance(F) {
    if (!F || !F.p || !F.R) return '<div class="sc"><h3>Financial study</h3><p class="small">Restated financials for this company are not available yet. They appear here once the offer document is filed with SEBI.</p></div>';
    F = prepIncome(F);
    var P = F.p.split(","), N = P.length;
    var per = P.map(function (s) { var m = /(\d{2})-([A-Z][a-z]{2})-(\d{2})/.exec(s) || []; return { d: +m[1], m: MO[m[2]], y: 2000 + (+m[3]), raw: s, st: /ST/.test(s) }; });
    var cnt = {}; per.forEach(function (p) { cnt[p.m] = (cnt[p.m] || 0) + 1; });
    var fyM = cnt[2] >= 2 || per.filter(function (p) { return p.m === 2; }).length ? 2 : +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (+b === per[per.length - 1].m) - (+a === per[per.length - 1].m); })[0];
    per.forEach(function (p) { p.full = p.m === fyM; p.months = ((p.m - fyM + 12) % 12) || 12;
      p.lab = p.full ? (fyM === 2 ? "FY" + String(p.y).slice(2) : "CY" + String(p.y).slice(2)) : MN[p.m] + "-" + String(p.y).slice(2) + " (" + p.months + "m)"; });
    var v = function (k, i) { return F[k] && F[k][i] != null ? F[k][i] : null; };
    var rows = [], full = []; per.forEach(function (p, i) { if (p.full) full.push(i); });
    var yo = function (k, i) { var j = full[full.indexOf(i) + 1]; if (!per[i].full || j == null) return null; var a = v(k, i), b = v(k, j); return a != null && b != null && b > 0 ? (a / b - 1) * 100 : null; };
    var ratio = function (i) { var R = v("R", i), Pt = v("P", i), Nw = v("N", i), B = v("B", i), A = v("A", i), ann = 12 / per[i].months;
      return { pm: R ? Pt / R * 100 : null, roe: Nw > 0 && Pt != null ? Pt * ann / Nw * 100 : null, de: Nw > 0 && B != null ? B / Nw : null, roa: A && Pt != null ? Pt * ann / A * 100 : null }; };
    var R_ = per.map(function (p, i) { return ratio(i); });
    var th = '<tr><th>₹ crore</th>' + per.map(function (p) { return "<th>" + esc(p.lab) + "</th>"; }).join("") + "</tr>";
    var line = function (lab, k, tip) { if (!F[k]) return ""; return '<tr><td title="' + esc(tip) + '">' + lab + "</td>" + per.map(function (p, i) { var x = v(k, i), g = yo(k, i); return "<td>" + cr(x) + (g != null ? '<small class="' + (g >= 0 ? "pos" : "neg") + '">' + pc(g, 0) + "</small>" : "") + "</td>"; }).join("") + "</tr>"; };
    var rline = function (lab, f, fmt, tip) { return '<tr class="rr"><td title="' + esc(tip) + '"><button type="button" class="xlab" data-x="' + f + '" data-xm="tr" aria-expanded="false">' + lab + (window.IAX ? IAX.ICON : "") + "</button></td>" + R_.map(function (r) { return "<td>" + fmt(r[f]) + "</td>"; }).join("") + "</tr>"; };
    var tbl = '<div class="scroll"><table class="ft"><thead>' + th + "</thead><tbody>" +
      (F.hasSplit ? line("Sales (revenue from operations)", "S", "Money earned from the business itself") + line("Other income", "X", "Interest, investment gains and other income outside the main business") + line("Total income", "T", "Sales plus other income") : line("Revenue / total income", "R", "Money earned from operations and other income")) + line("Profit after tax (PAT)", "P", "What is left after all costs and tax") + line("Net worth", "N", "Shareholders' own money in the business") + line("Total borrowing", "B", "Loans the company owes") + line("Total assets", "A", "Everything the company owns") +
      '<tr class="sep"><td colspan="' + (N + 1) + '">Key ratios</td></tr>' +
      rline("Profit margin", "pm", function (x) { return pl(x); }, (F.useS ? "PAT ÷ sales" : "PAT ÷ revenue / total income")) + rline("Return on equity (ROE)", "roe", function (x) { return pl(x); }, "PAT ÷ net worth, annualised for part years") +
      rline("Debt to equity", "de", function (x) { return x == null ? "–" : x.toFixed(2) + "×"; }, "Borrowing ÷ net worth") + rline("Return on assets", "roa", function (x) { return pl(x); }, "PAT ÷ total assets, annualised") +
      "</tbody></table></div><p class='small'>Restated figures from the offer document. Small green/red numbers are growth over the previous full year. Part-year columns (e.g. 3m, 6m) are not comparable with full years for revenue and profit; their ROE and ROA are annualised. Tap a ratio's name to see what it is and how each figure is worked out.</p><div data-xbox data-xrow><button type='button' class='xbtn' data-x='growth' aria-expanded='false'>How the growth figures are worked out</button></div>";

    /* summary + checklist from full years */
    var fy = full.slice().reverse(); /* oldest -> newest */
    var first = fy[0], last = fy[fy.length - 1], yrs = fy.length - 1;
    var tiny = v("R", first) != null && v("R", last) > 0 && v("R", first) < v("R", last) * 0.05; /* first year too small to compare (e.g. operations had just started) */
    var cagr = function (k) { var a = v(k, first), b = v(k, last); return !tiny && yrs > 0 && a > 0 && b > 0 ? (Math.pow(b / a, 1 / yrs) - 1) * 100 : null; };
    var rc = cagr("R"), pcg = cagr("P"), lr = R_[last] || {}, fr = R_[first] || {};
    var allProfit = fy.every(function (i) { return v("P", i) > 0; }), lossAll = fy.every(function (i) { return v("P", i) < 0; });
    var sum = [];
    /* a loss in the latest period is always said first, even when it is a part year left out of the growth rates */
    var lp = 0, lpP = v("P", lp), lpPart = full.indexOf(lp) < 0;
    if (lpP != null && lpP < 0) sum.push("<b>Loss in the latest period:</b> the company lost <b>" + cr(-lpP) + " cr</b> in " + per[lp].lab + (lpPart ? " (a part year, so not comparable in size with full years). The growth figures that follow cover full years only." : "."));
    if (rc != null) sum.push((F.useS ? "Sales" : F.hasSplit ? "Total income" : "Revenue") + " grew <b>" + pc(rc, 0).replace("+", "") + " a year</b> from " + per[first].lab + " to " + per[last].lab + ".");
    else if (yrs > 0 && v("R", first) && v("R", last)) sum.push((F.useS ? "Sales" : F.hasSplit ? "Total income" : "Revenue") + " moved from " + cr(v("R", first)) + " cr to " + cr(v("R", last)) + " cr" + (tiny ? " (the early year is too small a base for a fair growth rate)." : "."));
    if (pcg != null) sum.push("Profit grew <b>" + pc(pcg, 0).replace("+", "") + " a year</b>" + (rc != null && samePm(lr.pm, fr.pm) ? ", about as fast as revenue, so margins hardly changed." : pcg > (rc || 0) ? ", faster than revenue, so margins widened." : (rc != null ? ", slower than revenue, so margins narrowed." : ".")));
    var pyo = yo("P", last), ryo = yo("R", last), rw = F.useS ? "sales" : F.hasSplit ? "total income" : "revenue";
    if (pcg != null && pyo != null && pyo < 0 && yrs > 1) sum.push("But in <b>" + per[last].lab + "</b> alone profit fell <b>" + Math.abs(pyo).toFixed(0) + "%</b>" + (ryo != null ? " while " + rw + (ryo < 0 ? " fell " : " rose ") + Math.abs(ryo).toFixed(0) + "%" : "") + ", so the yearly average hides the latest drop.");
    else if (lossAll) sum.push("The company made a <b>loss in every year</b> shown" + (v("P", last) > v("P", first) ? ", though losses are narrowing." : "."));
    else if (!allProfit) sum.push("Profits have been <b>uneven</b>, with at least one loss year.");
    var mw = function (m) { return m >= 0 ? "keeps about <b>₹" + d1(m) + "</b>" : "loses about <b>₹" + d1(-m) + "</b>"; };
    if (lr.pm != null) sum.push("For every ₹100 of " + (F.useS ? "sales" : F.hasSplit ? "total income" : "revenue") + " it " + mw(lr.pm).replace("</b>", " as profit</b>").replace("loses about <b>₹" + d1(-lr.pm) + " as profit</b>", "loses about <b>₹" + d1(-lr.pm) + "</b>") + (fr.pm != null && yrs > 0 ? " (" + per[first].lab + ": " + (fr.pm >= 0 ? "kept ₹" + d1(fr.pm) : "lost ₹" + d1(-fr.pm)) + ")." : "."));
    if (F.hasSplit) { var oiS = v("X", last), oiT = v("T", last);
      var peak = null; fy.forEach(function (i) { if (i === last) return; var a = v("X", i), b = v("T", i); if (a != null && b > 0 && a / b >= 0.1 && (!peak || a / b > peak.s)) peak = { s: a / b, i: i }; });
      if (oiS != null && oiT > 0) { var sh = oiS / oiT * 100, pat = v("P", last), ofp = pat > 0 ? oiS / pat * 100 : null;
        sum.push("Other income was <b>" + cr(oiS) + " cr (" + sh.toFixed(1) + "% of total income" + (ofp != null ? ", equal to " + ofp.toFixed(0) + "% of net profit" : "") + ")</b> in " + per[last].lab +
          (sh >= 10 || (ofp != null && ofp >= 25) ? ": a large part of the profit does not come from the core business." : sh >= 5 || (ofp != null && ofp >= 10) ? ", worth watching." : ", a small share.") + (peak ? " In " + per[peak.i].lab + " it was <b>" + (peak.s * 100).toFixed(1) + "%</b>, so that year's " + (v("P", peak.i) > 0 ? "profit leaned on it." : "loss would have been larger without it.") : "") + (F.oi ? " " + esc(F.oi) : "")); }
      else if (F.oi) sum.push(esc(F.oi)); }
    if (lr.de != null) sum.push("Borrowing is <b>" + lr.de.toFixed(2) + "×</b> its own funds" + (lr.de > 2 ? ", which is high unless it is a lender." : lr.de > 1 ? ", moderate." : ", comfortable."));
    var span = yrs > 0 ? " (" + per[first].lab + " to " + per[last].lab + ")" : "";
    var ck = [[(F.useS ? "Sales" : "Revenue") + " higher" + span, rc != null ? rc > 0 : null], ["Profitable in every period shown, including the latest", allProfit && !(lpP != null && lpP < 0)], ["Profit grew faster than " + (F.useS ? "sales" : "revenue") + span, pcg != null && rc != null ? pcg > rc : null],
      ["Return on equity 15% or more", lr.roe != null ? lr.roe >= 15 : null], ["Borrowing below 1× own funds", lr.de != null ? lr.de < 1 : null], ["Profit margin higher" + span, !tiny && lr.pm != null && fr.pm != null && yrs > 0 ? lr.pm > fr.pm : null]];
    var score = ck.filter(function (c) { return c[1] === true; }).length, known = ck.filter(function (c) { return c[1] !== null; }).length;
    var head = '<div class="fhero"><div class="fdots">' + ck.map(function (c) { return '<i class="' + (c[1] === true ? "y" : c[1] === false ? "n" : "") + '"></i>'; }).join("") + '</div><div><b>' + score + " of " + known + "</b> financial health checks passed</div></div>" +
      '<p class="small" style="margin:6px 0 10px;color:#7a6a3e">Educational checklist only, not a rating, recommendation or investment advice. <a href="/disclaimer/#scores">Read the disclaimer</a></p>';
    var checks = '<ul class="fck">' + ck.map(function (c) { return '<li class="' + (c[1] === true ? "y" : c[1] === false ? "n" : "u") + '">' + (c[1] === true ? "✓" : c[1] === false ? "✗" : "–") + " " + c[0] + "</li>"; }).join("") + "</ul>";

    /* charts (full years, oldest -> newest) */
    var labs = fy.map(function (i) { return per[i].lab; });
    var bars = function (title, series, cols, unit) {
      var W = 360, H = 210, pad = 34, all = []; series.forEach(function (s) { s.v.forEach(function (x) { if (x != null) all.push(x); }); });
      if (!all.length) return "";
      var mx = Math.max(0, Math.max.apply(0, all)), mn = Math.min(0, Math.min.apply(0, all)), rng = (mx - mn) || 1, y = function (x) { return 18 + (H - pad - 18) * (1 - (x - mn) / rng); };
      var gw = (W - 30) / labs.length, bw = Math.min(26, (gw - 14) / series.length);
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="fch"><line x1="20" x2="' + (W - 6) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#c7d6d1"/>';
      labs.forEach(function (l, i) { var gx = 24 + gw * i + (gw - bw * series.length) / 2;
        series.forEach(function (se, k) { var x = se.v[i]; if (x == null) return; var yy = y(Math.max(x, 0)), hh = Math.abs(y(x) - y(0));
          s += '<rect x="' + (gx + k * bw) + '" y="' + yy + '" width="' + (bw - 3) + '" height="' + Math.max(1, hh) + '" rx="3" fill="' + (x < 0 ? "#d4553f" : cols[k]) + '"><title>' + esc(se.n + " " + l + ": " + (unit === "%" ? pl(x) : cr(x) + " cr")) + "</title></rect>"; });
        s += '<text x="' + (24 + gw * i + gw / 2) + '" y="' + (H - 12) + '" text-anchor="middle" class="tld">' + esc(l) + "</text>"; });
      s += "</svg>";
      return '<div class="fc"><b>' + title + '</b><div class="lg">' + series.map(function (se, k) { return '<span><i style="background:' + cols[k] + '"></i>' + se.n + "</span>"; }).join("") + "</div>" + s + "</div>";
    };
    var lines = function (title, series, cols) {
      var W = 360, H = 210, all = []; series.forEach(function (s) { s.v.forEach(function (x) { if (x != null && isFinite(x)) all.push(x); }); }); if (all.length < 2) return "";
      var mx = Math.max(0, Math.max.apply(0, all)) * 1.15, mn = Math.min(0, Math.min.apply(0, all)), rng = (mx - mn) || 1, y = function (x) { return 18 + (H - 52) * (1 - (x - mn) / rng); }, xs = function (i) { return labs.length < 2 ? W / 2 : 40 + i * (W - 70) / (labs.length - 1); };
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="fch"><line x1="20" x2="' + (W - 6) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#c7d6d1"/>';
      series.forEach(function (se, k) { var p = se.v.map(function (x, i) { return x == null || !isFinite(x) ? null : xs(i) + "," + y(x); }).filter(Boolean);
        s += '<polyline fill="none" stroke="' + cols[k] + '" stroke-width="3" points="' + p.join(" ") + '"/>';
        se.v.forEach(function (x, i) { if (x == null || !isFinite(x)) return; s += '<circle cx="' + xs(i) + '" cy="' + y(x) + '" r="4.5" fill="#fff" stroke="' + cols[k] + '" stroke-width="2.5"><title>' + esc(se.n + " " + labs[i] + ": " + pl(x)) + '</title></circle><text x="' + xs(i) + '" y="' + (y(x) - 9) + '" text-anchor="middle" class="tlv">' + r1(x) + "%</text>"; }); });
      labs.forEach(function (l, i) { s += '<text x="' + xs(i) + '" y="' + (H - 12) + '" text-anchor="middle" class="tld">' + esc(l) + "</text>"; });
      return '<div class="fc"><b>' + title + '</b><div class="lg">' + series.map(function (se, k) { return '<span><i style="background:' + cols[k] + '"></i>' + se.n + "</span>"; }).join("") + "</div>" + s + "</div>";
    };
    FX = { F: F, per: per, full: full, fy: fy, v: v, R_: R_, first: first, last: last, yrs: yrs, rc: rc, pcg: pcg, tiny: tiny, yo: yo };
    var charts = '<div class="fgrid">' + bars("Revenue and profit", [{ n: "Revenue", v: fy.map(function (i) { return v("R", i); }) }, { n: "Profit", v: fy.map(function (i) { return v("P", i); }) }], ["#0f5c4e", "#d9a441"]) +
      lines("Margin and return on equity", [{ n: "Profit margin", v: fy.map(function (i) { return R_[i].pm; }) }, { n: "ROE", v: fy.map(function (i) { return R_[i].roe; }) }], ["#3FA586", "#d9a441"]) +
      (F.N || F.B ? bars("Own funds vs borrowing", [{ n: "Net worth", v: fy.map(function (i) { return v("N", i); }) }, { n: "Borrowing", v: fy.map(function (i) { return v("B", i); }) }], ["#3FA586", "#b9c7c2"]) : "") + "</div>";
    return '<div class="sc"><div class="sch"><h3>Financial study</h3><span class="pill">' + full.length + " full year" + (full.length === 1 ? "" : "s") + (N > full.length ? " + latest part year" : "") + "</span></div>" + head +
      '<div class="fsum"><div><h4>In plain words</h4><p>' + sum.join(" ") + "</p>" + (rc != null || pcg != null ? "<div data-xbox data-xrow><button type='button' class='xbtn' data-x='cagr' aria-expanded='false'>How the yearly growth rates are worked out</button></div>" : "") + "</div><div><h4>Health checks</h4>" + checks + "</div></div>" + charts + "<h4>Year by year</h4>" + tbl + "</div>";
  }


  /* ---------- worked explanations for the yearly table (js/explain.js) ---------- */
  var FX = null;
  function SWK(key) {
    var X = window.IAX, C = FX; if (!C) return { ok: false };
    var per = C.per, v = C.v, R_ = C.R_, F = C.F, w = [], here = "", c = X.cr, n = X.n, b = X.b;
    var lab = function (i) { return esc(per[i].lab); }, salesW = F.useS ? "sales" : F.hasSplit ? "total income" : "revenue";
    var L = C.last, Fi = C.first, multi = C.yrs > 0, part = per.map(function (p, i) { return p.full ? -1 : i; }).filter(function (i) { return i >= 0; });
    var ann = function (i) { return per[i].full ? "" : " × 12 ÷ " + per[i].months + " = " + c(X.rd(v("P", i) * 12 / per[i].months, 2)) + " a year;"; };
    switch (key) {
      case "pm":
        per.forEach(function (p, i) { var R = v("R", i), P = v("P", i); w.push(lab(i) + ": " + (R && P != null ? c(P) + " ÷ " + c(R) + " × 100 = " + b(n(P / R * 100, 1) + "%") + " profit margin" : "not available")); });
        if (R_[L].pm != null) here = "In " + lab(L) + " the company kept ₹" + n(R_[L].pm, 1) + " of every ₹100 of " + salesW + " as profit" + (multi && R_[Fi].pm != null ? ", against ₹" + n(R_[Fi].pm, 1) + " in " + lab(Fi) + (C.tiny ? "." : R_[L].pm > R_[Fi].pm ? ", so the margin widened." : R_[L].pm < R_[Fi].pm ? ", so the margin narrowed." : ".") : ".");
        break;
      case "roe":
        per.forEach(function (p, i) { var P = v("P", i), Nw = v("N", i); w.push(lab(i) + ": " + (P != null && Nw > 0 ? c(P) + ann(i) + (per[i].full ? " ÷ " : " ÷ ") + c(Nw) + " × 100 = " + b(n(R_[i].roe, 1) + "%") + " return on equity (ROE)" : Nw != null && Nw <= 0 ? "net worth is negative, so ROE has no meaning" : "not available")); });
        if (R_[L].roe != null) here = "Latest full-year ROE is " + n(R_[L].roe, 1) + "% (" + lab(L) + "). In the Atlas score, the return on equity power point gives 0 points at 5% and the full 10 at 25% or more." + (multi && R_[Fi].roe != null ? " It was " + n(R_[Fi].roe, 1) + "% in " + lab(Fi) + (R_[L].roe < R_[Fi].roe ? "; a lower ROE means net worth grew faster than profit." : R_[L].roe > R_[Fi].roe ? "; a higher ROE means profit grew faster than net worth." : ".") : "") + (part.length ? " The " + lab(part[0]) + " figure is annualised, which assumes the rest of the year matches that period." : "");
        break;
      case "de":
        per.forEach(function (p, i) { var B = v("B", i), Nw = v("N", i); w.push(lab(i) + ": " + (B != null && Nw > 0 ? c(B) + " ÷ " + c(Nw) + " = " + b(n(B / Nw, 2) + "×") + " debt to equity" : "not available")); });
        if (R_[L].de != null) here = "In " + lab(L) + " the company owed ₹" + n(R_[L].de, 2) + " for every ₹1 of its own funds" + (R_[L].de > 1 ? ", more than its own funds." : R_[L].de > .5 ? ", a moderate level." : ", a low level.") + (multi && R_[Fi].de != null ? " In " + lab(Fi) + " it was " + n(R_[Fi].de, 2) + "×." : "") + (part.length && R_[part[0]].de != null ? " At " + lab(part[0]) + " it was " + n(R_[part[0]].de, 2) + "×." : "");
        break;
      case "roa":
        per.forEach(function (p, i) { var P = v("P", i), A = v("A", i); w.push(lab(i) + ": " + (P != null && A ? c(P) + ann(i) + " ÷ " + c(A) + " × 100 = " + b(n(R_[i].roa, 1) + "%") + " return on assets (ROA)" : "not available")); });
        if (R_[L].roa != null && R_[L].roe != null) here = "In " + lab(L) + " ROA was " + n(R_[L].roa, 1) + "% against ROE of " + n(R_[L].roe, 1) + "%. The gap between the two shows how much borrowing and other liabilities lift the return to shareholders.";
        break;
      case "growth":
        var j = C.full[C.full.indexOf(L) + 1];
        if (j == null) { w.push("Only one full year is shown, so there is no growth figure."); break; }
        [["R", F.useS ? "Sales" : F.hasSplit ? "Total income" : "Revenue"], ["P", "Profit after tax"]].forEach(function (k) {
          var a = v(k[0], L), z = v(k[0], j); if (a == null || !(z > 0)) return; var g = (a / z - 1) * 100;
          w.push(k[1] + ", " + lab(L) + " against " + lab(j) + ": (" + c(a) + " ÷ " + c(z) + " − 1) × 100 = " + b(X.sgn(g, 1) + "%") + " growth, shown rounded as " + X.sgn(g, 0) + "%"); });
        here = "Growth is only shown for full years. A loss in the earlier year gives no growth figure, because a percentage change from a loss has no meaning.";
        break;
      case "cagr":
        if (C.tiny) { w.push("Not worked out: the first full year is under 5% of the latest, too small a base for a fair rate."); break; }
        var yrs = C.yrs;
        [["R", F.useS ? "Sales" : F.hasSplit ? "Total income" : "Revenue", C.rc], ["P", "Profit after tax", C.pcg]].forEach(function (k) {
          if (k[2] == null) return; var a = v(k[0], Fi), z = v(k[0], L);
          w.push(k[1] + ": (" + c(z) + " ÷ " + c(a) + ") ^ (1 ÷ " + yrs + ") − 1 = " + b(n(k[2], 1) + "%") + " a year (CAGR), from " + lab(Fi) + " to " + lab(L) + " (shown rounded as " + Math.round(k[2]) + "%)"); });
        if (C.rc != null && C.pcg != null) here = samePm(C.R_[C.last].pm, C.R_[C.first].pm) ? "Profit grew about as fast as " + (F.useS ? "sales" : "revenue") + ", so margins hardly changed over these years." : C.pcg > C.rc ? "Profit grew faster than " + (F.useS ? "sales" : "revenue") + ", so margins widened over these years." : "Profit grew more slowly than " + (F.useS ? "sales" : "revenue") + ", so margins narrowed over these years.";
        break;
      default: return { ok: false };
    }
    return { work: w, here: here, co: I.name };
  }
  window.__studySWK = function (F) { FX = null; finance(F); return SWK; };

  /* ---------- 3. Subscription & peers ---------- */
  function demand(F) {
    var h = "";
    if (F && F.d && F.d.length === 4) {
      var c = [["QIB (institutions)", F.d[0]], ["NII (HNI)", F.d[1]], ["Retail", F.d[2]], ["Overall", F.d[3]]], mx = Math.max.apply(0, c.map(function (x) { return x[1] || 0; })) || 1;
      h += '<div class="sc"><h3>How strongly it was bid for</h3><p class="small">Times subscribed on the final day, by investor category. Bar length uses a log scale so small and huge numbers both read clearly.</p><div class="sbars">' +
        c.map(function (x) { var w = x[1] ? Math.max(3, Math.log10(1 + x[1]) / Math.log10(1 + mx) * 100) : 0; return '<div class="sb"><span>' + x[0] + '</span><div class="t"><i style="width:' + w + '%"></i></div><b>' + (x[1] == null || isNaN(x[1]) ? "–" : x[1].toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "×") + "</b></div>"; }).join("") + "</div>" +
        '<p class="small">Strong QIB demand usually matters most: these are professional investors who have studied the offer document.</p></div>';
    }
    if (F && F.pe && F.pe.length) {
      h += '<div class="sc"><h3>Listed peers</h3><div class="scroll"><table class="ft"><thead><tr><th>Company</th><th>P/E</th><th>Return on net worth</th></tr></thead><tbody>' +
        F.pe.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + (r[2] && r[2] !== "N/A" ? esc(r[2]) + "%" : "–") + "</td></tr>"; }).join("") +
        "</tbody></table></div><p class='small'>As listed in the offer document. Members see this IPO's own valuation against these peers in the analysis below.</p></div>";
    }
    return h;
  }

  fetch("/financials.json").then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (all) {
    var F = all[I.name];
    box.innerHTML = '<h2 class="sth">Complete study: ' + esc(I.name) + "</h2>" + timeline(F) + finance(F) + demand(F);
    if (window.IAX) IAX.wire(box, SWK);
  });
})();
