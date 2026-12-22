// IPO Atlas digest jobs, called by pg_cron:
//  {"job":"daily"}  ~7:40 pm IST: builds the day's IPO update; emails the owner a WhatsApp-ready copy and,
//                   if TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID secrets exist, posts it to the Telegram channel.
//  {"job":"weekly"} Monday morning: emails the owner a 7-day report (footfall, members, payments).
import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://ipoatlas.in";
const MO: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const day = (s?: string | null) => {
  if (!s) return null; let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})/.exec(s); if (!m) return null;
  return new Date(Date.UTC(+m[3], MO[m[1]], +m[2])).toISOString().slice(0, 10);
};
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const nextWd = (iso: string) => { let d = addDays(iso, 1); while ([0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay())) d = addDays(d, 1); return d; };
const pretty = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const short = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const slug = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const num = (n: number) => Number(n || 0).toLocaleString("en-IN");

Deno.serve(async (req) => {
  const KEY = Deno.env.get("RESEND_API_KEY"), TG = Deno.env.get("TELEGRAM_BOT_TOKEN"), CHAT = Deno.env.get("TELEGRAM_CHAT_ID");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: Record<string, string> = {}; try { body = await req.json(); } catch { /* */ }
  const job = body.job || "daily", dry = !!body.dry;
  const { data: own } = await sb.from("subscribers").select("email").eq("is_owner", true).limit(1).maybeSingle();
  const OWNER = own?.email;
  const mail = async (subject: string, html: string) => {
    if (!KEY || !OWNER || dry) return false;
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "IPO Atlas <alerts@ipoatlas.in>", to: [OWNER], subject, html }) });
    if (!r.ok) throw new Error(`resend ${r.status}`); return true;
  };
  const shell = (title: string, inner: string) => `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:22px;border:1px solid #e3ece8;border-radius:14px"><h2 style="color:#0d2b27;margin:0 0 4px">IPO <span style="color:#d9a441">Atlas</span></h2><h3 style="color:#0d2b27;margin:10px 0">${title}</h3>${inner}</div>`;

  if (job === "weekly") {
    const { data: st, error } = await sb.rpc("service_stats", { p_days: 14 });
    if (error) return new Response(error.message, { status: 500 });
    const d = st as any, days = d.daily as any[], last = days.slice(-7), prev = days.slice(0, 7);
    const sum = (a: any[], k: string) => a.reduce((s, x) => s + (+x[k] || 0), 0);
    const v1 = sum(last, "visitors"), v0 = sum(prev, "visitors"), p1 = sum(last, "views");
    const chg = v0 ? Math.round((v1 / v0 - 1) * 100) : null;
    const su = (d.signups as any[]).slice(-7).reduce((s, x) => s + (+x.n || 0), 0);
    const g = (d.refs as any[]).find((x) => /google/.test(x.src));
    const rev = (d.revenue as any[]).filter((x) => x.mode === "live").reduce((s, x) => s + +x.paise, 0);
    const li = (rows: any[], f: (x: any) => string) => rows.length ? "<ol style='color:#3d5a53;line-height:1.7'>" + rows.slice(0, 5).map((x) => `<li>${f(x)}</li>`).join("") + "</ol>" : "<p style='color:#8aa39b'>No data yet.</p>";
    const kp = (a: string, b: string) => `<td style="padding:10px;border:1px solid #e3ece8;border-radius:10px"><div style="color:#8aa39b;font-size:12px">${a}</div><div style="font-size:22px;font-weight:bold;color:#0d2b27">${b}</div></td>`;
    const html = shell("Your weekly report", `<table style="width:100%;border-spacing:6px"><tr>${kp("Visits (7 days)", num(v1) + (chg === null ? "" : ` <span style="font-size:13px;color:${chg >= 0 ? "#1f9d6b" : "#d4553f"}">${chg >= 0 ? "+" : ""}${chg}%</span>`))}${kp("Page views", num(p1))}${kp("New members", num(su))}</tr><tr>${kp("Members total", num(d.members.total))}${kp("Founding spots", num(d.members.founding_reserved) + " / 1,000")}${kp("Revenue (live)", "₹" + num(rev / 100))}</tr></table>
      <h4 style="color:#0d2b27">Top pages</h4>${li(d.pages, (x) => `${esc(x.path)} — ${num(x.views)} views`)}
      <h4 style="color:#0d2b27">Where visitors came from</h4>${li(d.refs, (x) => `${esc(x.src)} — ${num(x.visits)} visits`)}
      <p style="color:#3d5a53">Google: <b>${g ? num(g.visits) + " visits" : "no visits yet"}</b>. To do: ${num(d.enquiries.open)} open enquiries, ${num(d.reviews_pending)} reviews to approve.</p>
      <p><a href="${SITE}/admin/" style="display:inline-block;background:#3FA586;color:#fff;text-decoration:none;border-radius:20px;padding:10px 18px;font-weight:bold">Open the dashboard</a></p>`);
    const sent = await mail(`📈 IPO Atlas weekly: ${num(v1)} visits, ${num(su)} new members`, html);
    return Response.json({ job, sent, v1, v0, su });
  }

  // ---------- daily channel post ----------
  const [data, fin] = await Promise.all([
    fetch(`${SITE}/data.json`, { cache: "no-store" }).then((r) => r.json()),
    fetch(`${SITE}/financials.json`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
  ]);
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), tmr = nextWd(today);
  const { data: lastRow } = await sb.from("site_config").select("value").eq("key", "digest_last").maybeSingle();
  if (!dry && lastRow?.value?.daily === today && !body.force) return Response.json({ job, skipped: "already posted today" });
  const U = (data.upcoming || []) as any[];
  const allot = (u: any) => day(fin[u.name]?.t?.A) || (u.close ? nextWd(day(u.close)!) : null);
  const sec: [string, string[]][] = [];
  const line = (u: any, extra = "") => `• ${u.name}${extra}`;
  const openNow = U.filter((u) => day(u.open)! <= today && today <= day(u.close)!);
  const opensTmr = U.filter((u) => day(u.open) === tmr);
  const closesTmr = U.filter((u) => day(u.close) === tmr);
  const allotToday = U.filter((u) => allot(u) === today), allotTmr = U.filter((u) => allot(u) === tmr);
  const listsTmr = U.filter((u) => day(u.listing) === tmr), listedToday = (data.listed || []).filter((l: any) => day(l.date) === today);
  if (openNow.length) sec.push(["🟢 *Open for bidding*", openNow.map((u) => line(u, ` · ${u.band || ""}${u.lot ? ` · lot ${u.lot}` : ""} · closes ${short(day(u.close)!)}${u.sub != null ? ` · ${u.sub}x subscribed` : ""}`))]);
  if (opensTmr.length) sec.push([`🆕 *Opens ${pretty(tmr)}*`, opensTmr.map((u) => line(u, ` · ${u.band || "price band soon"}${u.size ? ` · ₹${num(u.size)} cr` : ""}`))]);
  if (closesTmr.length) sec.push([`⏳ *Last day to bid: ${pretty(tmr)}*`, closesTmr.map((u) => line(u))]);
  if (allotToday.length) sec.push(["✅ *Allotment out today*", allotToday.map((u) => line(u))]);
  if (allotTmr.length) sec.push([`✅ *Allotment ${pretty(tmr)}*`, allotTmr.map((u) => line(u))]);
  if (listedToday.length) sec.push(["🔔 *Listed today*", listedToday.map((l: any) => line(l, l.lg != null ? ` · listing gain ${l.lg > 0 ? "+" : ""}${l.lg}%` : ""))]);
  if (listsTmr.length) sec.push([`🔔 *Lists ${pretty(tmr)}*`, listsTmr.map((u) => line(u))]);
  if (!sec.length) return Response.json({ job, skipped: "nothing to post today" });
  const build = (src: string) => `📊 *IPO Atlas · ${pretty(today)}*\n\n` + sec.map(([h, ls]) => h + "\n" + ls.join("\n")).join("\n\n") +
    (allotToday.length || allotTmr.length ? `\n\nCheck allotment 👉 ${SITE}/ipo-allotment-status/?utm_source=${src}` : "") +
    `\n\nDates, financials and full study of every IPO 👉 ${SITE}/ipos-this-week/?utm_source=${src}\n\n_Official data only · No GMP · Not investment advice_`;
  const wa = build("whatsapp"), tgText = build("telegram");
  const tgHtml = esc(tgText).replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/^_(.+)_$/gm, "<i>$1</i>");
  let tg: unknown = "not configured";
  if (TG && CHAT && !dry) {
    const r = await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: CHAT, text: tgHtml, parse_mode: "HTML", disable_web_page_preview: false }) });
    tg = r.ok ? "posted" : `error ${r.status}`;
  }
  const html = shell("Today's channel post", `<p style="color:#3d5a53">Copy everything in the box and paste it into the <b>WhatsApp channel</b>.${tg === "posted" ? " It has already been posted to Telegram automatically." : ""}</p><pre style="white-space:pre-wrap;font-family:Arial,sans-serif;font-size:15px;background:#f3f8f6;border:1px solid #cfe3dc;border-radius:10px;padding:14px;color:#0d2b27">${esc(wa)}</pre>`);
  const sent = await mail(`📣 IPO Atlas post for ${pretty(today)} — copy to WhatsApp`, html);
  if (!dry) await sb.from("site_config").upsert({ key: "digest_last", value: { daily: today } });
  return Response.json({ job, sent, telegram: tg, text: dry ? wa : undefined });
});
