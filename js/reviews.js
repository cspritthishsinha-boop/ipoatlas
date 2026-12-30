/* IPO Atlas user reviews: list approved, write/edit own (pending until approved), owner moderation. */
(function () {
  var URL_ = "https://ykxbypjgkrcfuddtkwks.supabase.co", KEY = "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK";
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var stars = function (n) { n = Math.round(n); return '<span class="stars" aria-label="' + n + ' out of 5">' + "★★★★★".slice(0, n) + '<span class="off">' + "★★★★★".slice(n) + "</span></span>"; };
  var fd = function (s) { var x = s ? new Date(s) : null; return x && !isNaN(x) ? x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–"; };
  if (!window.supabase) { $("rvlist").innerHTML = '<p class="small">Reviews could not load. Please refresh the page.</p>'; return; }
  var sb = window.supabase.createClient(URL_, KEY), user = null, owner = false, mine = null, email = "";

  function card(r, mod) {
    return '<div class="urv"><div class="rvh"><div><b>' + esc(r.display_name) + "</b>" + (r.city ? ' <span class="small">· ' + esc(r.city) + "</span>" : "") +
      '<div class="small">' + fd(r.created_at) + "</div></div>" + stars(r.rating) + "</div>" +
      (r.title ? "<h4>" + esc(r.title) + "</h4>" : "") + "<p>" + esc(r.body).replace(/\n/g, "<br>") + "</p>" +
      (r.owner_reply ? '<div class="reply"><b>Reply from IPO Atlas</b><br>' + esc(r.owner_reply) + "</div>" : "") +
      (mod ? '<div class="mod" data-id="' + r.id + '"><span class="tag">' + r.status + '</span> <button data-a="approved">Approve</button> <button data-a="hidden">Hide</button> <button data-a="reply">Reply</button> <button data-a="delete">Delete</button></div>' : "") + "</div>";
  }

  async function loadList(asOwner) {
    var q = await sb.from("site_reviews").select("id,display_name,city,rating,title,body,owner_reply,created_at,status").eq("status", "approved").order("created_at", { ascending: false });
    var R = q.data || [];
    if (!R.length) {
      $("rvsum").innerHTML = '<div class="big">No reviews yet</div><p class="small">IPO Atlas is new. Be one of the first to say what works and what we should fix.</p>';
      $("rvlist").innerHTML = '<div class="urv" style="text-align:center;padding:34px 20px"><div style="font-size:34px"></div><h4 style="margin:8px 0 6px">Reviews will appear here</h4><p class="small" style="max-width:440px;margin:0 auto">Tell us what helped you, what confused you, and what you wish IPO Atlas did. Good or bad, every honest review is welcome and gets a reply.</p></div>'; return;
    }
    var avg = R.reduce(function (s, r) { return s + r.rating; }, 0) / R.length, c = [0, 0, 0, 0, 0, 0];
    R.forEach(function (r) { c[r.rating]++; });
    $("rvsum").innerHTML = '<div class="big">' + avg.toFixed(1) + "</div>" + stars(avg) + '<p class="small">' + R.length + " review" + (R.length > 1 ? "s" : "") + "</p>" +
      [5, 4, 3, 2, 1].map(function (k) { return '<div class="bar"><span>' + k + ' ★</span><i><b style="width:' + (c[k] / R.length * 100) + '%"></b></i><span>' + c[k] + "</span></div>"; }).join("");
    $("rvlist").innerHTML = R.map(function (r) { return card(r, !!asOwner); }).join("");
  }

  function formHTML() {
    var m = mine || {};
    return (mine ? '<p class="note">Your review is <b>' + (mine.status === "approved" ? "live" : mine.status === "hidden" ? "not shown" : "waiting for approval") + "</b>. You can edit it below; edits are checked again before they show.</p>" : "") +
      '<label>Your name (as shown)<input id="rn" maxlength="40" value="' + esc(m.display_name || "") + '" placeholder="e.g. Rahul S."></label>' +
      '<label>City (optional)<input id="rc" maxlength="40" value="' + esc(m.city || "") + '" placeholder="e.g. Kolkata"></label>' +
      '<div class="rate" id="rr" role="radiogroup" aria-label="Your rating">' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" data-v="' + k + '" aria-label="' + k + ' stars" class="' + ((m.rating || 0) >= k ? "on" : "") + '">★</button>'; }).join("") + "</div>" +
      '<label>Headline (optional)<input id="rt" maxlength="80" value="' + esc(m.title || "") + '" placeholder="Sum it up in a few words"></label>' +
      '<label>Your review<textarea id="rb" rows="5" maxlength="1200" placeholder="What helped you? What was confusing or missing? (at least 20 characters)">' + esc(m.body || "") + "</textarea></label>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn" id="rsave" type="button">' + (mine ? "Update my review" : "Submit review") + "</button>" +
      (mine ? '<button class="lnk" id="rdel" type="button">Delete my review</button>' : "") + '<span class="small" id="rmsg"></span></div>' +
      '<p class="small">Reviews are checked before they appear, so we can remove spam and personal details. We publish critical reviews as well as positive ones. Please don\'t share stock tips or personal financial details.</p>' +
      '<p class="small">Signed in as ' + esc(user.email) + ' · <button class="lnk" id="rout" type="button">Sign out</button></p>';
  }

  async function loadMine() {
    if (!user) {
      $("rvform").innerHTML = '<p>Sign in with your email to write a review. No password: we send you a 6-digit code.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="re" type="email" placeholder="you@example.com" style="flex:1;min-width:220px"><button class="btn" id="rsend" type="button">Send code</button></div>' +
        '<label class="small" style="display:flex;gap:8px;align-items:center;margin:8px 0 0;cursor:pointer"><input type="checkbox" id="rkeep"> Keep me signed in on this device</label>' +
        '<div id="rcode" hidden style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><input id="rk" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="width:160px"><button class="btn" id="rver" type="button">Sign in</button></div><p class="small" id="rmsg"></p>';
      return;
    }
    var q = await sb.from("site_reviews").select("*").eq("user_id", user.id).maybeSingle();
    mine = q.data || null;
    $("rvform").innerHTML = formHTML();
  }

  async function loadOwner() {
    var s = await sb.from("subscribers").select("is_owner").eq("user_id", user.id).maybeSingle();
    owner = !!(s.data && s.data.is_owner);
    if (!owner) { $("rvmod").hidden = true; return; }
    var q = await sb.from("site_reviews").select("*").neq("status", "approved").order("created_at", { ascending: false });
    var R = q.data || [];
    $("rvmod").hidden = false; await loadList(true);
    $("rvmodlist").innerHTML = R.length ? R.map(function (r) { return card(r, true); }).join("") : '<p class="small">Nothing waiting for approval. Live reviews below also have Hide / Reply buttons for you.</p>';
  }

  async function refresh() {
    var s = await sb.auth.getSession(); user = s.data.session ? s.data.session.user : null;
    await Promise.all([loadList(), loadMine()]);
    if (user) await loadOwner(); else $("rvmod").hidden = true;
  }

  document.addEventListener("click", async function (e) {
    var t = e.target, msg = function (x) { var m = $("rmsg"); if (m) m.textContent = x; };
    if (t.closest("#rr button")) { var v = +t.dataset.v; $("rr").dataset.v = v; $("rr").querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", +b.dataset.v <= v); }); }
    if (t.id === "rsend") {
      email = $("re").value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Please enter a valid email.");
      t.disabled = true; msg("Sending…");
      try { var kp = $("rkeep") && $("rkeep").checked; localStorage.setItem("ia_keep", kp ? "1" : "0"); if (!kp) document.cookie = "ia_live=1; path=/; SameSite=Lax; Secure"; } catch (x) {}
      var r = await sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + "/user-reviews/" } });
      t.disabled = false;
      if (r.error) return msg("Couldn't send the code: " + r.error.message);
      $("rcode").hidden = false; msg("Check your inbox for a 6-digit code (or tap the link in the email).");
    }
    if (t.id === "rver") {
      var r2 = await sb.auth.verifyOtp({ email: email, token: $("rk").value.trim(), type: "email" });
      if (r2.error) return msg("That code didn't work. Check it, or send a new one.");
      refresh();
    }
    if (t.id === "rout") { await sb.auth.signOut(); refresh(); }
    if (t.id === "rsave") {
      var rating = +($("rr").dataset.v || (mine && mine.rating) || 0), body = $("rb").value.trim(), name = $("rn").value.trim();
      if (name.length < 2) return msg("Please add your name.");
      if (!rating) return msg("Please choose a star rating.");
      if (body.length < 20) return msg("Please write at least 20 characters.");
      var row = { display_name: name, city: $("rc").value.trim() || null, rating: rating, title: $("rt").value.trim() || null, body: body };
      t.disabled = true; msg("Saving…");
      var r3 = mine ? await sb.from("site_reviews").update(row).eq("id", mine.id) : await sb.from("site_reviews").insert(row);
      t.disabled = false;
      if (r3.error) return msg("Couldn't save: " + r3.error.message);
      await loadMine(); var m2 = $("rmsg"); if (m2) m2.textContent = "Thank you! Your review will appear once it's checked.";
    }
    if (t.id === "rdel" && mine && confirm("Delete your review?")) { await sb.from("site_reviews").delete().eq("id", mine.id); refresh(); }
    var mod = t.closest(".mod button");
    if (mod && owner) {
      var id = +mod.parentNode.dataset.id, a = mod.dataset.a, r4;
      if (a === "delete") { if (!confirm("Delete this review permanently?")) return; r4 = await sb.from("site_reviews").delete().eq("id", id); }
      else if (a === "reply") { var txt = prompt("Your public reply (leave empty to remove):"); if (txt === null) return; r4 = await sb.from("site_reviews").update({ owner_reply: txt.trim() || null }).eq("id", id); }
      else r4 = await sb.from("site_reviews").update({ status: a }).eq("id", id);
      if (r4 && r4.error) alert(r4.error.message);
      refresh();
    }
  });
  sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") setTimeout(refresh, 0); });
  refresh();
})();
