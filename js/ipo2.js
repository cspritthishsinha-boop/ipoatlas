/* IPO Atlas company page (Change 6, 31 Dec 2026): key-fact tiles, "The IPO in 60 seconds", jump bar and visual chapters.
   Every box can be tapped for a plain-words sheet: one line a child can follow, "How we work it out" as a table of this
   company's own figures, and why it matters. A chapter appears only when its data exists (no blanks, no guesses).
   Data: window.__IPO2 (built by tools/make_pages.py from data.json, financials.json, issues.json, about.json, updates.json).
   Members' chapters (price check and scorecard) are drawn by js/analysis.js inside #ana using js/score2.js. */
(function () {
  var D = window.__IPO2; if (!D) return;
  var $ = function (s) { return document.querySelector(s); };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var IN = function (v, d) { d = d || 0; return (+v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var CR = function (v) { return (v < 0 ? "−" : "") + "₹" + Math.abs(+v).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " cr"; };
  var RS = function (v) { return "₹" + IN(Math.round(v)); };
  var X = function (v) { return IN(v, 2) + "×"; };
  var PC = function (v, d) { return IN(v, d == null ? 1 : d) + "%"; };
  var SG = function (v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + IN(Math.abs(v), d == null ? 1 : d) + "%"; };
  var SH = function (v) { v = +v; return v >= 1e7 ? IN(v / 1e7, 2) + " crore" : v >= 1e5 ? IN(v / 1e5, 2) + " lakh" : IN(v); };
  var MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var pd = function (s) { if (!s) return null; if (/^\d{4}-\d\d-\d\d$/.test(s)) return new Date(s + "T00:00:00"); var d = new Date(String(s).replace(/,/g, "") + " 00:00:00"); return isNaN(d) ? null : d; };
  var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var dd = function (d) { return d.getDate() + " " + MO[d.getMonth()]; };
  var dw = function (d) { return WD[d.getDay()] + " " + dd(d); };
  var now = new Date(), tod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var rel = function (d) { var n = Math.round((d - tod) / 864e5); return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : Math.abs(n) + " days ago"; };
  var HOL = {}; (window.IA_HOL || []).forEach(function (h) { HOL[h] = 1; });
  var addWD = function (d, n) { var x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() && x.getDay() < 6 && !HOL[iso(x)]) n--; } return x; };
  var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var inr = function (s) { return String(s || "").replace(/\bINR ?/g, "₹"); };
  var Q = '<span class="q" aria-hidden="true">?</span>';
  var N = D.name, K = D.kind, U = D.u || {}, F = D.fin || {}, I = D.iss || null, A = D.about || {}, T = F.t || {};

  /* ---------- explainer sheet ---------- */
  var EX = {}, last = null;
  var ex = function (k, o) { EX[k] = o; };
  function open(k) {
    var o = EX[k]; if (!o) return;
    $("#shK").textContent = o.k || "Explained"; $("#shT").textContent = o.t;
    var h = '<p class="one">' + o.one + "</p>";
    if (o.rows) h += "<h4>How we work it out</h4><table>" + o.rows.map(function (r) { return "<tr" + (r[2] ? ' class="res"' : "") + "><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>"; }).join("") + "</table>" + (o.eq ? '<p class="eq">' + o.eq + "</p>" : "");
    if (o.why) h += "<h4>Why it matters</h4><p style=\"margin:0\">" + o.why + "</p>";
    if (o.here) h += '<div class="here"><b>For ' + E(N) + ".</b> " + o.here + "</div>";
    $("#shB").innerHTML = h; $("#sheet").classList.add("open"); document.body.style.overflow = "hidden"; last = document.activeElement; $("#sheet .x").focus();
  }
  function shut() { $("#sheet").classList.remove("open"); document.body.style.overflow = ""; if (last && last.focus) last.focus(); }
  document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-k]"); if (t && EX[t.dataset.k]) { e.preventDefault(); open(t.dataset.k); return; } if (e.target.closest && e.target.closest("[data-close]")) shut(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("#sheet.open")) shut(); });
  window.IPO2 = { ex: ex, open: open, Q: Q, E: E, IN: IN, CR: CR, X: X, PC: PC, SG: SG };

  /* ---------- figures ---------- */
  var up = U.upper || (I && I.price), lot = U.lot, minv = lot && up ? lot * up : null;
  var fresh = I && I.fresh ? I.fresh.cr : 0, ofs = I && I.ofs ? I.ofs.cr : 0, issue = I ? fresh + ofs : U.size, freshPct = I && issue ? fresh / issue * 100 : U.fresh_pct;
  var mcap = I && up ? I.post_sh * up / 1e7 : (A.mcap || null);
  var fyI = (F.p || "").split(",").findIndex(function (p) { return /-Mar-/.test(p); }), fyP = fyI >= 0 && F.P ? F.P[fyI] : null, fyL = fyI >= 0 ? "FY" + F.p.split(",")[fyI].slice(-2) : "";
  var peV = mcap && fyP != null ? (fyP > 0 ? Math.round(mcap / fyP * 10) / 10 : -1) : null;
  var peTile = peV != null ? ["pe", "P/E ratio", peV < 0 ? "Loss" : peV.toFixed(1) + "×", peV < 0 ? fyL + " was a loss" : (K === "listed" ? "at issue price, " + fyL : "price ÷ " + fyL + " earnings")] : null;
  var S = I && I.sub, d4 = F.d && F.d.length === 4 ? F.d : null;
  var subNow = S ? S.total[0] : U.sub != null ? U.sub : d4 ? d4[3] : null;
  var open_ = pd(U.open || D.info && D.info.open), close_ = pd(U.close || D.info && D.info.close), list_ = pd(U.listing || D.info && (D.info.listing || D.info.date));
  var allot = pd(T.A) || (close_ ? addWD(close_, 1) : null), refund = allot ? addWD(allot, 1) : null, anc = pd(T.anc) || (I && I.anchor ? pd(I.anchor.date) : null);
  var afterClose = close_ && (tod > close_ || (+tod === +close_ && now.getHours() >= 17)), biddingOpen = open_ && close_ && now >= new Date(+open_ + 10 * 36e5) && !afterClose;

  /* ---------- demand meter (stretched scale: 1x, 3x, 10x evenly spaced) ---------- */
  var gf = function (v) { return Math.max(0, Math.min(1, (Math.log10(Math.max(v, .1)) + 1) / 3)); };
  var ZN = [[0, 1, "#B9C9CC", "Not filled", "pn"], [1, 3, "#9ED6DB", "Steady", "pg"], [3, 10, "#F6A493", "Strong", "pa"], [10, 1e9, "#F2725E", "Very hot", "pr"]];
  var zone = function (v) { return ZN.filter(function (z) { return v < z[1]; })[0]; };
  function gauge(id, W) {
    var cx = W / 2, cy = W * .56, r = W * .42, sw = W * .11, pt = function (f, rr) { var t = (f * 180 - 90) * Math.PI / 180; return [cx + rr * Math.sin(t), cy - rr * Math.cos(t)]; };
    var arc = function (a, b, c) { var p1 = pt(a, r), p2 = pt(b, r); return '<path d="M' + p1[0] + " " + p1[1] + " A" + r + " " + r + " 0 0 1 " + p2[0] + " " + p2[1] + '" stroke="' + c + '" stroke-width="' + sw + '" fill="none"/>'; };
    var g = '<svg class="gz" viewBox="0 0 ' + W + " " + (W * .66) + '" width="100%" role="img" aria-label="Demand meter">' + ZN.map(function (z) { return arc(gf(z[0]) + .004, gf(Math.min(z[1], 100)) - .004, z[2]); }).join("");
    [[1, "1×"], [3, "3×"], [10, "10×"]].forEach(function (t) { var p = pt(gf(t[0]), r - sw * 1.05); g += '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="middle">' + t[1] + "</text>"; });
    return g + '<g class="ndl" id="' + id + 'N" style="transform-origin:' + cx + "px " + cy + 'px;transform:rotate(-90deg)"><path d="M' + (cx - W * .022) + " " + cy + " L" + cx + " " + (cy - r * .98) + " L" + (cx + W * .022) + " " + cy + 'Z" fill="#0E3B40"/></g><circle cx="' + cx + '" cy="' + cy + '" r="' + (W * .05) + '" fill="#0E3B40"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (W * .02) + '" fill="#fff"/></svg>';
  }
  var setG = function (id, v) { var n = document.getElementById(id + "N"); if (n) n.style.transform = "rotate(" + (gf(v) * 180 - 90) + "deg)"; };

  /* ---------- 1. tiles ---------- */
  /* Latest-period sales: revenue from operations (F.O) when known; F.R is total income, so it is never called sales (LESSONS L33) */
  var PE = String(F.p || "").split(",").filter(Boolean), SL = { part: PE.length > 1 && PE[0].split("-")[1] !== PE[1].split("-")[1] };
  SL.to = SL.part ? "part year to " : /-Mar-/.test(PE[0] || "") ? "year to " : "period to ";
  if ((F.O || [])[0] != null) { SL.w = "sales"; SL.v = F.O[0]; } else if ((F.R || [])[0] != null) { SL.w = "total income"; SL.v = F.R[0]; } else { SL.w = "sales"; SL.v = null; }
  var TL = [];
  if (K === "listed") {
    var info = D.info || {};
    TL = [["ip", "Issue price", info.issue != null ? "₹" + IN(info.issue, info.issue % 1 ? 2 : 0) : "–", "per share"],
      ["lg", "Listing gain", info.lg != null ? SG(info.lg) : "–", "NSE opening price vs issue"],
      ["cmp", "Latest price", info.cmp != null ? "₹" + IN(info.cmp, 2) : "–", D.pxwhen || "not live"],
      ["ret", "Return to date", info.ret != null ? SG(info.ret) : "–", info.adj_note ? E(info.adj_note) : "from the issue price"],
      peTile || ["sub", "Demand", subNow != null ? X(subNow) : "–", "final count"],
      ["listing", "Listed on", list_ ? dw(list_) + " " + list_.getFullYear() : "–", list_ ? rel(list_) : "", 0]];
  } else if (K === "pipeline") {
    var P0 = (F.P || [])[0];
    TL = [["stage", "Stage", E(D.info && D.info.stage || "In the pipeline"), D.info && D.info.date ? dd(pd(D.info.date)) + " " + pd(D.info.date).getFullYear() : ""],
      ["issue", "Proposed size", U.size ? CR(U.size) : "Total not set yet", U.fresh_pct != null ? PC(U.fresh_pct, 0) + " new money" : U.size ? "from the draft" : "added once published"],
      ["sales", "Latest " + SL.w, SL.v != null ? CR(SL.v) : "Not yet", SL.v != null && F.p ? SL.to + F.p.split(",")[0] : "added once sources agree"],
      ["profit", P0 < 0 ? "Latest loss" : "Latest profit", P0 != null ? CR(Math.abs(P0)) : "Not yet", P0 != null ? "after tax" : "added once sources agree"],
      ["sector", "Sector", E(U.sector || "–"), E(U.ind || (U.sector === "Other" ? "outside our 12 sector groups" : ""))],
      ["listing", "Expected", E(D.info && D.info.expected || "Not announced"), "dates come with the price band", 1]];
  } else {
    var sl = !open_ || tod < open_ ? (open_ ? "Opens " + dw(open_) : "Not open yet") : biddingOpen ? "bids so far, live" : "final count";
    TL = [["band", "Price band", U.band ? E(U.band).replace(/Rs ?/g, "₹") : "–", "per share"],
      ["minv", "Minimum bid", minv ? RS(minv) : "–", lot ? "1 lot = " + lot + " shares" : ""],
      ["issue", "Issue size", issue ? CR(issue) : "–", freshPct != null ? PC(freshPct, 0) + " new money" : ""],
      mcap ? ["mcap", "Company value", CR(Math.round(mcap)), up ? "at ₹" + up + " a share" : ""] : ["dates", "Bidding", open_ && close_ ? dd(open_) + "–" + dd(close_) : "–", close_ ? "closes 5 pm" : ""],
      peTile || ["sub", "Demand", subNow != null && (biddingOpen || afterClose) ? X(subNow) : "–", sl],
      ["listing", "Listing", list_ ? dw(list_) : "–", list_ ? rel(list_) : "", 1]];
  }
  $("#v2tiles").innerHTML = TL.map(function (t) { return '<button class="tile' + (t[4] ? " hot" : "") + '" data-k="' + t[0] + '"><span class="l">' + t[1] + Q + '</span><div class="v">' + t[2] + '</div><span class="s">' + t[3] + "</span></button>"; }).join("");

  /* status chip */
  var st = K === "listed" ? "Listed" : K === "pipeline" ? (D.info && D.info.stage || "In the pipeline") : !open_ ? "Upcoming" : tod < open_ ? "Opens " + rel(open_) : biddingOpen ? (+tod === +close_ ? "Last day to bid" : "Bidding open") : allot && +tod === +allot ? "Allotment today" : list_ && tod < list_ ? "Lists " + rel(list_) : list_ && +tod === +list_ ? "Lists today" : "Closed";
  $("#v2st").textContent = st;

  /* tile explainers */
  ex("band", { k: "Key fact", t: "Price band", one: "The lowest and highest price you can bid for one share. Most people bid at the top price, called the cut-off.", rows: [["Price band", E(U.band || "").replace(/Rs ?/g, "₹")], ["Top price (cut-off)", up ? "₹" + up : "–", 1]], why: "The company sets the band. The final price is fixed after bidding; when demand is good it is usually the top of the band." });
  if (minv) ex("minv", { k: "Key fact", t: "Minimum bid", one: "Shares come in packs called lots. You must buy at least one pack.", rows: [["Shares in one lot", lot], ["Top price", "₹" + up], ["Lot × price", lot + " × ₹" + up], ["Minimum to bid", RS(minv), 1]], why: "This money is blocked in your bank account when you apply. If you get no shares, it is released.", here: "One lot costs " + RS(minv) + ". The most a retail investor can bid is " + Math.floor(200000 / minv) + " lots (" + RS(Math.floor(200000 / minv) * minv) + "), just under ₹2 lakh." });
  if (issue) ex("issue", { k: "Key fact", t: "Issue size", one: "The total value of shares being sold. New shares bring money to the company; old shares sold by the owners bring money to them.", rows: I ? [["New shares (fresh issue)", I.fresh ? SH(I.fresh.sh) + " × ₹" + up + " = " + CR(fresh) : "none"], ["Old shares sold (offer for sale)", SH(I.ofs.sh) + " × ₹" + up + " = " + CR(ofs)], ["Issue size", CR(issue), 1], ["Share that is new money", PC(freshPct, 0)]] : [["Issue size", CR(issue), 1]].concat(freshPct != null ? [["Share that is new money", PC(freshPct, 0)]] : []), why: "Only new money helps the company grow or cut debt. If most of an IPO is old shares, the owners are cashing out.", here: freshPct != null ? (freshPct === 0 ? "None of the money goes to the company: the whole issue is old shares sold by the owners." : "About " + PC(freshPct, 0) + " is new money for the company.") : "" });
  if (peTile) ex("pe", { k: "Key fact", t: "P/E ratio (price to earnings)", one: "How many rupees you pay for every rupee the company earned in a year. A P/E of 20 means paying ₹20 for ₹1 of yearly profit.", rows: [["Company value at " + ((up || (D.info && D.info.issue)) ? "₹" + (up || D.info.issue) + (K === "listed" ? " (issue price)" : "") : "the issue price"), CR(Math.round(mcap))], [fyL + " profit after tax", CR(fyP)], ["Value ÷ profit = P/E ratio", peV < 0 ? "not meaningful (loss)" : peV.toFixed(1) + "×", 1]], eq: (I ? "Worked out on the " + SH(I.post_sh) + " shares after the IPO, so it already counts the new shares. " : "") + "The same as price ÷ earnings per share.", why: "Even a strong company can be a weak buy if the price is too high. A lower P/E is cheaper, but only if profits hold up. Members see this P/E against listed peers in the price check." });
  if (mcap && I) ex("mcap", { k: "Key fact", t: "Company value (market cap)", one: "What the whole company is worth at the IPO price: every share times the price.", rows: [["Shares after the IPO", SH(I.post_sh)], ["Price", "₹" + up], ["Shares × price = company value (market cap)", CR(Math.round(mcap)), 1]], why: "Compare this with the company's yearly profit to see whether the price is cheap or dear. The price check does this for members.", here: F.P ? "Against a latest full-year profit of " + CR(F.P[F.p.split(",").findIndex(function (p) { return /-Mar-/.test(p); })]) + "." : "" });
  if (S) ex("sub", { k: "Key fact", t: "Demand (times subscribed)", one: "How many times people asked for the shares on offer. 6× means they wanted six times more shares than there were.", rows: [["Shares on offer (anchors not counted)", SH(S.total[1])], ["Shares asked for", SH(S.total[2])], ["Asked ÷ offered = times subscribed", X(S.total[0]), 1], ["Applications", IN(S.apps)]], eq: "From the exchanges' final count, read at " + S.at.slice(11, 16) + " on " + dd(pd(S.at.slice(0, 10))) + ", after bidding closed at 5 pm.", why: "Strong demand from big institutions (QIBs) is a good sign. Very high demand also means a smaller chance of getting shares." });
  else if (subNow != null) ex("sub", { k: "Key fact", t: "Demand (times subscribed)", one: "How many times people asked for the shares on offer.", rows: d4 ? [["Institutions (QIB)", X(d4[0])], ["Rich individuals (NII)", X(d4[1])], ["Retail", X(d4[2])], ["Overall", X(d4[3]), 1]] : [["Overall", X(subNow), 1]], why: "Strong institutional demand is a good sign; very high demand means a smaller chance of allotment." });
  else ex("sub", { k: "Key fact", t: "Demand (times subscribed)", one: "How many times people ask for the shares on offer. It is counted while bidding is open.", rows: [["Bidding opens", open_ ? dw(open_) : "not announced", 1]], why: "This box fills in live once bidding opens." });
  if (list_) ex("listing", { k: "Key fact", t: K === "listed" ? "Listing day" : "Listing day", one: "The day the shares start trading on BSE and NSE, so you can buy or sell them.", rows: (close_ ? [["Bidding closes", dw(close_)]] : []).concat(allot ? [["Allotment (who gets shares)", dw(allot) + ", evening"]] : []).concat(refund ? [["Money released / shares in demat", dw(refund)]] : []).concat([["Listing", dw(list_) + ", 10 am", 1]]), why: "Dates come from the offer document and can move. Shares reach your demat account the working day before listing." });
  if (K === "listed") {
    var inf = D.info || {};
    ex("ip", { k: "Key fact", t: "Issue price", one: "The price at which shares were given out in the IPO.", rows: [["Issue price", inf.issue != null ? "₹" + inf.issue : "–", 1]], why: "Every gain or loss is measured from this price." });
    if (inf.lg != null) ex("lg", { k: "Key fact", t: "Listing gain", one: "How far the first traded price on NSE (the listing price) was above or below the issue price.", rows: [["Issue price", "₹" + inf.issue], ["Listing price (NSE opening), worked out from the gain", "~₹" + IN(inf.issue * (1 + inf.lg / 100), 1)], ["Listing price ÷ issue price − 1 = listing gain", SG(inf.lg), 1]], why: "It shows the first-day mood. What matters for a long-term holder is what happens after." });
    if (inf.cmp != null) ex("cmp", { k: "Key fact", t: "Latest price", one: "The last price we have. It is not live: tap through to NSE or BSE for the live price.", rows: [["Latest price", "₹" + inf.cmp, 1], ["When", D.pxwhen || "see the date shown"]], why: "Prices change all day; this is for learning, not trading." });
    if (inf.ret != null) ex("ret", { k: "Key fact", t: "Return to date", one: "How much the share has gained or lost since the IPO.", rows: [["Issue price", "₹" + inf.issue], ["Latest price", "₹" + inf.cmp]].concat(inf.adj ? [["Shares now held for each IPO share, " + E(inf.adj_note || ""), inf.adj], ["Value now of one IPO share (latest price × " + inf.adj + ")", "₹" + IN(inf.cmp * inf.adj, 2)], ["Value now ÷ issue price − 1 = return to date", SG(inf.ret), 1]] : [["Latest price ÷ issue price − 1 = return to date", SG(inf.ret), 1]]), why: "It shows how IPO buyers who held on have done so far." });
  }
  if (K === "pipeline") {
    ex("stage", { k: "Key fact", t: "Stage", one: "Where the IPO is on its way to listing: draft filed with SEBI, SEBI approved, price band out, bidding, listed.", rows: [["Stage", E(D.info && D.info.stage || ""), 1]], why: "Dates and price come only after SEBI approval and the price band announcement." });
    if (SL.v != null) ex("sales", { k: "Key fact", t: "Latest " + SL.w, one: SL.w === "sales" ? "Money from what the company sells, in its latest reported period." : "Sales plus other income (such as interest), in the latest reported period. We show sales alone once checked sources give it.", rows: [["Period", F.p.split(",")[0] + (SL.part ? " (part of a year, not a full one)" : "")], [SL.w === "sales" ? "Sales" : "Total income", CR(SL.v), 1]], why: "Size and growth of sales show how big the business is and whether it is growing." });
    if (F.P) ex("profit", { k: "Key fact", t: F.P[0] < 0 ? "Latest loss" : "Latest profit", one: F.P[0] < 0 ? "How much more the company spent, tax included, than it earned in the latest reported period." : "What is left after every cost and tax, in the latest reported period.", rows: [["Period", F.p.split(",")[0]], [F.P[0] < 0 ? "Loss after tax" : "Profit after tax", CR(Math.abs(F.P[0])), 1]], why: "Profit pays for growth and dividends; a loss means the company is still burning money." });
  }

  /* ---------- 2. The IPO in 60 seconds ---------- */
  var watch = (A.points || []).filter(function (p) { return /watch|risk|concentrat|customer/i.test(p[0]); })[0];
  var IC = {
    who: '<svg viewBox="0 0 64 56" height="54" aria-hidden="true"><rect x="6" y="16" width="34" height="32" rx="4" fill="#E8F6F7" stroke="#0E3B40" stroke-width="2.5"/><path d="M14 16V8h18v8" fill="none" stroke="#0E3B40" stroke-width="2.5"/><rect x="13" y="24" width="7" height="7" fill="#0E7C86"/><rect x="26" y="24" width="7" height="7" fill="#0E7C86"/><rect x="13" y="36" width="7" height="12" fill="#F2725E"/><path d="M44 48V28l8-6 8 6v20" fill="#fff" stroke="#0E3B40" stroke-width="2.5"/></svg>',
    deal: '<svg viewBox="0 0 64 56" height="54" aria-hidden="true"><rect x="4" y="30" width="26" height="20" rx="4" fill="#0E7C86"/><rect x="4" y="18" width="26" height="10" rx="4" fill="#9ED6DB"/><rect x="34" y="38" width="26" height="12" rx="4" fill="#F2725E"/><text x="17" y="45" text-anchor="middle" fill="#fff" style="font:700 13px IBM Plex Sans,sans-serif">₹</text><text x="47" y="48" text-anchor="middle" fill="#fff" style="font:700 10px IBM Plex Sans,sans-serif">OFS</text></svg>',
    cal: '<svg viewBox="0 0 64 56" height="54" aria-hidden="true"><rect x="8" y="10" width="44" height="40" rx="6" fill="#fff" stroke="#0E3B40" stroke-width="2.5"/><path d="M8 22h44" stroke="#0E3B40" stroke-width="2.5"/><rect x="16" y="30" width="8" height="8" rx="2" fill="#F2725E"/><rect x="30" y="30" width="8" height="8" rx="2" fill="#9ED6DB"/></svg>',
    catch: '<svg viewBox="0 0 64 56" height="54" aria-hidden="true"><circle cx="26" cy="24" r="16" fill="#FEEDEA" stroke="#0E3B40" stroke-width="3"/><path d="M38 36l16 16" stroke="#0E3B40" stroke-width="6" stroke-linecap="round"/><text x="26" y="30" text-anchor="middle" fill="#9A3324" style="font:700 16px IBM Plex Sans,sans-serif">!</text></svg>',
    chart: '<svg viewBox="0 0 64 56" height="54" aria-hidden="true"><rect x="8" y="30" width="10" height="18" rx="2" fill="#9ED6DB"/><rect x="24" y="20" width="10" height="28" rx="2" fill="#0E7C86"/><rect x="40" y="10" width="10" height="38" rx="2" fill="#0E3B40"/><path d="M6 50h52" stroke="#0E3B40" stroke-width="2.5"/></svg>'};
  var PN = [];
  if (A.gist || U.ind) PN.push(["who", "Who", E(U.ind || (U.sector !== "Other" && U.sector) || "The company"), E(inr(A.gist || "")), "#fin", "See the financials"]);
  if (issue) PN.push(["deal", "The deal", CR(issue) + (freshPct != null ? (freshPct === 0 ? ", all sold by owners" : ", " + PC(freshPct, 0) + " new money") : ""), I && I.obj && I.obj.filter(function (o) { return o[1]; }).length ? "New money goes to: " + I.obj.filter(function (o) { return o[1]; }).map(function (o) { return E(o[0].charAt(0).toLowerCase() + o[0].slice(1)) + " (" + CR(o[1]) + ")"; }).join("; ") + "." : freshPct === 0 ? "The company gets none of the money; the selling shareholders do." : "", I ? "#issue" : "#fin", I ? "See the issue" : "See more"]);
  if (K === "listed" && D.info && D.info.issue != null && D.info.ret != null) PN.push(["chart", "The result", "Issue price ₹" + IN(D.info.issue, D.info.issue % 1 ? 2 : 0) + (D.info.lg != null ? "; opened " + SG(D.info.lg) + " on listing day" : ""), "Now " + (D.info.cmp != null ? "₹" + IN(D.info.cmp, 2) : "") + ": " + SG(D.info.ret) + " from the issue price" + (D.pxwhen ? " (" + E(D.pxwhen) + ")" : "") + ".", "#more", "See more"]);
  if (subNow != null && (afterClose || biddingOpen || K === "listed")) PN.push(["crowd", "The crowd", X(subNow) + " bid: " + zone(subNow)[3].toLowerCase(), S ? "Institutions " + X(S.cat.filter(function (c) { return c[0] === "qib"; })[0][1]) + ", rich individuals " + X(S.nii[0]) + ", retail " + X(S.cat.filter(function (c) { return c[0] === "retail"; })[0][1]) + "." : d4 ? "Institutions " + X(d4[0]) + ", rich individuals " + X(d4[1]) + ", retail " + X(d4[2]) + "." : "", "#demand", "See the demand"]);
  else if (open_) PN.push(["cal", "When", "Bidding " + dd(open_) + (close_ ? " to " + dd(close_) : ""), list_ ? "Listing " + dw(list_) + ". The demand meter goes live when bidding opens." : "", "#dates", "See the dates"]);
  else if (SL.v != null) PN.push(["chart", "The numbers", (SL.w === "sales" ? "Sales " : "Total income ") + CR(SL.v), (F.P && F.P[0] != null ? (F.P[0] < 0 ? "Loss " : "Profit ") + CR(Math.abs(F.P[0])) : "Profit not yet confirmed") + " in the " + SL.to + F.p.split(",")[0] + ".", "#fin", "See the financials"]);
  if (watch) PN.push(["catch", "The catch", E(watch[0]), E(inr(watch[1])), "#notes", "See our notes"]);
  if (PN.length >= 3) {
    $("#v2story").innerHTML = '<div class="w"><h2>The IPO in 60 seconds</h2><div class="strip">' + PN.map(function (q, i) {
      return '<a class="pan3" href="' + q[4] + '"><span class="n">' + (i + 1) + '</span><div class="ic">' + (q[0] === "crowd" ? '<div style="width:120px">' + gauge("mg", 120) + "</div>" : IC[q[0]]) + '</div><span class="bub">' + q[1] + "</span><b>" + q[2] + "</b><p>" + q[3] + '</p><span class="go">' + q[5] + " ↓</span></a>";
    }).join("") + "</div></div>";
    setTimeout(function () { if (subNow != null) setG("mg", subNow); }, 300);
  } else $("#v2story").remove();

  /* ---------- chapters ---------- */
  var H = "", CH = [];
  var ch = function (id, nav, kick, h, lead, body) { CH.push([id, nav]); H += '<section class="ch" id="' + id + '"><div class="w"><div class="kick">' + kick + "</div><h2>" + h + "</h2>" + (lead ? '<p class="lead">' + lead + "</p>" : "") + body + "</div></section>"; };

  /* What we know so far: pipeline companies (LESSONS L41: the 31 Dec layout had dropped this note) */
  if (K === "pipeline" && D.note) {
    var nu = /^https?:/.test(D.nsrc || "") ? D.nsrc : "", nh = nu.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
    ch("about", "About", "About", "What we know so far", "", '<div class="card"><p style="margin:0">' + E(inr(D.note)) + '</p><p class="small" style="margin:10px 0 0">' + (nu ? 'Main source: <a href="' + E(nu) + '" rel="noopener" target="_blank">' + E(nh) + "</a>" : "Source: " + E(D.nsrc)) + "</p></div>");
  }

  /* Dates */
  var steps = [];
  if (K === "calendar") {
    if (anc) steps.push(["Anchor book", anc, 17]);
    if (open_) steps.push(["Bidding opens", open_, 10]);
    if (close_) steps.push(["Bidding closes", close_, 17]);
    if (allot) steps.push(["Allotment", allot, 18]);
    if (refund) steps.push(["Shares in demat", refund, 12]);
    if (list_) steps.push(["Listing", list_, 10]);
  } else if (K === "listed" && list_) {
    var al = allot || addWD(list_, -2); al = pd(T.A) || al;
    steps.push(["Listing", list_, 10], ["Half of anchor shares free", addD(al, 30), 9], ["All anchor shares free", addD(al, 90), 9]);
  }
  if (steps.length >= 3) {
    var done = function (s) { var d = new Date(s[1]); d.setHours(s[2]); return now >= d; }, nx = -1;
    steps.forEach(function (s, i) { if (nx < 0 && !done(s)) nx = i; });
    var nxs = nx >= 0 ? steps[nx] : null;
    ch("dates", "Dates", "Dates", nxs ? nxs[0] + " " + (+nxs[1] === +tod ? "today" : rel(nxs[1])) : "Every step is done", K === "listed" ? "Listing day and when the anchor investors' shares are freed (30 and 90 days after allotment)." : "Every step of the IPO, from the offer document. A step turns teal once its time has passed.",
      '<div class="card"><div class="scroll"><div class="tl" style="grid-template-columns:repeat(' + steps.length + ',minmax(104px,1fr))">' + steps.map(function (s, i) { return '<div class="st' + (done(s) ? " d" : i === nx ? " n" : "") + '"><i></i><b>' + s[0] + "</b><span>" + dw(s[1]) + (s[1].getFullYear() !== tod.getFullYear() ? " " + s[1].getFullYear() : "") + "</span>" + (i === nx ? "<em>" + (s[0] === "Allotment" && +s[1] === +tod ? "Today, after 6 pm" : rel(s[1])) + "</em>" : "") + "</div>"; }).join("") + "</div></div>" + (D.reg && K === "calendar" ? '<p class="small" style="margin:8px 0 0">Check allotment on the site of the registrar, ' + E(D.reg) + ", or on BSE and NSE, from the evening of " + (allot ? dd(allot) : "allotment day") + ".</p>" : "") + "</div>");
  }

  /* The issue */
  if (I) {
    var RC = { anchor: ["Anchor investors", "#0A5F67"], qib: ["Institutions (QIB)", "#0E7C86"], bnii: ["Big NII (above ₹10 lakh)", "#F2725E"], snii: ["Small NII (₹2–10 lakh)", "#F6A493"], retail: ["Retail (up to ₹2 lakh)", "#9ED6DB"], emp: ["Employees", "#B7791F"] };
    var tot = I.res.reduce(function (a, r) { return a + r[1]; }, 0);
    var rmax = Math.floor(200000 / minv), nmax = Math.floor(1000000 / minv);
    var LT = [["Retail · smallest", 1], ["Retail · largest", rmax], ["Small NII · smallest", rmax + 1], ["Small NII · largest", nmax], ["Big NII · smallest", nmax + 1]];
    var head = I.fresh ? CR(issue) + ": " + CR(fresh) + " new money, " + CR(ofs) + " sold by shareholders" : CR(issue) + ", all sold by existing shareholders";
    ch("issue", "The issue", "The issue", head, "Who is selling, who the shares are kept for, and how much you can bid.",
      '<div class="grid2"><div class="card"><h3><button class="tap" data-k="issue">Where the money goes ' + Q + '</button></h3><div class="bar" role="img" aria-label="New money ' + PC(freshPct, 0) + ', sold by shareholders ' + PC(100 - freshPct, 0) + '"><i style="width:' + freshPct + '%;background:#0E7C86"></i><i style="width:' + (100 - freshPct) + '%;background:#F2725E"></i></div><div class="legend"><span><b style="background:#0E7C86"></b>To the company ' + CR(fresh) + '</span><span><b style="background:#F2725E"></b>To selling shareholders ' + CR(ofs) + "</span></div>" +
      (I.ofs.sellers && I.ofs.sellers.length ? '<details class="more"><summary>Who is selling (' + I.ofs.sellers.length + ")</summary>" + I.ofs.sellers.map(function (s) { return '<div class="row"><span>' + E(s[0]) + '</span><div class="trk"><i style="width:' + (s[3] / ofs * 100) + '%;background:#F2725E"></i></div><span class="num">' + CR(s[3]) + "</span></div>"; }).join("") + "</details>" : "") + "</div>" +
      '<div class="card"><h3><button class="tap" data-k="res">Who the shares are kept for ' + Q + '</button></h3><div class="bar" role="img" aria-label="Reservation split">' + I.res.map(function (r) { return '<i style="width:' + (r[1] / tot * 100) + "%;background:" + RC[r[0]][1] + '"></i>'; }).join("") + '</div><div class="legend">' + I.res.map(function (r) { return '<span><b style="background:' + RC[r[0]][1] + '"></b>' + RC[r[0]][0] + " <strong>" + PC(r[1] / tot * 100, r[1] / tot < .00995 ? 2 : 0) + "</strong></span>"; }).join("") + "</div></div></div>" +
      '<div class="card" style="margin-top:14px"><h3><button class="tap" data-k="lots">How much you can bid ' + Q + '</button></h3><div class="lotg">' + LT.map(function (l) { return '<div><div class="small">' + l[0] + '</div><div class="lv">' + RS(l[1] * minv) + '</div><div class="small">' + l[1] + " lot" + (l[1] > 1 ? "s" : "") + " · " + IN(l[1] * lot) + " shares</div></div>"; }).join("") + "</div></div>");
    ex("res", { k: "The issue", t: "Who the shares are kept for", one: "SEBI rules split the shares into baskets, so small investors, rich individuals and big institutions each get their own share.", rows: I.res.map(function (r) { return [RC[r[0]][0], SH(r[1]) + " (" + PC(r[1] / tot * 100, r[1] / tot < .00995 ? 2 : 0) + ")"]; }).concat([["Total", SH(tot) + " shares", 1]]), why: "More shares for retail means more lottery winners. Anchors buy a day early and must hold their shares for a while.", here: I.max_allottees && I.max_allottees.retail ? "The retail basket is enough for about " + IN(I.max_allottees.retail) + " winning applications of one lot." : "" });
    ex("lots", { k: "The issue", t: "How much you can bid", one: "Each basket has a money limit. Retail is up to ₹2 lakh, small NII is ₹2 to 10 lakh, big NII is above ₹10 lakh.", rows: [["One lot", RS(minv)], ["Retail most: ₹2 lakh ÷ " + RS(minv) + " = " + IN(200000 / minv, 1) + ", so", rmax + " lots = " + RS(rmax * minv)], ["Small NII least", (rmax + 1) + " lots = " + RS((rmax + 1) * minv)], ["Small NII most: ₹10 lakh ÷ " + RS(minv) + " = " + IN(1000000 / minv, 1) + ", so", nmax + " lots = " + RS(nmax * minv)], ["Big NII least", (nmax + 1) + " lots = " + RS((nmax + 1) * minv), 1]], why: "Bid one rupee over a limit and you land in the next basket, with different odds.", here: "Bidding one lot gives the best chance in the retail lottery." });
  }

  /* Demand */
  var CL = { qib: "Institutions (QIB)", bnii: "Big NII", snii: "Small NII", retail: "Retail", emp: "Employees" };
  if (subNow != null && (afterClose || biddingOpen || K === "listed")) {
    var days = S ? S.days : null, rcat = S ? S.cat.filter(function (c) { return c[0] === "retail"; })[0] : null;
    var rows = S ? S.cat.map(function (c) { return [CL[c[0]], c[1], c[0]]; }) : d4 ? [["Institutions (QIB)", d4[0], "qib"], ["Rich individuals (NII)", d4[1], "bnii"], ["Retail", d4[2], "retail"]] : [];
    var mx = Math.max.apply(0, rows.map(function (r) { return r[1]; }).concat([1]));
    var lead = rows.slice().sort(function (a, b) { return b[1] - a[1]; })[0];
    var qv = rows.filter(function (r) { return r[2] === "qib"; })[0];
    var WHO = { qib: "institutions", bnii: "big NII investors", snii: "small NII investors", retail: "retail investors", emp: "employees" };
    var hd = "Bid " + X(subNow) + (lead ? ", led by " + WHO[lead[2]] : "") + (qv && lead && lead[2] !== "qib" ? "; institutions " + X(qv[1]) : "");
    var meter = '<div class="card meter" id="meter"><div>' + gauge("bg", 300) + '</div><div><div class="small">Demand meter' + (days ? " · tap a day to replay" : "") + '</div><div class="mrow"><span id="mV" class="big" aria-live="polite" aria-atomic="true">' + X(subNow) + '</span><span id="mZ" class="pill ' + zone(subNow)[4] + '">' + zone(subNow)[3] + '</span></div><p class="small" style="margin:4px 0 10px">' + (biddingOpen ? "Live while bidding is open: the needle moves as bids come in." : "Overall demand at the final count.") + " The scale is stretched so 1×, 3× and 10× sit evenly apart.</p>" + (days ? '<div class="mdays" id="mD">' + days.map(function (d, i) { return '<button class="mdb" data-d="' + i + '" aria-pressed="' + (i === days.length - 1) + '">' + E(d[0]) + (i === days.length - 1 ? " · final" : "") + "</button>"; }).join("") + "</div>" : "") + '<div id="mC" class="mcat"></div></div></div>';
    var body = meter + '<div class="grid2"><div class="card"><h3><button class="tap" data-k="sub">How many times each basket was bid ' + Q + "</button></h3>" + rows.map(function (r) { return '<div class="row"><span>' + r[0] + '</span><div class="trk"><i style="width:' + (r[1] / mx * 100) + "%;background:" + (r[2] === "qib" ? "#0E7C86" : r[2] === "retail" ? "#9ED6DB" : r[2] === "emp" ? "#B7791F" : "#F2725E") + '"></i></div><span class="num">' + X(r[1]) + "</span></div>"; }).join("") + '<div class="row"><b>Overall</b><div></div><span class="num" style="font-size:18px">' + X(subNow) + "</span></div>" + (S ? '<p class="small" style="margin:8px 0 0">' + IN(S.apps) + " applications · read " + S.at.slice(11, 16) + ", " + dd(pd(S.at.slice(0, 10))) + "</p>" : "") + "</div>";
    if (days) {
      var dm = days[days.length - 1][4];
      body += '<div class="card"><h3><button class="tap" data-k="days">Day by day ' + Q + '</button></h3><div class="dcols">' + days.map(function (d) { return '<div><span class="num">' + X(d[4]) + '</span><i style="height:' + (d[4] / dm * 120 + 4) + 'px"></i><span class="small">' + E(d[0]) + "</span></div>"; }).join("") + '</div><p class="small" style="margin:8px 0 0">Bids only add up, so each day is at least the day before. Most money usually arrives on the last day.</p></div>';
      ex("days", { k: "Demand", t: "Day by day", one: "How the demand grew each day while bidding was open.", rows: [["Day", "QIB · NII · Retail · Overall"]].concat(days.map(function (d) { return [E(d[0]), X(d[1]) + " · " + X(d[2]) + " · " + X(d[3]) + " · " + X(d[4])]; })).concat([["Final", X(S.total[0]), 1]]), why: "Big institutions and rich individuals often bid on the last day, once they have seen the anchor book and early demand." });
    }
    body += "</div>";
    if (rcat && I.max_allottees && I.max_allottees.retail) {
      body += '<div class="card odds"><div class="ring" style="background:conic-gradient(#F2725E 0 ' + Math.min(100, 100 / rcat[1]) + '%,#E8F6F7 0)"><div>1 in ' + IN(Math.max(1, rcat[1]), 1) + '</div></div><div><h3 style="margin:0 0 4px"><button class="tap" data-k="odds">Your chance as a retail investor ' + Q + '</button></h3><p style="margin:0;color:#47636A">' + (rcat[1] <= 1 ? "Retail was not fully bid, so every valid one-lot application should get shares." : "At least about <b>1 in " + IN(rcat[1], 1) + "</b> for a one-lot bid. It is better if many people bid several lots. The registrar's basis of allotment gives the exact figure.") + "</p></div></div>";
      ex("odds", { k: "Demand", t: "Your chance of getting shares", one: "Retail shares are given by lottery: each winner gets one lot. So your chance depends on how many people applied.", rows: [["Retail shares", SH(rcat[2])], ["÷ one lot (" + lot + " shares)", "= " + IN(I.max_allottees.retail) + " winning lots"], ["Retail bids, in lots (if each person bid one lot)", IN(Math.round(rcat[3] / lot))], ["Lowest likely chance", rcat[1] <= 1 ? "everyone" : "1 in " + IN(rcat[1], 1), 1]], eq: "If many people bid more than one lot, there are fewer applicants and the chance is higher. Some sites call 1 ÷ subscription \"the\" chance: it is only the lowest case.", why: "Applying with several family members' PANs (one lot each) raises a household's chance; bidding more lots on one PAN does not." });
    }
    ch("demand", "Demand", "Demand", hd, S ? "The exchanges' final count after bidding closed. Tap any box for the working." : "Demand by investor type at the close of bidding.", body);
  }

  /* Anchors */
  if (I && I.anchor) {
    var Ak = I.anchor, AC = { "Mutual funds": "#0E7C86", "AIFs": "#F2725E", "Foreign portfolio investors": "#9ED6DB", "NBFCs": "#B7791F", "Insurance companies": "#0A5F67" };
    var al2 = allot || (close_ ? addWD(close_, 1) : null), lk1 = al2 ? addD(al2, 30) : null, lk2 = al2 ? addD(al2, 90) : null;
    var mf = Ak.cat.filter(function (c) { return /mutual|insur/i.test(c[0]); }).reduce(function (a, c) { return a + c[1]; }, 0);
    var arow = function (a) { return '<div class="row"><span style="font-size:13.5px">' + E(a[0]) + '</span><div class="trk"><i style="width:' + (a[2] / Ak.list[0][2] * 100) + '%;background:#0E7C86"></i></div><span class="num">' + CR(a[2]) + "</span></div>"; };
    var lst = Ak.list.slice().sort(function (a, b) { return b[2] - a[2]; }); Ak.list = lst;
    ch("anchors", "Anchors", "Anchor investors", CR(Ak.cr) + " from " + Ak.list.length + " anchors; mutual funds and insurers " + PC(mf / Ak.cr * 100, 0), "Big investors who bought a day before bidding opened, at ₹" + up + ". They cannot sell straight away.",
      '<div class="grid2"><div class="card"><h3><button class="tap" data-k="anchor">Who the anchors are ' + Q + '</button></h3><div class="bar">' + Ak.cat.map(function (c) { return '<i style="width:' + (c[1] / Ak.cr * 100) + "%;background:" + (AC[c[0]] || "#5E777D") + '"></i>'; }).join("") + '</div><div class="legend">' + Ak.cat.map(function (c) { return '<span><b style="background:' + (AC[c[0]] || "#5E777D") + '"></b>' + E(c[0]) + " " + CR(c[1]) + "</span>"; }).join("") + '</div><div style="margin-top:10px">' + lst.slice(0, 4).map(arow).join("") + (lst.length > 4 ? '<details class="more"><summary>Show all ' + lst.length + " anchor investors</summary>" + lst.slice(4).map(arow).join("") + "</details>" : "") + "</div></div>" +
      (lk1 ? '<div class="card"><h3><button class="tap" data-k="lockin">When anchors can sell ' + Q + '</button></h3><div class="lk"><div><div class="small">Half of their shares unlock</div><div class="lv">' + dw(lk1) + " " + lk1.getFullYear() + '</div><div class="small">' + SH(Ak.sh / 2) + " shares · " + rel(lk1) + '</div></div><div><div class="small">The other half unlocks</div><div class="lv">' + dw(lk2) + " " + lk2.getFullYear() + '</div><div class="small">' + SH(Ak.sh / 2) + " shares · " + rel(lk2) + '</div></div></div><p class="small" style="margin:10px 0 0">Anchor bidding: ' + (anc ? dw(anc) : "") + " · " + SH(Ak.sh) + " shares at ₹" + up + "</p></div>" : "") + "</div>");
    ex("anchor", { k: "Anchors", t: "Anchor investors", one: "Big funds that promise to buy a day before the public can bid. They are like the first customers in a new shop.", rows: Ak.cat.map(function (c) { return [E(c[0]), CR(c[1]) + " (" + PC(c[1] / Ak.cr * 100, 0) + ")"]; }).concat([["Anchor book: " + SH(Ak.sh) + " shares × ₹" + up, CR(Ak.cr), 1]]), why: "Well-known long-term funds in the anchor book give comfort about the price. They cannot sell on listing day.", here: "The largest anchor was " + E(lst[0][0]) + " with " + CR(lst[0][2]) + "." });
    if (lk1) ex("lockin", { k: "Anchors", t: "When anchors can sell", one: "Anchors must wait before selling: half their shares after 30 days, the rest after 90 days.", rows: [["Allotment date", dd(al2) + " " + al2.getFullYear()], ["+ 30 days: half unlocks", dd(lk1) + " " + lk1.getFullYear()], ["+ 90 days: the rest unlocks", dd(lk2) + " " + lk2.getFullYear(), 1]], why: "On unlock days extra shares can be sold, which can push the price down for a while.", here: "If you hold the shares, these two dates are worth noting." });
  }

  /* Use of money */
  if (I && I.fresh && I.obj && I.obj.some(function (o) { return o[1]; })) {
    var O = I.obj.filter(function (o) { return o[1] != null; }), rest = Math.round((fresh - O.reduce(function (a, o) { return a + o[1]; }, 0)) * 100) / 100;
    var lc1 = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };
    ch("money", "Use of money", "Use of money", O.slice(0, 2).map(function (o) { return CR(o[1]) + " for " + E(lc1(o[0])); }).join(", "), "What the company says it will do with the " + CR(fresh) + " of new money.",
      '<div class="card"><h3><button class="tap" data-k="objects">Planned use of the ' + CR(fresh) + " " + Q + "</button></h3>" + O.map(function (o) { return '<div class="row"><span>' + E(o[0]) + '</span><div class="trk"><i style="width:' + (o[1] / fresh * 100) + '%;background:#0E7C86"></i></div><span class="num">' + CR(o[1]) + "</span></div>"; }).join("") + (rest > 0 ? '<div class="row"><span>General corporate purposes and issue costs</span><div class="trk"><i style="width:' + (rest / fresh * 100) + '%;background:#CFE9EB"></i></div><span class="num">' + CR(rest) + "</span></div>" : "") + "</div>");
    ex("objects", { k: "Use of money", t: "What the new money is for", one: "The company must say in its offer document how it will spend the money it raises.", rows: O.map(function (o) { return [E(o[0]), CR(o[1])]; }).concat(rest > 0 ? [["General corporate purposes and issue costs (the rest)", CR(rest)]] : []).concat([["New money (fresh issue)", CR(fresh), 1]]), why: "Money for new plants can grow sales; repaying debt saves interest. Money from the offer for sale goes to the sellers, not the company." });
  }

  /* Financials */
  var per = String(F.p || "").split(",").filter(Boolean);
  if (per.length && F.P && (F.O || F.R)) {
    var Rv = F.O && F.O.every(function (v, i) { return v != null || !/-Mar-/.test(per[i]); }) ? F.O : (F.R || []), Pv = F.P || [], Nv = F.N || [], Bv = F.B || [], Ev = F.E;
    var lab = function (s) { var m = /(\d+)-(\w+)-(\d+)/.exec(s); return m ? (m[2] === "Mar" ? "FY" + m[3] : m[2] + "-" + m[3]) : s; };
    var fyi = per.findIndex(function (p) { return /-Mar-/.test(p); }), fyp = per.map(function (p, i) { return i; }).filter(function (i) { return /-Mar-/.test(per[i]); });
    var idx = per.map(function (p, i) { return i; }).reverse().filter(function (i) { return Rv[i] != null; }).slice(-4);
    var mxR = Math.max.apply(0, idx.map(function (i) { return Rv[i]; }));
    var KK = [];
    if (fyi >= 0 && Nv && Nv[fyi] && Pv[fyi] != null) { var roe = Pv[fyi] / Nv[fyi] * 100; KK.push(["roe", "Return on equity", PC(roe), lab(per[fyi]) + " profit ÷ net worth"]); ex("roe", { k: "Financials", t: "Return on equity (ROE)", one: "How much profit the company makes for every ₹100 its owners have put in.", rows: [["Profit " + lab(per[fyi]), CR(Pv[fyi])], ["Net worth " + lab(per[fyi]), CR(Nv[fyi])], ["Profit ÷ net worth = return on equity (ROE)", PC(roe), 1]], why: "Above 15% is good; above 20% is strong. Borrowing can lift it, so read it with debt to equity." }); }
    if (I && I.kpi) { var kj = -1; I.kpi.p.forEach(function (p, i) { if (/^FY/.test(p)) kj = i; }); if (kj >= 0) { KK.push(["roce", "Return on capital", PC(I.kpi.roce[kj]), I.kpi.p[kj] + ", offer document"]); ex("roce", { k: "Financials", t: "Return on capital employed (ROCE)", one: "Profit from the business for every ₹100 of all money used: owners' plus borrowed.", rows: I.kpi.p.map(function (p, i) { return ["ROCE " + p, PC(I.kpi.roce[i], 2), i === kj]; }), eq: "As stated in the offer document: operating profit before interest and tax ÷ capital employed (net worth + debt).", why: "It is fairer than ROE for a company with debt, because it counts the borrowed money too." }); } }
    if (fyi >= 0 && Ev && Ev[fyi] != null && Rv[fyi]) { var em = Ev[fyi] / Rv[fyi] * 100; KK.push(["ebm", "Operating margin", PC(em), lab(per[fyi]) + " EBITDA ÷ sales"]); ex("ebm", { k: "Financials", t: "Operating margin (EBITDA margin)", one: "Out of every ₹100 of sales, how much the core business earns before interest, tax and wear and tear.", rows: [["EBITDA " + lab(per[fyi]), CR(Ev[fyi])], ["Sales " + lab(per[fyi]), CR(Rv[fyi])], ["EBITDA ÷ sales = operating margin", PC(em), 1]], eq: I && I.kpi && I.kpi.ebitda_m ? "The offer document states " + PC(I.kpi.ebitda_m[I.kpi.p.findIndex(function (p) { return p === lab(per[fyi]); })] || em, 2) + " for " + lab(per[fyi]) + "." : "", why: "A rising margin means the business keeps more of each sale." }); }
    if (fyi >= 0 && Bv && Bv[fyi] != null && Nv && Nv[fyi]) { var de = Bv[fyi] / Nv[fyi]; KK.push(["de", "Debt to equity", IN(de, 2) + "×", lab(per[fyi]) + " borrowing ÷ net worth"]); ex("de", { k: "Financials", t: "Debt to equity", one: "How much the company has borrowed for every ₹1 its owners have put in.", rows: [["Borrowing " + lab(per[fyi]), CR(Bv[fyi])], ["Net worth " + lab(per[fyi]), CR(Nv[fyi])], ["Borrowing ÷ net worth = debt to equity", IN(de, 2) + "×", 1]], why: "Below 0.5× is comfortable; above 1× means lenders have more money in the business than the owners." }); }
    if (I && I.prom) { KK.push(["prom", "Family stake", PC(I.prom.pre, Math.min(2, (String(I.prom.pre).split(".")[1] || "").length)) + " → " + PC(I.prom.post, Math.min(2, (String(I.prom.post).split(".")[1] || "").length)), "promoters before → after"]); ex("prom", { k: "Financials", t: "Family stake (promoter holding)", one: "How much of the company the founders and their group own, before and after the IPO.", rows: [["Before the IPO", PC(I.prom.pre, 2) + " of " + SH(I.pre_sh) + " shares"], ["Shares promoters sell", SH(I.ofs.sellers.filter(function (s) { return s[1] === "Promoter"; }).reduce(function (a, s) { return a + s[2]; }, 0))], ["New shares issued", SH(I.fresh ? I.fresh.sh : 0)], ["After the IPO", PC(I.prom.post, 2), 1]], eq: "After = (promoter shares before − shares they sell) ÷ total shares after the IPO.", why: "When owners keep a big stake, their interests stay tied to other shareholders'." }); }
    var gr = fyp.length > 1 && Rv[fyp[0]] > 0 && Rv[fyp[fyp.length - 1]] > 0 ? (Math.pow(Rv[fyp[0]] / Rv[fyp[fyp.length - 1]], 1 / (fyp.length - 1)) - 1) * 100 : null;
    var ly = fyp.length > 1 ? (Pv[fyp[0]] / Pv[fyp[1]] - 1) * 100 : null, sy = fyp.length > 1 ? (Rv[fyp[0]] / Rv[fyp[1]] - 1) * 100 : null;
    var p0 = fyp.length > 1 ? Pv[fyp[0]] : null, p1 = fyp.length > 1 ? Pv[fyp[1]] : null;
    // Profit change in words: a ratio of two losses, or of a loss and a profit, is not a percentage rise or fall (LESSONS L17).
    var pw = p0 == null || p1 == null || p1 === 0 ? "" : p0 > 0 && p1 > 0 ? " and profit " + (ly >= 0 ? "up " : "down ") + PC(Math.abs(ly), 0) : p0 < 0 && p1 < 0 ? " and the loss " + (Math.abs(p0) <= Math.abs(p1) ? "narrowed " : "widened ") + PC(Math.abs(Math.abs(p0) / Math.abs(p1) - 1) * 100, 0) : p0 > 0 ? " and a loss turned into a profit" : p0 < 0 ? " and a profit turned into a loss" : "";
    var fhead = sy == null || !isFinite(sy) ? (Rv[0] != null ? "Sales " + CR(Rv[0]) + " in the latest period" : fyi >= 0 && Pv[fyi] != null ? (Pv[fyi] < 0 ? "A loss of " + CR(-Pv[fyi]) : "Profit " + CR(Pv[fyi])) + " in " + lab(per[fyi]) : "Financials from the offer document") : "Sales " + (sy >= 0 ? "up " : "down ") + PC(Math.abs(sy), 0) + pw + " in " + lab(per[fyp[0]]);
    ch("fin", "Financials", "Financials", fhead, "From the restated accounts in the offer document." + (fyi > 0 ? " " + lab(per[0]) + " is a part year." : ""),
      '<div class="grid2">' + (idx.length ? '<div class="card"><h3><button class="tap" data-k="sales">Sales and profit ' + Q + '</button></h3><div class="fcols" style="grid-template-columns:repeat(' + idx.length + ',minmax(0,1fr))">' + idx.map(function (i) { return '<div><span class="num">' + CR(Math.round(Rv[i])) + '</span><i style="height:' + (Rv[i] / mxR * 130) + 'px"></i><span class="num pv">' + (Pv[i] != null ? (Pv[i] < 0 ? "−" : "") + CR(Math.abs(Pv[i])) : "–") + '</span><span class="small">' + lab(per[i]) + "</span></div>"; }).join("") + '</div><div class="legend"><span><b style="background:#0E7C86"></b>Sales (bar, top number)</span><span><b style="background:#F2725E"></b>Profit (coral number)</span></div></div>' : '<div class="card"><h3>Profit by year</h3><table class="pyr">' + per.map(function (p, i) { return Pv[i] == null ? '' : '<tr><td>' + lab(p) + (/-Mar-/.test(p) ? '' : ' (part year)') + '</td><td class="num">' + (Pv[i] < 0 ? '−' : '') + CR(Math.abs(Pv[i])) + '</td></tr>'; }).join('') + '</table><p class="small">Sales are not shown yet: we publish them once checked sources agree.</p></div>') +
      (KK.length ? '<div class="card"><h3>Health numbers</h3><div class="k2">' + KK.map(function (k) { return '<button class="tile" data-k="' + k[0] + '"><span class="l">' + k[1] + Q + '</span><div class="v">' + k[2] + '</div><span class="s">' + k[3] + "</span></button>"; }).join("") + "</div></div>" : "") + "</div>" +
      '<details class="card fullst" id="fullst" style="margin-top:14px"><summary style="cursor:pointer;font-weight:600;color:#0A5F67">Open the full financial study: every year, every ratio, the health checklist and listed peers</summary><section id="study"><p class="small">Loading the study…</p></section></details>');
    ex("sales", { k: "Financials", t: "Sales and profit", one: "Sales is the money from what the company sells. Profit is what is left after every cost and tax.", rows: idx.slice().reverse().map(function (i) { return [lab(per[i]) + (/-Mar-/.test(per[i]) ? "" : " (part year)"), CR(Rv[i]) + " sales · " + (Pv[i] != null ? CR(Math.abs(Pv[i])) : "–") + (Pv[i] < 0 ? " loss" : " profit")]; }).concat(gr != null ? [["Sales growth a year, " + lab(per[fyp[fyp.length - 1]]) + " to " + lab(per[fyp[0]]), SG(gr), 1]] : []), why: "Steady growth in both, with profit keeping pace with sales, is what you want to see." });
  }

  /* Members: price check and scorecard (filled by js/analysis.js) */
  if (K === "calendar" && $("#ana")) { CH.push(["ana", "Score"]); }

  /* Views */
  if (I && I.views_ext && I.views_ext.length) {
    var VT = { Apply: "pg", "May apply": "pg", Neutral: "pa", Avoid: "pr", "Not rated": "pn" }, VC = { Apply: "#1D7A5A", "May apply": "#6BAE8E", Neutral: "#E0A84A", Avoid: "#C0392B", "Not rated": "#B9C9CC" };
    var vc = {}; I.views_ext.forEach(function (v) { vc[v[1]] = (vc[v[1]] || 0) + 1; });
    var vk = Object.keys(VT).filter(function (k) { return vc[k]; });
    ch("views", "Views", "Brokerage views", vk.map(function (k) { return vc[k] + " " + k.toLowerCase(); }).join(", "), "Ratings published by brokerages before bidding, as listed by trackers.",
      '<div class="card"><h3><button class="tap" data-k="views">The tally ' + Q + '</button></h3><div class="bar">' + vk.map(function (k) { return '<i style="width:' + (vc[k] / I.views_ext.length * 100) + "%;background:" + VC[k] + '"></i>'; }).join("") + '</div><div style="margin-top:10px">' + vk.map(function (k) { return '<div class="row vrow"><span class="pill ' + VT[k] + '">' + k + " " + vc[k] + '</span><span style="font-size:14px">' + I.views_ext.filter(function (v) { return v[1] === k; }).map(function (v) { return E(v[0]); }).join(", ") + "</span></div>"; }).join("") + '</div><p class="small" style="margin:10px 0 0">Members also see the notes IPO Atlas has read in full, with what each said and how much weight it gets.</p></div>');
    ex("views", { k: "Views", t: "Brokerage views", one: "What brokers said about the IPO before it opened, counted up.", rows: vk.map(function (k) { return [k, vc[k]]; }).concat([["Houses listed", I.views_ext.length, 1]]), why: "Many views together are a useful check, but each house has its own method and some help sell the issue." });
  }

  /* Sector record */
  var rc = (D.rec || []).filter(function (x) { return x.lg != null; });
  if (rc.length >= 3) {
    var lgs = rc.map(function (x) { return x.lg; }).sort(function (a, b) { return a - b; }), med = function (a) { return a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var rets = rc.map(function (x) { return x.ret; }).filter(function (v) { return v != null; }).sort(function (a, b) { return a - b; }), upn = rets.filter(function (v) { return v > 0; }).length;
    var lo = Math.min(-20, lgs[0]), hi = Math.max(40, lgs[lgs.length - 1]), xp = function (v) { return (v - lo) / (hi - lo) * 100; }, ml = med(lgs), mr = rets.length ? med(rets) : null;
    ch("sector", "Sector", "Sector record", rc.length + " recent " + E(String(U.sector || "").toLowerCase()) + " IPOs: median listing gain " + SG(ml), "IPOs from the same sector that listed in the last 12 months. Past listings do not predict this one.",
      '<div class="card"><h3><button class="tap" data-k="sector">Listing-day gains, one dot each ' + Q + '</button></h3><div class="dots"><div class="ax"></div><div class="zero" style="left:' + xp(0) + '%"></div>' + lgs.map(function (v, i) { return '<i title="' + IN(v, 1) + '%" style="left:calc(' + xp(v) + "% - 7px);top:" + (22 + (i % 3 - 1) * 9) + "px;background:" + (v >= 0 ? "#0E7C86" : "#F2725E") + '"></i>'; }).join("") + '<div class="med" style="left:calc(' + xp(ml) + '% - 1px)"></div></div><div class="dlab small"><span style="left:0">' + IN(lo, 0) + '%</span><span style="left:' + xp(0) + '%;transform:translateX(-50%)">0%</span><span style="right:0">+' + IN(hi, 0) + '%</span></div><p class="small" style="margin:4px 0 0">Dark red line: the middle (median). Teal dots gained on listing day, coral dots fell.</p><div class="grid3" style="margin-top:12px"><div><div class="small">Median listing gain</div><div class="big">' + SG(ml) + '</div></div><div><div class="small">Median return to date</div><div class="big">' + (mr != null ? SG(mr) : "–") + '</div></div><div><div class="small">Above issue price now</div><div class="big">' + upn + " of " + rets.length + "</div></div></div></div>");
    ex("sector", { k: "Sector", t: "Sector record", one: "How similar companies did when they listed. Each dot is one IPO.", rows: [["IPOs in the sector, last 12 months", rc.length], ["Middle (median) listing-day gain", SG(ml)], ["Middle return from issue price today", mr != null ? SG(mr) : "–"], ["Trading above issue price", upn + " of " + rets.length, 1]], why: "It shows how the market has treated similar companies lately. It does not tell you how this IPO will list." });
  }

  else if (K === "pipeline") ex("sector", { k: "Sector", t: "Sector", one: "The kind of business the company is in.", rows: [["Sector", E(U.sector === "Other" ? "Other (outside our 12 sector groups)" : U.sector || "–"), 1]], why: U.sector === "Other" ? "Companies under Other are not alike, so we do not compare them as a group." : "We show how recent IPOs from a sector listed once at least three have done so in the last 12 months." });

  /* Notes */
  var pts = (A.points || []);
  if (pts.length) {
    var good = pts.filter(function (p) { return !/watch|risk|customer|concentrat/i.test(p[0]); }), bad = pts.filter(function (p) { return /watch|risk|customer|concentrat/i.test(p[0]); });
    var card = function (lab, cls, a) { return a.length ? '<div class="card"><span class="pill ' + cls + '">' + lab + '</span><ul class="nl">' + a.map(function (p) { return "<li><b>" + E(p[0]) + ".</b> " + E(inr(p[1])) + "</li>"; }).join("") + "</ul></div>" : ""; };
    ch("notes", "Notes", "Our notes", "The offer document in short", "Each line is one fact, with its source below." , '<div class="grid2">' + card("Good to know", "pg", good) + card("Watch", "pr", bad) + "</div>" + (A.src ? '<p class="small" style="margin:8px 0 0">Source: ' + E(inr(A.src)) + "</p>" : ""));
  }

  /* More: updates and parties */
  var ups = (D.ups || []), corr = ups.filter(function (x) { return x.kind === "Correction"; })[0];
  var keep = ups.filter(function (x) { return !(afterClose && /intraday|so far/i.test(x.text)) && !(corr && x !== corr && x.kind === "Subscription" && x.time < corr.time); });
  var urow = function (x) { return '<div class="up"><div class="small">' + E(x.time.slice(8, 10)) + " " + MO[+x.time.slice(5, 7) - 1] + " · " + E(x.kind) + '</div><div>' + E(inr(x.text)) + (x.url ? ' <a href="' + E(x.url) + '" rel="noopener" target="_blank" class="small">' + E(x.src || "source") + "</a>" : "") + "</div></div>"; };
  var parts = [];
  if (D.lm && D.lm.length) parts.push(["Lead manager" + (D.lm.length > 1 ? "s" : ""), E(D.lm.join(", "))]);
  if (D.reg) parts.push(["Registrar", E(D.reg)]);
  if (I && I.fv) parts.push(["Face value", "₹" + I.fv + " a share"]);
  if (I && I.pre_sh) parts.push(["Shares before → after", SH(I.pre_sh) + " → " + SH(I.post_sh)]);
  if (keep.length || parts.length) ch("more", "More", "More", "Latest news and who runs the issue", "",
    '<div class="grid2">' + (keep.length ? '<div class="card"><h3>Latest updates</h3>' + keep.slice(0, 3).map(urow).join("") + (keep.length > 3 ? '<details class="more"><summary>Show all ' + keep.length + " updates</summary>" + keep.slice(3).map(urow).join("") + "</details>" : "") + (afterClose && ups.length > keep.length ? '<p class="small">Intraday readings are folded away once the final count is in.</p>' : "") + "</div>" : "") +
    (parts.length ? '<div class="card"><h3>Documents and parties</h3>' + parts.map(function (p) { return '<div class="row prow"><span>' + p[0] + '</span><span class="num">' + p[1] + "</span></div>"; }).join("") + (I && I.src ? '<p class="small" style="margin:10px 0 0">Sources: ' + E(I.src) + "</p>" : "") + "</div>" : "") + "</div>");

  $("#v2main").innerHTML = H;
  /* move the members' box and FAQ into place, after Financials / at the end */
  var ana = document.getElementById("anaw"), fin = document.getElementById("fin"), more = document.getElementById("more");
  if (ana) { var after = document.getElementById("money") || document.getElementById("anchors") || fin || document.getElementById("demand"); if (fin) fin.parentNode.insertBefore(ana, fin.nextSibling); else if (after) after.parentNode.insertBefore(ana, after.nextSibling); }

  /* jump bar */
  var order = [].slice.call(document.querySelectorAll("#v2main .ch, #anaw")).map(function (s) { return s.id === "anaw" ? ["anaw", "Score"] : [s.id, (CH.filter(function (c) { return c[0] === s.id; })[0] || [s.id, s.id])[1]]; });
  $("#v2jump").innerHTML = order.map(function (c) { return '<a href="#' + c[0] + '">' + c[1] + "</a>"; }).join("");
  var links = [].slice.call(document.querySelectorAll("#v2jump a"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); }); var a = links.filter(function (a) { return a.classList.contains("on"); })[0]; if (a && a.parentNode.scrollWidth > a.parentNode.clientWidth) a.parentNode.scrollLeft = a.offsetLeft - 40; } }); }, { rootMargin: "-45% 0px -50% 0px" });
    [].slice.call(document.querySelectorAll("#v2main .ch, #anaw")).forEach(function (s) { io.observe(s); });
  }
  /* timeline: show the next step on narrow screens */
  var sc = document.querySelector("#dates .scroll"), nst = sc && sc.querySelector(".st.n"); if (nst && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = nst.offsetLeft - 20;

  /* full financial study loads only when opened */
  var fst = document.getElementById("fullst");
  if (fst) fst.addEventListener("toggle", function () { if (!fst.open || fst.__l) return; fst.__l = 1; ["/js/explain.js?v=1231f", "/js/study.js?v=0102e"].forEach(function (src) { var sc = document.createElement("script"); sc.src = src; sc.async = false; document.head.appendChild(sc); }); });
  /* demand meter behaviour */
  var mD = document.getElementById("mD"), red = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var showDay = function (i) {
    var d = S.days[i]; setG("bg", d[4]); document.getElementById("mV").textContent = X(d[4]); var z = document.getElementById("mZ"); z.textContent = zone(d[4])[3]; z.className = "pill " + zone(d[4])[4];
    document.getElementById("mC").innerHTML = [["QIB", d[1]], ["NII", d[2]], ["Retail", d[3]]].map(function (c) { return '<span class="pill ' + zone(c[1])[4] + '">' + c[0] + " " + X(c[1]) + "</span>"; }).join("");
    [].slice.call(document.querySelectorAll(".mdb")).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.d === i)); });
  };
  var meterEl = document.getElementById("meter");
  if (meterEl) {
    if (S && S.days) { mD.addEventListener("click", function (e) { var b = e.target.closest(".mdb"); if (b) showDay(+b.dataset.d); }); showDay(S.days.length - 1); setG("bg", .1); }
    else if (d4) { setTimeout(function () { setG("bg", subNow); }, 300); }
    if (!(S && S.days) && d4) document.getElementById("mC").innerHTML = [["QIB", d4[0]], ["NII", d4[1]], ["Retail", d4[2]]].map(function (c) { return '<span class="pill ' + zone(c[1])[4] + '">' + c[0] + " " + X(c[1]) + "</span>"; }).join("");
    var played = false;
    var go = function () { if (played) return; played = true; if (!S || !S.days || red) { setG("bg", subNow); if (S && S.days) showDay(S.days.length - 1); return; } var i = 0; showDay(0); var t = setInterval(function () { i++; showDay(i); if (i >= S.days.length - 1) clearInterval(t); }, 900); };
    if ("IntersectionObserver" in window) { var mo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) go(); }, { threshold: .4 }); mo.observe(meterEl); } else go();
  }
})();
