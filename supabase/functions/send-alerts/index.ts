// IPO Atlas: sends allotment and listing-morning alert emails for alert_requests,
// owner notifications for new service enquiries and reviews, and a welcome email to new members.
// Runs every 30 minutes via pg_cron. Safe to call repeatedly: it only sends what is due and not yet sent.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://ipoatlas.in";
const FROM = "IPO Atlas Alerts <alerts@ipoatlas.in>";
const REG: Record<string, string> = {
  "kfin": "https://ipostatus.kfintech.com/",
  "mufg": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
  "link intime": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
  "bigshare": "https://ipo.bigshareonline.com/ipo_status.html",
  "skyline": "https://www.skylinerta.com/ipo.php",
  "cameo": "https://ipostatus1.cameoindia.com/",
  "purva": "https://www.purvashare.com/investor-service/ipo-query",
  "maashitla": "https://maashitla.com/allotment-status/public-issues",
};
const slug = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const ymd = (s?: string) => { if (!s) return null; const d = new Date(s + " 00:00:00 UTC"); return isNaN(+d) ? null : d.toISOString().slice(0, 10); };

function shell(title: string, inner: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e3ece8;border-radius:14px">
<h2 style="color:#0d2b27;margin:0 0 4px">IPO <span style="color:#d9a441">Atlas</span></h2>
<h3 style="color:#0d2b27;margin:14px 0 8px">${title}</h3>${inner}
<p style="color:#8aa39b;font-size:12px;margin-top:22px">You asked for this alert on ipoatlas.in. IPO Atlas · Sinha &amp; Sinha Associates, Kolkata. Information and education only, not investment advice. Questions? Reply to this email or write to contact@ipoatlas.in.</p></div>`;
}
const btn = (href: string, t: string) => `<a href="${href}" style="display:inline-block;background:#3FA586;color:#fff;text-decoration:none;border-radius:20px;padding:10px 18px;font-weight:bold;margin:4px 6px 4px 0">${t}</a>`;

Deno.serve(async (req) => {
  const KEY = Deno.env.get("RESEND_API_KEY");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const send = async (to: string, subject: string, html: string) => {
    if (!KEY) return { dry: true };
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: FROM, to: [to], reply_to: "contact@ipoatlas.in", subject, html }) });
    if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
    return { sent: true };
  };

  const [fin, lm] = await Promise.all([
    fetch(`${SITE}/financials.json`, { cache: "no-store" }).then((r) => r.json()),
    fetch(`${SITE}/lead-managers.json`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
  ]);
  const nowIST = new Date(Date.now() + 5.5 * 3600e3);
  const today = nowIST.toISOString().slice(0, 10), hour = nowIST.getUTCHours();

  const allotMail = (name: string) => {
    const reg = (lm[name]?.reg || "").toLowerCase();
    const link = Object.keys(REG).find((k) => reg.includes(k));
    const inner = `<p style="color:#3d5a53">The basis of allotment for <b>${esc(name)}</b> has been finalised. Check whether you got shares here:</p>
<p>${link ? btn(REG[link], "Registrar status") : ""}${btn("https://www.bseindia.com/investors/appli_check.aspx", "BSE status")}${btn("https://www.nseindia.com/products/dynaContent/equities/ipos/ipo_login.jsp", "NSE status")}</p>
<p style="color:#3d5a53">Keep your PAN or application number handy. If the page says the status isn't out yet, try again in an hour. Refunds for unallotted bids are usually released the next working day.</p>
<p>${btn(`${SITE}/ipo/${slug(name)}/`, "Open the IPO Atlas study")}</p>`;
    return { subject: `⚡ ${name}: allotment status is out`, html: shell("Allotment day", inner) };
  };
  const listMail = (name: string) => {
    const inner = `<p style="color:#3d5a53"><b>${esc(name)}</b> lists on the exchanges <b>today</b>. Trading normally starts at 10:00 am after a pre-open session from 9:00 am.</p>
<p>${btn(`${SITE}/ipo/${slug(name)}/`, "See the study and listing")}</p>`;
    return { subject: `🔔 ${name} lists today`, html: shell("Listing day", inner) };
  };

  const { data: rows, error } = await sb.from("alert_requests").select("id,user_id,ipo_name,sent_at,listing_sent_at").eq("kind", "allotment").or("sent_at.is.null,listing_sent_at.is.null").limit(500);
  if (error) return new Response(error.message, { status: 500 });
  const ids = [...new Set((rows || []).map((r) => r.user_id))];
  const { data: subs } = ids.length ? await sb.from("subscribers").select("user_id,email").in("user_id", ids) : { data: [] };
  const mail = new Map((subs || []).map((s) => [s.user_id, s.email]));
  const out: unknown[] = [];

  for (const r of rows || []) {
    const t = fin[r.ipo_name]?.t || {};
    const A = ymd(t.A), L = ymd(t.L), to = mail.get(r.user_id);
    if (!to) continue;
    try {
      if (!r.sent_at && A && (today > A || (today === A && hour >= 18))) {
        if (L && today > L) { await sb.from("alert_requests").update({ sent_at: new Date().toISOString(), listing_sent_at: new Date().toISOString() }).eq("id", r.id); continue; }
        const m = allotMail(r.ipo_name); const s = await send(to, m.subject, m.html);
        if (!("dry" in s)) await sb.from("alert_requests").update({ sent_at: new Date().toISOString() }).eq("id", r.id);
        out.push({ id: r.id, kind: "allotment", ...s });
      } else if (r.sent_at && !r.listing_sent_at && L) {
        if (today > L) { await sb.from("alert_requests").update({ listing_sent_at: new Date().toISOString() }).eq("id", r.id); continue; }
        if (today === L && hour >= 8) {
          const m = listMail(r.ipo_name); const s = await send(to, m.subject, m.html);
          if (!("dry" in s)) await sb.from("alert_requests").update({ listing_sent_at: new Date().toISOString() }).eq("id", r.id);
          out.push({ id: r.id, kind: "listing", ...s });
        }
      }
    } catch (e) { out.push({ id: r.id, error: String(e) }); }
  }
  // ---- owner notifications: service enquiries and reviews ----
  const { data: own } = await sb.from("subscribers").select("email").eq("is_owner", true).limit(1).maybeSingle();
  const OWNER = own?.email;
  const row = (k: string, v: unknown) => v ? `<tr><td style="color:#8aa39b;padding:4px 12px 4px 0;vertical-align:top">${k}</td><td style="color:#0d2b27">${esc(String(v)).replace(/\n/g, "<br>")}</td></tr>` : "";
  if (OWNER) {
    const { data: enq } = await sb.from("service_enquiries").select("*").is("notified_at", null).order("id").limit(20);
    for (const e of enq || []) {
      try {
        const html = shell("New service enquiry", `<table style="font-size:14px">${row("Service", e.service)}${row("Name", e.name)}${row("Email", e.email)}${row("Phone", e.phone)}${row("Company", e.company)}${row("Message", e.message)}</table><p style="color:#3d5a53">Reply to this email to answer ${esc(e.name || "them")} directly.</p>`);
        if (KEY) {
          const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "IPO Atlas <alerts@ipoatlas.in>", to: [OWNER], reply_to: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email || "") ? e.email : undefined, subject: `📩 New enquiry: ${e.service || "Service"} · ${e.name || ""}`.slice(0, 140), html }) });
          if (!r.ok) throw new Error(`resend ${r.status}`);
          await sb.from("service_enquiries").update({ notified_at: new Date().toISOString() }).eq("id", e.id);
        }
        out.push({ enquiry: e.id, sent: !!KEY });
      } catch (x) { out.push({ enquiry: e.id, error: String(x) }); }
    }
    const { data: rev } = await sb.from("site_reviews").select("*").is("notified_at", null).order("id").limit(20);
    for (const v of rev || []) {
      try {
        const html = shell("New review waiting for approval", `<p style="font-size:20px;color:#d9a441;margin:0">${"★".repeat(v.rating || 0)}${"☆".repeat(5 - (v.rating || 0))}</p><table style="font-size:14px">${row("Name", v.display_name)}${row("City", v.city)}${row("Title", v.title)}${row("Review", v.body)}</table><p>${btn(`${SITE}/user-reviews/`, "Approve or reply")}</p><p style="color:#8aa39b;font-size:12px">Sign in as the owner to see pending reviews.</p>`);
        if (KEY) { await send(OWNER, `⭐ New review (${v.rating}/5): ${v.title || v.display_name || ""}`.slice(0, 140), html); await sb.from("site_reviews").update({ notified_at: new Date().toISOString() }).eq("id", v.id); }
        out.push({ review: v.id, sent: !!KEY });
      } catch (x) { out.push({ review: v.id, error: String(x) }); }
    }
  }

  // ---- welcome email to new members (signed in within the last 3 days, not yet welcomed) ----
  const { data: neu } = await sb.from("subscribers").select("user_id,email,is_owner").is("welcomed_at", null).gte("created_at", new Date(Date.now() - 3 * 864e5).toISOString()).limit(50);
  for (const n of neu || []) {
    if (n.is_owner || !n.email) continue;
    try {
      const html = shell("Welcome to IPO Atlas 👋", `<p style="color:#3d5a53">You're in. Here's how to get the most out of it:</p>
<ol style="color:#3d5a53;line-height:1.8"><li><b>Open any IPO</b> and read its full analysis: score, nine tests, valuation and outlook.</li><li><b>Tap ⚡ Allotment alert</b> on an IPO you've applied for. Your first one is free.</li><li><b>Get your 🪪 Member Card</b>, free during our launch, and <b>invite friends</b>: ₹5 in your wallet for each.</li></ol>
<p>${btn(`${SITE}/#ipos`, "See this week's IPOs")}${btn(`${SITE}/join/`, "Get my Member Card")}</p>`);
      if (KEY) { await send(n.email, "Welcome to IPO Atlas: 3 things to try first", html); await sb.from("subscribers").update({ welcomed_at: new Date().toISOString() }).eq("user_id", n.user_id); }
      out.push({ welcome: n.user_id, sent: !!KEY });
    } catch (x) { out.push({ welcome: n.user_id, error: String(x) }); }
  }

  return Response.json({ today, hour, checked: rows?.length || 0, key: !!KEY, out });
});
