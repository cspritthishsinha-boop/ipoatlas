"""Share-preview images (1200x630) for every IPO page: /og/ipo/<slug>.png.
Only rewrites an image when its text changes (signatures kept in og/ipo/sig.json), so daily builds don't churn the repo.
Usage: from og_images import build; build(items) where items = [(slug, name, status_line, facts[(label, value)], foot)]."""
import os, json, hashlib
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "og", "ipo")
FD = "/usr/share/fonts/opentype/inter/"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
# Brand colours (30 Dec 2026): deep sea, coral, mint, white; logo from brand/ (tools/make_brand.py)
INK, GOLD, MINT, WHITE, MUTE = (14, 59, 64), (242, 114, 94), (158, 214, 219), (255, 255, 255), (185, 211, 214)
PLEX = os.path.join(ROOT, "tools", "fonts", "IBMPlexSans-SemiBold.ttf")
LOGO = os.path.join(ROOT, "brand", "logo-notag-white.png")
STYLE = "v2-brand"


def _f(name, size):
    p = FD + name
    if not os.path.exists(p): p = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    return ImageFont.truetype(p, size)


def _fit(draw, text, font_path, start, max_w, min_size=34):
    s = start
    while s > min_size:
        f = ImageFont.truetype(font_path, s)
        if draw.textlength(text, font=f) <= max_w: return f
        s -= 2
    return ImageFont.truetype(font_path, min_size)


def render(path, name, status, facts, foot):
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(im)
    d.rectangle([0, H - 12, W, H], fill=GOLD)
    try:
        lg = Image.open(LOGO).convert("RGBA"); lh = 60; lg = lg.resize((int(lg.width * lh / lg.height), lh), Image.LANCZOS); im.paste(lg, (64, 46), lg)
    except Exception:
        d.text((64, 52), "IPO Atlas", font=ImageFont.truetype(PLEX, 40), fill=WHITE)
    sf = _f("Inter-SemiBold.otf", 26)
    sw = d.textlength(status, font=sf) + 44
    d.rounded_rectangle([W - 64 - sw, 54, W - 64, 100], radius=23, fill=GOLD)
    d.text((W - 64 - sw + 22, 62), status, font=sf, fill=(58, 21, 16))
    _t = name if name.endswith(("IPO", "Report Card")) else name + " IPO"
    nf = _fit(d, _t, PLEX, 76, W - 128)
    d.text((64, 150), _t, font=nf, fill=WHITE)
    # fact tiles
    n = max(1, len(facts)); gap = 20; tw = (W - 128 - gap * (n - 1)) / n; y0 = 300
    for i, (lab, val) in enumerate(facts):
        x = 64 + i * (tw + gap)
        d.rounded_rectangle([x, y0, x + tw, y0 + 150], radius=18, fill=(18, 77, 83), outline=(31, 100, 108), width=2)
        d.text((x + 24, y0 + 24), lab.upper(), font=_f("Inter-SemiBold.otf", 22), fill=MUTE)
        vf = _fit(d, val, FD + "Inter-Bold.otf", 46, tw - 48, 26)
        d.text((x + 24, y0 + 68), val, font=vf, fill=WHITE)
    d.text((64, 510), foot, font=_f("Inter-Medium.otf", 26), fill=MUTE)
    d.text((64, 552), "ipoatlas.in  ·  information and education only  ·  no GMP", font=_f("Inter-Medium.otf", 22), fill=(143, 186, 191))
    im.save(path, "PNG")


def build(items):
    os.makedirs(OUT, exist_ok=True)
    sp = os.path.join(OUT, "sig.json")
    try: sig = json.load(open(sp))
    except Exception: sig = {}
    made = 0; keep = set()
    for slug, name, status, facts, foot in items:
        keep.add(slug)
        h = hashlib.sha1(json.dumps([STYLE, name, status, facts, foot], ensure_ascii=False).encode()).hexdigest()
        p = os.path.join(OUT, slug + ".png")
        if sig.get(slug) == h and os.path.exists(p): continue
        render(p, name, status, facts, foot); sig[slug] = h; made += 1
    for f in os.listdir(OUT):  # drop images for IPOs no longer on the site
        if f.endswith(".png") and f[:-4] not in keep: os.remove(os.path.join(OUT, f)); sig.pop(f[:-4], None)
    json.dump(sig, open(sp, "w"), indent=0, sort_keys=True)
    return made
