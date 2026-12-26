// IPO Atlas: Razorpay webhook. Backstop for one-time payments (if the browser closes before confirming)
// and the only path for monthly Autopay renewals and Autopay status changes. Authenticated by Razorpay's HMAC signature, not a JWT.
import { createClient } from "jsr:@supabase/supabase-js@2";

async function hmac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const WS = (Deno.env.get("RAZORPAY_WEBHOOK_SECRET") || "").trim(), KID = Deno.env.get("RAZORPAY_KEY_ID"), KS = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!WS || !KID || !KS) return new Response("not configured", { status: 503 });
  const raw = await req.text();
  const got = (req.headers.get("x-razorpay-signature") || "").trim();
  if ((await hmac(WS, raw)) !== got) { console.log(`bad signature: secret length ${WS.length}, raw length ${(Deno.env.get("RAZORPAY_WEBHOOK_SECRET") || "").length}, header ${got ? "present" : "missing"}, event ${req.headers.get("x-razorpay-event-id") || "?"}`); return new Response("bad signature", { status: 401 }); }
  const ev = JSON.parse(raw);
  const mode = KID.startsWith("rzp_live") ? "live" : "test";
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const rzp = async (path: string) => {
    const r = await fetch(`https://api.razorpay.com/v1/${path}`, { headers: { Authorization: "Basic " + btoa(`${KID}:${KS}`) } });
    if (!r.ok) throw new Error(`Razorpay ${r.status}`);
    return r.json();
  };
  const grant = async (uid: string, item: string, ipo: string | null, pid: string, amount: number, ord: string | null, sub: string | null) => {
    const { data, error } = await admin.rpc("admin_grant", { p_uid: uid, p_item: item, p_ipo: ipo, p_payment: pid, p_amount: amount, p_order: ord, p_sub: sub, p_mode: mode });
    if (error) throw new Error(error.message);
    if (sub) await admin.from("subscribers").update({ autopay_status: "active" }).eq("user_id", uid);
    return data;
  };
  // Autopay state: only touches the member whose subscription it is; access already paid for runs to paid_until.
  const setAutopay = async (s: Record<string, unknown> | undefined, state: string) => {
    const n = (s?.notes || {}) as Record<string, string>;
    if (!s?.id || !n.user_id) return false;
    const upd: Record<string, unknown> = { autopay_status: state };
    await admin.from("subscribers").update(upd).eq("user_id", n.user_id).eq("rzp_subscription_id", s.id as string);
    return true;
  };
  try {
    const pay = ev.payload?.payment?.entity;
    const subE = ev.payload?.subscription?.entity;
    if ((ev.event === "payment.captured" || ev.event === "payment.authorized") && pay?.order_id && !pay.invoice_id) {
      const o = await rzp(`orders/${pay.order_id}`);
      const n = o.notes || {};
      if (n.user_id && n.item) { const g = await grant(n.user_id, n.item, n.ipo || null, pay.id, pay.amount, o.id, null); return Response.json({ ok: true, granted: g }); }
    }
    if ((ev.event === "payment.captured" || ev.event === "payment.authorized") && pay?.invoice_id) {
      const inv = await rzp(`invoices/${pay.invoice_id}`);
      if (inv.subscription_id) {
        const s = await rzp(`subscriptions/${inv.subscription_id}`); const n = s.notes || {};
        if (n.user_id && n.plan) { const g = await grant(n.user_id, n.plan, null, pay.id, pay.amount, null, s.id); return Response.json({ ok: true, granted: g }); }
      }
    }
    if (ev.event === "subscription.charged" && pay) {
      const n = subE?.notes || {};
      if (n.user_id && n.plan) { const g = await grant(n.user_id, n.plan, null, pay.id, pay.amount, null, subE.id); return Response.json({ ok: true, granted: g }); }
    }
    if (ev.event === "subscription.activated" || ev.event === "subscription.resumed") return Response.json({ ok: await setAutopay(subE, "active") });
    if (ev.event === "subscription.halted" || ev.event === "subscription.pending") return Response.json({ ok: await setAutopay(subE, "halted") });
    if (ev.event === "subscription.cancelled" || ev.event === "subscription.completed" || ev.event === "subscription.paused") return Response.json({ ok: await setAutopay(subE, ev.event === "subscription.paused" ? "paused" : "cancelled") });
    return Response.json({ ok: true, ignored: ev.event });
  } catch (e) { return new Response(String((e as Error).message), { status: 500 }); }
});

