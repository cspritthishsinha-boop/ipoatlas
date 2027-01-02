"""Build one static page per IPO (calendar, pipeline and listed) plus sitemap.xml and robots.txt.
Usage (from the repository root): python3 tools/make_pages.py data.json
Reads only the public (free-tier) data.json. Pages hold basic facts; analysis stays premium."""
import json, urllib.parse, re, sys, html, os, shutil, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chrome import FOOT, MENU, NAVCSS, TICKER, TICKER_JS, DEVJS, DEVCSS, CSS as CCSS, page as cpage, themed

SITE = "https://ipoatlas.in"
STATUS_JS = r"""<script>(function(){var n=new Date(Date.now()+5.5*3600e3).toISOString(),t=n.slice(0,10),h=+n.slice(11,13),r=/^\d{4}-\d{2}-\d{2}$/;document.querySelectorAll('.tag[data-open]').forEach(function(e){var o=e.dataset.open,c=e.dataset.close,l=e.dataset.listing;if(!r.test(o)||!r.test(c))return;e.textContent=t<o?'Upcoming':(t<c||(t===c&&h<17))?'Open for bidding':(!r.test(l)||t<l)?'Closed, awaiting listing':'Listed'})})();</script>
"""
d = json.load(open(sys.argv[1]))
esc = lambda s: html.escape(str(s if s is not None else ""))
slug = lambda s: re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", str(s).lower().replace("&", " and ")))
upd = d.get("updated_at") or ""
_HOLS = set(json.load(open("holidays.json"))["nse"]) if os.path.exists("holidays.json") else set()
def _ip(v):
    """Issue price without a stray .0 (13.0 -> 13, 12.5 -> 12.5)."""
    return f"{v:g}" if isinstance(v, (int, float)) else str(v)

def is_td(x): return x.weekday() < 5 and x.isoformat() not in _HOLS
def last_close():
    n = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=5, minutes=30); d = n.date()
    if not (is_td(d) and n.hour * 60 + n.minute >= 930):
        d -= datetime.timedelta(days=1)
        while not is_td(d): d -= datetime.timedelta(days=1)
    return d.isoformat()
def px_when(r):
    """'as of 28 Dec close' or 'as of 29 Dec, 3:04 PM IST (intraday)', plus delayed flag, from the row's own cmp_at."""
    a = (r or {}).get("cmp_at")
    if not a: return '<span class="pxw old">price date not confirmed · delayed</span>'
    day = a[:10]; dd = datetime.date.fromisoformat(day)
    t = f"as of {dd.day} {dd:%b}"
    if len(a) > 10:
        hh, mm = int(a[11:13]), a[14:16]; t += f", {(hh + 11) % 12 + 1}:{mm} {'AM' if hh < 12 else 'PM'} IST" + ("" if hh * 60 + int(mm) >= 930 else " (intraday)")
    else: t += " close"
    old = day < last_close()
    return f'<span class="pxw{" old" if old else ""}">{t}{" · delayed" if old else ""}</span>'
def _px(v):
    """A share price with 2 decimals and thousands commas (Rs 1,084.35, Rs 67.00), as on the IPO page tiles."""
    try: return f"{float(v):,.2f}"
    except (TypeError, ValueError): return str(v)
PXCSS = "<style>.pxw{display:block;font:500 12px 'IBM Plex Sans',sans-serif;color:#5E777D}.pxw.old{color:#B8402F}</style>"
def asof_txt():
    try:
        dt = datetime.datetime.fromisoformat(upd); return dt.strftime("%d %b, %I:%M %p").lstrip("0").replace(" 0", " ") + " IST"
    except Exception:
        return esc(upd)
try:
    SYMS = {k: v for k, v in json.load(open("symbols.json")).items() if not k.startswith("_")}
except Exception:
    SYMS = {}
def live_links(name):
    sym = SYMS.get(name)
    if isinstance(sym, dict) and sym.get("bse"):
        code = urllib.parse.quote(str(sym["bse"]))
        return (f' <span class="small">· <a href="https://www.bseindia.com/stock-share-price/x/y/{code}/" target="_blank" rel="noopener nofollow">live price on BSE ↗</a> (BSE {esc(str(sym["bse"]))})</span>')
    if isinstance(sym, dict):
        sym = sym.get("nse")
    if sym:
        return (f' <span class="small">· <a href="https://www.nseindia.com/get-quotes/equity?symbol={urllib.parse.quote(sym)}" target="_blank" rel="noopener nofollow">live price on NSE ↗</a> ({esc(sym)})</span>')
    q = urllib.parse.quote_plus(name + " share price")
    return (f' <span class="small">· live price: <a href="https://www.google.com/search?q={q}" target="_blank" rel="noopener nofollow">check now ↗</a></span>')
try:
    LM = json.load(open("lead-managers.json"))
except Exception:
    LM = {}

try:
    UPDS = sorted(json.load(open("updates.json")).get("items", []), key=lambda x: x.get("time") or "", reverse=True)
except Exception:
    UPDS = []
def fmt_t(t):
    try:
        dt = datetime.datetime.fromisoformat(t); return dt.strftime("%d %b %Y, %I:%M %p").replace(" 0", " ") + " IST"
    except Exception:
        return esc(t)
def upd_li(x, show_name=False):
    _pg = x.get("name") in {r.get("name") for k in ("upcoming", "pipeline", "listed") for r in d.get(k, [])}  # no page once a company leaves the data (L21)
    nm = ((f'<a href="/ipo/{slug(x["name"])}/"><b>{esc(x["name"])}</b></a> · ' if _pg else f'<b>{esc(x["name"])}</b> · ') if show_name and x.get("name") else "")
    srcl = (f'<a href="{esc(x["url"])}" rel="noopener nofollow" target="_blank">{esc(x.get("src") or "source")}</a>' if x.get("url") else esc(x.get("src") or ""))
    return (f'<li style="margin:0 0 10px"><span class="small" style="color:#5b7a72">{fmt_t(x.get("time"))}' + (f' · {esc(x["kind"])}' if x.get("kind") else "") + f'</span><br>{nm}{esc(x.get("text"))}'
            + (f'<br><span class="small">Source: {srcl}</span>' if srcl else "") + "</li>")
# news freshness: the news lists show only the last 7 days, newest first; older items move to "Learnings"
_NOW_IST = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=5, minutes=30)
_CUT = (_NOW_IST - datetime.timedelta(days=7)).strftime("%Y-%m-%d")
def is_fresh(x):
    return (x.get("time") or "")[:10] >= _CUT
