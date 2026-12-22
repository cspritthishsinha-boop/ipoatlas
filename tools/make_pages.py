"""Build one static page per IPO (calendar, pipeline and listed) plus sitemap.xml and robots.txt.
Usage (from the repository root): python3 tools/make_pages.py data.json
Reads only the public (free-tier) data.json. Pages hold basic facts; analysis stays premium."""
import json, re, sys, html, os, shutil, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chrome import MENU, NAVCSS, TICKER, TICKER_JS, CSS as CCSS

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

def page(name, kind, rows, intro, extra=""):
    title = f"{name} IPO: {'listing gain and return' if kind=='listed' else 'dates, price band, lot size, subscription' if kind=='calendar' else 'DRHP status, issue size, expected timing'} | IPO Atlas"
    desc = f"{name} IPO: {intro}"[:158]
    trs = "".join(f"<tr><td>{esc(k)}</td><td>{v}</td></tr>" for k, v in rows if v not in (None, "", "None"))
    s = slug(name)
    return s, f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{SITE}/ipo/{s}/">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230d2b27'/%3E%3Cpath d='M8 22l6-7 4 4 6-9' stroke='%233FA586' stroke-width='3' fill='none'/%3E%3C/svg%3E">
<style>{CSS}</style><style>{TICKCSS}{NAVCSS}</style></head><body>
{TICKER}
{MENU}
<header><div class="w"><a href="/">← All IPOs</a><h1>{esc(name)} IPO</h1><p class="sub">{esc(intro)}</p></div></header>
<main class="w"><p class="small">Last updated {esc(upd.replace('T',' ').split('+')[0])} IST · sources: offer documents, exchange data as reported, news.</p>
<div class="card"><table>{trs}</table></div>{extra}
<div class="lock"><b>Score, price check and listing outlook: free for members</b><br>See this IPO's 9-test score, P/E and P/B against listed peers, listing outlook and analyst consensus with a free IPO Atlas account. <a href="/premium.html">Open the full analysis</a> · <a href="/#pricing">Join free</a></div>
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
    out.update([page(u["name"], "calendar", rows, intro)])
for p in d.get("pipeline", []):
    rows = [("Stage", f'<span class="tag">{esc(p.get("stage"))}</span>'), ("Date", dm(p.get("date"))), ("Sector", esc(p.get("sector"))),
            ("Proposed size", f"Rs {p['size']:,} crore" if p.get("size") else "Not yet set"),
            ("Fresh issue share", f"{p['fresh_pct']}%" if p.get("fresh_pct") is not None else ""),
            ("Expected", esc(p.get("expected"))), ("Note", esc(p.get("note"))), ("Reported by", esc(p.get("source")))]
    intro = f"{p.get('stage')}{' on ' + dm(p.get('date')) if p.get('date') else ''}. Price band and dates not yet announced."
    out.update([page(p["name"], "pipeline", rows, intro)])
for l in d.get("listed", []):
    if slug(l["name"]) in out:
        continue
    sg = lambda v: f"{'+' if v > 0 else ''}{v}%"
    rows = [("Sector", esc(l.get("sector"))), ("Listed on", dm(l.get("date"))), ("Issue price", f"Rs {l['issue']}"),
            ("Listing-day gain", sg(l["lg"]) if l.get("lg") is not None else ""), ("Latest price", f"Rs {l['cmp']}" if l.get("cmp") else ""),
            ("Return from issue price", sg(l["ret"]) if l.get("ret") is not None else "")]
    if l["name"] in LM:
        rows += [("Lead managers", esc(", ".join(LM[l["name"]]["lm"])) + ' <a href="/lead-managers/">track record</a>'), ("Registrar", esc(LM[l["name"]]["reg"]) + ' <a href="/registrars/">allotment links</a>')]
    intro = f"Listed {dm(l.get('date'))} at an issue price of Rs {l.get('issue')}; return to date {sg(l['ret']) if l.get('ret') is not None else 'n/a'}."
    out.update([page(l["name"], "listed", rows, intro)])

shutil.rmtree("ipo", ignore_errors=True)
for s, h in out.items():
    os.makedirs(f"ipo/{s}", exist_ok=True)
    open(f"ipo/{s}/index.html", "w").write(h)
today = datetime.date.today().isoformat()
urls = [f"{SITE}/"] + [f"{SITE}/ipo/{s}/" for s in sorted(out)]
STATIC = ["subscription/","buyback/","rights-issue/","ncd/","ofs/","calculators/","reports/","reviews/","brokers/","registrars/","lead-managers/","anchor-investors/","podcast/","services/","user-reviews/","about/","contact/","disclaimer/","privacy/","terms/"]
urls += [f"{SITE}/{u}" for u in STATIC if f"{SITE}/{u}" not in urls]
open("sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + "</urlset>\n")
open("robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
print("pages:", len(out))
