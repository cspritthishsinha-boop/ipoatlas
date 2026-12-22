// IPO Atlas: tells Bing (and other IndexNow engines) about changed pages.
// make_pages.py writes /indexnow.json listing the pages each update changed; pg_cron calls this every hour.
// {"mode":"full"} submits every URL in the sitemap once.
import { createClient } from "jsr:@supabase/supabase-js@2";
const SITE = "https://ipoatlas.in", HOST = "ipoatlas.in", KEY = "cc41c4609c612b17639304c178c2caff";

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: Record<string, string> = {}; try { body = await req.json(); } catch { /* */ }
  let urls: string[] = [], id = 0;
  if (body.mode === "full") {
    const xml = await fetch(`${SITE}/sitemap.xml`, { cache: "no-store" }).then((r) => r.text());
    urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  } else {
    const r = await fetch(`${SITE}/indexnow.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return Response.json({ skipped: "no indexnow.json yet" });
    const j = await r.json(); id = +j.id || 0; urls = j.urls || [];
    const { data: last } = await sb.from("site_config").select("value").eq("key", "indexnow_last").maybeSingle();
    if (id <= (last?.value?.id || 0)) return Response.json({ skipped: "already submitted", id });
  }
  urls = urls.filter((u) => u.startsWith(SITE + "/")).slice(0, 10000);
  if (!urls.length) return Response.json({ skipped: "no urls" });
  const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }) });
  if (r.ok || r.status === 202) {
    if (id) await sb.from("site_config").upsert({ key: "indexnow_last", value: { id, n: urls.length, at: new Date().toISOString() } });
    return Response.json({ submitted: urls.length, status: r.status, id });
  }
  return new Response(`indexnow ${r.status} ${await r.text()}`, { status: 502 });
});
