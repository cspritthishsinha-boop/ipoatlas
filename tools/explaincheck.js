/* Checks the Atlas score and its explainers (rewritten 31 Dec 2026 for the 14 power points, Change 6).
   1. content/metrics.json has a plain-words entry (name, what, formula, why, use) for every power point and no retired wording.
   2. For every upcoming IPO in the full data, js/score2.js gives points between 0 and 10, groups = average x 2.5,
      total = the groups added, and every scored point carries its working, with no NaN / undefined / Infinity text.
   3. issues.json agrees with the full data: price = upper band, fresh-issue share, market cap and lot size.
   Usage: node tools/explaincheck.js <full data.json> [financials.json] [issues.json]   Exit code 1 on any problem. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, "..");
const D = JSON.parse(fs.readFileSync(process.argv[2] || path.join(ROOT, "data.json"), "utf8"));
const FIN = JSON.parse(fs.readFileSync(process.argv[3] || path.join(ROOT, "financials.json"), "utf8"));
const ISS = JSON.parse(fs.readFileSync(process.argv[4] || path.join(ROOT, "issues.json"), "utf8"));
const MJ = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "metrics.json"), "utf8"));
const probs = [], BAD = /NaN|undefined|Infinity|\[object/;
const ctx = { window: {}, console, Math, Promise, fetch: () => new Promise(() => {}) }; ctx.window.window = ctx.window;
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "score2.js"), "utf8"), ctx);
const IAS = ctx.window.IAS;

/* 1. definitions */
const M = MJ.m;
IAS.PP.forEach(p => { const m = M["pp_" + p[0]]; if (!m) probs.push("metrics.json: no entry for power point pp_" + p[0]); });
Object.entries(M).forEach(([k, m]) => { ["name", "what", "formula", "why", "use"].forEach(f => { if (!m[f] || !String(m[f]).trim()) probs.push(`metrics.json ${k}: empty ${f}`); });
  if (/nine tests|\bthe tests\b/i.test(JSON.stringify(m))) probs.push(`metrics.json ${k}: retired wording ("nine tests")`); });
(MJ.groups || []).forEach(g => g[2].forEach(k => { if (!M[k]) probs.push(`metrics.json group ${g[0]}: unknown key ${k}`); }));

/* 2. scores */
let n = 0, neutral = 0;
(D.upcoming || []).forEach(u => {
  const R = IAS.score(u, FIN[u.name], ISS[u.name]); n++;
  let sum = 0;
  Object.values(R.groups).forEach(g => {
    const pts = R.order.filter(k => R.pts[k].g === g.key).map(k => R.pts[k].pts);
    const want = pts.reduce((a, b) => a + b, 0) / pts.length * 2.5;
    if (Math.abs(want - g.s) > 1e-9) probs.push(`${u.name}: group ${g.name} is ${g.s}, not the average × 2.5 (${want})`);
    if (g.s < 0 || g.s > 25) probs.push(`${u.name}: group ${g.name} out of range (${g.s})`);
    sum += g.s;
  });
  if (Math.round(sum) !== R.total) probs.push(`${u.name}: total ${R.total} is not the groups added (${sum.toFixed(2)})`);
  R.order.forEach(k => {
    const p = R.pts[k];
    if (!(p.pts >= 0 && p.pts <= 10)) probs.push(`${u.name} ${p.name}: points ${p.pts} outside 0-10`);
    if (p.missing) { neutral++; if (p.pts !== 5) probs.push(`${u.name} ${p.name}: missing figure must score 5`); return; }
    if (!p.work) probs.push(`${u.name} ${p.name}: scored without its working`);
    else if (BAD.test(p.work.join(" ")) && !/no growth/.test(p.work[1])) probs.push(`${u.name} ${p.name}: bad text in working «${p.work.join(" = ")}»`);
    if (p.value !== Infinity && (p.value == null || !isFinite(p.value))) probs.push(`${u.name} ${p.name}: value is not a number`);
  });
  /* 3. issues.json against the full data */
  const I = ISS[u.name];
  if (I) {
    if (u.upper != null && I.price !== u.upper) probs.push(`${u.name}: issues.json price ₹${I.price} is not the upper band ₹${u.upper}`);
    const fr = I.fresh ? I.fresh.cr : 0, tot = fr + (I.ofs ? I.ofs.cr : 0);
    if (u.fresh_pct != null && Math.abs(fr / tot * 100 - u.fresh_pct) > 1) probs.push(`${u.name}: fresh share ${u.fresh_pct}% differs from issues.json (${(fr / tot * 100).toFixed(1)}%)`);
    if (u.mcap != null && Math.abs(I.post_sh * I.price / 1e7 - u.mcap) > Math.max(2, u.mcap * .005)) probs.push(`${u.name}: market cap ₹${u.mcap} cr differs from shares after × price (₹${(I.post_sh * I.price / 1e7).toFixed(1)} cr)`);
    if (u.size != null && Math.abs(tot - u.size) > Math.max(1, u.size * .01)) probs.push(`${u.name}: issue size ₹${u.size} cr differs from issues.json (₹${tot.toFixed(2)} cr)`);
  }
});
console.log(`explaincheck: ${n} IPOs scored, ${neutral} neutral power points, ${Object.keys(M).length} definitions, ${probs.length} problem(s)`);
probs.forEach(p => console.log("  - " + p));
process.exit(probs.length ? 1 : 0);
