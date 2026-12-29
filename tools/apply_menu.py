"""Puts the current site menu (chrome.MENU) on every static HTML page, including premium.html.
Safe to run any time; pages built by make_*.py already use chrome.MENU."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from chrome import MENU, NAVCSS, menu
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAV_RE = re.compile(r'<nav class="mbar".*?</div></nav>', re.S)
THEME_V = "1229u"  # bump when css/theme.css changes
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
        # the shared theme (css/theme.css) goes last in <head> on every page
        TH = '<link rel="stylesheet" href="/css/theme.css?v=' + THEME_V + '" id="themecss">'
        h = re.sub(r'<link rel="stylesheet" href="/css/theme\.css\?v=[^"]*" id="themecss">', '', h)
        if '</head>' in h: h = h.replace('</head>', TH + '</head>', 1)
        # a second copy at the very end of <body> so the theme wins over page styles written in the body
        TB = '<link rel="stylesheet" href="/css/theme.css?v=' + THEME_V + '" id="themecss2">'
        h = re.sub(r'<link rel="stylesheet" href="/css/theme\.css\?v=[^"]*" id="themecss2">', '', h)
        if '</body>' in h: h = h[::-1].replace('</body>'[::-1], ('</body>' + '')[::-1], 1)[::-1].replace('</body>', TB + '</body>') if h.count('</body>') == 1 else h
        if h != o:
            open(p, "w", encoding="utf-8").write(h); n += 1
print("menu updated on", n, "pages")
