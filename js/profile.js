/* IPO Atlas member profile: email (from sign-in), first and last name, date of birth, education.
   Stored in public.profiles; row-level security lets each member read and change only their own row. */
(function () {
  var root = document.getElementById("prof"); if (!root || !window.supabase) return;
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var sb = window.supabase.createClient("https://ykxbypjgkrcfuddtkwks.supabase.co", "sb_publishable_Hl1g73gVKz87w1tx9UCwag_LHuMW8UK");
  var EDU = ["", "Class 10", "Class 12", "Diploma", "Graduate (B.Com, B.A., B.Sc., B.Tech, BBA…)", "Post-graduate (M.Com, MBA, M.A., M.Sc…)", "Professional (CA, CS, CMA, CFA, LLB…)", "Doctorate (PhD)", "Other"];
  var fd = function (d) { var x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–"; };
  var today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

  async function load() {
    var s = await sb.auth.getSession(), user = s.data.session && s.data.session.user;
    if (!user) {
      root.innerHTML = '<div class="card pcard"><h2>Your profile</h2><p>Sign in with your email to see and edit your profile. No password needed.</p><a class="pbtn" href="/?signin=1&next=%2Fmy%2Fprofile%2F">Sign in</a></div>';
      return;
    }
    var r = await sb.from("profiles").select("first_name,last_name,dob,education,institution,updated_at").eq("user_id", user.id).maybeSingle();
    var p = r.data || {};
    var m = await sb.from("subscribers").select("sub_plan,paid_until,founding_no,card_no,is_owner").eq("user_id", user.id).maybeSingle();
    var sub = m.data || {};
    var full = [p.first_name, p.last_name].filter(Boolean).join(" ");
    var ini = ((p.first_name || user.email || "?")[0] + (p.last_name ? p.last_name[0] : "")).toUpperCase();
    var plan = sub.is_owner ? "Owner" : /^founding/.test(sub.sub_plan || "") ? "Founding Member" + (sub.founding_no ? " #" + sub.founding_no : "") : sub.sub_plan === "plus" ? "Founding Plus" : sub.sub_plan === "chai" ? "Chai Pass" : "Free member";
    var opts = EDU.map(function (e) { return '<option value="' + esc(e) + '"' + (e === (p.education || "") ? " selected" : "") + ">" + (e ? esc(e) : "Choose…") + "</option>"; }).join("");
    if (p.education && EDU.indexOf(p.education) < 0) opts += '<option selected value="' + esc(p.education) + '">' + esc(p.education) + "</option>";
    root.innerHTML =
      '<div class="pgrid"><aside class="card pside"><div class="pav" aria-hidden="true">' + esc(ini) + '</div><h2 id="pname">' + esc(full || "Your name") + '</h2><p class="small">' + esc(user.email) + '</p>' +
      '<p class="ptag">' + esc(plan) + '</p>' +
      (sub.paid_until ? '<p class="small">Plan active until <b>' + esc(fd(sub.paid_until)) + "</b></p>" : "") +
      '<p class="small">Member since ' + esc(fd(user.created_at)) + '</p><p class="small"><a href="/my/">Open my dashboard →</a></p></aside>' +
      '<form class="card pform" id="pf" novalidate><h2>Your details</h2><p class="small">Only you can see these. We use your name to greet you on the site and in emails. See our <a href="/privacy/">privacy policy</a>.</p>' +
      '<div class="pf2"><label>First name<input id="pfn" maxlength="60" autocomplete="given-name" value="' + esc(p.first_name) + '"></label>' +
      '<label>Last name<input id="pln" maxlength="60" autocomplete="family-name" value="' + esc(p.last_name) + '"></label></div>' +
      '<label>Email (your sign-in)<input value="' + esc(user.email) + '" readonly aria-readonly="true" class="ro"></label>' +
      '<div class="pf2"><label>Date of birth<input id="pdob" type="date" min="1900-01-02" max="' + today + '" autocomplete="bday" value="' + esc(p.dob) + '"></label>' +
      '<label>Highest education<select id="pedu">' + opts + "</select></label></div>" +
      '<label>College / university / institute <span class="small">(optional)</span><input id="pins" maxlength="120" value="' + esc(p.institution) + '"></label>' +
      '<button class="pbtn" type="submit">Save profile</button> <span class="small" id="pmsg" role="status" aria-live="polite">' + (p.updated_at ? "Last saved " + esc(fd(p.updated_at)) : "") + "</span>" +
      '<details class="pdel"><summary class="small">Remove my profile details</summary><p class="small">This clears your name, date of birth and education. Your sign-in and membership stay as they are.</p><button class="pbtn ghost" type="button" id="pclear">Clear my details</button></details></form></div>';
    $("pf").addEventListener("submit", async function (e) {
      e.preventDefault();
      var row = { user_id: user.id, first_name: $("pfn").value.trim() || null, last_name: $("pln").value.trim() || null, dob: $("pdob").value || null, education: $("pedu").value || null, institution: $("pins").value.trim() || null, updated_at: new Date().toISOString() };
      if (row.dob && (row.dob >= today || row.dob < "1900-01-02")) { $("pmsg").innerHTML = '<span class="err">Please check the date of birth.</span>'; return; }
      $("pmsg").textContent = "Saving…";
      var w = await sb.from("profiles").upsert(row, { onConflict: "user_id" });
      if (w.error) { $("pmsg").innerHTML = '<span class="err">Couldn\'t save just now. Please try again.</span>'; return; }
      $("pmsg").innerHTML = '<span class="ok">Saved ✓</span>';
      $("pname").textContent = [row.first_name, row.last_name].filter(Boolean).join(" ") || "Your name";
      var full = [row.first_name, row.last_name].filter(Boolean).join(" ");
      try { if (full) localStorage.setItem("ipoatlas_name", JSON.stringify({ uid: user.id, name: full })); else localStorage.removeItem("ipoatlas_name"); } catch (x) {}
      if (window.__setWhoName) window.__setWhoName(full || user.email);
    });
    $("pclear").addEventListener("click", async function () {
      if (!confirm("Clear your name, date of birth and education?")) return;
      var d = await sb.from("profiles").delete().eq("user_id", user.id);
      if (d.error) { $("pmsg").innerHTML = '<span class="err">Couldn\'t clear just now. Please try again.</span>'; return; }
      try { localStorage.removeItem("ipoatlas_name"); } catch (x) {}
      if (window.__setWhoName) window.__setWhoName(user.email);
      load();
    });
  }
  load();
  sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_OUT") setTimeout(load, 0); });
})();
