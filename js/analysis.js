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
    t.push((u.qib || 0) >= 1 && (u.sub || 0) >= 3 ? 1 : (u.sub || 0) >= 1 ? .5 : 0);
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
      u.sub == null ? "Bidding not started" : "Overall " + u.sub + "×" + (u.qib != null ? " · QIB " + u.qib + "×" : ""),
      "Assessed from the offer document", "Assessed from the offer document"];
    return { t: t, W: W, score: score, x: x, k: k, l: l, adj: adj, ol: ol, regime: regime, reads: reads, sec: sec, gsec: gsec };
  }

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
      '<div class="atags">' + tag("Valuation: " + x.verdict, vc) + tag("Analysts: " + R.k.lab + (R.k.n ? " (" + R.k.n + ")" : ""), kc) + tag("Listing outlook: " + R.ol.lab, oc) + "</div></div></div>";
    h += SD;
    h += "<h3>The nine tests, in plain words</h3><div class='atests'>" + TN.map(function (n, i) {
      return '<div class="at"><div><b>' + n + '</b><span class="small">' + TIP[i] + '</span><span class="ard">' + esc(R.reads[i]) + "</span></div><div style='text-align:right'>" + dot(R.t[i]) + '<span class="small">weight ' + R.W[i] + "</span></div></div>";
    }).join("") + "</div>";
    h += "<h3>Is the price fair?</h3><div class='agrid'>" + [
      ["P/E at upper band", num(u.pe), "Price ÷ earnings per share"], ["Peer P/E", num(u.peer_pe) + (u.peer ? " · " + esc(u.peer) : ""), "Listed company used for comparison"],
      ["Premium to peers", pct(x.prem), "Positive = costlier than peers"], ["Price at peer P/E", x.fair ? "₹" + num(x.fair, 0) : "n/a", "Upper band ₹" + num(u.upper, 0) + (x.head != null ? " · " + pct(x.head) + " headroom" : "")],
      ["P/B", num(u.pb, 2), "Price ÷ book value"], ["Justified P/B", num(x.jpb, 2), "What ROE of " + (u.roe == null ? "n/a" : u.roe + "%") + " supports"],
      ["PEG", num(x.peg, 2), "P/E ÷ growth; under 1.5 is reasonable"], ["Earnings yield", x.ey == null ? "n/a" : x.ey.toFixed(1) + "%", x.gap == null ? "" : (x.gap >= 0 ? "+" : "") + x.gap.toFixed(1) + " pts vs " + R.gsec + "% G-sec"],
      ["Market cap", u.mcap ? "₹" + num(u.mcap, 0) + " cr" : "n/a", "At the upper band"], ["Price to sales", num(x.ps, 1), x.pm != null ? "PAT margin " + x.pm.toFixed(1) + "%" : ""]
    ].map(function (c) { return '<div class="ac"><span class="small">' + c[0] + "</span><b>" + c[1] + '</b><span class="small">' + c[2] + "</span></div>"; }).join("") + "</div>";
    h += "<h3>Listing outlook: " + tag(R.ol.lab, oc) + "</h3><p class='small'>Built from demand, valuation, market mood and news. No grey market figures are used.</p><ul class='adl'>" + (R.ol.d.length ? R.ol.d.map(function (z) { return "<li>" + esc(z) + "</li>"; }).join("") : "<li>Not enough signals yet. This fills in as bidding progresses.</li>") + "</ul>";
    var V = u.views || [];
    h += "<h3>What brokerages and analysts say</h3>" + (V.length ? '<div class="aviews">' + V.map(function (v) {
      return '<div class="av"><div><b>' + esc(v.src) + '</b> <span class="small">· tier ' + esc(v.tier) + " · " + esc(v.date || "") + '</span><p>' + esc(v.gist || "") + '</p></div><div style="text-align:right">' + tag(v.label || "", v.stance > 0 ? "g" : v.stance < 0 ? "r" : "a") + (v.url ? '<br><a class="small" href="' + esc(v.url) + '" target="_blank" rel="noopener nofollow">Source ↗</a>' : "") + "</div></div>";
    }).join("") + "</div><p class='small'>Weighted by each source's track record (tier A counts most). Shown for information; IPO Atlas does not endorse any view.</p>" : "<p class='small'>No published views collected yet.</p>");
    if (u.note) h += "<h3>Our notes</h3><div class='anote'>" + esc(u.note) + "</div>";
    h += "<p class='small' style='margin-top:14px'>Data as of " + esc(window.IA ? IA.fmtTime(D.updated_at || D.as_of) : (D.updated_at || D.as_of)) + ". Analysis for information and education, not a recommendation to apply. <a href='/premium.html'>Compare with all IPOs →</a></p>";
    h += SD;
    box.innerHTML = h; box.classList.add("on");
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
