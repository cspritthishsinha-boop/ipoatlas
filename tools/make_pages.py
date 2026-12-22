"""Build one static page per IPO (calendar, pipeline and listed) plus sitemap.xml and robots.txt.
Usage (from the repository root): python3 tools/make_pages.py data.json
Reads only the public (free-tier) data.json. Pages hold basic facts; analysis stays premium."""
import json, re, sys, html, os, shutil, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chrome import MENU, NAVCSS, TICKER, TICKER_JS, DEVJS, DEVCSS, CSS as CCSS

SITE = "https://ipoatlas.in"
STATUS_JS = r"""<script>(function(){var t=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10),r=/^\d{4}-\d{2}-\d{2}$/;document.querySelectorAll('.tag[data-open]').forEach(function(e){var o=e.dataset.open,c=e.dataset.close,l=e.dataset.listing;if(!r.test(o)||!r.test(c))return;e.textContent=t<o?'Upcoming':t<=c?'Open for bidding':(!r.test(l)||t<l)?'Closed, awaiting listing':'Listed'})})();</script>
"""
d = json.load(open(sys.argv[1]))
esc = lambda s: html.escape(str(s if s is not None else ""))
slug = lambda s: re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", str(s).lower().replace("&", " and ")))
upd = d.get("updated_at") or ""
try:
    LM = json.load(open("lead-managers.json"))
except Exception:
    LM = {}

def dm(s):
    try:
        return datetime.date.fromisoformat(str(s)[:10]).strftime("%d %b %Y")
    except Exception:
        return esc(s) if s else ""

CSS = """:root{--hd:#0d2b27;--ink:#12302b;--mute:#5b6f69;--mint:#3FA586;--mintS:#e4f3ee;--amb:#d99a2b;--line:#d9e4e0;--bg:#f6f9f8}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg);line-height:1.55}
a{color:#1f7a63}header{background:var(--hd);color:#fff}header .w{padding:18px 20px}header a{color:#a9cdc1;text-decoration:none;font-size:14px}
.w{max-width:880px;margin:0 auto;padding:20px}h1{font-family:"Source Serif 4",Georgia,serif;font-size:32px;margin:8px 0 4px;color:#fff}
.sub{color:#cfe3dc;margin:0}.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin:16px 0}
table{width:100%;border-collapse:collapse;font-size:15px}td{padding:9px 6px;border-bottom:1px solid var(--line);vertical-align:top}td:first-child{color:var(--mute);width:42%}
.tag{display:inline-block;background:var(--mintS);color:#1f6b55;border-radius:20px;padding:3px 10px;font-size:13px;font-weight:600}
.lock{background:linear-gradient(135deg,#11332e,#1d4a42);color:#e8f4f0;border-radius:14px;padding:20px;margin:16px 0}.lock b{color:#fff}.lock a{color:#f3c56b}
.small{font-size:13px;color:var(--mute)}footer{background:var(--hd);color:#a9cdc1;font-size:13px;margin-top:30px}footer .w{padding:18px 20px}"""

import re as _re
TICKCSS = "".join(l+"\n" for l in CCSS.splitlines() if l.startswith((".tick",".tlab",".tvp",".ttrack","@keyframes tscroll",".ti",".ti ","@media (prefers-reduced")))


