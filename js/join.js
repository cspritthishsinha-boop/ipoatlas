/* IPO Atlas "Join us": Founding Member reservations, referrals, ₹5 allotment alerts and ₹9 study packs (one free each while payments open). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var here = location.pathname;
  var signin = function () { location.href = "/?signin=1&next=" + encodeURIComponent(here); };
  try { var q = new URLSearchParams(location.search).get("ref"); if (q && /^[A-F0-9]{6}$/i.test(q)) localStorage.setItem("ipoatlas_ref", q.toUpperCase()); } catch (e) {}
  if (!window.supabase) return;
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var user = null;

  function toast(t, ok) {
    var el = $("jtoast"); if (!el) { el = document.createElement("div"); el.id = "jtoast"; document.body.appendChild(el); }
    el.className = ok === false ? "bad" : ""; el.innerHTML = t; el.style.display = "block"; clearTimeout(el._t); el._t = setTimeout(function () { el.style.display = "none"; }, 6000);
  }

  /* ---------- /join/ page ---------- */
  async function counter() {
    var el = $("fcount"); if (!el) return;
    var r = await sb.rpc("founding_count"); var n = r.data || 0, left = Math.max(0, 1000 - n);
    el.textContent = left.toLocaleString("en-IN"); var bar = $("fbar"); if (bar) bar.style.width = Math.min(100, n / 10) + "%";
    var tk = $("ftaken"); if (tk) tk.textContent = n.toLocaleString("en-IN");
  }
  async function joinPage() {
    if (!$("joinpage")) return;
    counter();
    var st = $("fstate"), ref = $("refbox");
    if (!user) {
      st.innerHTML = '<button class="jbtn big" id="freserve" type="button">Reserve my Founding spot, free</button><p class="small">Sign in with your email (no password). You pay ₹19 only when payments open, and the price stays locked for life.</p>';
      ref.innerHTML = '<p class="small">Sign in to get your personal invite link.</p>'; return;
    }
    var s = await sb.from("subscribers").select("founding_no,plan").eq("user_id", user.id).maybeSingle();
    var n = s.data && s.data.founding_no;
    st.innerHTML = n ? '<div class="fdone"><span class="badge">★ Founding Member #' + n + '</span><p>Your spot is reserved at <b>₹19 a month, for life</b>. We\'ll email you the day payments open; until then everything stays free.</p></div>'
      : '<button class="jbtn big" id="freserve" type="button">Reserve my Founding spot, free</button><p class="small">Signed in as ' + esc(user.email) + ". You pay ₹19 only when payments open.</p>";
    var r = await sb.rpc("my_referral");
    if (r.data) {
      var link = "https://ipoatlas.in/?ref=" + r.data.code, k = r.data.joined || 0;
      var msg = encodeURIComponent("I use IPO Atlas to study every IPO before I bid: scores, financials, timelines, all free. Join with my link: " + link);
      ref.innerHTML = '<div class="refl"><input readonly value="' + link + '" id="reflink"><button class="jbtn" id="refcopy" type="button">Copy</button><a class="jbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + msg + '">WhatsApp</a></div>' +
        '<div class="refp"><div class="rdots">' + [0, 1, 2].map(function (i) { return '<i class="' + (k > i ? "on" : "") + '"></i>'; }).join("") + "</div><b>" + k + " of 3</b> friends joined" + (k >= 3 ? " · 🎉 1 month free earned" : " · " + (3 - k) + " more for a free month") + "</div>";
    }
  }

  /* ---------- company-page buttons ---------- */
  function ipoButtons() {
    var box = $("jitems"); if (!box) return;
    box.innerHTML = '<div class="ji"><div><b>⚡ Allotment alert</b><span class="small">Email the moment allotment status is out, with the direct link. Listing-morning reminder too.</span></div><button class="jbtn" data-jalert type="button">₹5 · first one free</button></div>' +
      '<div class="ji"><div><b>📄 Study Pack</b><span class="small">This company study as a PDF and an Excel sheet: financials, ratios, timeline, peers.</span></div><button class="jbtn" data-jpack type="button">₹9 · first one free</button></div>' +
      '<p class="small" style="margin:6px 0 0">Or get them all with the <a href="/join/">Founding Member Pass at ₹19 a month for life</a>.</p>';
  }
  async function claim(item) {
    if (!user) return signin();
    var name = (window.__IPO || {}).name; if (!name) return;
    var r = await sb.rpc("claim_free", { item: item, ipo: name });
    if (r.error) return toast("Something went wrong. Please try again.", false);
    if (!r.data.ok) return toast("You've used your free " + (item === "alert" ? "alert" : "Study Pack") + '. Paid ones open with payments in a few days. <a href="/join/">Reserve the ₹19 Founding Pass</a> to get them all.', false);
    if (item === "alert") toast(r.data.already ? "You're already on the allotment alert for " + esc(name) + "." : "✓ Done. We'll email you when " + esc(name) + "'s allotment is out.");
    else makePack(name);
  }
  async function makePack(name) {
    toast("Preparing your Study Pack…");
    try {
      var F = (await fetch("/financials.json").then(function (r) { return r.json(); }))[name];
      if (F && F.p) {
        if (!window.XLSX) await new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
        var P = F.p.split(","), rows = [["IPO Atlas Study Pack", name], ["Source", "Restated financials from the offer document; ₹ crore"], [], ["Item"].concat(P)];
        [["Revenue / total income", "R"], ["Profit after tax", "P"], ["Net worth", "N"], ["Total borrowing", "B"], ["Total assets", "A"]].forEach(function (x) { if (F[x[1]]) rows.push([x[0]].concat(F[x[1]])); });
        rows.push([], ["Ratio"].concat(P));
        rows.push(["Profit margin %"].concat(P.map(function (_, i) { return F.R && F.R[i] ? +(F.P[i] / F.R[i] * 100).toFixed(1) : ""; })));
        rows.push(["Debt to equity ×"].concat(P.map(function (_, i) { return F.N && F.B && F.N[i] > 0 ? +(F.B[i] / F.N[i]).toFixed(2) : ""; })));
        if (F.d) rows.push([], ["Final-day subscription", "QIB", "NII", "Retail", "Total"], ["Times"].concat(F.d));
        if (F.pe) { rows.push([], ["Listed peer", "P/E", "RoNW %"]); F.pe.forEach(function (p) { rows.push(p); }); }
        rows.push([], ["ipoatlas.in · information and education only; not investment advice"]);
        var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = [{ wch: 28 }].concat(P.map(function () { return { wch: 14 }; }));
        XLSX.utils.book_append_sheet(wb, ws, "Study"); XLSX.writeFile(wb, "IPO-Atlas-" + name.replace(/[^A-Za-z0-9]+/g, "-") + "-Study.xlsx");
      }
      setTimeout(function () { document.body.classList.add("printpack"); window.print(); setTimeout(function () { document.body.classList.remove("printpack"); }, 500); }, 400);
      toast("✓ Excel downloaded. Choose <b>Save as PDF</b> in the print window for the PDF.");
    } catch (e) { toast("Couldn't build the pack. Please try again.", false); }
  }

  document.addEventListener("click", async function (e) {
    var t = e.target;
    if (t.id === "freserve") {
      if (!user) return signin();
      t.disabled = true; var r = await sb.rpc("reserve_founding"); t.disabled = false;
      if (r.error) return toast(esc(r.error.message), false);
      toast("🎉 You're Founding Member #" + r.data + ". Price locked at ₹19 a month for life."); joinPage();
    }
    if (t.id === "refcopy") { var i = $("reflink"); i.select(); try { navigator.clipboard.writeText(i.value); } catch (x) { document.execCommand("copy"); } t.textContent = "Copied ✓"; }
    if (t.closest("[data-jalert]")) claim("alert");
    if (t.closest("[data-jpack]")) claim("pack");
  });

  ipoButtons();
  sb.auth.getSession().then(async function (s) {
    user = s.data.session ? s.data.session.user : null;
    if (user) { var c = null; try { c = localStorage.getItem("ipoatlas_ref"); } catch (e) {} if (c) { await sb.rpc("set_referrer", { code: c }); try { localStorage.removeItem("ipoatlas_ref"); } catch (e) {} } }
    joinPage();
    var tb = document.querySelector(".mbar .join");
    if (tb && $("joinpage")) {
      if (user) { tb.textContent = "Signed in"; tb.title = user.email; tb.href = "/premium.html"; }
      else { tb.textContent = "Sign in"; tb.addEventListener("click", function (e) { e.preventDefault(); signin(); }); }
    }
  });
})();
