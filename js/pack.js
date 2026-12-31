/* IPO Atlas Study Pack: a designed PDF and a multi-sheet Excel workbook for one IPO, built in the browser.
   window.IPOPack.build(name, { member: "Member No. 42" | email, xlsx: true, pdf: true }) -> Promise
   Data: /data.json, /financials.json, /lead-managers.json, /updates.json, /symbols.json (all public).
   Libraries are self-hosted in /js/vendor and loaded only when a pack is made. */
(function () {
  var MO = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var HOL = ["01-26", "05-01", "08-15", "10-02", "12-25"];
  var CACHE = null;
  var GREEN = [13, 43, 39], TEAL = [31, 122, 99], GOLD = [217, 164, 65], MINT = [227, 244, 236], GREY = [91, 122, 114];

  function load(src) {
    return new Promise(function (ok, no) {
      if (document.querySelector('script[data-v="' + src + '"]')) return ok();
      var s = document.createElement("script"); s.src = src; s.async = true; s.dataset.v = src; s.onload = ok; s.onerror = function () { no(new Error("load " + src)); }; document.head.appendChild(s);
    });
  }
  function data() {
    if (CACHE) return Promise.resolve(CACHE);
    var j = function (u) { return fetch(u, { cache: "no-cache" }).then(function (r) { return r.json(); }).catch(function () { return {}; }); };
    return Promise.all([j("/data.json"), j("/financials.json"), j("/lead-managers.json"), j("/updates.json"), j("/symbols.json"), j("/about.json")]).then(function (r) {
      CACHE = { D: r[0], F: r[1], LM: r[2], U: (r[3] && r[3].items) || [], SY: r[4], AB: r[5] || {} }; return CACHE;
    });
  }
  var pd = function (s) {
    if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = /([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})/.exec(s); return m ? new Date(+m[3], MO[m[1]], +m[2]) : null;
  };
  var nextwd = function (d) { var x = new Date(d); do { x.setDate(x.getDate() + 1); var md = String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); if (x.getDay() % 6 && HOL.indexOf(md) < 0) break; } while (true); return x; };
  var fd = function (d) { return d ? d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "–"; };
  var rs = function (v, dp) { if (v == null || !isFinite(v)) return "–"; return (v < 0 ? "-" : "") + "INR " + Math.abs(v).toLocaleString("en-IN", { maximumFractionDigits: dp == null ? 2 : dp, minimumFractionDigits: 0 }); };
  var num = function (v, dp) { return v == null || !isFinite(v) ? "–" : (+v).toLocaleString("en-IN", { maximumFractionDigits: dp == null ? 2 : dp }); };
  var pc = function (v, dp) { return v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : "") + (+v).toFixed(dp == null ? 1 : dp) + "%"; };
  var pl = function (v) { return v == null || !isFinite(v) ? "–" : (+v).toFixed(1) + "%"; };
  var safe = function (s) { return String(s == null ? "" : s).replace(/₹\s*/g, "INR ").replace(/\bRs\.?\s*/g, "INR ").replace(/[–—]/g, "-").replace(/~\s*/g, "about ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x00-\xFF]/g, ""); };

  /* ---------- the facts for one IPO ---------- */
  function facts(name, C) {
    var D = C.D, u = (D.upcoming || []).filter(function (x) { return x.name === name; })[0], l = (D.listed || []).filter(function (x) { return x.name === name; })[0],
      p = (D.pipeline || []).filter(function (x) { return x.name === name; })[0], F = C.F[name] || null, lm = C.LM[name] || {};
    var t = (F && F.t) || {}, I = { name: name, F: F, lm: lm, asof: window.IA ? IA.fmtTime(D.updated_at || D.as_of || "") : (D.updated_at || D.as_of || "") };
    if (u) { I.kind = "calendar"; I.status = u.status; I.sector = u.sector; I.ind = u.ind; I.band = u.band; I.price = u.upper; I.lot = u.lot; I.size = u.size; I.sub = u.sub;
      I.open = pd(u.open) || pd(t.O); I.close = pd(u.close) || pd(t.C); I.listing = pd(u.listing) || pd(t.L); }
    else if (l) { I.kind = "listed"; I.status = "Listed"; I.sector = l.sector; I.price = l.issue; I.issue = l.issue; I.lg = l.lg; I.cmp = l.cmp; I.ret = l.ret; I.listing = pd(l.date) || pd(t.L); I.open = pd(t.O); I.close = pd(t.C); }
    else if (p) { I.kind = "pipeline"; I.status = p.stage || "In the pipeline"; I.sector = p.sector; I.size = p.size; I.note = p.note; I.src = p.source; }
    I.allot = pd(t.A) || (I.close ? nextwd(I.close) : null);
    I.refund = I.allot ? nextwd(I.allot) : null;
    I.minAmt = I.lot && I.price ? I.lot * I.price : null;
    var seenK = {}; /* keep only the newest subscription/price update, so one-off news is not pushed out */
    I.news = C.U.filter(function (x) { return x.name === name; }).sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); })
      .filter(function (x) { var k = /subscri|price/i.test(x.kind + " " + x.text.slice(0, 40)) ? "rep" : null; if (!k) return true; if (seenK[k]) return false; seenK[k] = 1; return true; }).slice(0, 6);
    var s = C.SY[name]; I.sym = s && typeof s === "object" ? (s.nse ? "NSE: " + s.nse : s.bse ? "BSE: " + s.bse : "") : s ? "NSE: " + s : "";
    I.fin = F && F.p && F.R ? finance(F) : null;
    I.about = (C.AB || {})[name] || null;
    return I;
  }
  function finance(F0) {
    var n = F0.R.length, O = F0.O || null, S = [], T = [], X = [];
    for (var i = 0; i < n; i++) {
      var o = O && O[i] != null ? O[i] : null, t = F0.I && F0.I[i] != null ? F0.I[i] : null;
      if (t == null) t = (O && o != null && F0.R[i] === o) ? null : F0.R[i];
      S.push(o); T.push(t); X.push(o != null && t != null ? Math.round((t - o) * 100) / 100 : null);
    }
    var fyFlags = String(F0.p).split(",").map(function (p) { return /-Mar-/.test(p); });
    var useS = !!O && S.every(function (o, i) { return !fyFlags[i] || o != null || T[i] == null; });
    var R = S.map(function (o, i) { return useS ? (o != null ? o : T[i]) : (T[i] != null ? T[i] : o); });
    var per = String(F0.p).split(",").map(function (s) { var m = /(\d{2})-([A-Z][a-z]{2})-(\d{2})/.exec(s) || []; return { m: MO[m[2]], y: 2000 + (+m[3]), raw: s }; });
    var cnt = {}; per.forEach(function (p) { cnt[p.m] = (cnt[p.m] || 0) + 1; });
    var fyM = per.filter(function (p) { return p.m === 2; }).length ? 2 : +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (+b === per[per.length - 1].m) - (+a === per[per.length - 1].m); })[0];
    per.forEach(function (p) { p.full = p.m === fyM; p.months = ((p.m - fyM + 12) % 12) || 12; p.lab = p.full ? (fyM === 2 ? "FY" : "CY") + String(p.y).slice(2) : MN[p.m] + "-" + String(p.y).slice(2) + " (" + p.months + "m)"; });
    var v = function (k, i) { return k === "S" ? S[i] : k === "T" ? T[i] : k === "X" ? X[i] : k === "R" ? R[i] : (F0[k] && F0[k][i] != null ? F0[k][i] : null); };
    var rat = per.map(function (p, i) { var ann = 12 / p.months, Rv = R[i], Pt = v("P", i), Nw = v("N", i), B = v("B", i), A = v("A", i);
      return { pm: Rv ? Pt / Rv * 100 : null, roe: Nw > 0 && Pt != null ? Pt * ann / Nw * 100 : null, de: Nw > 0 && B != null ? B / Nw : null, roa: A && Pt != null ? Pt * ann / A * 100 : null,
        oiT: X[i] != null && T[i] ? X[i] / T[i] * 100 : null, oiP: X[i] != null && Pt ? X[i] / Pt * 100 : null }; });
    var full = []; per.forEach(function (p, i) { if (p.full) full.push(i); });
    var yo = function (k, i) { var j = full[full.indexOf(i) + 1]; if (!per[i].full || j == null) return null; var a = v(k, i), b = v(k, j); return a != null && b != null && b > 0 ? (a / b - 1) * 100 : null; };
    return { per: per, v: v, rat: rat, yo: yo, hasSplit: !!O, useS: useS, n: n, oi: F0.oi, src: F0.split_src };
  }
  var fileBase = function (name) { return "IPO-Atlas-" + name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-Study"; };
  function save(blob, fname) {
    var a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = fname; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }

  /* ---------- PDF ---------- */
  /* automatic gist when about.json has no entry: built only from the facts on file */
  function autoGist(I) {
    var f = I.fin, pts = [], g = I.name + (I.ind ? " operates in " + I.ind.toLowerCase() : " is a listed-issue company") + (I.sector ? ", within the " + I.sector.toLowerCase().replace(/&/g, "and") + " sector" : "") + ".";
    if (f) {
      var fi = []; f.per.forEach(function (p, i) { if (p.full) fi.push(i); });
      var a = fi[0], b = fi[1];
      if (a != null) {
        var Ra = f.v("R", a), Pa = f.v("P", a), gr = f.yo("R", a);
        pts.push(["Scale", "In " + f.per[a].lab + ", " + (f.useS ? "sales were" : "revenue was") + " INR " + num(Ra, 0) + " crore" + (gr != null ? " (" + (gr >= 0 ? "up " : "down ") + Math.abs(gr).toFixed(0) + "% on the previous year)" : "") + " and profit after tax was INR " + num(Pa, 0) + " crore" + (f.rat[a].pm != null ? ", a profit margin of " + pl(f.rat[a].pm) : "") + "."]);
        if (f.rat[a].de != null) pts.push(["Balance sheet", "Borrowing was " + f.rat[a].de.toFixed(2) + " times net worth, which stood at INR " + num(f.v("N", a), 0) + " crore."]);
        if (f.rat[a].oiP != null && f.rat[a].oiP > 15) pts.push(["Watch", "Other income made up " + pl(f.rat[a].oiP) + " of profit in " + f.per[a].lab + "."]);
      }
    }
    if (I.kind === "pipeline" && I.note) { g = I.name + ": " + I.note.replace(/\s*;\s*/g, "; "); if (!/[.]$/.test(g)) g += "."; }
    return { gist: g, points: pts, auto: true };
  }
  function valuation(I) {
    var A = I.about, f = I.fin; if (!A || !A.mcap || !f) return null;
    var fi = []; f.per.forEach(function (p, i) { if (p.full) fi.push(i); });
    var P = fi.length ? f.v("P", fi[0]) : null, o = { mcap: A.mcap, pe: P > 0 ? A.mcap / P : null, peLab: fi.length ? f.per[fi[0]].lab : "" };
    if (!f.per[0].full && f.v("P", 0) > 0) { o.peAnn = A.mcap / (f.v("P", 0) * 12 / f.per[0].months); o.annLab = f.per[0].lab.replace(/ \(.*/, ""); }
    return o;
  }
  async function pdf(I, opt) {
    await load("/js/vendor/jspdf.umd.min.js"); await load("/js/vendor/jspdf.plugin.autotable.min.js");
    var doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" }), W = 210, M = 14, CW = W - 2 * M, BOT = 282, y;
    var INK = [13, 43, 39], LINE = [217, 228, 224];
    var font = function (st, sz, col) { doc.setFont("helvetica", st || "normal"); doc.setFontSize(sz); doc.setTextColor.apply(doc, col || INK); };
    var wrap = function (t, w) { /* measured word wrap: never runs past w */
      var out = [], cur = ""; safe(t).split(/\s+/).forEach(function (wd) { var tr = cur ? cur + " " + wd : wd; if (doc.getTextWidth(tr) <= w || !cur) cur = tr; else { out.push(cur); cur = wd; } }); if (cur) out.push(cur); return out; };
    var LH = function (sz) { return sz * 0.42; };
    var need = function (h) { if (y + h > BOT) { doc.addPage(); y = 18; } };
    var head = { fillColor: INK, textColor: 255, fontStyle: "bold", fontSize: 8, cellPadding: { top: 1.6, bottom: 1.6, left: 2, right: 2 } };
    var body = { fontSize: 8, textColor: INK, cellPadding: { top: 1.5, bottom: 1.5, left: 2, right: 2 }, lineColor: LINE, lineWidth: 0.1, overflow: "linebreak", valign: "middle" };
    var at = function (o) { doc.autoTable(Object.assign({ theme: "grid", headStyles: head, styles: body, margin: { left: M, right: M, bottom: 18, top: 16 }, alternateRowStyles: { fillColor: [246, 250, 248] } }, o)); return doc.lastAutoTable.finalY; };
    var h2 = function (t, minBelow) { need(10 + (minBelow || 18)); font("bold", 11.5, INK); doc.text(safe(t), M, y); doc.setDrawColor.apply(doc, GOLD); doc.setLineWidth(0.6); doc.line(M, y + 1.5, M + 18, y + 1.5); y += 5.5; };
    var note = function (t, sz) { font("normal", sz || 7.2, GREY); var L = wrap(String(t).replace(/(\d) cr\b/g, "$1 crore"), CW); need(L.length * LH(sz || 7.2) + 1); doc.text(L, M, y + 2.6); y += L.length * LH(sz || 7.2) * 1.15 + 3; };
    var right = function (d) { if (d.column.index > 0) d.cell.styles.halign = "right"; };

    /* ---- cover band ---- */
    doc.setFillColor.apply(doc, INK); doc.rect(0, 0, W, 40, "F"); doc.setFillColor.apply(doc, GOLD); doc.rect(0, 40, W, 1.2, "F");
    doc.setFont("times", "bold"); doc.setFontSize(13); doc.setTextColor(255); doc.text("IPO", M, 11); doc.setTextColor.apply(doc, GOLD); doc.text("Atlas", M + 9.2, 11);
    font("bold", 7, GOLD); doc.text("STUDY PACK", W - M, 11, { align: "right" });
    doc.setFont("times", "bold"); doc.setFontSize(20); doc.setTextColor(255); var tl = wrap(I.name, CW); doc.text(tl[0], M, 23);
    font("normal", 8.5, [207, 227, 220]); doc.text(safe([I.sector, I.ind, I.status, I.sym].filter(Boolean).join("   |   ")), M, 30);
    font("normal", 6.8, [170, 200, 190]); doc.text(safe("Prepared " + new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + "   |   data as of " + String(I.asof).replace("T", " ").replace("+05:30", " IST") + (opt.member ? "   |   for " + opt.member : "")), M, 36);
    y = 48;

    /* ---- about the company (gist) ---- */
    var A = I.about || autoGist(I), pts = A.points || [];
    font("bold", 9.2, INK); var gl = wrap(A.gist, CW - 10);
    var rows = pts.map(function (p) { font("normal", 8, INK); return { k: p[0], L: wrap(p[1], CW - 40) }; });
    var boxH = 9 + gl.length * LH(9.2) * 1.2 + rows.reduce(function (a, r) { return a + r.L.length * LH(8) * 1.2 + 1.6; }, 0) + (A.src ? 5 : 1) + 2;
    doc.setFillColor.apply(doc, MINT); doc.roundedRect(M, y, CW, boxH, 2, 2, "F"); doc.setFillColor.apply(doc, TEAL); doc.rect(M, y, 1.4, boxH, "F");
    font("bold", 7, TEAL); doc.text("ABOUT THE COMPANY", M + 5, y + 5.2);
    var yy = y + 10; font("bold", 9.2, INK); gl.forEach(function (l) { doc.text(l, M + 5, yy); yy += LH(9.2) * 1.2; }); yy += 1.2;
    rows.forEach(function (r) { font("bold", 7.6, TEAL); doc.text(safe(r.k), M + 5, yy); font("normal", 8, INK); r.L.forEach(function (l, i) { doc.text(l, M + 35, yy + i * LH(8) * 1.2); }); yy += r.L.length * LH(8) * 1.2 + 1.6; });
    if (A.src) { font("italic", 6.4, GREY); doc.text(safe((A.auto ? "" : "Source: ") + A.src), M + 5, y + boxH - 2.6); }
    else if (A.auto) { font("italic", 6.4, GREY); doc.text("Summary built from the figures in this pack.", M + 5, y + boxH - 2.6); }
    y += boxH + 5;

    /* ---- KPI tiles ---- */
    var V = valuation(I), K = [];
    if (I.kind === "calendar") K = [["Price band", safe(I.band || "TBA")], ["Min. application", rs(I.minAmt, 0)], ["Issue size", I.size ? rs(I.size, 0) + " cr" : "–"], ["Market cap (upper band)", V ? rs(V.mcap, 0) + " cr" : "–"], ["P/E " + (V && V.peLab ? V.peLab + " (post-issue)" : ""), V && V.pe ? num(V.pe, 0) + "x" : "–"], ["Subscription", I.sub != null ? num(I.sub) + "x" : "–"]];
    else if (I.kind === "listed") K = [["Issue price", rs(I.issue)], ["Listing-day gain", pc(I.lg)], ["Latest (not live)", rs(I.cmp)], ["Return since issue", pc(I.ret)]].concat(V ? [["Market cap (issue)", rs(V.mcap, 0) + " cr"], ["P/E " + V.peLab, V.pe ? num(V.pe, 0) + "x" : "–"]] : []);
    else K = [["Stage", safe(I.status)], ["Issue size", I.size ? rs(I.size, 0) + " cr" : "Not announced"]];
    K = K.filter(function (k) { return k[1] !== "–" || /Price|Issue|Subscription/.test(k[0]); });
    var tw = (CW - (K.length - 1) * 2.5) / K.length;
    K.forEach(function (k, i) { var x = M + i * (tw + 2.5); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.25); doc.setFillColor(255, 255, 255); doc.roundedRect(x, y, tw, 15, 1.5, 1.5, "FD");
      font("normal", 6.3, GREY); doc.text(wrap(k[0], tw - 4)[0], x + 2.5, y + 5); font("bold", K.length > 4 ? 10 : 11, INK); doc.text(wrap(k[1], tw - 4)[0], x + 2.5, y + 11.5); });
    y += 15 + (V && V.peAnn ? 3.5 : 6);
    if (V && V.peAnn) { font("italic", 6.4, GREY); doc.text(safe("Market cap is after the issue, at the top of the price band. P/E = market cap / " + V.peLab + " profit. On profit for the period to " + V.annLab + ", annualised, the P/E is about " + num(V.peAnn, 0) + " times."), M, y); y += 5; }

    /* ---- issue details | timeline, side by side ---- */
    var det = [];
    if (I.lot) det.push(["Lot size", I.lot + " shares"]);
    if (A.issue) det.push(["Structure", safe(A.issue)]);
    if (I.lm && (I.lm.lm || []).length) det.push(["Lead managers", safe(I.lm.lm.join(", "))]);
    if (I.lm && I.lm.reg) det.push(["Registrar", safe(I.lm.reg)]);
    if (I.kind === "pipeline" && I.note && !I.about) det.push(["Note", safe(I.note)]);
    var tim = (I.open || I.listing) ? [["Bidding opens", fd(I.open)], ["Bidding closes", fd(I.close)], ["Allotment", fd(I.allot)], ["Refunds / demat credit", fd(I.refund)], ["Listing", fd(I.listing)]] : [];
    if (det.length || tim.length) {
      var half = (CW - 6) / 2, y0 = y, yl = y, yr = y;
      need(40); y += 2;
      y0 = y;
      var sub = function (t, x) { font("bold", 9.5, INK); doc.text(t, x, y0); doc.setDrawColor.apply(doc, GOLD); doc.setLineWidth(0.5); doc.line(x, y0 + 1.3, x + 12, y0 + 1.3); };
      if (det.length) { sub("Issue details", M); yl = at({ startY: y0 + 3, body: det, margin: { left: M, right: W - M - half, bottom: 18 }, tableWidth: half, columnStyles: { 0: { cellWidth: 26, textColor: GREY }, 1: { fontStyle: "bold" } }, showHead: "never" }); }
      if (tim.length) { var x2 = det.length ? M + half + 6 : M; sub("Timeline (T+3)", x2); yr = at({ startY: y0 + 3, body: tim, margin: { left: x2, right: W - x2 - (det.length ? half : CW), bottom: 18 }, tableWidth: det.length ? half : CW, columnStyles: { 0: { cellWidth: 34, textColor: GREY }, 1: { fontStyle: "bold" } }, showHead: "never" }); }
      y = Math.max(yl, yr) + 6;
    }
    /* updates */
    if (I.news.length) {
      h2("Latest updates (with sources)", 22);
      y = at({ startY: y, head: [["When", "Update", "Source"]], body: I.news.slice(0, 4).map(function (x) { return [String(x.time).replace("T", " ").slice(5, 16).replace(/^(\d\d)-(\d\d)/, "$2/$1"), safe(x.text), safe(x.src || "")]; }), columnStyles: { 0: { cellWidth: 20 }, 2: { cellWidth: 26 } }, styles: Object.assign({}, body, { fontSize: 7.4 }) }) + 6;
    }
    /* ---- subscription ---- */
    if (I.F && I.F.d) {
      h2("Subscription by category (times)", 12);
      y = at({ startY: y, head: [["QIB", "NII", "Retail", "Total"]], body: [I.F.d.map(function (x) { return num(x); })], styles: Object.assign({}, body, { halign: "center", fontStyle: "bold" }), headStyles: Object.assign({}, head, { halign: "center" }) }) + 6;
    }
    /* ---- financials ---- */
    if (I.fin) {
      var fr0, f = I.fin, P = f.per, fc = 46, oc = (CW - fc) / P.length, cs = { 0: { cellWidth: fc } };
      h2("Restated financials (INR crore)", (fr0 = 12 + 7.4 * 8));
      var line = function (lab, k) { if (!P.some(function (_, i) { return f.v(k, i) != null; })) return null; return [lab].concat(P.map(function (_, i) { var x = f.v(k, i), g = f.yo(k, i); return num(x) + (g != null ? "\n" + pc(g, 0) : ""); })); };
      var fr = (f.hasSplit ? [line("Sales (from operations)", "S"), line("Other income", "X"), line("Total income", "T")] : [line("Revenue / total income", "R")])
        .concat([line("Profit after tax", "P"), line("Net worth", "N"), line("Total borrowing", "B"), line("Total assets", "A")]).filter(Boolean);
      y = at({ startY: y, head: [["INR crore"].concat(P.map(function (p) { return p.lab; }))], body: fr, columnStyles: cs, didParseCell: function (d) { right(d); if (d.section === "head" && d.column.index > 0) d.cell.styles.halign = "right"; },
        willDrawCell: function (d) { if (d.section === "body" && d.column.index > 0 && /\n/.test(d.cell.raw)) { d.cell.text = [d.cell.text[0]]; } },
        didDrawCell: function (d) { if (d.section === "body" && d.column.index > 0 && /\n/.test(d.cell.raw)) { var g = String(d.cell.raw).split("\n")[1]; font("normal", 6.2, /^-/.test(g) ? [190, 70, 50] : TEAL); doc.text(g, d.cell.x + d.cell.width - 2, d.cell.y + d.cell.height - 1.2, { align: "right" }); } },
        bodyStyles: { minCellHeight: 7.2 } }) + 1;
      note("Small figures: growth over the previous full year. Part-year columns (e.g. 6m) are not comparable with full years. " + (f.src ? "Source: " + f.src + "." : "Source: offer document (restated)."));
      /* charts */
      var fullI = []; P.forEach(function (p, i) { if (p.full) fullI.push(i); }); fullI = fullI.slice(0, 4).reverse();
      if (fullI.length) {
        h2("At a glance", 42); var cy = y + 2, cwid = (CW - 8) / 2;
        var chart = function (x0, title, k, col) {
          var vals = fullI.map(function (i) { return f.v(k, i); }), mx = Math.max.apply(null, vals.map(function (v) { return Math.abs(v || 0); }).concat([1])), h = 30, base = cy + 6 + h;
          doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.25); doc.roundedRect(x0, cy - 3, cwid, h + 15, 1.5, 1.5, "S");
          font("bold", 8, INK); doc.text(title, x0 + 3, cy + 1.5);
          var bw = Math.min(18, (cwid - 10) / vals.length - 6), gap = (cwid - vals.length * bw) / (vals.length + 1);
          doc.setDrawColor.apply(doc, LINE); doc.line(x0 + 3, base, x0 + cwid - 3, base);
          vals.forEach(function (v, j) { var bh = v == null ? 0 : Math.abs(v) / mx * (h - 10), bx = x0 + gap + j * (bw + gap);
            doc.setFillColor.apply(doc, v != null && v < 0 ? [212, 85, 63] : col); if (bh) doc.rect(bx, base - bh, bw, bh, "F");
            font("bold", 6.8, INK); doc.text(num(v, 0), bx + bw / 2, base - bh - 1.2, { align: "center" }); font("normal", 6.5, GREY); doc.text(P[fullI[j]].lab, bx + bw / 2, base + 3.6, { align: "center" }); });
        };
        chart(M, (f.useS ? "Sales" : "Revenue / total income") + " (INR crore)", "R", TEAL); chart(M + cwid + 8, "Profit after tax (INR crore)", "P", GOLD);
        y = cy + 30 + 18;
      }
      /* ratios */
      h2("Key ratios", 30);
      var rr = function (lab, k, fmt) { return [lab].concat(f.rat.map(function (r) { return fmt(r[k]); })); };
      var rrows = [rr(f.useS ? "Profit margin (PAT / sales)" : "Profit margin (PAT / revenue)", "pm", pl), rr("Return on equity (annualised)", "roe", pl), rr("Return on assets (annualised)", "roa", pl), rr("Debt to equity (x)", "de", function (x) { return x == null ? "–" : x.toFixed(2); })];
      if (f.hasSplit) rrows.push(rr("Other income / total income", "oiT", pl), rr("Other income / profit", "oiP", pl));
      y = at({ startY: y, head: [["Ratio"].concat(P.map(function (p) { return p.lab; }))], body: rrows, columnStyles: cs, didParseCell: function (d) { right(d); if (d.section === "head" && d.column.index > 0) d.cell.styles.halign = "right"; } }) + 1;
      if (f.oi) note("About other income: " + f.oi, 7.4);
      y += 2;
    } else { h2("Financials", 10); note("Restated financials are not available yet. They are added once the offer document is filed with SEBI.", 8); }
    /* peers */
    if (I.F && I.F.pe && I.F.pe.length) {
      h2("Listed peers (from the offer document)", 20);
      var vp = V && V.pe ? [[I.name + " (this IPO, post-issue, upper band)", num(V.pe, 0), "–"]] : [];
      y = at({ startY: y, head: [["Company", "P/E (x)", "Return on net worth (%)"]], body: I.F.pe.map(function (p) { return [safe(p[0]), p[1] || "–", p[2] || "–"]; }).concat(vp), columnStyles: { 0: { cellWidth: CW - 70 }, 1: { cellWidth: 30 }, 2: { cellWidth: 40 } },
        didParseCell: function (d) { right(d); if (d.section === "head" && d.column.index > 0) d.cell.styles.halign = "right"; if (d.section === "body" && vp.length && d.row.index === I.F.pe.length) { d.cell.styles.fontStyle = "bold"; d.cell.styles.fillColor = MINT; } } }) + 6;
    }
    need(12); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.2); doc.line(M, y, W - M, y); y += 1.5;
    note("Prepared by IPO Atlas (ipoatlas.in), run by Sinha & Sinha Associates, Kolkata, from offer documents, exchange data as reported and named news sources. Prices are as of the data time shown and are not live. Ratios are IPO Atlas calculations from the restated figures. Information and education only, not investment advice or a recommendation to apply, buy or sell. IPO Atlas is not registered with SEBI as a research analyst or investment adviser. No grey market premium (GMP) is used.", 6.8);

    var pages = doc.getNumberOfPages();
    for (var pg = 1; pg <= pages; pg++) {
      doc.setPage(pg); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.2); doc.line(M, 286, W - M, 286);
      font("normal", 6.5, GREY); doc.text(safe("IPO Atlas Study Pack  |  " + I.name + (opt.member ? "  |  " + opt.member : "") + "  |  ipoatlas.in  |  Information only, not investment advice"), M, 290.5);
      doc.text(pg + " / " + pages, W - M, 290.5, { align: "right" });
    }
    save(doc.output("blob"), fileBase(I.name) + ".pdf");
  }

  /* ---------- Excel ---------- */
  async function xlsx(I, opt) {
    await load("/js/vendor/exceljs.min.js");
    var wb = new window.ExcelJS.Workbook(); wb.creator = "IPO Atlas"; wb.created = new Date();
    var HF = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0D2B27" } }, HFont = { bold: true, color: { argb: "FFFFFFFF" } }, TF = { bold: true, size: 14, color: { argb: "FF0D2B27" } };
    var thin = { style: "thin", color: { argb: "FFD9E4E0" } }, box = { top: thin, left: thin, bottom: thin, right: thin };
    var title = function (ws, t, sub) { ws.getCell("A1").value = "IPO Atlas · " + t; ws.getCell("A1").font = TF; ws.getCell("A2").value = sub; ws.getCell("A2").font = { italic: true, color: { argb: "FF5B7A72" } }; ws.getRow(3).getCell(1).value = " "; };
    var hdr = function (row) { row.eachCell(function (c) { c.fill = HF; c.font = HFont; c.border = box; c.alignment = { vertical: "middle" }; }); };
    var grid = function (ws, r1, r2, c2) { for (var r = r1; r <= r2; r++) for (var c = 1; c <= c2; c++) ws.getRow(r).getCell(c).border = box; };
    var col = function (n) { return String.fromCharCode(64 + n); };
    var asof = String(I.asof).replace("T", " ").replace("+05:30", " IST");

    /* Summary */
    var s = wb.addWorksheet("Summary", { views: [{ state: "frozen", ySplit: 3 }] });
    title(s, I.name, "Study Pack · data as of " + asof + (opt.member ? " · prepared for " + opt.member : ""));
    s.columns = [{ width: 46 }, { width: 34 }];
    var r = 4; hdr(s.addRow(["Item", "Value"])); r++;
    var put = function (k, v, fmt) { var row = s.addRow([k, v]); if (fmt) row.getCell(2).numFmt = fmt; r = row.number + 1; return row; };
    put("Company", I.name); put("Sector", [I.sector, I.ind].filter(Boolean).join(" · ")); put("Status", I.status || ""); if (I.sym) put("Exchange symbol", I.sym);
    if (I.kind === "calendar") {
      put("Price band", I.band || "TBA"); var prR = put("Upper price (INR per share)", I.price || null, "#,##0.00").number; var ltR = put("Lot size (shares)", I.lot || null, "#,##0").number;
      var mr = put("Minimum application (INR, 1 lot at upper price)", null, "#,##0"); mr.getCell(2).value = { formula: "IFERROR(B" + prR + "*B" + ltR + ",\"\")", result: I.minAmt || undefined };
      put("Issue size (INR crore)", I.size || null, "#,##0.00"); put("Subscription, latest (times)", I.sub != null ? I.sub : null, "0.00");
    }
    if (I.kind === "listed") {
      var irR = put("Issue price (INR)", I.issue, "#,##0.00").number; put("Listing-day gain (%)", I.lg != null ? I.lg / 100 : null, "0.0%");
      var crR = put("Latest price (INR, as of " + asof + ", not live)", I.cmp, "#,##0.00").number;
      var rt = put("Return since issue (%)", null, "0.0%"); rt.getCell(2).value = { formula: "IFERROR(B" + crR + "/B" + irR + "-1,\"\")", result: I.ret != null ? I.ret / 100 : undefined };
    }
    if (I.kind === "pipeline") { put("Stage", I.status); put("Issue size (INR crore)", I.size || "Not announced"); put("Note", I.note || ""); }
    if (I.lm && (I.lm.lm || []).length) put("Lead managers", I.lm.lm.join(", ")); if (I.lm && I.lm.reg) put("Registrar", I.lm.reg);
    grid(s, 4, r - 1, 2); s.getColumn(2).alignment = { horizontal: "left", wrapText: true };
    s.addRow([]); s.addRow(["Information and education only; not investment advice. IPO Atlas is not SEBI-registered. ipoatlas.in"]).getCell(1).font = { italic: true, color: { argb: "FF5B7A72" } };

    /* Financials + Ratios (with formulas) */
    if (I.fin) {
      var fr0, f = I.fin, P = f.per, n = P.length;
      var fs = wb.addWorksheet("Financials", { views: [{ state: "frozen", xSplit: 1, ySplit: 4 }] });
      title(fs, "Restated financials (INR crore)", f.src || "Restated figures from the offer document");
      fs.columns = [{ width: 34 }].concat(P.map(function () { return { width: 14 }; }));
      hdr(fs.addRow(["INR crore"].concat(P.map(function (p) { return p.lab; })))); /* row 4 */
      var mrow = fs.addRow(["Months in period"].concat(P.map(function (p) { return p.months; }))); mrow.font = { color: { argb: "FF5B7A72" } }; var MR = mrow.number;
      var R = {}, rowNo = MR + 1;
      var addL = function (key, lab, k) { if (!P.some(function (_, i) { return f.v(k, i) != null; })) return; var row = fs.addRow([lab].concat(P.map(function (_, i) { var x = f.v(k, i); return x == null ? null : x; }))); for (var c = 2; c <= n + 1; c++) row.getCell(c).numFmt = "#,##0.00"; R[key] = row.number; rowNo = row.number + 1; };
      if (f.hasSplit) {
        addL("S", "Sales (revenue from operations)", "S"); addL("T", "Total income", "T");
        if (R.S && R.T) { var orow = fs.addRow(["Other income (= total income − sales)"]); for (var c2 = 2; c2 <= n + 1; c2++) { var L = col(c2); orow.getCell(c2).value = { formula: "IF(AND(ISNUMBER(" + L + R.S + "),ISNUMBER(" + L + R.T + "))," + L + R.T + "-" + L + R.S + ",\"\")" }; orow.getCell(c2).numFmt = "#,##0.00"; } R.X = orow.number; rowNo = orow.number + 1; }
      } else addL("R", "Revenue / total income", "R");
      addL("P", "Profit after tax", "P"); addL("N", "Net worth", "N"); addL("B", "Total borrowing", "B"); addL("A", "Total assets", "A");
      grid(fs, 4, rowNo - 1, n + 1);
      fs.addRow([]); fs.addRow(["Part-year columns are not comparable with full years. Other income is worked out by formula from the two rows above it."]).getCell(1).font = { italic: true, color: { argb: "FF5B7A72" } };
      if (f.oi) fs.addRow(["About other income: " + f.oi]).getCell(1).font = { color: { argb: "FF3D5A53" } };

      var rs_ = wb.addWorksheet("Ratios", { views: [{ state: "frozen", xSplit: 1, ySplit: 4 }] });
      title(rs_, "Ratios (live formulas from the Financials sheet)", "Change a number on Financials and these update");
      rs_.columns = [{ width: 40 }].concat(P.map(function () { return { width: 14 }; }));
      hdr(rs_.addRow(["Ratio"].concat(P.map(function (p) { return p.lab; }))));
      var base = f.hasSplit ? (f.useS ? "S" : "T") : "R", rN = 5;
      var addR = function (lab, fx, fmt) { var row = rs_.addRow([lab]); for (var c = 2; c <= n + 1; c++) { var L = col(c); var expr = fx(L); if (expr) { row.getCell(c).value = { formula: expr }; row.getCell(c).numFmt = fmt; } } rN = row.number + 1; };
      var F_ = function (k, L) { return "Financials!" + L + R[k]; }, Mo = function (L) { return "Financials!" + L + MR; };
      if (R[base] && R.P) addR(base === "S" ? "Profit margin (PAT ÷ sales)" : "Profit margin (PAT ÷ revenue)", function (L) { return "IFERROR(" + F_("P", L) + "/" + F_(base, L) + ",\"\")"; }, "0.0%");
      if (R.P && R.N) addR("Return on equity, annualised", function (L) { return "IFERROR(IF(" + F_("N", L) + "<=0,\"\"," + F_("P", L) + "*12/" + Mo(L) + "/" + F_("N", L) + "),\"\")"; }, "0.0%");
      if (R.P && R.A) addR("Return on assets, annualised", function (L) { return "IFERROR(" + F_("P", L) + "*12/" + Mo(L) + "/" + F_("A", L) + ",\"\")"; }, "0.0%");
      if (R.B && R.N) addR("Debt to equity (x)", function (L) { return "IFERROR(IF(" + F_("N", L) + "<=0,\"\"," + F_("B", L) + "/" + F_("N", L) + "),\"\")"; }, "0.00");
      if (R.X && R.T) addR("Other income as % of total income", function (L) { return "IFERROR(" + F_("X", L) + "/" + F_("T", L) + ",\"\")"; }, "0.0%");
      if (R.X && R.P) addR("Other income as % of profit", function (L) { return "IFERROR(" + F_("X", L) + "/" + F_("P", L) + ",\"\")"; }, "0.0%");
      /* growth over previous full year (only between full-year columns) */
      var fullC = []; P.forEach(function (p, i) { if (p.full) fullC.push(i + 2); });
      if (R[base]) addR((base === "S" ? "Sales" : "Revenue") + " growth vs previous full year", function (L) { var c = L.charCodeAt(0) - 64, k = fullC.indexOf(c), prev = fullC[k + 1]; return k < 0 || prev == null ? null : "IFERROR(" + F_(base, L) + "/" + F_(base, col(prev)) + "-1,\"\")"; }, "0.0%");
      if (R.P) addR("Profit growth vs previous full year", function (L) { var c = L.charCodeAt(0) - 64, k = fullC.indexOf(c), prev = fullC[k + 1]; return k < 0 || prev == null ? null : "IFERROR(IF(OR(" + F_("P", col(prev)) + "<=0," + F_("P", L) + "<0),\"\"," + F_("P", L) + "/" + F_("P", col(prev)) + "-1),\"\")"; }, "0.0%");
      grid(rs_, 4, rN - 1, n + 1);
      rs_.addRow([]); rs_.addRow(["Annualised = part-year profit × 12 ÷ months in the period. Growth compares full years only."]).getCell(1).font = { italic: true, color: { argb: "FF5B7A72" } };
    }
    /* Peers */
    if (I.F && I.F.pe && I.F.pe.length) {
      var ps = wb.addWorksheet("Peers"); title(ps, "Listed peers", "As given in the offer document");
      ps.columns = [{ width: 34 }, { width: 12 }, { width: 24 }]; hdr(ps.addRow(["Company", "P/E (x)", "Return on net worth (%)"]));
      I.F.pe.forEach(function (p) { ps.addRow([p[0], isFinite(+p[1]) && p[1] !== "" ? +p[1] : p[1], isFinite(+p[2]) && p[2] !== "" ? +p[2] : p[2]]); });
      var last = 4 + I.F.pe.length; var av = ps.addRow(["Average (numbers only)", { formula: "IFERROR(AVERAGE(B5:B" + last + "),\"\")" }, { formula: "IFERROR(AVERAGE(C5:C" + last + "),\"\")" }]); av.font = { bold: true }; av.getCell(2).numFmt = "0.0"; av.getCell(3).numFmt = "0.0";
      grid(ps, 4, last + 1, 3);
    }
    /* Subscription */
    if (I.F && I.F.d) {
      var ss = wb.addWorksheet("Subscription"); title(ss, "Final-day subscription", "Times subscribed, by category");
      ss.columns = [{ width: 18 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }];
      hdr(ss.addRow(["", "QIB", "NII", "Retail", "Total"])); var sr = ss.addRow(["Times"].concat(I.F.d)); for (var c3 = 2; c3 <= 5; c3++) sr.getCell(c3).numFmt = "0.00"; grid(ss, 4, 5, 5);
    }
    /* Timeline */
    if (I.open || I.listing) {
      var ts = wb.addWorksheet("Timeline"); title(ts, "Timeline", "T+3 timetable; working days, exchange holidays skipped unless the offer document says otherwise");
      ts.columns = [{ width: 30 }, { width: 18 }]; hdr(ts.addRow(["Step", "Date"]));
      [["Bidding opens", I.open], ["Bidding closes", I.close], ["Allotment status", I.allot], ["Refunds / shares to demat", I.refund], ["Listing on NSE / BSE", I.listing]].forEach(function (x) { var row = ts.addRow([x[0], x[1] ? new Date(Date.UTC(x[1].getFullYear(), x[1].getMonth(), x[1].getDate())) : "–"]); if (x[1]) row.getCell(2).numFmt = "ddd dd mmm yyyy"; });
      grid(ts, 4, 9, 2);
    }
    /* Updates + sources */
    var us = wb.addWorksheet("Sources & updates"); title(us, "Sources and latest updates", "Every update names its source");
    us.columns = [{ width: 18 }, { width: 14 }, { width: 80 }, { width: 22 }, { width: 50 }];
    hdr(us.addRow(["When", "Type", "Update", "Source", "Link"]));
    I.news.forEach(function (x) { var row = us.addRow([String(x.time).replace("T", " ").slice(0, 16), x.kind || "", x.text, x.src || "", x.url ? { text: x.url, hyperlink: x.url } : ""]); row.getCell(3).alignment = { wrapText: true, vertical: "top" }; });
    us.addRow([]);
    [["Financials", (I.fin && I.fin.src) || "Restated figures from the offer document (RHP/DRHP)"], ["Prices", "As of " + asof + "; not live. Check the exchange for the current price."], ["Prepared by", "IPO Atlas (ipoatlas.in), Sinha & Sinha Associates, Kolkata"], ["Disclaimer", "Information and education only; not investment advice or a recommendation. IPO Atlas is not SEBI-registered. No GMP used."]]
      .forEach(function (x) { var row = us.addRow([x[0], "", x[1]]); row.getCell(1).font = { bold: true }; row.getCell(3).alignment = { wrapText: true }; });

    var buf = await wb.xlsx.writeBuffer();
    save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileBase(I.name) + ".xlsx");
  }

  window.IPOPack = {
    build: async function (name, opt) {
      opt = opt || {}; var C = await data(), I = facts(name, C);
      if (!I.kind && !I.F) throw new Error("No data for " + name);
      /* Excel is switched off for now (owner, 23 Dec); pass {xlsx:true} to add it back */
      if (opt.xlsx === true) { await xlsx(I, opt); await new Promise(function (ok) { setTimeout(ok, 600); }); }
      if (opt.pdf !== false) await pdf(I, opt);
      return I;
    },
    names: async function () { var C = await data(), o = {}; (C.D.upcoming || []).concat(C.D.listed || []).forEach(function (x) { o[x.name] = 1; }); Object.keys(C.F).forEach(function (k) { o[k] = 1; }); return Object.keys(o).sort(); },
    _facts: async function (name) { return facts(name, await data()); }
  };
})();