TN9 = ["Sector momentum","Valuation (P/E and P/B)","Return on equity","Profit growth","Low debt","Money to company","Demand","Earnings quality","Concentration & governance"]
ANACSS = """.ana{background:#fff;border:1px solid #d9e4e0;border-radius:16px;padding:20px;margin:18px 0;position:relative}.ana h3{font-family:"Source Serif 4",Georgia,serif;font-size:21px;margin:22px 0 8px}
.ahero{display:flex;gap:18px;align-items:center;flex-wrap:wrap;background:linear-gradient(135deg,#f3faf7,#fffaf0);border-radius:14px;padding:16px}.ah{font-family:"Source Serif 4",Georgia,serif;font-size:26px;margin:2px 0}
.lockring{width:118px;height:118px;border-radius:50%;border:10px solid #e3ece8;display:grid;place-items:center;font-size:34px}
.atags{display:flex;gap:8px;flex-wrap:wrap}.atag{display:inline-block;border-radius:16px;padding:4px 11px;font-size:13px;font-weight:600}.atag.g{background:#e4f3ee;color:#1f6b55}.atag.a{background:#fbefd9;color:#7a5410}.atag.r{background:#fbe5e1;color:#a63b2c}
.atests{display:grid;gap:0;border:1px solid #e3ece8;border-radius:12px;overflow:hidden}.at{display:flex;justify-content:space-between;gap:14px;padding:12px 14px;border-bottom:1px solid #eef1f0}.at:last-child{border-bottom:0}.at b{display:block}.at .small{display:block}.ard{display:block;margin-top:4px;font-size:14px;color:#12302b}
.tdot{display:inline-block;border-radius:14px;padding:3px 10px;font-size:12.5px;font-weight:700}.tdot.p{background:#e4f3ee;color:#1f6b55}.tdot.h{background:#fbefd9;color:#7a5410}.tdot.f{background:#fbe5e1;color:#a63b2c}
.agrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.ac{border:1px solid #e3ece8;border-radius:12px;padding:10px 12px}.ac b{display:block;font:700 20px "Source Serif 4",Georgia,serif;margin:2px 0}
.adl{margin:6px 0 0;padding-left:20px;line-height:1.8}.aviews{display:grid;gap:8px}.av{display:flex;justify-content:space-between;gap:12px;border:1px solid #e3ece8;border-radius:12px;padding:10px 12px}.av p{margin:4px 0 0;font-size:14px}
.anote{background:#f6f9f8;border-left:3px solid #d9a441;border-radius:8px;padding:10px 14px;line-height:1.6}
.blur .at>div:first-child .ard{filter:blur(5px);user-select:none}.blur .tdot{filter:blur(4px)}
.abtn{display:inline-block;background:#3FA586;color:#fff;text-decoration:none;border-radius:22px;padding:10px 18px;font-weight:600;margin-top:6px}.abtn:hover{background:#358f74}
@media(max-width:600px){.at{flex-direction:column;gap:6px}.at>div:last-child{text-align:left!important}.ahero{flex-direction:column;align-items:flex-start}}"""

def ana_html(name, kind, s):
    if kind != "calendar":
        return ""
    rows = "".join(f'<div class="at"><div><b>{t}</b><span class="ard">•••••• ••• ••••</span></div><div style="text-align:right"><span class="tdot h">•••</span></div></div>' for t in TN9)
    return f"""<section class="ana" id="ana" data-name="{esc(name)}"><div class="ahero"><div class="lockring">🔒</div><div style="flex:1;min-width:240px"><div class="small" style="letter-spacing:.06em;text-transform:uppercase">IPO Atlas analysis</div>
<h2 class="ah">See how {esc(name)} scores</h2><p class="small" style="margin:4px 0 8px">Score out of 100, the result of each of the nine tests in plain words, whether the price is fair against listed peers, the listing outlook and what brokerages say. Free with an IPO Atlas account.</p>
<a class="abtn" href="/?signin=1&amp;next=/ipo/{s}/">Join free to see the analysis</a> <span class="small">&nbsp;No card, no password. Already a member? <a href="/?signin=1&amp;next=/ipo/{s}/">Sign in</a></span></div></div>
<h3>The nine tests</h3><div class="atests blur">{rows}</div></section>
<style>{ANACSS}</style><script src="/js/supabase.js"></script><script src="/js/analysis.js" defer></script>"""