def upd_card(name):
    mine = [x for x in UPDS if x.get("name") == name]
    fresh, old = [x for x in mine if is_fresh(x)][:12], [x for x in mine if not is_fresh(x)][:12]
    if not mine: return ""
    h = '<section class="card" id="updates"><h2 style="font-size:21px;margin:0 0 8px">Latest updates</h2>'
    h += ('<ul style="list-style:none;padding:0;margin:0">' + "".join(upd_li(x) for x in fresh) + '</ul>') if fresh else '<p class="small" style="margin:0 0 8px">No new updates in the last 7 days.</p>'
    if old:
        h += ('<details style="margin:6px 0 8px"><summary style="cursor:pointer;font-weight:600">Learnings: earlier updates (' + str(len(old)) + ')</summary>'
              '<p class="small" style="margin:6px 0">Older than a week. Kept for learning how this IPO developed.</p><ul style="list-style:none;padding:0;margin:0">' + "".join(upd_li(x) for x in old) + '</ul></details>')
    return h + '<p class="small" style="margin:4px 0 0">Each update names its source. Intraday prices are indicative and may be delayed. Information only, not investment advice. <a href="/ipo-news/">All IPO updates</a></p></section>'

try:
    FIN = json.load(open("financials.json"))
except Exception:
    FIN = {}
try:
    ABOUT = {k: v for k, v in json.load(open("about.json")).items() if not k.startswith("_")}
except Exception:
    ABOUT = {}
OGITEMS = []
def about_card(name):
    a = ABOUT.get(name)
    if not a: return ""
    pts = "".join(f'<div class="abp"><b>{esc(k)}</b><span>{esc(v)}</span></div>' for k, v in a.get("points", []))
    return (f'<section class="card about"><div class="abt">About the company</div><p class="abg">{esc(a.get("gist", ""))}</p>{pts}'
            + (f'<p class="small abs">Source: {esc(a["src"])}</p>' if a.get("src") else "") + "</section>")
def share_bar(name, s):
    url = f"{SITE}/ipo/{s}/"
    msg = urllib.parse.quote(f"{name} IPO: dates, price band, lot size, financials and allotment status on IPO Atlas {url}")
    return (f'<div class="shr"><a class="shb wa" href="https://wa.me/?text={msg}" target="_blank" rel="noopener">WhatsApp</a>'
            f'<a class="shb tg" href="https://t.me/share/url?url={urllib.parse.quote(url)}&text={urllib.parse.quote(name + " IPO on IPO Atlas")}" target="_blank" rel="noopener">Telegram</a>'
            f'<button class="shb cp" type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(\'{url}\');this.textContent=\'Link copied ✓\'">Copy link</button></div>')
REGURL = {"kfin": "https://ipostatus.kfintech.com/", "mufg": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
          "link intime": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html", "bigshare": "https://ipo.bigshareonline.com/ipo_status.html",
          "skyline": "https://www.skylinerta.com/ipo.php", "cameo": "https://ipostatus1.cameoindia.com/", "purva": "https://www.purvashare.com/investor-service/ipo-query",
          "maashitla": "https://maashitla.com/allotment-status/public-issues"}
def reg_link(name):
    r = (LM.get(name, {}).get("reg") or "")
    k = next((k for k in REGURL if k in r.lower()), None)
    return (r, REGURL[k]) if k else (r, None)
def allot_card(name):
    """Only this IPO's own registrar (from lead-managers.json, per the RHP); the full list only when it isn't known yet."""
    regn, regu = reg_link(name)
    ex = ' · or check on <a href="https://www.bseindia.com/investors/appli_check.aspx" rel="noopener">BSE</a> or <a href="https://www.nseindia.com/products/dynaContent/equities/ipos/ipo_login.jsp" rel="noopener">NSE</a>'
    if regn and regu:
        return (f'<div class="card"><b>Check allotment</b><p class="small" style="margin:4px 0 8px">The registrar for this IPO is <b>{esc(regn)}</b>, as named in the offer document.</p>'
                f'<p style="margin:0"><a class="stk-btn" href="{regu}" rel="noopener">Check on {esc(regn)}</a><span class="small">{ex}</span></p></div>')
    return ('<div class="card"><b>Check allotment</b><p class="small" style="margin:4px 0 0">Use the registrar named in the offer document: <a href="https://ipostatus.kfintech.com/" rel="noopener">KFin Technologies</a> · <a href="https://in.mpms.mufg.com/Initial_Offer/public-issues.html" rel="noopener">MUFG Intime</a> · <a href="https://ipo.bigshareonline.com/IPO_Status.html" rel="noopener">Bigshare</a>' + ex + '</p></div>')
def iso(s):
    try:
        return datetime.date.fromisoformat(str(s)[:10])
    except Exception:
        m = re.match(r"([A-Z][a-z]{2}) (\d{1,2}),? (\d{4})", str(s or ""))
        return datetime.datetime.strptime(f"{m.group(1)} {m.group(2)} {m.group(3)}", "%b %d %Y").date() if m else None
def nextwd(dt, n=1):
    while n > 0:
        dt += datetime.timedelta(days=1)
        if is_td(dt): n -= 1
    return dt
def allot_date(name, close):
    a = iso((FIN.get(name, {}).get("t") or {}).get("A"))
    c = iso(close)
    return a or (nextwd(c) if c else None)
