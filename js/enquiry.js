/* IPO Atlas: professional-services enquiry form + owner inbox (Supabase). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-svc]");
    if (b) { e.preventDefault(); $("eqs").value = b.dataset.svc; $("enquire").scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(function () { $("eqn").focus(); }, 400); }
  });
  if (!window.supabase) { return; }
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var msg = function (t, ok) { var m = $("eqmsg"); m.textContent = t; m.style.color = ok ? "#1f7a63" : "#b23a30"; };
  $("eqform").addEventListener("submit", async function (e) {
    e.preventDefault();
    if ($("eqhp").value) return; /* honeypot: bots fill hidden fields */
    var row = { name: $("eqn").value.trim(), email: $("eqe").value.trim() || null, phone: $("eqp").value.trim() || null, service: $("eqs").value, company: $("eqc").value.trim() || null, message: $("eqm").value.trim() || null };
    try { if (new URLSearchParams(location.search).get("credit") === "1") { var ss = await sb.auth.getSession(); if (ss.data.session) { row.use_credit = true; row.message = "[Founding Plus ₹500 credit] " + (row.message || ""); } } } catch (er) {}
    if (row.name.length < 2) return msg("Please enter your name.");
    if (!row.email && !row.phone) return msg("Please give an email or a phone number so we can reply.");
    if (row.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return msg("Please check the email address.");
    if (row.phone && !/^[0-9+()\s-]{7,20}$/.test(row.phone)) return msg("Please check the phone number.");
    if (!$("eqok").checked) return msg("Please agree to be contacted about this enquiry.");
    var btn = $("eqsend"); btn.disabled = true; msg("Sending…", true);
    var r = await sb.from("service_enquiries").insert(row);
    if (r.error && row.use_credit) { delete row.use_credit; r = await sb.from("service_enquiries").insert(row); }
    btn.disabled = false;
    if (r.error) return msg("Couldn't send right now. Please email us instead.");
    $("eqform").reset(); msg("Thank you! Sinha & Sinha Associates will get back to you within one working day.", true);
  });
  async function inbox() {
    var s = await sb.auth.getSession(), u = s.data.session && s.data.session.user;
    if (!u) return;
    var o = await sb.from("subscribers").select("is_owner").eq("user_id", u.id).maybeSingle();
    if (!(o.data && o.data.is_owner)) return;
    var q = await sb.from("service_enquiries").select("*").order("created_at", { ascending: false }).limit(200);
    var R = q.data || [], box = $("eqinbox"); box.hidden = false;
    $("eqlist").innerHTML = R.length ? R.map(function (r) {
      return '<div class="eqi ' + r.status + '"><div><b>' + esc(r.name) + "</b>" + (r.company ? " · " + esc(r.company) : "") +  ' <span class="tag">' + esc(r.service) + '</span>' + (r.use_credit ? ' <span class="tag" style="background:#fff3d6;color:#7a5600">⭐ ₹500 credit' + (r.credit_applied ? ' applied' : ' requested') + '</span> <label class="small"><input type="checkbox" data-credit="' + r.id + '"' + (r.credit_applied ? ' checked' : '') + '> credit applied</label>' : '') + '<div class="small">' + new Date(r.created_at).toLocaleString("en-IN") + " · " +
        (r.email ? '<a href="mailto:' + esc(r.email) + '">' + esc(r.email) + "</a> " : "") + (r.phone ? '<a href="tel:' + esc(r.phone.replace(/\s/g, "")) + '">' + esc(r.phone) + "</a>" : "") + "</div>" +
        (r.message ? "<p>" + esc(r.message) + "</p>" : "") + '</div><select data-id="' + r.id + '">' + ["new", "contacted", "closed"].map(function (x) { return "<option" + (x === r.status ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>";
    }).join("") : '<p class="small">No enquiries yet.</p>';
    $("eqcount").textContent = R.filter(function (r) { return r.status === "new"; }).length + " new";
  }
  document.addEventListener("change", async function (e) {
    var cb = e.target.closest("#eqlist [data-credit]");
    if (cb) { var rc = await sb.from("service_enquiries").update({ credit_applied: cb.checked }).eq("id", +cb.dataset.credit); if (rc.error) alert(rc.error.message); return inbox(); }
    var s = e.target.closest("#eqlist select"); if (!s) return;
    var r = await sb.from("service_enquiries").update({ status: s.value }).eq("id", +s.dataset.id);
    if (r.error) alert(r.error.message); else inbox();
  });
  inbox();
})();