STUDYCSS = """main .card td{overflow-wrap:anywhere}#jbox .ji{display:flex;justify-content:space-between;gap:14px;align-items:center;padding:10px 0;border-bottom:1px solid #eef1f0}#jbox .ji span{display:block}.jbtn{display:inline-block;background:#3FA586;color:#fff;border:0;border-radius:22px;padding:9px 16px;font:600 14px Inter,sans-serif;cursor:pointer;white-space:nowrap}.jbtn:hover{background:#358f74}@media(max-width:560px){#jbox .ji{flex-direction:column;align-items:flex-start}}#jtoast{display:none;position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#0d2b27;color:#fff;border:1px solid #d9a441;border-radius:12px;padding:12px 16px;z-index:90;max-width:min(520px,92vw)}#jtoast.bad{border-color:#e08a7a}#jtoast a{color:#f3c56b}@media print{.tick,.mbar,.btab,footer,.ana,#jbox,.cmpb,.lock,#jtoast{display:none!important}body{background:#fff}.sc{break-inside:avoid;border-color:#ccc}header{background:#0d2b27!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.ft th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}#study{margin:18px 0}.sth{font-family:"Source Serif 4",Georgia,serif;font-size:26px;margin:26px 0 10px}
.sc{background:#fff;border:1px solid #d9e4e0;border-radius:16px;padding:18px 20px;margin:0 0 16px}.sc h3{font-family:"Source Serif 4",Georgia,serif;font-size:21px;margin:0}.sc h4{margin:14px 0 6px;font-size:15px}
.sch{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.pill{background:#e4f3ee;color:#1f6b55;border-radius:16px;padding:4px 12px;font-size:13px;font-weight:600}
.tlwrap{overflow-x:auto}.tlsvg{width:100%;min-width:560px;height:auto;display:block}.tll{font:600 12.5px Inter,sans-serif;fill:#12302b}.tld{font:500 12px Inter,sans-serif;fill:#7a8d87}.tld.on{fill:#1f6b55;font-weight:600}.tlv{font:600 10.5px Inter,sans-serif;fill:#3d5a53}
.fhero{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#f3faf7,#fffaf0);border-radius:12px;padding:12px 14px;margin:4px 0 12px}.fdots{display:flex;gap:5px}.fdots i{width:14px;height:14px;border-radius:50%;background:#e3ece8}.fdots i.y{background:#3FA586}.fdots i.n{background:#e08a7a}
.fsum{display:grid;grid-template-columns:1.5fr 1fr;gap:18px}.fsum p{line-height:1.7;margin:0}@media(max-width:760px){.fsum{grid-template-columns:1fr}}
.fck{list-style:none;margin:0;padding:0;line-height:1.95;font-size:14.5px}.fck li.y{color:#1f6b55}.fck li.n{color:#a63b2c}.fck li.u{color:#7a8d87}
.fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:14px 0}.fc{border:1px solid #e3ece8;border-radius:12px;padding:10px 12px}.fc b{font-size:14px}.fch{width:100%;height:auto;display:block}
.lg{display:flex;gap:12px;font-size:12px;color:#5b6f69;margin:4px 0}.lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
table.ft{width:100%;border-collapse:collapse;font-size:14px}.ft th{background:#0f5c4e;color:#fff;padding:9px 10px;text-align:right;white-space:nowrap;font-weight:600}.ft th:first-child{text-align:left;border-top-left-radius:10px}.ft th:last-child{border-top-right-radius:10px}
.ft td{padding:9px 10px;border-bottom:1px solid #eef1f0;text-align:right;white-space:nowrap}.ft td:first-child{text-align:left;color:#12302b;font-weight:500;white-space:normal}.ft td small{display:block;font-size:11.5px}.ft tr.sep td{background:#f6f9f8;font-weight:700;color:#5b6f69;text-align:left;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase}.ft tr.rr td{background:#fcfdfd}
.pos{color:#1f9d6b}.neg{color:#d4553f}.scroll{overflow-x:auto}
.sbars{display:grid;gap:10px;margin:10px 0}.sb{display:grid;grid-template-columns:150px 1fr 90px;gap:10px;align-items:center;font-size:14px}.sb .t{height:14px;background:#eef1f0;border-radius:7px;overflow:hidden}.sb .t i{display:block;height:14px;border-radius:7px;background:linear-gradient(90deg,#3FA586,#d9a441)}.sb b{text-align:right}
@media(max-width:560px){.sb{grid-template-columns:100px 1fr 70px;font-size:13px}.sc{padding:14px}}"""