fd = lambda x: x.strftime("%d %b %Y") if x else ""
LD = lambda o: '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False).replace("</", "<\\/") + "</script>"
def og(title, desc, url, img=None):
    img = img or f"{SITE}/og.png"
    return (f'<meta property="og:type" content="website"><meta property="og:site_name" content="IPO Atlas"><meta property="og:title" content="{esc(title)}">'
            f'<meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{img}">'
            f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="en_IN">'
            f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{img}">')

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
TICKCSS = "".join(l+"\n" for l in CCSS.splitlines() if l.startswith((".tick",".tlab",".tvp",".ttrack","@keyframes tscroll",".ti",".ti ","@media (prefers-reduced","@media (hover")))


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
    groups = [("Business strength", 4), ("Safety", 3), ("Price", 3), ("Demand and backing", 4)]
    gq = "".join(f'<div class="gq"><div class="small">{g}</div><div class="v teaser">••<span class="small"> / 25</span></div><div class="small">{n} power points</div></div>' for g, n in groups)
    return f"""<section id="ana" data-name="{esc(name)}"><div class="kick">Price check and scorecard · members</div><h2 style="font-size:clamp(23px,3.4vw,31px);margin:4px 0 6px">See how {esc(name)} scores</h2>
<p class="lead">The Atlas score out of 100 from 14 power points in 4 groups, the price against listed peers, the listing outlook and what each brokerage note says. Every point opens with its own working. Free with an IPO Atlas account.</p>
<div class="gp">{gq}</div>
<p style="margin:14px 0 0"><a class="abtn" href="/?signin=1&amp;next=/ipo/{s}/%23anaw">Join free to see the score</a> <span class="small">&nbsp;No card, no password. Already a member? <a href="/?signin=1&amp;next=/ipo/{s}/%23anaw">Sign in</a></span></p></section>
<style>.v2 .abtn{{display:inline-block;background:#0E7C86;color:#fff!important;border-radius:22px;padding:10px 18px;font-weight:600;text-decoration:none}}</style><script src="/js/supabase.js"></script><script src="/js/score2.js?v=1231f" defer></script><script src="/js/analysis.js?v=1231h" defer></script>"""

FTBLOCK = '<style id="ftcss">footer.ft{background:#0d2b27;color:#a9cdc1;font-size:13px;margin-top:40px}footer.ft .w{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px;padding:28px 20px;max-width:1180px;margin:0 auto}footer.ft a{color:#d8ebe4;text-decoration:none;display:block;margin:4px 0;font-size:13px}footer.ft a:hover{color:#f3c56b;text-decoration:underline}footer.ft b{color:#fff;display:block;margin-bottom:4px}footer.ft p{margin:0 0 8px;line-height:1.55}footer.ft p a{display:inline}</style>' + FOOT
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


try:
    ISS = {k: v for k, v in json.load(open("issues.json")).items() if not k.startswith("_")}
except Exception:
    ISS = {}
def _row(name, kind):
    for key in (("upcoming",) if kind == "calendar" else ("pipeline",) if kind == "pipeline" else ("listed",)):
        for r in d.get(key, []):
            if r.get("name") == name: return r
    return {}
def v2_status(name, kind):
    r = _row(name, kind)
    return "Listed" if kind == "listed" else (r.get("stage") or "In the pipeline") if kind == "pipeline" else (r.get("status") or "Upcoming").replace(", awaiting listing", "")
def v2_tag(name, kind):
    r = _row(name, kind); a = ABOUT.get(name, {})
    bits = [r.get("ind") or "", "Other sectors" if r.get("sector") == "Other" else r.get("sector") or ""]
    return " · ".join(b for b in bits if b) or (a.get("gist", "")[:90])
def v2_data(name, kind, info):
    r = _row(name, kind); F = FIN.get(name, {})
    sec = r.get("sector")
    today = datetime.date.today()
    rec = []
    for x in d.get("listed", []):
        try:
            if sec != "Other" and x.get("sector") == sec and x.get("name") != name and (today - datetime.date.fromisoformat(x["date"])).days <= 365:
                rec.append({"lg": x.get("lg"), "ret": x.get("ret")})
        except Exception:
            pass
    pub = {k: r.get(k) for k in ("sector", "ind", "status", "open", "close", "listing", "band", "upper", "lot", "size", "sub", "fresh_pct", "stage", "date", "expected") if r.get(k) is not None}
    lm = LM.get(name, {})
    out = {"name": name, "kind": kind, "info": info or {}, "u": pub, "fin": F, "iss": ISS.get(name), "about": ABOUT.get(name, {}),
           "note": (r.get("note") or "") if kind == "pipeline" else "", "nsrc": (r.get("source") or "") if kind == "pipeline" else "",
           "rec": rec if sec else [], "ups": [x for x in UPDS if x.get("name") == name][:30], "lm": lm.get("lm") or [], "reg": lm.get("reg")}
    if kind == "listed":
        try: out["pxwhen"] = re.sub(r"<[^>]+>", "", px_when(r))
        except Exception: pass
    return out
def page(name, kind, rows, intro, extra="", info=None, faq=None, desc=None, card=None):
    title = f"{name} IPO: {'listing gain, share price and return' if kind=='listed' else 'date, price band, lot size, allotment status' if kind=='calendar' else 'DRHP, issue size, financials and date'} | IPO Atlas"
    desc = (desc or f"{name} IPO: {intro}")[:158]
    faq = faq or []
    faqhtml = ('<section class="card" id="faq"><h2 style="font-family:Source Serif 4,Georgia,serif;font-size:21px;margin:0 0 6px">' + esc(name) + ' IPO: quick answers</h2>' +
               "".join(f'<details{" open" if i < 2 else ""}><summary style="font-weight:600;cursor:pointer;padding:8px 0">{esc(q)}</summary><p style="margin:0 0 10px;color:#3d5a53">{a}</p></details>' for i, (q, a) in enumerate(faq)) + "</section>") if faq else ""
    _url = f"{SITE}/ipo/{slug(name)}/"
    ld = LD({"@context": "https://schema.org", "@graph": [
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "IPO Atlas", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Upcoming IPOs" if kind == "calendar" else "IPO pipeline" if kind == "pipeline" else "Listed IPOs", "item": SITE + ("/upcoming-ipo/" if kind != "listed" else "/ipo-listing-performance/")},
            {"@type": "ListItem", "position": 3, "name": f"{name} IPO", "item": _url}]},
        {"@type": "WebPage", "@id": _url, "url": _url, "name": title, "description": desc, "inLanguage": "en-IN", "dateModified": (upd or "")[:19] or None,
         "isPartOf": {"@type": "WebSite", "name": "IPO Atlas", "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": "IPO Atlas", "url": SITE + "/", "sameAs": ["https://t.me/ipoatlasin"]}}]
        + ([{"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}} for q, a in faq]}] if faq else [])})
    trs = "".join(f"<tr><td>{esc(k)}</td><td>{v}</td></tr>" for k, v in rows if v not in (None, "", "None"))
    s = slug(name)
    img = None
    if card:
        OGITEMS.append((s, name, card[0], card[1], card[2])); img = f"{SITE}/og/ipo/{s}.png"
    return s, f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{DEVJS}
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{SITE}/ipo/{s}/">{og(title, desc, SITE + "/ipo/" + s + "/", img)}{ld}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0E7C86">
<style>{CSS}</style><style>{TICKCSS}{NAVCSS}{DEVCSS}</style></head><body>
{TICKER}
{MENU}
<div class="v2">
<section class="hero"><div class="w"><div class="crumb"><a href="/">All IPOs</a><span class="chip"><i></i><b id="v2st">{esc(v2_status(name, kind))}</b></span></div>
<h1>{esc(name)} IPO</h1><p class="tag">{esc(v2_tag(name, kind))}</p>
<div class="tiles" id="v2tiles"></div>
<p class="upd">Last updated {asof_txt()} · from offer documents and exchange data · tap any box to learn what it means{(" · " + PXCSS + live_links(name)) if kind == "listed" else ""}</p>
<a class="cmpb" href="/compare/?a={s}">Compare with another IPO</a>{share_bar(name, s)}</div></section>
<section class="story" id="v2story"></section>
<nav class="jump" aria-label="Sections of this page"><div class="w" id="v2jump"></div></nav>
<div id="v2main"></div>
{('<section id="anaw"><div class="w">' + ana_html(name, kind, s) + '</div></section>') if kind == "calendar" else ""}
<section class="ch" id="faqw"><div class="w">{faqhtml}{'<section class="card" id="jbox"><h3 style="margin:0 0 8px">Never miss a step</h3><div id="jitems"></div></section>' if kind=="calendar" else ""}{allot_card(name) if kind != "pipeline" else ""}
<p class="small" style="margin-top:14px">IPO Atlas is an independent information and education site and is not registered with SEBI. Scores and assessments are analysis for information and education, not investment advice. IPO Atlas does not publish grey market premium (GMP) figures. Read the offer document before investing.</p></div></section>
<div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="shT"><div class="bg" data-close></div><div class="pan"><button class="x" data-close aria-label="Close">×</button><div class="kick" id="shK"></div><h2 id="shT"></h2><div id="shB"></div></div></div>
</div>
<script>window.__IPO={json.dumps(dict(info or {}, name=name, kind=kind))};window.__IPO2={json.dumps(v2_data(name, kind, info), ensure_ascii=False).replace("</", "<\\/")}</script>
<style>{STUDYCSS}</style><link rel="stylesheet" href="/css/ipo2.css?v=1231d"><script src="/js/ipo2.js?v=0102f" defer></script>{'<script src="/js/supabase.js"></script><script src="/js/join.js?v=1229y" defer></script>' if kind=="calendar" else ""}
{STATUS_JS}{FTBLOCK}{TICKER_JS}</body></html>"""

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
    n = u["name"]; ad = allot_date(n, u.get("close")); regn, regu = reg_link(n)
    faq = []
    _td = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)).date(); _cl = iso(u.get("close")); _ls = iso(u.get("listing"))
    if u.get("open"): faq.append((f"When does the {n} IPO open and close?", (f"Bidding ran from {dm(u.get('open'))} to {dm(u.get('close'))} and has closed." if _cl and _cl < _td else f"The bidding window is {dm(u.get('open'))} to {dm(u.get('close'))}, closing at 5 pm IST on the last day.")))
    if band: faq.append((f"What is the {n} IPO price band?", f"The price band is {esc(band)} per share." + (f" The issue size is Rs {u['size']:,} crore." if u.get("size") else "")))
    if lot: faq.append((f"What is the {n} IPO lot size?", f"One lot is {lot} shares" + (f", so the minimum retail application at the upper price is Rs {round(lot*up):,}." if up else ".")))
    if ad: faq.append((f"What is the {n} IPO allotment date?", (f"The basis of allotment was due on {fd(ad)}, one working day after bidding closed. Check your status on the registrar's page below." if ad < _td else f"The basis of allotment is expected on {fd(ad)}, one working day after bidding closes.")))
    if u.get("listing"): faq.append((f"When will {n} shares list?", (f"The shares listed on BSE and NSE on {dm(u.get('listing'))}." if _ls and _ls < _td else f"Listing on BSE and NSE is expected on {dm(u.get('listing'))}.")))
    faq.append((f"How do I check {n} IPO allotment status?", (f"On the <a href='{regu}' rel='noopener'>allotment page</a> of the registrar, {esc(regn)}, or on BSE and NSE. " if regu else "") + "Search the registrar’s allotment page with your PAN or application number, or use the BSE and NSE status pages. All links are on our <a href='/ipo-allotment-status/'>IPO allotment status</a> page."))
    if u.get("sub") is not None: faq.append((f"How many times was the {n} IPO subscribed?", f"It was subscribed {u['sub']} times overall, as reported by the exchanges."))
    desc = f"{n} IPO: {u.get('status')}. Dates {dm(u.get('open'))} to {dm(u.get('close'))}, price band {band}" + (f", lot {lot} shares" if lot else "") + (f", allotment {fd(ad)}" if ad else "") + ". Financials, study and allotment status."
    _f = [("Price band", (band or "TBA").replace("Rs ", "₹").replace("–", "-")), ("Lot", f"{lot} shares" if lot else "TBA"), ("Bidding", (lambda a, b: (f"{a.day}-{b.day} {b:%b}" if a.month == b.month else f"{a.day} {a:%b}-{b.day} {b:%b}"))(datetime.date.fromisoformat(u["open"]), datetime.date.fromisoformat(u["close"])) if re.match(r"\d{4}-\d\d-\d\d$", str(u.get("open") or "")) and re.match(r"\d{4}-\d\d-\d\d$", str(u.get("close") or "")) else "TBA")]
    _c = (str(u.get("status") or "IPO").replace(", awaiting listing", ""), _f, (f"Issue size ₹{u['size']:,} crore" if u.get("size") else "") + (f"  ·  listing {dm(u.get('listing'))}" if u.get("listing") else "") + (f"  ·  subscribed {u['sub']}x" if u.get("sub") is not None else ""))
    out.update([page(n, "calendar", rows, intro, info={"open": u.get("open"), "close": u.get("close"), "listing": u.get("listing")}, faq=faq, desc=desc, card=_c)])
for p in d.get("pipeline", []):
    rows = [("Stage", f'<span class="tag">{esc(p.get("stage"))}</span>'), ("Date", dm(p.get("date"))), ("Sector", esc(p.get("sector"))),
            ("Proposed size", f"Rs {p['size']:,} crore" if p.get("size") else "Not yet set"),
            ("Fresh issue share", f"{p['fresh_pct']}%" if p.get("fresh_pct") is not None else ""),
            ("Expected", esc(p.get("expected"))), ("Note", esc(p.get("note"))), ("Reported by", esc(p.get("source")))]
    intro = f"{p.get('stage')}{' on ' + dm(p.get('date')) if p.get('date') else ''}. Price band and dates not yet announced."
    n = p["name"]; F = FIN.get(n, {})
    faq = [(f"When will the {n} IPO open?", f"The dates are not announced yet. Current stage: {esc(p.get('stage'))}" + (f" ({dm(p.get('date'))})" if p.get("date") else "") + (f". Expected timing: {esc(p.get('expected'))}." if p.get("expected") else ". We update this page the day dates are announced."))]
    if p.get("size"): faq.append((f"What is the {n} IPO size?", f"The proposed issue is about Rs {p['size']:,} crore" + (f", with {p['fresh_pct']}% as fresh issue." if p.get("fresh_pct") is not None else ".")))
    if F.get("R") and F.get("p"):
        per = F["p"].split(",")[0]; p0 = (F.get("P") or [None])[0]
        # LESSONS L33: R is total income; call a figure sales only when it is revenue from operations (O)
        o0 = (F.get("O") or [None])[0]; r0 = o0 if o0 is not None else F["R"][0]; rw = "sales were" if o0 is not None else "total income was"
        ps = F["p"].split(","); part = len(ps) > 1 and ps[0].split("-")[1] != ps[1].split("-")[1]
        faq.append((f"What are {n}’s latest financials?", f"For the {'part year' if part else 'year' if '-Mar-' in per else 'period'} ended {per}, {rw} Rs {r0:,} crore" + (f" and profit after tax was Rs {p0:,} crore." if p0 is not None and p0 >= 0 else f" with a loss of Rs {abs(p0):,} crore." if p0 is not None else ".") + " The charts and the full multi-year table are in the Financials section of this page."))
    faq.append((f"Does IPO Atlas show the {n} IPO GMP?", "No. SEBI has cautioned that grey market premium figures are unofficial and unregulated, so IPO Atlas uses only offer documents and exchange data."))
    desc = f"{n} IPO: {p.get('stage')}" + (f" on {dm(p.get('date'))}" if p.get("date") else "") + (f", issue size about Rs {p['size']:,} crore" if p.get("size") else "") + ". DRHP financials, timeline and expected date."
    _o0 = (F.get("O") or [None])[0]; _r0 = _o0 if _o0 is not None else (F.get("R") or [None])[0]
    _f = [("Stage", str(p.get("stage") or "Pipeline")), ("Issue size", f"₹{p['size']:,} cr" if p.get("size") else "Not set"), ("Latest total income" if _o0 is None and _r0 is not None else "Latest sales", f"₹{round(_r0):,} cr" if _r0 is not None else "–")]
    _c = ("In the pipeline", _f, str(p.get("sector") or "") + ("  ·  " + dm(p.get("date")) if p.get("date") else ""))
    out.update([page(n, "pipeline", rows, intro, info={"stage": p.get("stage"), "date": p.get("date"), "expected": p.get("expected")}, faq=faq, desc=desc, card=_c)])
for l in d.get("listed", []):
    if slug(l["name"]) in out:
        continue
    sg = lambda v: f"{'+' if v > 0 else ''}{v}%"
    rows = [("Sector", esc(l.get("sector"))), ("Listed on", dm(l.get("date"))), ("Issue price", f"Rs {_ip(l['issue'])}"),
            ("Listing-day gain", sg(l["lg"]) if l.get("lg") is not None else ""), ("Latest price", (f"Rs {_px(l['cmp'])} " + px_when(l) + PXCSS + "<span class=\"small\">Not live.</span>" + live_links(l["name"])) if l.get("cmp") else ""),
            ("Return from issue price", sg(l["ret"]) if l.get("ret") is not None else "")]
    _sec = [x["ret"] for x in d.get("listed", []) if x.get("sector") == l.get("sector") and x.get("ret") is not None]
    if len(_sec) >= 3 and l.get("ret") is not None:
        _s = sorted(_sec); _m = (_s[len(_s)//2] if len(_s) % 2 else (_s[len(_s)//2-1] + _s[len(_s)//2]) / 2)
        rows += [("Sector comparison", f"Median return of {len(_sec)} recent {esc(l.get('sector'))} IPOs: {sg(round(_m,1))} · this IPO: {sg(l['ret'])}" + (" (ahead of its sector)" if l['ret'] > _m else " (behind its sector)"))]
    if l["name"] in LM:
        rows += [("Lead managers", esc(", ".join(LM[l["name"]]["lm"])) + ' <a href="/lead-managers/">track record</a>'), ("Registrar", esc(LM[l["name"]]["reg"]) + ' <a href="/registrars/">allotment links</a>')]
    intro = f"Listed {dm(l.get('date'))} at an issue price of Rs {_ip(l.get('issue'))}; return to date {sg(l['ret']) if l.get('ret') is not None else 'n/a'}{(', ' + l['adj_note']) if l.get('adj_note') else ''}."
    n = l["name"]; regn, regu = reg_link(n)
    faq = [(f"When did {n} list?", f"{n} listed on {dm(l.get('date'))} at an issue price of Rs {_ip(l.get('issue'))}."),
           (f"What was the {n} IPO listing gain?", (f"The listing-day gain was {sg(l['lg'])} over the issue price." if l.get("lg") is not None else "Not available.")),
           (f"How has {n} performed since listing?", ((f"At Rs {l['cmp']:,.2f}, {re.sub(r'<[^>]+>', '', px_when(l)).replace(' · delayed', '')} (our latest stored price, not live), the return from the issue price is {sg(l['ret'])}{(', ' + l['adj_note']) if l.get('adj_note') else ''}." if isinstance(l.get("cmp"), (int, float)) else f"The return from the issue price is {sg(l['ret'])}.") if l.get("ret") is not None else "Not available."))]
    if regn: faq.append((f"Who is the {n} IPO registrar?", f"{esc(regn)}" + (f". Check allotment on its <a href='{regu}' rel='noopener'>allotment page</a>." if regu else ".")))
    desc = f"{n} IPO listed {dm(l.get('date'))} at Rs {_ip(l.get('issue'))}" + (f", listing gain {sg(l['lg'])}" if l.get("lg") is not None else "") + (f", return {sg(l['ret'])} since issue" if l.get("ret") is not None else "") + ". Financials, registrar and full study."
    _f = [("Issue price", f"₹{l.get('issue'):g}" if isinstance(l.get("issue"), (int, float)) else f"₹{l.get('issue')}"), ("Listing-day gain", sg(l["lg"]) if l.get("lg") is not None else "–"), ("Sector", str(l.get("sector") or "–"))]
    _c = ("Listed " + dm(l.get("date")), _f, "Latest price, return since issue and lock-in dates on the page")
    out.update([page(n, "listed", rows, intro, info={"date": l.get("date"), "issue": l.get("issue"), "lg": l.get("lg"), "cmp": l.get("cmp"), "ret": l.get("ret"), **({"adj": l["adj"], "adj_note": l.get("adj_note")} if l.get("adj") else {})}, faq=faq, desc=desc, card=_c)])

try:
    from og_images import build as _ogb
    print("share images updated:", _ogb(OGITEMS))
except Exception as _e:
    print("share images skipped:", _e)
shutil.rmtree("ipo", ignore_errors=True)
for s, h in out.items():
    os.makedirs(f"ipo/{s}", exist_ok=True)
    open(f"ipo/{s}/index.html", "w").write(themed(re.sub(r"(?<![A-Za-z])Rs\.? ?(?=\d)", "₹", h)))

# ---------------- hub pages (refreshed with every data update) ----------------
HUBCSS = """<style>.hub{overflow-x:auto}.hub table{min-width:640px}.hub th{background:#0f5c4e;color:#fff;text-align:left;padding:9px 10px;font-weight:600;white-space:nowrap}.hub td{padding:9px 10px;border-bottom:1px solid #eef1f0;white-space:nowrap}.hub td:first-child{white-space:normal;font-weight:600}.hub .pos{color:#1f9d6b}.hub .neg{color:#d4553f}.hint{color:#5b6f69;font-size:13.5px}.kpis3{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:10px 0 16px}.kpis3 div{background:#fff;border:1px solid #d9e4e0;border-radius:12px;padding:10px 14px}.kpis3 b{display:block;font:700 24px "Source Serif 4",Georgia,serif;color:#0d2b27}</style>"""
def itemlist(items):
    return LD({"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": f"{n} IPO", "url": f"{SITE}/ipo/{slug(n)}/"} for i, n in enumerate(items[:50])]})
lnk = lambda n: f'<a href="/ipo/{slug(n)}/">{esc(n)}</a>'
sgn = lambda v: "–" if v is None else f'<span class="{"pos" if v >= 0 else "neg"}">{"+" if v > 0 else ""}{v}%</span>'
up_rows = "".join(f"<tr><td>{lnk(u['name'])}</td><td>{esc(u.get('status'))}</td><td>{dm(u.get('open'))} – {dm(u.get('close'))}</td><td>{esc(u.get('band'))}</td><td>{u.get('lot') or '–'}</td><td>{('Rs ' + format(round(u['lot']*u['upper']), ',')) if u.get('lot') and u.get('upper') else '–'}</td><td>{('Rs ' + format(u['size'], ',') + ' cr') if u.get('size') else '–'}</td><td>{dm(u.get('listing')) or '–'}</td></tr>" for u in d.get("upcoming", []))
_STG = {"SEBI approved": 0, "DRHP filed": 1, "Pre-filing": 2}  # nearest to an IPO first, newest date first within a stage
_pipe = sorted(d.get("pipeline", []), key=lambda p: (_STG.get(p.get("stage"), 3), -int(str(p.get("date") or "0000-00-00")[:10].replace("-", "") or 0)))
pipe_rows = "".join(f"<tr><td>{lnk(p['name'])}</td><td>{esc(p.get('stage'))}</td><td>{dm(p.get('date')) or '–'}</td><td>{esc(p.get('sector'))}</td><td>{('Rs ' + format(p['size'], ',') + ' cr') if p.get('size') else '–'}</td></tr>" for p in _pipe)
def ut(u):
    """'2026-12-31T14:15+05:30' -> '31 Dec 2026, 2:15 PM'"""
    try:
        x = datetime.datetime.fromisoformat(str(u)[:16]); return f"{x.day} {x:%b %Y}, {(x.hour + 11) % 12 + 1}:{x:%M} {'AM' if x.hour < 12 else 'PM'}"
    except Exception: return esc(str(u).replace("T", " ").split("+")[0])
hubs = {}
hubs["upcoming-ipo/"] = cpage("upcoming-ipo/", "Upcoming IPOs in India: this week, next week and the pipeline | IPO Atlas",
    f"Every upcoming mainboard IPO in India: open and close dates, price band, lot size, minimum investment, issue size and listing date, plus companies that have filed with SEBI. Updated {dm(upd[:10])}.",
    "Upcoming IPOs in India", f"Mainboard IPOs opening this week and next, every IPO SEBI has cleared since 3 Nov 2026, and notable draft filings. Updated {ut(upd)} IST.",
    HUBCSS + '<div class="card hub"><h2 style="margin-top:0">IPO calendar: open, upcoming and closed</h2><table><tr><th>Company</th><th>Status</th><th>Bidding</th><th>Price band</th><th>Lot</th><th>Min. investment</th><th>Issue size</th><th>Listing</th></tr>' + up_rows + '</table></div>'
    + '<div class="card hub"><h2 style="margin-top:0">IPO pipeline: filed with SEBI</h2><table><tr><th>Company</th><th>Stage</th><th>Date</th><th>Sector</th><th>Proposed size</th></tr>' + pipe_rows + '</table></div>'
    + '<p class="hint">Tap any company for its dates, financials, timeline and allotment link. Check results after bidding on our <a href="/ipo-allotment-status/">IPO allotment status</a> page. IPO Atlas uses offer documents and exchange filings, names every news source and does not publish GMP. Information and education, not investment advice.</p>',
    "Upcoming IPOs", itemlist([u["name"] for u in d.get("upcoming", [])] + [p["name"] for p in d.get("pipeline", [])]))
recent = [u for u in d.get("upcoming", []) if u.get("close")] + [dict(name=l["name"], close=None, listing=l.get("date")) for l in sorted(d.get("listed", []), key=lambda x: x.get("date") or "", reverse=True)[:20]]
STKCSS = ("<style>.stk-btn{display:inline-block;background:#0E7C86;color:#fff!important;padding:6px 12px;border-radius:8px;font-weight:600;text-decoration:none;white-space:nowrap}"
  "@media(max-width:700px){table.stk{min-width:0!important;width:100%!important}table.stk,table.stk tbody,table.stk tr,table.stk td{display:block;box-sizing:border-box;max-width:100%}table.stk tr:first-child{display:none}"
  "table.stk tr{border:1px solid #DDEDEF;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#fff}table.stk td{border:0!important;padding:3px 0!important;text-align:left!important}"
  "table.stk td[data-l]:before{content:attr(data-l)': ';color:#5E777D;font-size:13px}table.stk td[data-l=Company]:before{content:none}table.stk td[data-l=Company]{font-size:16px}table.stk td.stk-cta{padding-top:8px!important}}</style>")
al_rows = ""
for r in recent:
    n = r["name"]; ad = allot_date(n, r.get("close")) if r.get("close") else iso((FIN.get(n, {}).get("t") or {}).get("A"))
    regn, regu = reg_link(n)
    al_rows += f"<tr><td data-l=\"Company\">{lnk(n)}</td><td data-l=\"Allotment\">{fd(ad) or '–'}</td><td data-l=\"Listing\">{dm(r.get('listing')) or '–'}</td><td data-l=\"Registrar\">{esc(regn) or 'See offer document'}</td><td class=\"stk-cta\">" + (f'<a class="stk-btn" href="{regu}" rel="noopener">Check status</a>' if regu else '<a class="stk-btn" href="#how">How to check</a>') + "</td></tr>"
hubs["ipo-allotment-status/"] = cpage("ipo-allotment-status/", "IPO allotment status: check online with PAN (KFin, MUFG, Bigshare, BSE, NSE) | IPO Atlas",
    "Check IPO allotment status online for every recent mainboard IPO: allotment date, registrar and direct links to KFin Technologies, MUFG Intime, Bigshare, BSE and NSE status pages.",
    "IPO allotment status", "Allotment dates and direct registrar links for every recent IPO, with a step-by-step guide.",
    HUBCSS + STKCSS + '<div class="card hub"><h2 style="margin-top:0">Recent IPOs: allotment dates and registrar links</h2><table class="stk"><tr><th>Company</th><th>Allotment date</th><th>Listing</th><th>Registrar</th><th>Check status</th></tr>' + al_rows + '</table></div>'
    + '<div class="card" id="how"><h2 style="margin-top:0">How to check IPO allotment status</h2><ol style="line-height:1.9"><li>Wait until the evening of the allotment date (usually one working day after bidding closes).</li><li>Open the registrar named in the offer document: <a href="https://ipostatus.kfintech.com/" rel="noopener">KFin Technologies</a>, <a href="https://in.mpms.mufg.com/Initial_Offer/public-issues.html" rel="noopener">MUFG Intime (Link Intime)</a>, <a href="https://ipo.bigshareonline.com/ipo_status.html" rel="noopener">Bigshare</a>, <a href="https://www.skylinerta.com/ipo.php" rel="noopener">Skyline</a> or <a href="https://ipostatus1.cameoindia.com/" rel="noopener">Cameo</a>. You can also use the <a href="https://www.bseindia.com/investors/appli_check.aspx" rel="noopener">BSE</a> or <a href="https://www.nseindia.com/products/dynaContent/equities/ipos/ipo_login.jsp" rel="noopener">NSE</a> status pages.</li><li>Pick the company, enter your PAN, application number or demat account, and submit.</li><li>If shares are allotted, they reach your demat account a day before listing; otherwise the blocked amount is released.</li></ol><p class="hint">Want an email the moment allotment is out? Tap Allotment alert on any open IPO page.</p></div>',
    "IPO allotment status", itemlist([r["name"] for r in recent]))
L = sorted(d.get("listed", []), key=lambda x: x.get("date") or "", reverse=True)
lgs = [x["lg"] for x in L if x.get("lg") is not None]; rets = [x["ret"] for x in L if x.get("ret") is not None]
avg = lambda a: round(sum(a) / len(a), 1) if a else 0
li_rows = "".join(f"<tr><td>{lnk(x['name'])}</td><td>{dm(x.get('date'))}</td><td>Rs {_ip(x.get('issue'))}</td><td>{sgn(x.get('lg'))}</td><td>{('Rs ' + _px(x['cmp']) + px_when(x)) if x.get('cmp') else '–'}</td><td>{sgn(x.get('ret'))}{('<span class="pxw">' + esc(x['adj_note']) + '</span>') if x.get('adj_note') else ''}</td><td>{esc(x.get('sector'))}</td></tr>" for x in L)
hubs["ipo-listing-performance/"] = cpage("ipo-listing-performance/", "IPO listing gains and returns: every recent Indian mainboard IPO | IPO Atlas",
    f"Listing-day gain and return since issue for {len(L)} recent mainboard IPOs in India. Average listing gain {avg(lgs)}%, {sum(1 for v in rets if v > 0)} of {len(rets)} trading above issue price.",
    "IPO listing performance", f"Listing-day gain and return since issue for {len(L)} recent mainboard IPOs. Each price shows its own date; anything older than the last market close is marked delayed. Not live.",
    HUBCSS + PXCSS + f'<div class="kpis3"><div><span class="hint">IPOs tracked</span><b>{len(L)}</b></div><div><span class="hint">Average listing gain</span><b>{avg(lgs)}%</b></div><div><span class="hint">Average return since issue</span><b>{avg(rets)}%</b></div><div><span class="hint">Above issue price</span><b>{sum(1 for v in rets if v > 0)} of {len(rets)}</b></div></div>'
    + '<div class="card hub"><table><tr><th>Company</th><th>Listed</th><th>Issue price</th><th>Listing gain</th><th>Latest price</th><th>Return</th><th>Sector</th></tr>' + li_rows + '</table></div><p class="hint">Prices as reported, may be delayed. Past listing performance does not indicate future returns. Information and education, not investment advice.</p>',
    "IPO listing performance", itemlist([x["name"] for x in L]))

# ---------------- IPOs this week (auto-written every run) ----------------
_now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=5, minutes=30)
_today = _now.date(); _mon = _today - datetime.timedelta(days=_today.weekday()); _sun = _mon + datetime.timedelta(days=6)
inwk = lambda x: x is not None and _mon <= x <= _sun
ev = {"opens": [], "closes": [], "allots": [], "lists": []}
for u in d.get("upcoming", []):
    n = u["name"]; o, c, l = iso(u.get("open")), iso(u.get("close")), iso(u.get("listing")); a = allot_date(n, u.get("close"))
    if inwk(o): ev["opens"].append((o, u))
    if inwk(c): ev["closes"].append((c, u))
    if inwk(a): ev["allots"].append((a, u))
    if inwk(l): ev["lists"].append((l, u))
for l in d.get("listed", []):
    x = iso(l.get("date"))
    if inwk(x) and not any(v["name"] == l["name"] for _, v in ev["lists"]): ev["lists"].append((x, dict(name=l["name"], listed=l)))
wd = lambda x: x.strftime("%a %d %b")
def evli(items, fn):
    return "".join(f"<li><b>{wd(dt)}</b>: {lnk(v['name'])}{fn(v)}</li>" for dt, v in sorted(items, key=lambda t: t[0])) or "<li>None this week.</li>"
_lead = []
if ev["opens"]: _lead.append(f"{len(ev['opens'])} mainboard IPO{'s' if len(ev['opens']) > 1 else ''} open{'s' if len(ev['opens']) == 1 else ''} for bidding")
if ev["lists"]: _lead.append(f"{len(ev['lists'])} list{'s' if len(ev['lists']) == 1 else ''} on the exchanges")
if ev["allots"]: _lead.append(f"{len(ev['allots'])} finalise{'s' if len(ev['allots']) == 1 else ''} allotment")
lead = (f"This week ({_mon.strftime('%d %b')} to {_sun.strftime('%d %b %Y')}), " + ", ".join(_lead) + ".") if _lead else f"No mainboard IPO events are scheduled this week ({_mon.strftime('%d %b')} to {_sun.strftime('%d %b %Y')}). See the pipeline below for what is coming."
wk_body = (HUBCSS + f'<div class="card"><p style="font-size:17px;margin:0">{lead}</p></div>'
    + '<div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px">'
    + '<div class="card"><h2 style="margin-top:0">Opening for bidding</h2><ul style="line-height:1.9;padding-left:18px">' + evli(ev["opens"], lambda v: f" · {esc(v.get('band'))}" + (f" · lot {v['lot']}" if v.get('lot') else "") + (f" · Rs {v['size']:,} cr" if v.get('size') else "")) + '</ul></div>'
    + '<div class="card"><h2 style="margin-top:0">Closing</h2><ul style="line-height:1.9;padding-left:18px">' + evli(ev["closes"], lambda v: (f" · subscribed {v['sub']}x" + (" so far" if v.get('status') == 'Open' else "") if v.get('sub') is not None else "")) + '</ul></div>'
    + '<div class="card"><h2 style="margin-top:0">Allotment</h2><ul style="line-height:1.9;padding-left:18px">' + evli(ev["allots"], lambda v: "") + '</ul><p class="hint"><a href="/ipo-allotment-status/">Check allotment status →</a></p></div>'
    + '<div class="card"><h2 style="margin-top:0">Listing</h2><ul style="line-height:1.9;padding-left:18px">' + evli(ev["lists"], lambda v: (f" · listing gain {sgn(v['listed'].get('lg'))}" if v.get('listed') else "")) + '</ul></div></div>'
    + '<div class="card hub"><h2 style="margin-top:0">Coming up next: SEBI pipeline</h2><table><tr><th>Company</th><th>Stage</th><th>Date</th><th>Sector</th><th>Proposed size</th></tr>' + pipe_rows + '</table></div>'
    + f'<p class="hint">Updated automatically, last on {ut(upd)} IST. Built from offer documents and exchange filings, with every news source named; IPO Atlas does not publish GMP. Information and education, not investment advice.</p>')
_wk = [v["name"] for k in ev for _, v in ev[k]]
hubs["ipos-this-week/"] = cpage("ipos-this-week/", f"IPOs this week ({_mon.strftime('%d %b')}–{_sun.strftime('%d %b %Y')}): open, closing, allotment, listing | IPO Atlas",
    lead[:155], f"IPOs this week: {_mon.strftime('%d %b')} – {_sun.strftime('%d %b %Y')}", "Every mainboard IPO opening, closing, allotting and listing this week, updated through the week.",
    wk_body, "IPOs this week", itemlist(list(dict.fromkeys(_wk))))

_fr = [x for x in UPDS if is_fresh(x)]
_ol = [x for x in UPDS if not is_fresh(x)]
_nl = "".join(upd_li(x, True) for x in _fr[:150]) or "<li>No IPO updates in the last 7 days.</li>"
_ll = "".join(upd_li(x, True) for x in _ol[:200])
hubs["ipo-news/"] = cpage("ipo-news/", "IPO news and updates today: listings, subscription, price bands, with sources | IPO Atlas",
    "Latest Indian mainboard IPO updates: listing prices, subscription, price bands, filings and dates. Every update names its source.",
    "IPO updates", "Listing prices, subscription, price bands and filings, newest first. Every update names and links its source.",
    HUBCSS + '<h2 style="margin-top:6px">This week: the last 7 days</h2><div class="card"><ul style="list-style:none;padding:0;margin:0">' + _nl + '</ul></div>'
    + '<div id="pressnow"></div>'
    + ('<h2>Learnings from earlier news</h2><p class="small">Updates older than a week move here, oldest last, so you can see how each IPO developed.</p><details class="card"><summary style="cursor:pointer;font-weight:600">Show ' + str(len(_ol)) + ' earlier updates</summary><ul style="list-style:none;padding:0;margin:12px 0 0">' + _ll + '</ul></details>' if _ol else '')
    + '<div id="presslearn"></div><p class="hint">Updates come from exchange notices and pages, offer documents and named news outlets. Intraday prices are indicative and may be delayed. IPO Atlas does not publish GMP. Information and education, not investment advice.</p>',
    "IPO updates", itemlist(list(dict.fromkeys(x["name"] for x in UPDS if x.get("name") in {r.get("name") for k in ("upcoming", "pipeline", "listed") for r in d.get(k, [])}))))

# ---------- Monthly IPO Report Card (public, shareable) ----------
_L = [x for x in d.get("listed", []) if x.get("ret") is not None and re.match(r"\d{4}-\d\d-\d\d$", str(x.get("date") or ""))]
_below = [x for x in _L if x["ret"] < 0]; _deep = [x for x in _below if x["ret"] < -25]
_pct = round(100 * len(_below) / len(_L)) if _L else 0
_bym = {}
for x in _L: _bym.setdefault(x["date"][:7], []).append(x)
def _mrow(k):
    v = _bym[k]; lg = [x["lg"] for x in v if x.get("lg") is not None]
    up = sum(1 for x in v if x["ret"] >= 0); best = max(v, key=lambda x: x["ret"]); worst = min(v, key=lambda x: x["ret"])
    return (f'<tr><td><b>{datetime.date.fromisoformat(k + "-01"):%b %Y}</b></td><td>{len(v)}</td><td class="{"pos" if (sum(lg)/len(lg) if lg else 0) >= 0 else "neg"}">{(sum(lg)/len(lg)):+.1f}%</td>'
            f'<td>{up} of {len(v)}</td><td><a href="/ipo/{slug(best["name"])}/">{esc(best["name"])}</a> <span class="pos">{best["ret"]:+.1f}%</span></td>'
            f'<td><a href="/ipo/{slug(worst["name"])}/">{esc(worst["name"])}</a> <span class="neg">{worst["ret"]:+.1f}%</span></td></tr>') if lg else ""
_rows = "".join(_mrow(k) for k in sorted(_bym, reverse=True))
_asof = asof_txt()
_lgall = [x["lg"] for x in _L if x.get("lg") is not None]
try:
    from og_images import render as _ogr
    os.makedirs("og", exist_ok=True)
    _ogr("og/report-card.png", "IPO Report Card", datetime.date.today().strftime("%b %Y"),
         [("Listings", str(len(_L))), ("Below issue price", f"{_pct}%"), ("Avg listing gain", f"{(sum(_lgall)/len(_lgall)):+.1f}%" if _lgall else "–")],
         f"{len(_below)} of {len(_L)} mainboard IPOs trade below issue price (prices as of {datetime.date.today():%d %b %Y})")
except Exception as _e:
    print("report card image skipped:", _e)
hubs["ipo-report-card/"] = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>IPO Report Card | IPO Atlas</title><link rel="canonical" href="{SITE}/reports/"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=/reports/#report-card"></head><body><p>The IPO Report Card is now part of the <a href="/reports/#report-card">IPO market report</a>.</p></body></html>"""

for hp, hh in hubs.items():
    os.makedirs(hp, exist_ok=True)
    open(hp + "index.html", "w").write(themed(re.sub(r"(?<![A-Za-z])Rs\.? ?(?=\d)", "₹", hh)))

today = datetime.date.today().isoformat()
urls = [f"{SITE}/", f"{SITE}/upcoming-ipo/", f"{SITE}/ipo-allotment-status/", f"{SITE}/ipo-listing-performance/", f"{SITE}/ipos-this-week/", f"{SITE}/ipo-news/"] + [f"{SITE}/ipo/{s}/" for s in sorted(out)]
STATIC = ["subscription/","buyback/","rights-issue/","ncd/","ofs/","calculators/","reports/","reviews/","brokers/","registrars/","lead-managers/","anchor-investors/","podcast/","learn/","services/","user-reviews/","compare/","join/","refund/","delivery/","about/","contact/","disclaimer/","privacy/","terms/","guides/","guides/upi-mandate-not-received/","guides/ipo-allotment-no-record-found/","guides/how-to-judge-an-ipo-without-gmp/","guides/ipo-allotment-refund-listing-timeline/","guides/retail-vs-hni-quota/","guides/ipo-ratios-explained/","widget/"]
urls += [f"{SITE}/{u}" for u in STATIC if f"{SITE}/{u}" not in urls]
open("sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + "</urlset>\n")
open("robots.txt", "w").write(f"User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /app/\nDisallow: /my/\nSitemap: {SITE}/sitemap.xml\n")
print("pages:", len(out))

# ---------------- IndexNow: list pages changed by this run (submitted to Bing by the Supabase 'indexnow' function) ----------------
try:
    import subprocess, time
    ch = subprocess.run(["git", "status", "--porcelain", "--untracked-files=all"], capture_output=True, text=True).stdout.splitlines()
    paths = sorted({l[3:].strip().strip('"') for l in ch if l[3:].strip().endswith("index.html")})
    urls = [SITE + "/" + (p[:-len("index.html")] if p != "index.html" else "") for p in paths if not p.startswith(("admin/", "app/", "my/"))]
    if urls:
        json.dump({"id": int(time.time()), "urls": urls[:10000]}, open("indexnow.json", "w"))
        print("indexnow:", len(urls), "changed pages listed")
except Exception as _e:
    print("indexnow list skipped:", _e)
# Home page main block (journey board, fortnight table, scoreboard, today's idea) from the same data (31 Dec 2026).
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import make_home as _mh
    _H = _mh.build()
    print("home page block rebuilt:", len(_H["rows"]), "rows")
except Exception as _e:
    print("HOME BUILD FAILED:", _e); raise
