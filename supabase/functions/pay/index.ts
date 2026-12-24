// IPO Atlas payments via Razorpay: one-time orders (pay as you go), monthly Autopay subscriptions (chai, founding, plus; UPI Autopay, card or e-mandate),
// and signature verification that activates the purchase. Keys come from Edge Function secrets only.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const ONE: Record<string, { amount: number; label: string }> = {
  alert: { amount: 500, label: "Allotment alert" },
  pack: { amount: 900, label: "Study Pack" },
  duo: { amount: 900, label: "Pay as you go: 2 IPO picks (Study Pack, full analysis, allotment alert until listing)" },
};
// Early-bird prices apply to subscriptions started by 31 Mar 2027 (IST); from 1 Apr 2027 new subscriptions bill at Atlas Pass prices.
const EARLY_BIRD_END = Date.parse("2027-03-31T23:59:59+05:30");
const PLANS: Record<string, { amount: number; atlas: number; period: string; count: number; name: string; atlasName: string }> = {
  founding: { amount: 4900, atlas: 6900, period: "monthly", count: 120, name: "IPO Atlas Founding Pass (monthly)", atlasName: "IPO Atlas Pass (monthly)" },
  chai: { amount: 500, atlas: 500, period: "monthly", count: 120, name: "IPO Atlas Chai Pass (monthly)", atlasName: "IPO Atlas Chai Pass (monthly)" },
  plus: { amount: 9900, atlas: 9900, period: "monthly", count: 120, name: "IPO Atlas Founding Plus (monthly)", atlasName: "IPO Atlas Founding Plus (monthly)" },
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function hmac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const KID = Deno.env.get("RAZORPAY_KEY_ID"), KS = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!KID || !KS) return json({ error: "Payments are not set up yet." }, 503);
  const mode = KID.startsWith("rzp_live") ? "live" : "test";
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: ud } = await admin.auth.getUser(jwt);
  const user = ud?.user;
  if (!user) return json({ error: "Please sign in first." }, 401);

  const { data: cfgRow } = await admin.from("site_config").select("value").eq("key", "payments").maybeSingle();
  const cfg = cfgRow?.value || {};
  const tester = (cfg.testers || []).includes(user.email);
  let p: Record<string, string> = {};
  try { p = await req.json(); } catch { /* empty */ }
  if (p.action !== "cancel" && (mode === "test" ? !tester : !(cfg.live || tester))) return json({ error: "Payments open in a few days. Everything stays free until then." }, 403);

  const rzp = async (path: string, body?: unknown) => {
    const r = await fetch(`https://api.razorpay.com/v1/${path}`, { method: body ? "POST" : "GET", headers: { Authorization: "Basic " + btoa(`${KID}:${KS}`), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json();
    if (!r.ok) throw new Error(d?.error?.description || `Razorpay ${r.status}`);
    return d;
  };

  try {
    if (p.action === "order") {
      const it = ONE[p.item]; if (!it) return json({ error: "Unknown item" }, 400);
      const ipo = (p.ipo || "").slice(0, 240);
      if (p.item === "duo") { const two = ipo.split("||").map((x) => x.trim()).filter(Boolean); if (two.length > 2 || (two.length === 2 && two[0] === two[1])) return json({ error: "Pick two different IPOs" }, 400); }
      else if (ipo.length < 2) return json({ error: "Pick an IPO first" }, 400);
      const o = await rzp("orders", { amount: it.amount, currency: "INR", receipt: `${p.item}-${Date.now()}`, notes: { user_id: user.id, item: p.item, ipo } });
      return json({ key: KID, order_id: o.id, amount: it.amount, description: it.label + (ipo ? ` · ${ipo.replace("||", " + ")}` : ""), email: user.email, mode });
    }
    if (p.action === "subscribe") {
      const pl = PLANS[p.plan]; if (!pl) return json({ error: "Unknown plan" }, 400);
      const atlas = Date.now() > EARLY_BIRD_END;
      const key = atlas ? p.plan + "_atlas" : p.plan, amount = atlas ? pl.atlas : pl.amount, pname = atlas ? pl.atlasName : pl.name;
      const ck = `rzp_plans_${mode}`;
      const { data: pr } = await admin.from("site_config").select("value").eq("key", ck).maybeSingle();
      const plans = pr?.value || {};
      if (!plans[key]) {
        const np = await rzp("plans", { period: pl.period, interval: 1, item: { name: pname, amount, currency: "INR" } });
        plans[key] = np.id;
        await admin.from("site_config").upsert({ key: ck, value: plans });
      }
      const s = await rzp("subscriptions", { plan_id: plans[key], total_count: pl.count, quantity: 1, customer_notify: 1, notes: { user_id: user.id, plan: p.plan } });
      return json({ key: KID, subscription_id: s.id, description: pname, email: user.email, mode });
    }
    if (p.action === "cancel") {
      // Member turns off Autopay: Razorpay stops future charges at the end of the paid month; access runs to paid_until.
      const { data: me } = await admin.from("subscribers").select("rzp_subscription_id").eq("user_id", user.id).maybeSingle();
      const sid = me?.rzp_subscription_id;
      if (!sid) return json({ error: "No Autopay is active on your account." }, 400);
      const s = await rzp(`subscriptions/${sid}`);
      if ((s.notes || {}).user_id !== user.id) return json({ error: "This Autopay belongs to another account" }, 403);
      if (!["cancelled", "completed", "expired"].includes(s.status)) await rzp(`subscriptions/${sid}/cancel`, { cancel_at_cycle_end: s.status === "active" ? 1 : 0 });
      await admin.from("subscribers").update({ autopay_status: "cancelled" }).eq("user_id", user.id);
      return json({ ok: true });
    }
    if (p.action === "verify") {
      const pid = p.razorpay_payment_id, sig = p.razorpay_signature;
      if (!pid || !sig) return json({ error: "Missing payment details" }, 400);
      let item = "", ipo = "", sub: string | null = null, ord: string | null = null, notes: Record<string, string> = {};
      if (p.razorpay_order_id) {
        if (await hmac(KS, `${p.razorpay_order_id}|${pid}`) !== sig) return json({ error: "Payment could not be verified" }, 400);
        const o = await rzp(`orders/${p.razorpay_order_id}`); notes = o.notes || {}; ord = o.id;
      } else if (p.razorpay_subscription_id) {
        if (await hmac(KS, `${pid}|${p.razorpay_subscription_id}`) !== sig) return json({ error: "Payment could not be verified" }, 400);
        const s = await rzp(`subscriptions/${p.razorpay_subscription_id}`); notes = s.notes || {}; sub = s.id; notes.item = notes.plan;
      } else return json({ error: "Missing order" }, 400);
      if (notes.user_id !== user.id) return json({ error: "This payment belongs to another account" }, 403);
      item = notes.item; ipo = notes.ipo || "";
      const pay = await rzp(`payments/${pid}`);
      if (!["captured", "authorized"].includes(pay.status)) return json({ error: "Payment not completed" }, 400);
      const { error } = await admin.rpc("admin_grant", { p_uid: user.id, p_item: item, p_ipo: ipo || null, p_payment: pid, p_amount: pay.amount, p_order: ord, p_sub: sub, p_mode: mode });
      if (error) throw new Error(error.message);
      if (sub) await admin.from("subscribers").update({ autopay_status: "active" }).eq("user_id", user.id);
      const { data: s } = await admin.from("subscribers").select("card_no,founding_no,credit,unlimited").eq("user_id", user.id).maybeSingle();
      return json({ ok: true, item, ipo, ...s });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 500); }
});
