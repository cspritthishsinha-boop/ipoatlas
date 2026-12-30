"""IPO Atlas brand files, built from one definition (owner's choice, 30 Dec 2026: banded globe 'Q1', Teal & coral,
wordmark IPOatlas in IBM Plex Sans, IPO semibold + atlas regular). Writes brand/*.svg, brand/*.png, favicon.svg,
favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png and og.png. Text is outlined to paths so the
logo looks the same everywhere. Run: python3 tools/make_brand.py   (needs fontTools; PNGs need Playwright)."""
import os, json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FD = os.path.join(ROOT, "tools", "fonts")
TEAL, TEAL_DK, CORAL, DEEP, MINT, WHITE, MINT2 = "#0E7C86", "#0A5F67", "#F2725E", "#0E3B40", "#E8F6F7", "#FFFFFF", "#9ED6DB"
FULL = [(1, CORAL), (.82, TEAL), (.64, TEAL_DK), (.9, TEAL), (.56, TEAL_DK), (.74, TEAL), (.46, TEAL_DK)]
TINY = [(1, CORAL), (.7, TEAL), (.9, TEAL_DK), (.55, TEAL)]

def mark_body(uid, tiny=False, on_dark=False):
    rows, top, h, gap = (TINY, 14, 17, 6) if tiny else (FULL, 12, 10, 4.6)
    out, y = [], top
    for i, (f, col) in enumerate(rows):
        if on_dark and col != CORAL: col = WHITE if col == TEAL else MINT2
        out.append(f'<rect x="12" y="{round(y,1)}" width="{round(96*f,1)}" height="{h}" rx="{h/2}" fill="{col}"/>'); y += h + gap
    return f'<clipPath id="{uid}"><circle cx="60" cy="60" r="48"/></clipPath><g clip-path="url(#{uid})">{"".join(out)}</g>'

def mark_svg(uid="iam", size=None, tiny=False, on_dark=False, title=True):
    wh = f' width="{size}" height="{size}"' if size else ""
    t = '<title>IPO Atlas</title>' if title else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 12 96 96"{wh} role="img" aria-label="IPO Atlas">{t}{mark_body(uid, tiny, on_dark)}</svg>'

def text_paths(parts, size, track):
    """parts: [(text, font file, fill)] -> (svg path markup, width, ascent, descent) at font-size `size`, letter-spacing `track` (em)."""
    x, out, asc, desc = 0.0, [], 0, 0
    for txt, ff, fill in parts:
        f = TTFont(os.path.join(FD, ff)); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm; s = size / upm
        asc = max(asc, f["OS/2"].sCapHeight * s); desc = max(desc, -f["OS/2"].sTypoDescender * s)
        d = []
        for ch in txt:
            g = cmap[ord(ch)]; pen = SVGPathPen(gs)
            gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0))); d.append(pen.getCommands())
            x += gs[g].width * s + track * size
        out.append(f'<path fill="{fill}" d="{" ".join(d)}"/>')
    return "".join(out), x - track * size, asc, desc

def wordmark(fill_ipo, fill_atlas, size=100):
    return text_paths([("IPO", "IBMPlexSans-SemiBold.ttf", fill_ipo), ("atlas", "IBMPlexSans-Regular.ttf", fill_atlas)], size, -0.03)

def lockup(on_dark=False, tag=True, uid="ial"):
    ink = WHITE if on_dark else DEEP; sub = "#BFDDE0" if on_dark else "#47636A"
    wm, w, cap, _ = wordmark(ink, ink, 100)
    tg, tw, tcap, _ = text_paths([("Indian IPOs, explained", "IBMPlexSans-Medium.ttf", sub)], 30, 0)
    M = 132; gap = 34; x0 = M + gap
    H = 132; y_word = 72 if tag else 66 + cap / 2
    body = f'<g transform="translate(0,0)">{mark_body(uid, False, on_dark).replace("<clipPath id=", "<clipPath id=").replace("<circle cx=\"60\" cy=\"60\" r=\"48\"/>", "<circle cx=\"60\" cy=\"60\" r=\"48\"/>")}</g>'
    mk = f'<svg x="0" y="0" width="{M}" height="{M}" viewBox="12 12 96 96">{mark_body(uid, False, on_dark)}</svg>'
    txt = f'<g transform="translate({x0},{y_word})">{wm}</g>' + (f'<g transform="translate({x0+4},{y_word+44})">{tg}</g>' if tag else "")
    W = x0 + max(w, tw if tag else 0) + 4
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round(W)} {H}" role="img" aria-label="IPO Atlas: Indian IPOs, explained"><title>IPO Atlas</title>{mk}{txt}</svg>', round(W), H

def stacked(on_dark=False, uid="ias"):
    ink = WHITE if on_dark else DEEP
    wm, w, cap, _ = wordmark(ink, ink, 100)
    M = 220; W = max(M, w) + 20; H = M + 40 + cap + 10
    mk = f'<svg x="{(W-M)/2}" y="0" width="{M}" height="{M}" viewBox="12 12 96 96">{mark_body(uid, False, on_dark)}</svg>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round(W)} {round(H)}" role="img" aria-label="IPO Atlas"><title>IPO Atlas</title>{mk}<g transform="translate({(W-w)/2},{M+40+cap})">{wm}</g></svg>'