def page(name, kind, rows, intro, extra="", info=None):
    title = f"{name} IPO: {'listing gain and return' if kind=='listed' else 'dates, price band, lot size, subscription' if kind=='calendar' else 'DRHP status, issue size, expected timing'} | IPO Atlas"
    desc = f"{name} IPO: {intro}"[:158]
    trs = "".join(f"<tr><td>{esc(k)}</td><td>{v}</td></tr>" for k, v in rows if v not in (None, "", "None"))
    s = slug(name)
    return s, f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{DEVJS}
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{SITE}/ipo/{s}/">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230d2b27'/%3E%3Cpath d='M8 22l6-7 4 4 6-9' stroke='%233FA586' stroke-width='3' fill='none'/%3E%3C/svg%3E">
<style>{CSS}</style><style>{TICKCSS}{NAVCSS}{DEVCSS}</style></head><body>
{TICKER}
{MENU}
<header><div class="w"><a href="/">← All IPOs</a><h1>{esc(name)} IPO</h1><p class="sub">{esc(intro)}</p><a class="cmpb" href="/compare/?a={s}">⚖️ Compare with another IPO</a></div></header><style>.cmpb{{display:inline-block;margin-top:12px;border:1px solid rgba(217,164,65,.7);color:#f3c56b!important;border-radius:18px;padding:7px 14px;text-decoration:none;font-weight:600;font-size:14px}}.cmpb:hover{{background:rgba(217,164,65,.12)}}</style>
<main class="w"><p class="small">Last updated {esc(upd.replace('T',' ').split('+')[0])} IST · sources: offer documents, exchange data as reported, news.</p>
<div class="card"><table>{trs}</table></div>{extra}
<section id="study"><p class="small">Loading the study…</p></section>{'<section class="card" id="jbox"><h3 style="margin:0 0 8px;font-family:Source Serif 4,Georgia,serif">Never miss a step</h3><p class="small" style="margin:0 0 6px;color:#8a6d2b">🛠️ Payments are being set up. Your first alert and Study Pack are free while we finish.</p><div id="jitems"></div></section>' if kind=="calendar" else ""}<script>window.__IPO={json.dumps(dict(info or {}, name=name, kind=kind))}</script><style>{STUDYCSS}</style><script src="/js/study.js" defer></script>{'<script src="/js/supabase.js"></script><script src="/js/join.js" defer></script>' if kind=="calendar" else ""}
{ana_html(name, kind, s)}
<div class="card"><b>Check allotment</b><p class="small" style="margin:4px 0 0">Use the registrar named in the offer document: <a href="https://ipostatus.kfintech.com/" rel="noopener">KFin Technologies</a> · <a href="https://in.mpms.mufg.com/Initial_Offer/public-issues.html" rel="noopener">MUFG Intime</a> · <a href="https://ipo.bigshareonline.com/IPO_Status.html" rel="noopener">Bigshare</a> · <a href="https://www.bseindia.com/investors/appli_check.aspx" rel="noopener">BSE</a></p></div>
<p class="small">IPO Atlas is an independent information and education site and is not registered with SEBI. Scores and assessments are analysis for information and education, not investment advice. IPO Atlas does not publish grey market premium (GMP) figures. Read the offer document before investing.</p></main>
{STATUS_JS}<footer><div class="w"><b style="color:#fff">IPO Atlas</b> · <a href="/" style="color:#a9cdc1">ipoatlas.in</a> · information and education only</div></footer>{TICKER_JS}</body></html>"""

out = {}
for u in d.get("upcoming", []):
    band, lot, up = u.get("band"), u.get("lot"), u.get("upper")
    rows = [("Status", f'<span class="tag" data-open="{esc(u.get("open"))}" data-close="{esc(u.get("close"))}" data-listing="{esc(u.get("listing"))}">{esc(u.get("status"))}</span>'), ("Sector", esc(u.get("sector"))), ("Business", esc(u.get("ind"))),
            ("Bidding", f"{dm(u.get('open'))} to {dm(u.get('close'))}" if u.get("open") else ""), ("Listing date", dm(u.get("listing"))),
            ("Price band", esc(band)), ("Lot size", f"{lot} shares" if lot else ""),
            ("Minimum retail investment", f"Rs {round(lot*up):,}" if lot and up else ""),
            ("Issue size", f"Rs {u['size']:,} crore" if u.get("size") else ""),
            ("Subscription", f"{u['sub']}x overall" if u.get("sub") is not None else "")]
    intro = f"{u.get('status')}. Bidding {dm(u.get('open'))} to {dm(u.get('close'))}, price band {band}."
    out.update([page(u["name"], "calendar", rows, intro, info={"open": u.get("open"), "close": u.get("close"), "listing": u.get("listing")})])
for p in d.get("pipeline", []):
    rows = [("Stage", f'<span class="tag">{esc(p.get("stage"))}</span>'), ("Date", dm(p.get("date"))), ("Sector", esc(p.get("sector"))),
            ("Proposed size", f"Rs {p['size']:,} crore" if p.get("size") else "Not yet set"),
            ("Fresh issue share", f"{p['fresh_pct']}%" if p.get("fresh_pct") is not None else ""),
            ("Expected", esc(p.get("expected"))), ("Note", esc(p.get("note"))), ("Reported by", esc(p.get("source")))]
    intro = f"{p.get('stage')}{' on ' + dm(p.get('date')) if p.get('date') else ''}. Price band and dates not yet announced."
    out.update([page(p["name"], "pipeline", rows, intro, info={"stage": p.get("stage"), "date": p.get("date"), "expected": p.get("expected")})])
for l in d.get("listed", []):
    if slug(l["name"]) in out:
        continue
    sg = lambda v: f"{'+' if v > 0 else ''}{v}%"
    rows = [("Sector", esc(l.get("sector"))), ("Listed on", dm(l.get("date"))), ("Issue price", f"Rs {l['issue']}"),
            ("Listing-day gain", sg(l["lg"]) if l.get("lg") is not None else ""), ("Latest price", f"Rs {l['cmp']}" if l.get("cmp") else ""),
            ("Return from issue price", sg(l["ret"]) if l.get("ret") is not None else "")]
    _sec = [x["ret"] for x in d.get("listed", []) if x.get("sector") == l.get("sector") and x.get("ret") is not None]
    if len(_sec) >= 3:
        _s = sorted(_sec); _m = (_s[len(_s)//2] if len(_s) % 2 else (_s[len(_s)//2-1] + _s[len(_s)//2]) / 2)
        rows += [("Sector comparison", f"Median return of {len(_sec)} recent {esc(l.get('sector'))} IPOs: {sg(round(_m,1))} · this IPO: {sg(l['ret'])}" + (" (ahead of its sector)" if l['ret'] > _m else " (behind its sector)"))]
    if l["name"] in LM:
        rows += [("Lead managers", esc(", ".join(LM[l["name"]]["lm"])) + ' <a href="/lead-managers/">track record</a>'), ("Registrar", esc(LM[l["name"]]["reg"]) + ' <a href="/registrars/">allotment links</a>')]
    intro = f"Listed {dm(l.get('date'))} at an issue price of Rs {l.get('issue')}; return to date {sg(l['ret']) if l.get('ret') is not None else 'n/a'}."
    out.update([page(l["name"], "listed", rows, intro, info={"date": l.get("date"), "issue": l.get("issue"), "lg": l.get("lg"), "cmp": l.get("cmp"), "ret": l.get("ret")})])

shutil.rmtree("ipo", ignore_errors=True)
for s, h in out.items():
    os.makedirs(f"ipo/{s}", exist_ok=True)
    open(f"ipo/{s}/index.html", "w").write(h)
today = datetime.date.today().isoformat()
urls = [f"{SITE}/"] + [f"{SITE}/ipo/{s}/" for s in sorted(out)]
STATIC = ["subscription/","buyback/","rights-issue/","ncd/","ofs/","calculators/","reports/","reviews/","brokers/","registrars/","lead-managers/","anchor-investors/","podcast/","services/","user-reviews/","compare/","join/","refund/","delivery/","about/","contact/","disclaimer/","privacy/","terms/"]
urls += [f"{SITE}/{u}" for u in STATIC if f"{SITE}/{u}" not in urls]
open("sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + "</urlset>\n")
open("robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
print("pages:", len(out))
