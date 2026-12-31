/* IPO Atlas guides: live, relatable examples from today's IPO data (data.json). */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var sl = function (s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var inr = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
  var T = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
  var H = +new Date(Date.now() + 5.5 * 36e5).toISOString().slice(11, 13); /* IST hour: bidding closes at 5 pm */
  var shut = function (u) { return u.close < T || (u.close === T && H >= 17); };
  var iso = function (s) { return /^\d{4}-\d\d-\d\d$/.test(s || ""); };
  var dm = function (s) { if (!iso(s)) return "TBA"; var d = new Date(s + "T00:00:00Z"); return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }); };
  /* next trading day: uses the NSE holiday list in js/when.js (window.IA) when loaded; weekends only otherwise */
  var nextWd = function (s) { if (window.IA && IA.addTD) return IA.addTD(s, 1).toISOString().slice(0, 10); var x = new Date(s + "T00:00:00Z"); do { x.setUTCDate(x.getUTCDate() + 1); } while (x.getUTCDay() === 0 || x.getUTCDay() === 6); return x.toISOString().slice(0, 10); };
  var link = function (u) { return '<a href="/ipo/' + sl(u.name) + '/">' + esc(u.name) + "</a>"; };
  var box = function (title, html) { return '<div class="glive"><div class="glt"><i></i>' + title + '</div>' + html + '<p class="gls">From today\'s IPO calendar, updated through the day. Information and education only.</p></div>'; };

  fetch("/data.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (D) {
    var U = (D.upcoming || []).filter(function (u) { return iso(u.open) && iso(u.close); });
    var open = U.filter(function (u) { return u.open <= T && !shut(u); });
    var closing = U.filter(function (u) { return u.close === T && H < 17; });
    var soon = U.filter(function (u) { return u.open > T; }).sort(function (a, b) { return a.open < b.open ? -1 : 1; });
    var allot = U.filter(function (u) { return shut(u) && (!iso(u.listing) || u.listing >= T); }).sort(function (a, b) { return a.close < b.close ? 1 : -1; });
    var L = (D.listed || []).filter(function (x) { return x.issue && x.lg != null && iso(x.date); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var LR = (D.listed || []).filter(function (x) { return x.ret != null; });
    var pick = open.filter(function (u) { return u.lot && u.upper; })[0] || soon.filter(function (u) { return u.lot && u.upper; })[0] || U.filter(function (u) { return u.lot && u.upper; })[0];

    /* ---------- hub: what's happening right now ---------- */
    var now = $("#gnow");
    if (now) {
      var c = [];
      if (closing.length) c.push(["", "Bidding closes today", closing.map(function (u) { return esc(u.name); }).join(", ") + ". Approve your UPI mandate by 5 pm.", "/guides/upi-mandate-not-received/", "UPI mandate guide"]);
      else if (open.length) c.push(["", open.length + " IPO" + (open.length > 1 ? "s" : "") + " open now", open.map(function (u) { return esc(u.name) + " (closes " + dm(u.close) + ")"; }).join(", "), "/guides/upi-mandate-not-received/", "UPI mandate guide"]);
      if (allot.length) c.push(["", "Allotment and refunds", allot.slice(0, 3).map(function (u) { return esc(u.name) + ": allotment " + dm(nextWd(u.close)); }).join(" · "), "/guides/ipo-allotment-no-record-found/", "If it says “No record found”"]);
      if (pick) c.push(["", "How much you need for " + esc(pick.name), "1 lot = " + pick.lot + " shares × ₹" + pick.upper + " = <b>" + inr(pick.lot * pick.upper) + "</b>. Retail can apply for up to " + Math.floor(200000 / (pick.lot * pick.upper)) + " lots.", "/guides/retail-vs-hni-quota/", "Retail vs HNI explained"]);
      if (L[0]) c.push(["", "Tax if you sold " + esc(L[0].name) + " on listing day", "Listing-day gain " + (L[0].lg > 0 ? "+" : "") + L[0].lg + "%. See what one lot would have left you after tax.", "/guides/tax-on-ipo-listing-gains/", "Tax on listing gains"]);
      if (LR.length) { var b = LR.filter(function (x) { return x.ret < 0; }).length; c.push(["", b + " of " + LR.length + " recent IPOs are below issue price", "That is " + Math.round(100 * b / LR.length) + "%. Five checks to do before you apply.", "/guides/how-to-judge-an-ipo-without-gmp/", "Judge an IPO without GMP"]); }
      now.innerHTML = c.length ? '<h2 class="gh2">Right now in the IPO market</h2><div class="gnow">' + c.map(function (x) { return '<a class="gnc" href="' + x[3] + '"><span class="gi">' + x[0] + '</span><b>' + x[1] + '</b><span>' + x[2] + '</span><em>' + x[4] + ' →</em></a>'; }).join("") + "</div>" : "";
      document.querySelectorAll("[data-live]").forEach(function (el) {
        var k = el.getAttribute("data-live"), t = "";
        if (k === "upi") t = closing.length ? "Closing today: " + closing.map(function (u) { return u.name; }).join(", ") : open.length ? open.length + " open now" : "";
        if (k === "allot") t = allot.length ? "Allotment due: " + allot.slice(0, 2).map(function (u) { return u.name; }).join(", ") : "";
        if (k === "quota" && pick) t = pick.name + ": " + inr(pick.lot * pick.upper) + " a lot";
        if (k === "tax" && L[0]) t = "Example: " + L[0].name;
        if (k === "gmp" && LR.length) t = Math.round(100 * LR.filter(function (x) { return x.ret < 0; }).length / LR.length) + "% of recent IPOs below issue";
        if (k === "t3" && (open[0] || soon[0])) t = "Example: " + (open[0] || soon[0]).name;
        if (t) el.textContent = "● Live: " + t;
      });
    }

    /* ---------- inside each guide ---------- */
    var g = $("[data-g]"); if (!g) return;
    var k = g.getAttribute("data-g"), h = "";
    if (k === "upi") {
      var list = (closing.length ? closing : open);
      h = list.length ? "<table><tr><th>IPO open now</th><th>Bidding closes</th><th>Approve mandate by</th><th>1 lot costs</th></tr>" + list.map(function (u) { return "<tr><td>" + link(u) + "</td><td>" + dm(u.close) + "</td><td><b>5 pm, " + dm(u.close) + "</b></td><td>" + (u.lot && u.upper ? inr(u.lot * u.upper) : "–") + "</td></tr>"; }).join("") + "</table>"
        : "<p>No IPO is open for bidding today." + (soon[0] ? " Next to open: " + link(soon[0]) + " on " + dm(soon[0].open) + "." : "") + "</p>";
      g.innerHTML = box(closing.length ? "Closing today: approve your mandate before 5 pm" : "IPOs you could be bidding in right now", h);
    }
    if (k === "allot") {
      h = allot.length ? "<table><tr><th>IPO</th><th>Bidding closed</th><th>Allotment (expected)</th><th>Refund / shares in demat</th><th>Listing</th></tr>" + allot.slice(0, 6).map(function (u) { var a = nextWd(u.close); return "<tr><td>" + link(u) + "</td><td>" + dm(u.close) + "</td><td><b>" + dm(a) + "</b></td><td>" + dm(nextWd(a)) + "</td><td>" + dm(u.listing) + "</td></tr>"; }).join("") + "</table><p>Search on the registrar's page only from the evening of the allotment date. Before that, “No record found” is normal. <a href=\"/ipo-allotment-status/\">Registrar links for every IPO →</a></p>"
        : "<p>No allotment is pending right now. <a href=\"/ipo-allotment-status/\">Registrar links for every IPO →</a></p>";
      g.innerHTML = box("Allotments due now, with the dates to search", h);
    }
    if (k === "quota" && pick) {
      var one = pick.lot * pick.upper, rmax = Math.floor(200000 / one), smin = rmax + 1, smax = Math.floor(1000000 / one), bmin = smax + 1;
      h = "<p>Worked example with <b>" + link(pick) + "</b>: price band upper end ₹" + pick.upper + ", lot of " + pick.lot + " shares." + (open.indexOf(pick) < 0 && soon.indexOf(pick) < 0 && pick.close ? " Its bidding closed on " + dm(pick.close) + ", so this is only an example of the arithmetic; no IPO is open for bidding today." : "") + "</p><table><tr><th>Category</th><th>Lots you can apply for</th><th>Amount at upper price</th></tr>" +
        "<tr><td>Retail (up to ₹2 lakh)</td><td>1 to " + rmax + "</td><td>" + inr(one) + " to " + inr(rmax * one) + "</td></tr>" +
        "<tr><td>Small HNI / sNII (₹2–10 lakh)</td><td>" + smin + " to " + smax + "</td><td>" + inr(smin * one) + " to " + inr(smax * one) + "</td></tr>" +
        "<tr><td>Big HNI / bNII (above ₹10 lakh)</td><td>" + bmin + " and more</td><td>" + inr(bmin * one) + "+</td></tr></table>";
      g.innerHTML = box("Your numbers for an IPO on the calendar now", h);
    }
    if (k === "tax" && L[0]) {
      var x = L[0], gains = L.slice(0, 5);
      h = "<table><tr><th>Recent listing</th><th>Issue price</th><th>Listing-day gain</th><th>Gain on 1 lot*</th><th>Tax at 20% (STCG)</th><th>You keep</th></tr>" + gains.map(function (r) {
        var lot = Math.max(1, Math.round(15000 / r.issue)), gn = lot * r.issue * r.lg / 100, tx = gn > 0 ? gn * 0.2 : 0;
        return "<tr><td>" + link(r) + "</td><td>₹" + r.issue + "</td><td class=\"" + (r.lg >= 0 ? "pos" : "neg") + "\">" + (r.lg > 0 ? "+" : "") + r.lg + "%</td><td>" + inr(gn) + "</td><td>" + inr(tx) + "</td><td><b>" + inr(gn - tx) + "</b></td></tr>"; }).join("") +
        "</table><p class=\"gls\">*Approximate retail lot of about ₹15,000, sold at the listing-day close. Tax before 4% cess and surcharge. A loss can be set off against other capital gains.</p>";
      g.innerHTML = box("What the last five listings would have left you", h);
    }
    if (k === "gmp") {
      var b2 = LR.filter(function (r) { return r.ret < 0; }), bigLG = L.filter(function (r) { return r.lg >= 20; }), fell = bigLG.filter(function (r) { var z = LR.find(function (q) { return q.name === r.name; }); return z && z.ret < r.lg; });
      h = "<div class=\"gk\"><div><b>" + b2.length + " of " + LR.length + "</b><span>recent IPOs trade below issue price</span></div><div><b>" + bigLG.length + "</b><span>listed with a 20%+ first-day gain</span></div><div><b>" + fell.length + " of " + bigLG.length + "</b><span>of those are now below their listing-day level</span></div></div>" +
        (pick ? "<p>Try the five checks on <b>" + link(pick) + "</b>: its page shows the fresh issue vs offer for sale, three years of revenue and profit with other income split out, peer P/E and day-by-day subscription.</p>" : "");
      g.innerHTML = box("Why a listing-day buzz is not enough", h);
    }
    if (k === "t3") {
      var e = open[0] || allot[0] || soon[0];
      if (e) { var a3 = nextWd(e.close), r3 = nextWd(a3), l3 = iso(e.listing) ? e.listing : nextWd(r3);
        h = "<p>Timetable for <b>" + link(e) + "</b>, worked out in trading days from its closing date:</p><ol class=\"gtl\"><li><b>" + dm(e.open) + " to " + dm(e.close) + "</b><span>Bidding. UPI mandate approval by 5 pm on the last day (T).</span></li><li><b>" + dm(a3) + "</b><span>Allotment decided (T+1). Registrar status usually from the evening.</span></li><li><b>" + dm(r3) + "</b><span>Money for bids not allotted released; shares credited to demat (T+2).</span></li><li><b>" + dm(l3) + "</b><span>Listing day (T+3)" + (iso(e.listing) ? ", as announced" : ", expected") + ".</span></li></ol><p class=\"gls\">Check the company's page and the registrar for the final dates.</p>";
        g.innerHTML = box("The T+3 timetable on a live IPO", h); }
    }
  }).catch(function () {});
})();
