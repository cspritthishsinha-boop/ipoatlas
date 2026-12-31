"""Puts the current site menu (chrome.MENU) on every static HTML page, including premium.html.
Safe to run any time; pages built by make_*.py already use chrome.MENU."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from chrome import MENU, NAVCSS, menu, themed
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAV_RE = re.compile(r'<nav class="mbar".*?</div></nav>', re.S)
import json, html as _html
def plan_cards():
    """Homepage plan cards from content/plans.json (the one plan list for the site)."""
    P = json.load(open(os.path.join(ROOT, "content", "plans.json"), encoding="utf-8"))
    out = []
    for p in P["plans"]:
        tag = f'<div class="tagline{" amber" if p["id"] == "founding" else ""}">{_html.escape(p["tag"])}</div>' if p.get("tag") else ""
        per = f'<span class="small"> {_html.escape(p["per"])}</span>' if p.get("per") else ""
        note = f'<p class="small" style="margin:0">{_html.escape(p["note"])}</p>' if p.get("note") else ""
        btn = (f'<button class="btn" type="button" data-open="{p["open"]}">{_html.escape(p["cta"])}</button>' if p.get("open")
               else f'<a class="btn{" ghost" if p["id"] == "visitor" else ""}" href="{p["href"]}">{_html.escape(p["cta"])}</a>')
        out.append(f'<div class="card pcard{" pro" if p["id"] == "founding" else ""}">{tag}<div class="small">{_html.escape(p["name"])}</div><div class="price">{_html.escape(p["price"])}{per}</div>{note}<ul>' + "".join(f"<li>{i}</li>" for i in p["items"]) + f"</ul>{btn}</div>")
    return ('<!--plans--><div class="plans three">' + "".join(out) + '</div><p class="small" style="margin-top:12px">' + _html.escape(P["more"]) + ' <a href="/join/">Compare all plans</a></p><!--/plans-->')
n = 0
for dp, dn, fn in os.walk(ROOT):
    rel = os.path.relpath(dp, ROOT)
    if rel.split(os.sep)[0] in (".git", "app", "admin", "tools", "js", "assets", "supabase"):
        continue
    for f in fn:
        if not f.endswith(".html"): continue
        p = os.path.join(dp, f); h = open(p, encoding="utf-8").read(); o = h
        if 'class="mbar"' in h:
            def rep(m):
                j = re.search(r'\n (<(?:a|button) class="join"[^>]*>[^<]*</(?:a|button)>)\n', m.group(0))
                return menu(j.group(1)) if j else MENU
            h = NAV_RE.sub(rep, h, count=1)
        elif f == "premium.html" and "<header>" in h:
            css = "<style id=\"navcss\">" + NAVCSS + "\n@media(min-width:900px){nav.nav{top:92px!important}}\n.mbar{top:40px}.mbar .brand{display:inline-block;font:700 19px \"Source Serif 4\",Georgia,serif;color:#fff;letter-spacing:0}.mbar .brand span{display:inline;color:#d9a441;padding:0;margin:0;font:inherit}</style>"
            h = h.replace("<header>", css + MENU + "\n<header>", 1)
        if f == "index.html" and rel == "." and "<!--plans-->" in h:
            h = re.sub(r"<!--plans-->.*?<!--/plans-->", lambda m: plan_cards(), h, count=1, flags=re.S)
        h = h.replace('<div><b>IPO Atlas</b><p>An investor-education', '<div><img src="/brand/logo-notag-white.svg" alt="IPO Atlas" width="160" height="35" style="display:block;height:35px;width:auto;margin-bottom:12px"><p>An investor-education')  # footer logo everywhere
        h = themed(h)
        if h != o:
            open(p, "w", encoding="utf-8").write(h); n += 1
print("menu updated on", n, "pages")
