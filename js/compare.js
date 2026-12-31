/* IPO Atlas compare: two IPOs side by side. Public data from /data.json and /financials.json; members also get scores. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var slug = function (s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var MO = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }, MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var cr = function (v) { if (v == null) return "–"; var a = Math.abs(v); return (v < 0 ? "−" : "") + "₹" + (a >= 100 ? Math.round(a).toLocaleString("en-IN") : a.toLocaleString("en-IN", { maximumFractionDigits: 1 })) + " cr"; };
  var pc = function (v) { return v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; };
  var pl = function (v) { return v == null || !isFinite(v) ? "–" : v.toFixed(1) + "%"; };
  var fdt = function (s) { if (!s) return "TBA"; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? (+m[3]) + " " + MN[+m[2] - 1] + " " + m[1] : s; };
  var D, F, ITEMS = [], PREM = null;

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
  function finStats(f) {
    if (!f || !f.p || !f.R) return null;
    f = prepIncome(f);
    var per = f.p.split(",").map(function (s) { var m = /(\d{2})-([A-Z][a-z]{2})-(\d{2})/.exec(s) || []; return { m: MO[m[2]], y: 2000 + (+m[3]) }; });
    var cnt = {}; per.forEach(function (p) { cnt[p.m] = (cnt[p.m] || 0) + 1; });
    var fyM = per.some(function (p) { return p.m === 2; }) ? 2 : +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (+b === per[per.length - 1].m) - (+a === per[per.length - 1].m); })[0];
    var full = []; per.forEach(function (p, i) { if (p.m === fyM) full.push(i); });
    if (!full.length) return null;
    var v = function (k, i) { return f[k] && f[k][i] != null ? f[k][i] : null; };
    var L = full[0], O = full[full.length - 1], yrs = full.length - 1, lab = function (i) { return (fyM === 2 ? "FY" : "CY") + String(per[i].y).slice(2); };
    var tiny = v("R", O) != null && v("R", L) > 0 && v("R", O) < v("R", L) * 0.05;
    var cagr = function (k) { var a = v(k, O), b = v(k, L); return !tiny && yrs > 0 && a > 0 && b > 0 ? (Math.pow(b / a, 1 / yrs) - 1) * 100 : null; };
    var R = v("R", L), P = v("P", L), N = v("N", L), B = v("B", L), A = v("A", L);
    var pm = R ? P / R * 100 : null, roe = N > 0 && P != null ? P / N * 100 : null, de = N > 0 && B != null ? B / N : null, roa = A ? P / A * 100 : null;
    var pmO = v("R", O) ? v("P", O) / v("R", O) * 100 : null, rc = cagr("R"), pcg = cagr("P");
    var allP = full.every(function (i) { return v("P", i) > 0; });
    var ck = [rc != null ? rc > 0 : null, allP, pcg != null && rc != null ? pcg > rc : null, roe != null ? roe >= 15 : null, de != null ? de < 1 : null, !tiny && pm != null && pmO != null && yrs > 0 ? pm > pmO : null];
    var oiX = v("X", L), oiT = v("T", L);
    return { useS: f.useS, oiSh: oiX != null && oiT > 0 ? oiX / oiT * 100 : null, oiP: oiX != null && v("P", L) > 0 ? oiX / v("P", L) * 100 : null, lab: lab(L), span: lab(O) + "–" + lab(L), R: R, P: P, N: N, B: B, pm: pm, roe: roe, de: de, roa: roa, rc: rc, pcg: pcg, ck: ck,
      pass: ck.filter(function (x) { return x === true; }).length, known: ck.filter(function (x) { return x !== null; }).length,
      years: full.slice().reverse().map(function (i) { return { l: lab(i), R: v("R", i), P: v("P", i) }; }) };
  }

  function pick(name) { return ITEMS.filter(function (i) { return i.name === name; })[0]; }
  function fill(sel, val) {
    var groups = [["Current IPOs", "calendar"], ["Listed IPOs", "listed"], ["Pipeline", "pipeline"]];
    sel.innerHTML = '<option value="">Choose an IPO…</option>' + groups.map(function (g) { return '<optgroup label="' + g[0] + '">' + ITEMS.filter(function (i) { return i.kind === g[1]; }).map(function (i) { return '<option value="' + esc(i.s) + '"' + (i.s === val ? " selected" : "") + ">" + esc(i.name) + "</option>"; }).join("") + "</optgroup>"; }).join("");
  }

  /* winner marking: returns ["w",""] / ["","w"] / ["",""] */
  function better(a, b, higher) { if (a == null || b == null || !isFinite(a) || !isFinite(b) || a === b) return ["", ""]; return (higher ? a > b : a < b) ? ["w", ""] : ["", "w"]; }

  function render() {
    var sa = $("ca").value, sb = $("cb").value;
    var url = location.pathname + (sa || sb ? "?a=" + sa + (sb ? "&b=" + sb : "") : "");
    history.replaceState(null, "", url);
    var op = $("copen"); if (!op) { op = document.createElement("div"); op.id = "copen"; op.style.cssText = "display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:-6px 4px 14px;font:600 13.5px Inter,sans-serif"; var cp = document.querySelector(".cpick"); if (cp) cp.parentNode.insertBefore(op, cp.nextSibling); }
    var lk = function (sel) { var o = sel.options[sel.selectedIndex]; return sel.value && o ? '<a href="/ipo/' + sel.value + '/" style="color:#1f7a63">Open ' + esc(o.textContent) + ' page →</a>' : "<span></span>"; };
    op.innerHTML = lk($("ca")) + lk($("cb"));
    if (!sa || !sb) { $("cout").innerHTML = '<div class="card ce"><div style="font-size:30px"></div><p>Choose two IPOs above to compare them side by side.</p><div class="sug" id="sug"></div></div>'; suggest(); return; }
    if (sa === sb) { $("cout").innerHTML = '<div class="card ce"><p>Pick two different IPOs.</p></div>'; return; }
    var A = ITEMS.filter(function (i) { return i.s === sa; })[0], B = ITEMS.filter(function (i) { return i.s === sb; })[0];
    if (!A || !B) return;
    var fa = finStats(F[A.name]), fb = finStats(F[B.name]), da = (F[A.name] || {}).d, db = (F[B.name] || {}).d;
    var rows = [], sec = function (t) { rows.push('<tr class="cs"><td colspan="3">' + t + "</td></tr>"); };
    var row = function (lab, va, vb, w, tip) { w = w || ["", ""]; rows.push('<tr><td' + (tip ? ' title="' + esc(tip) + '"' : "") + ">" + lab + '</td><td class="' + w[0] + '">' + va + '</td><td class="' + w[1] + '">' + vb + "</td></tr>"); };
    var stat = function (i) { return i.kind === "pipeline" ? esc(i.stage || "Pipeline") : i.kind === "listed" ? "Listed " + fdt(i.date) : esc(i.status || ""); };
    sec("The basics");
    row("Status", stat(A), stat(B)); row("Sector", esc(A.sector || "–"), esc(B.sector || "–"));
    row("Issue size", A.size ? "₹" + (+A.size).toLocaleString("en-IN") + " cr" : "–", B.size ? "₹" + (+B.size).toLocaleString("en-IN") + " cr" : "–");
    if (A.kind !== "pipeline" || B.kind !== "pipeline") {
      var price = function (i) { return i.kind === "listed" ? "₹" + i.issue + " (issue)" : esc(String(i.band || "TBA").replace(/^Rs /, "₹")); };
      row("Price", price(A), price(B));
      var minv = function (i) { return i.lot && i.upper ? "₹" + Math.round(i.lot * i.upper).toLocaleString("en-IN") + " (" + i.lot + " sh)" : "–"; };
      if (A.kind === "calendar" || B.kind === "calendar") row("Minimum investment", minv(A), minv(B));
      var bid = function (i) { return i.open ? fdt(i.open) + " – " + fdt(i.close) : i.kind === "listed" ? "Listed " + fdt(i.date) : "TBA"; };
      row("Bidding / listing", bid(A), bid(B));
    }
    if (A.kind === "listed" || B.kind === "listed") {
      sec("Since listing");
      row("Listing-day gain", A.kind === "listed" ? pc(A.lg) : "–", B.kind === "listed" ? pc(B.lg) : "–", better(A.lg, B.lg, true));
      row("Return to date", A.kind === "listed" ? "<b>" + pc(A.ret) + "</b>" : "–", B.kind === "listed" ? "<b>" + pc(B.ret) + "</b>" : "–", better(A.ret, B.ret, true));
    }
    if (da || db || A.sub != null || B.sub != null) {
      sec("Demand (times subscribed)");
      var s = function (d, i, k) { var x = d ? d[k] : k === 3 ? i.sub : null; return x == null || isNaN(x) ? "–" : (+x).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "×"; };
      var g = function (d, i, k) { return d ? d[k] : k === 3 ? i.sub : null; };
      row("QIB (institutions)", s(da, A, 0), s(db, B, 0), better(g(da, A, 0), g(db, B, 0), true));
      row("Retail", s(da, A, 2), s(db, B, 2), better(g(da, A, 2), g(db, B, 2), true));
      row("Overall", s(da, A, 3), s(db, B, 3), better(g(da, A, 3), g(db, B, 3), true));
    }
    sec("Financials (latest full year" + (fa && fb && fa.lab !== fb.lab ? "s: " + fa.lab + " vs " + fb.lab : fa ? ": " + fa.lab : fb ? ": " + fb.lab : "") + ")");
    if (!fa && !fb) rows.push('<tr><td colspan="3" class="small">Financials not available yet for either company.</td></tr>');
    else {
      var g2 = function (f, k) { return f ? f[k] : null; };
      row("Sales / revenue", cr(g2(fa, "R")) + (fa && fa.useS ? ' <small class="small">sales</small>' : ""), cr(g2(fb, "R")) + (fb && fb.useS ? ' <small class="small">sales</small>' : ""), ["", ""], "Revenue from operations where known, else total income. Size, not quality, so no winner is marked");
      row("Other income share", fa && fa.oiSh != null ? pl(fa.oiSh) : "–", fb && fb.oiSh != null ? pl(fb.oiSh) : "–", better(g2(fa, "oiSh"), g2(fb, "oiSh"), false), "Other income ÷ total income in the latest full year. Lower means profit leans less on income outside the business");
      row("Other income vs profit", fa && fa.oiP != null ? pl(fa.oiP) : "–", fb && fb.oiP != null ? pl(fb.oiP) : "–", better(g2(fa, "oiP"), g2(fb, "oiP"), false), "Other income as a share of net profit. Above 25% means a large part of profit is not from the business");
      row("Profit after tax", cr(g2(fa, "P")), cr(g2(fb, "P")));
      row("Sales growth a year", pc(g2(fa, "rc")) + (fa ? ' <small class="small">' + fa.span + "</small>" : ""), pc(g2(fb, "rc")) + (fb ? ' <small class="small">' + fb.span + "</small>" : ""), better(g2(fa, "rc"), g2(fb, "rc"), true), "Compound annual growth over the years shown");
      row("Profit growth a year", pc(g2(fa, "pcg")), pc(g2(fb, "pcg")), better(g2(fa, "pcg"), g2(fb, "pcg"), true));
      row("Profit margin", pl(g2(fa, "pm")), pl(g2(fb, "pm")), better(g2(fa, "pm"), g2(fb, "pm"), true), "Profit ÷ sales (or total income where sales are not split out)");
      row("Return on equity", pl(g2(fa, "roe")), pl(g2(fb, "roe")), better(g2(fa, "roe"), g2(fb, "roe"), true), "Profit ÷ net worth");
      row("Debt to equity", g2(fa, "de") == null ? "–" : fa.de.toFixed(2) + "×", g2(fb, "de") == null ? "–" : fb.de.toFixed(2) + "×", better(g2(fa, "de"), g2(fb, "de"), false), "Lower is safer (lenders naturally run higher)");
      row("Return on assets", pl(g2(fa, "roa")), pl(g2(fb, "roa")), better(g2(fa, "roa"), g2(fb, "roa"), true));
      var dots = function (f) { return f ? '<span class="cdots">' + f.ck.map(function (x) { return '<i class="' + (x === true ? "y" : x === false ? "n" : "") + '"></i>'; }).join("") + "</span> " + f.pass + "/" + f.known : "–"; };
      row("Financial health checks", dots(fa), dots(fb), better(fa ? fa.pass / (fa.known || 1) : null, fb ? fb.pass / (fb.known || 1) : null, true), "Revenue growing · profitable every year · profit outgrowing revenue · ROE ≥ 15% · debt < 1× equity · margin improving");
    }
    /* members: scores */
    var sa2 = PREM && PREM[A.name], sb2 = PREM && PREM[B.name];
    sec("IPO Atlas score (members)");
    rows.push('<tr><td colspan="3" class="small" style="background:#fff8e8;color:#5a4612;line-height:1.5"><b>Educational scores only.</b> The scores, levels and listing outlooks on IPO Atlas are learning tools. They apply a fixed, published method to public information so readers can see how an IPO may be studied. They are not investment research, a rating, a recommendation or advice of any kind, and must not be read, relied on or used as a reason to apply for, buy, hold or sell any security. IPO Atlas is not registered with SEBI as a research analyst or investment adviser. Read the offer document, make your own decision and, if you need advice, consult a SEBI-registered adviser.</td></tr>');
    if (!PREM) rows.push('<tr><td>Atlas score, power points, valuation</td><td colspan="2"><a class="cbtn" href="/?signin=1&amp;next=' + encodeURIComponent(url) + '">Join free to compare scores</a></td></tr>');
    else {
      var sc = function (x) { return x ? "<b>" + x.score + "</b>/100 · " + esc(x.lab) : '<span class="small">Not on the current calendar</span>'; };
      row("Score and assessment", sc(sa2), sc(sb2), better(sa2 ? sa2.lvl * 1000 + sa2.score : null, sb2 ? sb2.lvl * 1000 + sb2.score : null, true), "Atlas score band first, then the score out of 100");
      row("Valuation", sa2 ? esc(sa2.val) : "–", sb2 ? esc(sb2.val) : "–");
      row("Analyst consensus", sa2 ? esc(sa2.cons) : "–", sb2 ? esc(sb2.cons) : "–");
    }
    var winsA = 0, winsB = 0; rows.forEach(function (r) { var m = r.match(/<td class="(w?)">[\s\S]*?<td class="(w?)">/); if (m) { if (m[1]) winsA++; if (m[2]) winsB++; } });
    var head = '<tr><th></th><th><a href="/ipo/' + A.s + '/">' + esc(A.name) + "</a></th><th><a href=\"/ipo/" + B.s + '/">' + esc(B.name) + "</a></th></tr>";
    var chart = (fa && fb) ? growthChart(A, fa, B, fb) : "";
    $("cout").innerHTML = '<div class="csum card"><div><span class="small">Stronger on</span><b>' + winsA + "</b><span>" + esc(A.name) + '</span></div><div class="vs">vs</div><div><span class="small">Stronger on</span><b>' + winsB + "</b><span>" + esc(B.name) + "</span></div></div>" +
      '<div class="card scroll" style="padding:0"><table class="ct"><thead>' + head + "</thead><tbody>" + rows.join("") + "</tbody></table></div>" + chart +
      '<p class="small">Gold highlight = the stronger figure on that line, where higher (or lower, for debt) is clearly better. Revenue and profit size are not marked. This is a comparison of published figures, not a recommendation. <button class="lnk" id="cswap" type="button">Swap sides ⇄</button> · <button class="lnk" id="ccopy" type="button">Copy link to this comparison</button></p>';
  }

  function growthChart(A, fa, B, fb) {
    var W = 760, H = 240, lab = [], all = [];
    fa.years.forEach(function (y) { if (lab.indexOf(y.l) < 0) lab.push(y.l); }); fb.years.forEach(function (y) { if (lab.indexOf(y.l) < 0) lab.push(y.l); });
    lab.sort(); var ser = [[A.name, fa, "#0f5c4e"], [B.name, fb, "#d9a441"]];
    ser.forEach(function (s) { s[1].years.forEach(function (y) { if (y.R != null) all.push(y.R); }); });
    var mx = Math.max.apply(0, all) * 1.12 || 1, x = function (i) { return lab.length < 2 ? W / 2 : 60 + i * (W - 110) / (lab.length - 1); }, y = function (v) { return 20 + (H - 60) * (1 - v / mx); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;height:auto"><line x1="40" x2="' + (W - 20) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#c7d6d1"/>';
    ser.forEach(function (se) { var pts = se[1].years.filter(function (q) { return q.R != null; }).map(function (q) { return x(lab.indexOf(q.l)) + "," + y(q.R); });
      s += '<polyline fill="none" stroke="' + se[2] + '" stroke-width="3.5" stroke-linejoin="round" points="' + pts.join(" ") + '"/>';
      se[1].years.forEach(function (q) { if (q.R == null) return; s += '<circle cx="' + x(lab.indexOf(q.l)) + '" cy="' + y(q.R) + '" r="5" fill="#fff" stroke="' + se[2] + '" stroke-width="3"><title>' + esc(se[0] + " " + q.l + ": " + cr(q.R)) + "</title></circle>"; }); });
    lab.forEach(function (l, i) { s += '<text x="' + x(i) + '" y="' + (H - 14) + '" text-anchor="middle" style="font:500 12px Inter,sans-serif;fill:#7a8d87">' + l + "</text>"; });
    s += "</svg>";
    return '<div class="card"><b>Revenue by year</b><div class="clg"><span><i style="background:#0f5c4e"></i>' + esc(A.name) + '</span><span><i style="background:#d9a441"></i>' + esc(B.name) + "</span></div>" + s + "</div>";
  }

  function suggest() {
    var c = ITEMS.filter(function (i) { return i.kind === "calendar"; }).slice(0, 6), pairs = [];
    for (var i = 0; i + 1 < c.length && pairs.length < 3; i += 2) pairs.push([c[i], c[i + 1]]);
    var l = ITEMS.filter(function (i) { return i.kind === "listed"; }); if (l.length > 1) pairs.push([l[0], l[1]]);
    var el = $("sug"); if (el) el.innerHTML = pairs.length ? "<span class='small'>Try:</span> " + pairs.map(function (p) { return '<a href="?a=' + p[0].s + "&b=" + p[1].s + '">' + esc(p[0].name) + " vs " + esc(p[1].name) + "</a>"; }).join("") : "";
  }

  /* members: compute score per calendar IPO by reusing analysis.js logic is heavy; premium.html's numbers are mirrored in analysis.js.
     Here we load analysis results lazily through the same scoring copy exposed by analysis-core (window.__ipoScore) if present. */
  async function loadPrem() {
    if (!window.supabase || !window.__ipoScore) return;
    var sbc = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
    var s = await sbc.auth.getSession(); if (!s.data.session) return;
    var r = await sbc.from("premium_data").select("data").eq("id", "full").maybeSingle(); var PD = r.data && r.data.data; if (!PD) return;
    if (window.__ipoLoad) await window.__ipoLoad();
    PREM = {}; (PD.upcoming || []).forEach(function (u) { try { PREM[u.name] = window.__ipoScore(PD, u); } catch (e) {} });
    render();
  }

  /* IPO comparison is part of the Founding Pass (Rs 19) and Founding Plus (Rs 59) */
  function lock(tier) {
    var out = $("cout"); if (!out || document.getElementById("clock")) return;
    out.classList.add("clocked");
    var msg = tier === "guest" ? "Sign in, then get the Founding Pass to compare IPOs side by side." : tier === "chai" ? "Your Chai Pass covers unlimited analysis. IPO comparison comes with the Founding Pass." : "IPO comparison comes with the Founding Pass and Founding Plus.";
    var d = document.createElement("div"); d.id = "clock"; d.className = "card";
    d.innerHTML = '<div class="clk-i"></div><h3>Compare any two IPOs side by side</h3><p>' + msg + ' Financials, ratios, demand, valuation and returns, with the better figure highlighted.</p><p><a class="clkb" href="/join/#plans">Get the Founding Pass · ₹49/month →</a></p><p class="small">Also includes 5 Study Packs and 5 allotment alerts a month.</p>';
    out.parentNode.insertBefore(d, out);
  }
  function unlock() { var out = $("cout"); if (out) out.classList.remove("clocked"); var d = document.getElementById("clock"); if (d) d.remove(); }
  async function gate() {
    if (!window.supabase) return lock("guest");
    var sbc = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
    var s = await sbc.auth.getSession(); if (!s.data.session) return lock("guest");
    var q = await sbc.rpc("my_quota"); if (q.error || !q.data) return lock("member");
    if (q.data.compare) unlock(); else lock(q.data.tier);
  }
  var st = document.createElement("style"); st.textContent = "#cout.clocked{filter:blur(5px);pointer-events:none;user-select:none;max-height:240px;overflow:hidden;opacity:.5;-webkit-mask-image:linear-gradient(#000 40%,transparent);mask-image:linear-gradient(#000 40%,transparent)}#clock{text-align:center;padding:26px 20px;border:1px solid #ecd9a8;background:linear-gradient(180deg,#fffaf0,#fff);margin:0 auto 16px;max-width:600px;box-shadow:0 18px 40px rgba(7,32,28,.10)}.clkb{display:inline-block;background:#0d2b27;color:#f3c56b;text-decoration:none;font:700 14px Inter,sans-serif;padding:11px 20px;border-radius:22px}.clkb:hover{background:#174a42}#clock .clk-i{font-size:30px}#clock h3{margin:6px 0 8px}";
  document.head.appendChild(st);

  Promise.all([fetch("/data.json").then(function (r) { return r.json(); }), fetch("/financials.json").then(function (r) { return r.json(); }).catch(function () { return {}; })]).then(function (x) {
    D = x[0]; F = x[1];
    var t = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
    D.upcoming.forEach(function (u) { var st = !u.open ? "Announced" : t < u.open ? "Upcoming" : (!u.close || t <= u.close) ? "Open" : (u.listing && t >= u.listing) ? "Listed" : "Closed, awaiting listing"; ITEMS.push(Object.assign({}, u, { kind: "calendar", status: st, s: slug(u.name) })); });
    D.listed.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).forEach(function (l) { if (!ITEMS.some(function (i) { return i.name === l.name; })) ITEMS.push(Object.assign({}, l, { kind: "listed", s: slug(l.name) })); });
    D.pipeline.forEach(function (p) { ITEMS.push(Object.assign({}, p, { kind: "pipeline", s: slug(p.name) })); });
    var q = new URLSearchParams(location.search), qa = q.get("a") || "", qb = q.get("b") || "";
    if (qa && !qb) { var me = ITEMS.filter(function (i) { return i.s === qa; })[0]; if (me) { var alt = ITEMS.filter(function (i) { return i.s !== qa && i.kind === me.kind && (i.sector === me.sector); })[0] || ITEMS.filter(function (i) { return i.s !== qa && i.kind === me.kind; })[0]; if (alt) qb = alt.s; } }
    fill($("ca"), qa); fill($("cb"), qb); render(); loadPrem(); gate();
    $("ca").onchange = render; $("cb").onchange = render;
    document.addEventListener("click", function (e) {
      if (e.target.id === "cswap") { var a = $("ca").value; $("ca").value = $("cb").value; $("cb").value = a; render(); }
      if (e.target.id === "ccopy") { navigator.clipboard && navigator.clipboard.writeText(location.href); e.target.textContent = "Link copied ✓"; }
    });
  });
})();