if __name__ == "__main__":
    B = os.path.join(ROOT, "brand"); os.makedirs(B, exist_ok=True)
    files = {
        "brand/logo-mark.svg": mark_svg(), "brand/logo-mark-white.svg": mark_svg("iamw", on_dark=True),
        "brand/logo.svg": lockup()[0], "brand/logo-white.svg": lockup(True)[0],
        "brand/logo-notag.svg": lockup(tag=False)[0], "brand/logo-notag-white.svg": lockup(True, tag=False)[0],
        "brand/logo-stacked.svg": stacked(), "brand/logo-stacked-white.svg": stacked(True),
        "favicon.svg": mark_svg("fav", tiny=True, title=False),
    }
    for p, s in files.items(): open(os.path.join(ROOT, p), "w").write(s)
    # header wordmark as inline SVG paths for the site (so the size is exact and no font is needed)
    wm, w, cap, desc = wordmark("currentColor", "currentColor", 100)
    json.dump({"mark": mark_body("hdrm"), "mark_tiny": mark_body("hdrt", True), "word": wm, "word_w": round(w, 1), "word_cap": round(cap, 1)}, open(os.path.join(B, "brand.json"), "w"))
    print("svg written:", ", ".join(files))
    if "--png" in sys.argv:
        from playwright.sync_api import sync_playwright
        def shot(svg, w, h, out, bg="transparent", pad=0, mark_scale=1.0):
            html = f'<html><body style="margin:0;width:{w}px;height:{h}px;background:{bg};display:flex;align-items:center;justify-content:center">{svg}</body></html>'
            pg.set_viewport_size({"width": w, "height": h}); pg.set_content(html)
            pg.screenshot(path=os.path.join(ROOT, out), omit_background=(bg == "transparent"))
        with sync_playwright() as p:
            br = p.chromium.launch(); pg = br.new_page()
            sz = lambda svg, n: svg.replace("<svg ", f'<svg width="{n}" height="{n}" ', 1)
            shot(sz(mark_svg("p32", tiny=True, title=False), 32), 32, 32, "favicon-32.png")
            for n, out in ((180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
                shot(sz(mark_svg(f"p{n}", title=False), int(n * .78)), n, n, out, bg=WHITE)
            lk, LW, LH = lockup()
            shot(lk.replace("<svg ", f'<svg width="{LW*2}" height="{LH*2}" ', 1), LW * 2, LH * 2, "brand/logo.png")
            lkw, LW2, LH2 = lockup(True)
            shot(lkw.replace("<svg ", f'<svg width="{LW2*2}" height="{LH2*2}" ', 1), LW2 * 2, LH2 * 2, "brand/logo-white.png", bg=DEEP)
            shot(sz(mark_svg("p1k", title=False), 1024), 1024, 1024, "brand/logo-mark.png")
            lkn, LW3, LH3 = lockup(True, tag=False)
            shot(lkn.replace("<svg ", f'<svg width="{LW3*2}" height="{LH3*2}" ', 1), LW3 * 2, LH3 * 2, "brand/logo-notag-white.png")
            # default share image
            og = f'''<div style="width:1200px;height:630px;background:{MINT};position:relative;font-family:sans-serif">
              <div style="position:absolute;left:96px;top:150px">{lk.replace("<svg ", f'<svg width="{LW*1.75:.0f}" height="{LH*1.75:.0f}" ', 1)}</div>
              <div style="position:absolute;left:96px;right:96px;top:430px;border-top:2px solid #CFE9EB"></div>
              <div style="position:absolute;left:96px;top:458px;font:500 30px 'IBM Plex Sans',sans-serif;color:#47636A">IPO calendar · live subscription · allotment · every ratio explained</div>
              <div style="position:absolute;left:96px;top:520px;font:600 30px 'IBM Plex Sans',sans-serif;color:{TEAL_DK}">ipoatlas.in</div>
              <div style="position:absolute;right:96px;top:528px;font:500 22px 'IBM Plex Sans',sans-serif;color:#47636A">Information and education only · no GMP</div></div>'''
            import base64
            fontcss = "".join(f"@font-face{{font-family:'IBM Plex Sans';font-weight:{wt};src:url(data:font/ttf;base64,{base64.b64encode(open(os.path.join(FD, fn), 'rb').read()).decode()})}}" for wt, fn in ((500, "IBMPlexSans-Medium.ttf"), (600, "IBMPlexSans-SemiBold.ttf")))
            pg.set_viewport_size({"width": 1200, "height": 630}); pg.set_content(f"<html><head><style>{fontcss}body{{margin:0}}</style></head><body>{og}</body></html>"); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
            pg.screenshot(path=os.path.join(ROOT, "og.png"))
            br.close()
        print("png written")
