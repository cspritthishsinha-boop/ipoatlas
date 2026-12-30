/* Checks every explainer on IPO Atlas: for each upcoming IPO (all 27 metrics) and every company in financials.json
   (yearly-table ratios), the worked figures must reproduce the number on screen and contain no NaN/undefined/Infinity.
   Usage: node tools/explaincheck.js <full data.json> [financials.json]   Exit code 1 on any problem. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, "..");
const D = JSON.parse(fs.readFileSync(process.argv[2] || path.join(ROOT, "data.json"), "utf8"));
const FIN = JSON.parse(fs.readFileSync(process.argv[3] || path.join(ROOT, "financials.json"), "utf8"));
const probs = [];
const BADTXT = /NaN|undefined|Infinity|\[object/;

function sandbox(extra) {
  const el = () => ({ appendChild() {}, insertAdjacentHTML() {}, classList: { add() {} }, dataset: {}, style: {}, addEventListener() {} });
  const doc = { getElementById: (id) => (extra && extra[id]) || null, createElement: el, head: el(), documentElement: el(), querySelector: () => null };
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }), innerHeight: 800 };
  const ctx = { window: win, document: doc, console, fetch: () => new Promise(() => {}), addEventListener() {}, matchMedia: win.matchMedia, innerHeight: 800, location: { pathname: "/" }, setTimeout, Promise };
  win.window = win; win.document = doc; Object.assign(win, extra && extra.win || {});
  vm.createContext(ctx); ctx.self = win;
  return ctx;
}
function load(ctx, f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f }); }
function chk(where, r) {
  if (!r || r.ok === false) { probs.push(where + ": worked figures do not match the number shown"); return; }
  const t = (r.work || []).join(" ") + " " + (r.here || "");
  if (BADTXT.test(t)) probs.push(where + ": bad text: " + t.match(BADTXT)[0] + " in «" + t.slice(0, 160) + "»");
}

/* 1. analysis explainers for every upcoming IPO */
const a = sandbox();
a.window.IAX = undefined; load(a, "js/explain.js"); a.IAX = a.window.IAX; load(a, "js/analysis.js");
const WK = a.window.__ipoWK, CMP = a.window.__ipoCompute, M = a.window.IAX.M;
let na = 0;
(D.upcoming || []).forEach((u) => {
  const R = CMP(D, u), F = FIN[u.name] || {};
  Object.keys(M).filter((k) => !["pm", "roe", "de", "roa", "growth", "cagr"].includes(k)).forEach((k) => { na++; chk(u.name + " · " + k, WK(k, D, u, R, F)); });
  /* the tile values the page shows must equal the inputs the panels use */
  if (u.peer_pe != null && !(F.pe && F.pe.length)) probs.push(u.name + ": peer P/E shown but no peer table in financials.json");
});

/* 1b. before bidding opens: the Demand test must be neutral (LESSONS.md L4) and every panel still valid */
(D.upcoming || []).forEach((u0) => {
  const u = Object.assign({}, u0, { sub: null, qib: null }), R = CMP(D, u), F = FIN[u.name] || {};
  if (R.t[6] !== 0.5) probs.push(u.name + ": Demand test must be neutral (0.5) before bidding, got " + R.t[6]);
  ["t_demand", "score", "outlook"].forEach((k) => chk(u.name + " · before bidding · " + k, WK(k, D, u, R, F)));
});

/* 2. yearly-table explainers for every company in financials.json */
let ns = 0;
Object.keys(FIN).forEach((name) => {
  const F = FIN[name]; if (!F || !F.p || !F.R) return;
  const s = sandbox({ study: { innerHTML: "" } });
  s.window.__IPO = { name, kind: "listed" }; s.window.IA_HOL = [];
  load(s, "js/explain.js"); s.IAX = s.window.IAX; s.__IPO = s.window.__IPO; s.IA_HOL = [];
  load(s, "js/study.js");
  let SWK; try { SWK = s.window.__studySWK(JSON.parse(JSON.stringify(F))); } catch (e) { probs.push(name + ": study table failed: " + e.message); return; }
  ["pm", "roe", "de", "roa", "growth", "cagr"].forEach((k) => { ns++; chk(name + " · " + k, SWK(k)); });
});

/* 3. definitions complete */
Object.entries(M).forEach(([k, m]) => ["name", "what", "formula", "why", "use"].forEach((f) => { if (!m[f] || m[f].length < (f === "name" ? 2 : 8)) probs.push("metric " + k + " missing " + f); }));

console.log(`explaincheck: ${na} analysis panels, ${ns} table panels, ${Object.keys(M).length} definitions, ${probs.length} problem(s)`);
probs.forEach((p) => console.log("  - " + p));
process.exit(probs.length ? 1 : 0);
