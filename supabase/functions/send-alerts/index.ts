// IPO Atlas: sends allotment and listing-morning alert emails for alert_requests.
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
<p style="color:#8aa39b;font-size:12px;margin-top:22px">You asked for this alert on ipoatlas.in. IPO Atlas · Sinha &amp; Sinha Associates, Kolkata. Information and education only, not investment advice.</p></div>`;
}
const btn = (href: string, t: string) => `<a href="${href}" style="display:inline-block;background:#3FA586;color:#fff;text-decoration:none;border-radius:20px;padding:10px 18px;font-weight:bold;margin:4px 6px 4px 0">${t}</a>`;

Deno.serve(async (req) => {
  const KEY = Deno.env.get("RESEND_API_KEY");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const send = async (to: string, subject: string, html: string) => {
    if (!KEY) return { dry: true };
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: FROM, to: [to], subject, html }) });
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
  return Response.json({ today, hour, checked: rows?.length || 0, key: !!KEY, out });
});
