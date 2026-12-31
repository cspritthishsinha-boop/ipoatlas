/* IPO Atlas members' analysis on each IPO page: the Atlas score (14 power points in 4 groups, js/score2.js), the price check,
   the listing outlook and the brokerage notes. Every power point and price figure opens a plain-words sheet with its working
   as a table (js/ipo2.js provides the sheet). The score comes from js/score2.js, the same engine premium.html and compare use.
   Valuation verdict, analyst consensus and listing outlook are worked out here and in premium.html the same way. */
(function () {
  var box = document.getElementById("ana");
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var med = function (a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var sg1 = function (v) { return (v > 0 ? "+" : "") + v; };
  var num = function (v, d) { return v == null || !isFinite(v) ? "n/a" : (+v).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 1 : d }); };
  var IN = function (v, d) { return (+v).toLocaleString("en-IN", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var ERP = 6, GG = 10;
  var TW = { A: 1, B: .8, C: .4 };
  var READY = window.IAS ? window.IAS.load() : Promise.resolve();
  window.__ipoLoad = function () { return READY; };

  function compute(D, u) {
    var asOf = new Date(D.as_of + "T00:00:00");
    /* market mood: share of the last 6 months' listings above issue, their median return, the last 60 days, manual reads */
    var c6 = new Date(asOf - 183 * 864e5), six = D.listed.filter(function (r) { return new Date(r.date + "T00:00:00") >= c6; });
    var g = {}; six.forEach(function (r) { (g[r.sector] = g[r.sector] || []).push(r); });
    var SS = Object.keys(g).map(function (s) { var v = g[s]; return { s: s, n: v.length, m: r1(med(v.map(function (x) { return x.ret; }))) }; }).sort(function (a, b) { return b.m - a.m; });
    var br = Math.round(100 * six.filter(function (r) { return r.ret > 0; }).length / (six.length || 1)), md = r1(med(six.map(function (r) { return r.ret; })));
    var c2 = new Date(asOf - 60 * 864e5), rec = D.listed.filter(function (r) { return new Date(r.date + "T00:00:00") >= c2; }), rm = r1(med(rec.map(function (r) { return r.ret; })));
    var S2 = SS.filter(function (x) { return x.n >= 3 && x.s !== "Other"; }), lead = S2.length ? S2[0].m - S2[S2.length - 1].m : 0;
    var mt = [br >= 60 ? 1 : br >= 45 ? .5 : 0, md >= 10 ? 1 : md >= 0 ? .5 : 0, lead >= 30 && S2[0] && S2[0].m >= 20 ? 1 : lead >= 15 ? .5 : 0, rm >= 10 ? 1 : rm >= 0 ? .5 : 0].concat(((D.market || {}).manual || []).map(function (m) { return m.v; }));
    var msum = mt.reduce(function (a, b) { return a + b; }, 0), regime = msum >= 6 ? "Risk-on" : msum >= 4 ? "Selective" : "Defensive";
    /* price ratios */
    var gsec = (D.market || {}).gsec || 7.2, ke = gsec + ERP, x = {};
    x.prem = u.pe != null && u.peer_pe != null ? u.pe / u.peer_pe - 1 : null;
    x.fair = u.upper && x.prem != null ? u.upper * u.peer_pe / u.pe : null; x.head = x.fair != null ? x.fair / u.upper - 1 : null;
    x.jpb = u.roe != null && ke - GG > .5 ? Math.max((u.roe - GG) / (ke - GG), .5) : null; x.pbx = u.pb != null && x.jpb != null ? u.pb / x.jpb : null;
    x.peg = u.pe != null && u.growth != null && u.growth > 0 ? u.pe / u.growth : null; x.ey = u.pe ? 100 / u.pe : null; x.gap = x.ey != null ? x.ey - gsec : null;
    var fl = [(x.peg != null && x.peg > 3) || (u.growth != null && u.growth < 0), x.prem != null && x.prem > .5, x.pbx != null && x.pbx > 3].filter(Boolean).length;
    x.verdict = fl >= 2 ? "Stretched" : fl === 1 ? "Full" : (x.head != null && x.head >= .2 && x.pbx != null && x.pbx <= 1) ? "Cheap" : (x.prem == null && x.pbx == null) ? "Not enough data" : "Fair";
    /* brokerage consensus, weighted by each source's track record */
    var V = u.views || [], w = V.reduce(function (p, v) { return p + (TW[v.tier] || .4); }, 0), c = w ? V.reduce(function (p, v) { return p + (TW[v.tier] || .4) * v.stance; }, 0) / w : null;
    var k = { c: c, w: w, n: V.length, lab: c == null ? "No coverage yet" : c >= .5 ? "Positive" : c >= .15 ? "Mildly positive" : c > -.15 ? "Mixed" : c > -.5 ? "Cautious" : "Negative" };
    /* listing outlook: demand, valuation, market mood and news (no grey market figures) */
    var p = 0, d = [];
    if (u.qib != null) { var q = u.qib >= 5 ? 2 : u.qib >= 1 ? 1 : -1; p += q; d.push("QIB demand " + u.qib + "× (" + sg1(q) + ")"); }
    if (u.sub != null) { var s2 = u.sub >= 10 ? 1 : u.sub < 1 ? -2 : 0; if (s2) { p += s2; d.push("Overall subscription " + u.sub + "× (" + sg1(s2) + ")"); } }
    var vv = x.verdict === "Cheap" ? 1 : x.verdict === "Stretched" ? -1 : 0; if (vv) { p += vv; d.push("Valuation " + x.verdict.toLowerCase() + " (" + sg1(vv) + ")"); }
    var mm = regime === "Risk-on" ? 1 : regime === "Defensive" ? -1 : 0; if (mm) { p += mm; d.push(regime + " market (" + sg1(mm) + ")"); }
    if (u.news_adj) { p += u.news_adj; d.push("News: " + (u.news_note || "") + " (" + sg1(u.news_adj) + ")"); }
    var ol = { p: p, lab: p >= 3 ? "Positive" : p >= 1 ? "Neutral" : "Weak", d: d };
    var A = window.IAS ? window.IAS.of(u) : null;
    return { A: A, score: A ? A.total : null, band: A ? A.band : "", x: x, k: k, ol: ol, regime: regime, gsec: gsec };
  }

  var cls = { g: "pg", a: "pa", r: "pr" };
  var light = function (v) { return v >= 7 ? "pg" : v >= 4 ? "pa" : "pr"; };
  var fv = function (p) { var v = p.value; if (v == null) return "–"; if (v === Infinity) return "no growth"; return p.unit === "×" ? IN(v, 2) + "×" : (p.key === "prem" && v > 0 ? "+" : "") + IN(v, 1) + "%"; };

  function render(D, u) {
    var R = compute(D, u), A = R.A, x = R.x, P = window.IPO2;
    if (!A) { box.innerHTML = '<p class="small">The score could not load. Please refresh.</p>'; return; }
    var ex = P ? P.ex : function () {}, Q = P ? P.Q : "";
    var G = A.groups, gk = ["biz", "safe", "price", "back"];
    var srt = gk.slice().sort(function (a, b) { return G[b].s - G[a].s; });
    var sum = "Strongest on " + G[srt[0]].name.toLowerCase() + " (" + r1(G[srt[0]].s) + " of 25); weakest on " + G[srt[3]].name.toLowerCase() + " (" + r1(G[srt[3]].s) + " of 25).";
    var h = '<div class="kick">Price check and scorecard · members</div><h2 style="font-size:clamp(23px,3.4vw,31px);margin:4px 0 6px">Atlas score ' + A.total + " out of 100: " + esc(A.band) + "</h2>" +
      '<p class="lead">14 power points in 4 groups of 25. Each power point gives 0 to 10 on a smooth scale, so a small change in a number moves the score a little, not a whole step. Tap any point for its working.</p>' +
      '<div class="card shero"><div class="sring" style="background:conic-gradient(#0E7C86 0 ' + A.total + '%,#E8F6F7 0)"><div><div><div style="font:700 30px/1 IBM Plex Sans,sans-serif">' + A.total + '</div><div class="small">of 100</div></div></div></div><div><span class="pill ' + cls[A.cls] + '">' + esc(A.band) + '</span> <span class="pill ' + (x.verdict === "Cheap" || x.verdict === "Fair" ? "pg" : x.verdict === "Stretched" ? "pr" : "pa") + '">Price: ' + esc(x.verdict) + '</span> <span class="pill ' + (R.ol.lab === "Positive" ? "pg" : R.ol.lab === "Neutral" ? "pa" : "pr") + '">Listing outlook: ' + esc(R.ol.lab) + '</span><p style="margin:8px 0 0;color:#47636A">' + esc(sum) + ' <button class="tap" data-k="a_method" style="color:#0E7C86;font-weight:600">How the score works ' + Q + "</button></p></div></div>" +
      '<div class="gp">' + gk.map(function (k) { return '<div class="gq"><div class="small">' + G[k].name + '</div><div class="v">' + IN(G[k].s, 1) + '<span class="small"> / 25</span></div><div class="trk"><i style="width:' + (G[k].s / 25 * 100) + '%;background:#0E7C86"></i></div></div>'; }).join("") + "</div>" +
      '<div class="grid2" style="margin-top:12px">' + gk.map(function (k) {
        var pts = A.order.filter(function (o) { return A.pts[o].g === k; });
        return '<details class="card gd" open><summary><b style="font:600 19px Newsreader,Georgia,serif">' + G[k].name + '</b><span class="small">' + pts.length + " power points · " + IN(G[k].s, 1) + " / 25 ▾</span></summary>" + pts.map(function (o) {
          var p = A.pts[o], key = "a_" + o;
          ex(key, { k: "Scorecard · " + G[k].name, t: p.name, one: p.one + ".", rows: (p.work ? [[p.work[0], p.work[1]]] : [["Figure", p.note || "Not available in our sources yet"]]).concat([["0 points at", (p.key === "prem" && p.zero > 0 ? "+" : "") + p.zero + p.unit], ["10 points at", p.ten + p.unit], ["Points", IN(p.pts, 1) + " of 10" + (p.missing ? " (neutral: no figure)" : ""), 1]]), eq: "Points = (figure − zero-point) ÷ (ten-point − zero-point) × 10, kept between 0 and 10. A missing figure scores a neutral 5.", why: G[k].why, here: p.missing ? (p.note || "We do not have this figure yet, so it scores a neutral 5.") : (p.pts >= 7 ? "Good on this point." : p.pts >= 4 ? "Fair on this point." : "Weak on this point.") });
          return '<button class="cp" data-k="' + key + '"><span><b style="font-size:14.5px">' + p.name + '</b><span class="small" style="display:block">' + p.one + '</span></span><span class="num" style="font-size:14px">' + fv(p) + '</span><span class="pill ' + (p.missing ? "pn" : light(p.pts)) + '">' + IN(p.pts, 1) + "</span></button>";
        }).join("") + "</details>";
      }).join("") + "</div>";
    ex("a_method", { k: "Scorecard", t: "How the Atlas score works", one: "Fourteen power points, each like a mini exam out of 10. They are grouped into four subjects, each worth 25 marks.", rows: gk.map(function (k) { return [G[k].name + " (" + G[k].n + " power points)", IN(G[k].s, 1) + " / 25"]; }).concat([["Atlas score", A.total + " / 100", 1]]), eq: "Group = average of its power points × 2.5. Bands: 80+ Strong · 65–79 Sound · 50–64 Mixed · 35–49 Weak · below 35 Fragile. Before bidding opens, institutions' demand scores a neutral 5.", why: "The score is a learning tool that applies one published method to every IPO. It is not advice to apply or not." });
    /* price check */
    var mc = u.mcap ? "₹" + IN(u.mcap) + " cr" : "n/a";
    h += '<h3 style="font-size:24px;margin:26px 0 4px">Price check</h3><p class="lead">Even a strong company can be a weak buy if the price is too high.</p><div class="grid2">' +
      '<div class="card"><h3><button class="tap" data-k="a_pe">Price ÷ profit (P/E) ' + Q + "</button></h3>" + (u.pe != null ? '<div class="row"><span>' + esc(u.name) + '</span><div class="trk"><i style="width:' + (u.peer_pe ? Math.min(100, 100 * u.pe / Math.max(u.pe, u.peer_pe)) : 100) + '%;background:#F2725E"></i></div><span class="num">' + num(u.pe) + "×</span></div>" : "") + (u.peer_pe != null ? '<div class="row"><span>Peer median</span><div class="trk"><i style="width:' + (100 * u.peer_pe / Math.max(u.pe, u.peer_pe)) + '%;background:#0E7C86"></i></div><span class="num">' + num(u.peer_pe) + "×</span></div>" : '<p class="small">' + esc(u.peer || "No comparable listed peers in the offer document.") + "</p>") + (u.peer ? '<p class="small" style="margin:8px 0 0">' + esc(u.peer) + "</p>" : "") + "</div>" +
      '<div class="card"><h3>More price checks</h3><div class="k2">' + [["a_fair", "Price at peer P/E", x.fair ? "₹" + num(x.fair, 0) : "n/a", "upper band ₹" + num(u.upper, 0)], ["a_pb", "Price to book", num(u.pb, 2) + (u.pb != null ? "×" : ""), "justified " + num(x.jpb, 2) + (x.jpb != null ? "×" : "")], ["a_ey", "Earnings yield", x.ey == null ? "n/a" : x.ey.toFixed(1) + "%", "10-yr G-sec " + R.gsec.toFixed(2) + "%"], ["a_mcap", "Company value", mc, "at the upper band"]].map(function (c) { return '<button class="tile" data-k="' + c[0] + '"><span class="l">' + c[1] + Q + '</span><div class="v">' + c[2] + '</div><span class="s">' + c[3] + "</span></button>"; }).join("") + "</div></div></div>";
    ex("a_pe", { k: "Price check", t: "Price ÷ profit (P/E)", one: "How many years of today's profit you pay for when you buy the company at this price.", rows: [["Company value at the upper band", mc], ["Profit, last full year", u.pat != null ? "₹" + num(u.pat) + " cr" : "n/a"], ["Value ÷ profit = P/E ratio", num(u.pe) + "×", 1]].concat(u.peer_pe != null ? [["Peer median P/E (offer document)", num(u.peer_pe) + "×"], ["P/E ÷ peer median P/E − 1 = P/E premium (+) or discount (−) to peers", (x.prem >= 0 ? "+" : "") + Math.round(x.prem * 100) + "%", 1]] : []), eq: "IPO Atlas uses one method for every IPO: value after the IPO at the upper band ÷ the last full year's profit. Other sites may use the share count before the IPO or a part-year profit doubled.", why: "Even a strong company can be a weak buy if the price is too high. A P/E far above its peers needs fast growth to make up for it." });
    ex("a_fair", { k: "Price check", t: "Price at peer P/E", one: "What the share would cost if it were priced like its listed peers on profit.", rows: x.fair ? [["Upper band", "₹" + num(u.upper, 0)], ["× peer P/E ÷ its P/E", num(u.peer_pe) + " ÷ " + num(u.pe)], ["Price at peer P/E", "₹" + num(x.fair, 0), 1], ["Gap to the upper band", (x.head >= 0 ? "+" : "") + Math.round(x.head * 100) + "%"]] : [["Price at peer P/E", "Needs a peer P/E", 1]], why: "It turns the P/E comparison into rupees per share, which is easier to picture." });
    ex("a_pb", { k: "Price check", t: "Price to book", one: "How many rupees you pay for each rupee of the company's net worth (its book value).", rows: [["Company value ÷ net worth after the IPO = P/B ratio (price to book)", num(u.pb, 2) + "×", 1], ["What its ROE supports (justified P/B)", num(x.jpb, 2) + "×"]], eq: "Justified P/B = (ROE − 10% growth) ÷ (cost of equity − 10%), where cost of equity = 10-year G-sec " + R.gsec.toFixed(2) + "% + 6%.", why: "A company that earns a high return on its net worth deserves a higher P/B; paying much more than its ROE supports is expensive." });
    ex("a_ey", { k: "Price check", t: "Earnings yield", one: "Profit as a percentage of the price: P/E turned upside down. Compare it with a safe government bond.", rows: [["100 ÷ P/E = earnings yield", x.ey == null ? "n/a" : x.ey.toFixed(2) + "%", 1], ["10-year government bond (G-sec)", R.gsec.toFixed(2) + "%"], ["Gap", x.gap == null ? "n/a" : (x.gap >= 0 ? "+" : "") + x.gap.toFixed(2) + " points"]], why: "If a safe bond pays more than the company earns on its price, you are betting on growth." });
    ex("a_mcap", { k: "Price check", t: "Company value", one: "What the whole company is worth at the top of the price band, after the IPO.", rows: [["Value at the upper band", mc, 1]], why: "Every price ratio starts from this number." });
    /* outlook and notes */
    h += '<div class="grid2" style="margin-top:14px"><div class="card"><h3>Listing outlook: <span class="pill ' + (R.ol.lab === "Positive" ? "pg" : R.ol.lab === "Neutral" ? "pa" : "pr") + '">' + esc(R.ol.lab) + '</span></h3><p class="small" style="margin:0 0 6px">Built from demand, price, market mood and news. No grey market figures are used.</p><ul class="nl">' + (R.ol.d.length ? R.ol.d.map(function (z) { return "<li>" + esc(z) + "</li>"; }).join("") : "<li>No signals yet.</li>") + "</ul></div>";
    var V = u.views || [];
    h += '<div class="card"><h3>Brokerage notes we read: ' + esc(R.k.lab) + (R.k.n ? " (" + R.k.n + ")" : "") + "</h3>" + (V.length ? V.map(function (v) { return '<div class="up"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(v.src) + '</b><span class="pill ' + (v.stance > 0 ? "pg" : v.stance < 0 ? "pr" : "pa") + '">' + esc(v.label || "") + '</span></div><div class="small">' + esc(v.date || "") + " · weight " + (TW[v.tier] || .4) + '</div><div style="font-size:14px">' + esc(v.gist || "") + (v.url ? ' <a href="' + esc(v.url) + '" rel="noopener" target="_blank" class="small">source</a>' : "") + "</div></div>"; }).join("") + '<p class="small" style="margin:8px 0 0">Weighted by each source\'s track record. Shown for information; IPO Atlas does not endorse any view.</p>' : '<p class="small">No notes read yet.</p>') + "</div></div>";
    if (u.note) h += '<div class="card" style="margin-top:14px"><h3>Our notes</h3><ul class="nl">' + String(u.note).split(/(?<=\.)\s+(?=[A-Z₹])/).map(function (z) { return "<li>" + esc(z.replace(/\bRs /g, "₹")) + "</li>"; }).join("") + "</ul></div>";
    h += '<p class="small" style="margin:12px 0 0">Educational scores only: a fixed, published method applied to public information. Not investment research, a rating or advice to apply, buy, hold or sell. IPO Atlas is not registered with SEBI. Data as of ' + esc(window.IA && IA.fmtTime ? IA.fmtTime(D.updated_at || D.as_of) : (D.updated_at || D.as_of)) + ". <a href='/premium.html'>Compare every IPO on the calendar →</a></p>";
    box.innerHTML = h; box.classList.add("on");
  }
  window.__ipoCompute = function (D, u) { return compute(D, u); };
  window.__ipoScore = function (D, u) { var R = compute(D, u); var bi = window.IAS ? IAS.BANDS.map(function (b) { return b[1]; }).indexOf(R.band) : -1; return { score: R.score, lvl: bi < 0 ? 0 : 4 - bi, lab: R.band, val: R.x.verdict, cons: R.k.lab }; };
  addEventListener("pageshow", function (e) { if (e.persisted && document.querySelector("#ana .wall")) location.reload(); });
  /* one free score a day for visitors (data.json -> free_sample) */
  function freeSample() {
    fetch("/data.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(async function (D) {
      await READY;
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
    await READY;
    try { render(D, u); } catch (e) { box.innerHTML = '<p class="small">The analysis could not be shown. Please open <a href="/premium.html">the full analysis page</a>.</p>'; }
    try { if (window.__RV && window.__RV.launch_until && !window.__RV.lifetime && new Date() <= new Date(window.__RV.launch_until)) box.insertAdjacentHTML("afterbegin", '<p class="small" style="background:#fff8e8;border:1px solid #ecd9a8;border-radius:10px;padding:8px 12px;margin:0 0 12px">Launch offer: the full analysis is free for you until <b>' + (function(d){var M=['January','February','March','April','May','June','July','August','September','October','November','December'];var x=new Date(new Date(d).getTime()+5.5*3600e3);return x.getUTCDate()+' '+M[x.getUTCMonth()]+' '+x.getUTCFullYear()})(window.__RV.launch_until) + '</b>. After that, members get 3 free, then any plan or a ₹9 pay-as-you-go pick.</p>'); } catch (e) {}
  });
})();
