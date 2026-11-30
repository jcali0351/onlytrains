"""Only Trains logo, drawn from scratch (no stock art): a steam locomotive on the rails with a plume of smoke, in a black
roundel, beside the wordmark ONLY TRAINS (Bahnschrift light and bold, like the earlier wordmark).
  img/brand/only-trains-mark.png       the roundel alone, 512 px, transparent (also the tab icon)
  img/brand/only-trains-logo.png       roundel + white wordmark for the dark header
  img/brand/only-trains-logo-dark.png  roundel + black wordmark for light backgrounds
  img/brand/favicon.svg                the roundel embedded in an SVG for the browser tab"""
import base64, io, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img/brand"; OUT.mkdir(parents=True, exist_ok=True)
S = 2048                      # drawn large, then scaled down for smooth edges
K = S / 600                   # design units: a 600 x 600 square
BLACK, WHITE, GREY, MID = (17, 17, 17, 255), (255, 255, 255, 255), (168, 168, 168, 255), (110, 110, 110, 255)

def P(*pts): return [(x * K, y * K) for x, y in pts]
def C(d, x, y, r, **kw): d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], **kw)

def mark():
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    C(d, 300, 300, 292, fill=BLACK)                                  # the roundel
    C(d, 318, 300, 236, fill=GREY)                                   # the sky inside, set right so the ring thickens to the left
    # ground and rails, clipped to the sky by drawing them on a layer and masking
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(layer)
    g.polygon(P((40, 430), (600, 380), (600, 600), (40, 600)), fill=MID)
    for i in range(-2, 16):                                          # sleepers
        x = 70 + i * 38
        g.polygon(P((x, 452 - i * 3.4), (x + 22, 450 - i * 3.4), (x + 30, 470 - i * 3.6), (x + 6, 472 - i * 3.6)), fill=BLACK)
    g.line(P((40, 452), (600, 402)), fill=WHITE, width=int(6 * K)); g.line(P((40, 470), (600, 420)), fill=WHITE, width=int(6 * K))
    g.line(P((40, 452), (600, 402)), fill=BLACK, width=int(2.5 * K)); g.line(P((40, 470), (600, 420)), fill=BLACK, width=int(2.5 * K))
    sky = Image.new("L", (S, S), 0); ImageDraw.Draw(sky).ellipse([82 * K, 64 * K, 554 * K, 536 * K], fill=255)
    im.paste(layer, (0, 0), Image.composite(layer.getchannel("A"), Image.new("L", (S, S), 0), sky))
    d = ImageDraw.Draw(im)
    # the locomotive, heading right, slightly climbing with the rails
    loco = Image.new("RGBA", (S, S), (0, 0, 0, 0)); L = ImageDraw.Draw(loco)
    # tender
    L.rounded_rectangle([96 * K, 300 * K, 186 * K, 392 * K], radius=8 * K, fill=BLACK)
    L.rectangle([104 * K, 310 * K, 178 * K, 318 * K], fill=WHITE)
    # cab
    L.polygon(P((180, 262), (262, 262), (262, 392), (180, 392)), fill=BLACK)
    L.polygon(P((172, 252), (270, 252), (270, 266), (172, 266)), fill=BLACK)          # roof
    L.rounded_rectangle([196 * K, 280 * K, 246 * K, 318 * K], radius=4 * K, fill=GREY)   # window
    L.line(P((221, 280), (221, 318)), fill=BLACK, width=int(4 * K))
    # boiler
    L.rounded_rectangle([250 * K, 296 * K, 470 * K, 366 * K], radius=34 * K, fill=BLACK)
    for x in (300, 352, 404):                                                         # boiler bands
        L.line(P((x, 300), (x, 362)), fill=MID, width=int(3 * K))
    L.line(P((262, 314), (456, 314)), fill=WHITE, width=int(3 * K))                   # handrail highlight
    # smokebox front and headlight
    C(L, 470, 331, 36, fill=BLACK); C(L, 470, 331, 26, outline=WHITE, width=int(4 * K)); C(L, 470, 331, 7, fill=WHITE)
    L.rounded_rectangle([452 * K, 268 * K, 486 * K, 292 * K], radius=4 * K, fill=BLACK)
    C(L, 488, 280, 12, fill=WHITE); C(L, 488, 280, 6, fill=BLACK)
    # smokestack, steam dome, sand dome, bell
    L.polygon(P((408, 300), (414, 236), (402, 220), (450, 220), (438, 236), (444, 300)), fill=BLACK)
    L.rectangle([400 * K, 214 * K, 452 * K, 224 * K], fill=BLACK)
    L.rounded_rectangle([322 * K, 270 * K, 362 * K, 302 * K], radius=14 * K, fill=BLACK)
    L.rounded_rectangle([370 * K, 278 * K, 400 * K, 302 * K], radius=11 * K, fill=BLACK)
    # running board and frame
    L.rectangle([244 * K, 366 * K, 500 * K, 378 * K], fill=BLACK)
    L.line(P((250, 370), (496, 370)), fill=WHITE, width=int(2.5 * K))
    # pilot (cowcatcher)
    L.polygon(P((492, 360), (520, 360), (556, 412), (492, 412)), fill=BLACK)
    for i in range(5): L.line(P((500 + i * 8, 366), (512 + i * 9, 410)), fill=WHITE, width=int(2 * K))
    # wheels: three drivers, a pony wheel, tender wheels
    def wheel(x, y, r, spokes=10):
        C(L, x, y, r, fill=BLACK); C(L, x, y, r - 5, outline=WHITE, width=int(3 * K))
        for s in range(spokes):
            a = s * math.pi * 2 / spokes
            L.line(P((x, y), (x + math.cos(a) * (r - 7), y + math.sin(a) * (r - 7))), fill=WHITE, width=int(2 * K))
        C(L, x, y, 6, fill=BLACK); C(L, x, y, 3, fill=WHITE)
    for x in (290, 352, 414): wheel(x, 404, 30)
    wheel(468, 414, 18, 8)
    for x in (120, 162): wheel(x, 410, 16, 6)
    L.line(P((290, 410), (414, 410)), fill=WHITE, width=int(6 * K))                   # side rod
    L.line(P((290, 410), (414, 410)), fill=BLACK, width=int(2 * K))
    L.polygon(P((440, 386), (480, 386), (480, 410), (440, 410)), fill=BLACK)            # cylinder
    L.line(P((444, 398), (414, 404)), fill=BLACK, width=int(6 * K))
    loco = loco.rotate(5.4, resample=Image.BICUBIC, center=(300 * K, 400 * K))       # climb with the rails
    im.alpha_composite(loco)
    # smoke: puffs from the stack, drifting back over the ring
    d = ImageDraw.Draw(im)
    puffs = [(432, 196, 24), (404, 170, 30), (368, 146, 34), (326, 130, 38), (282, 124, 40), (238, 130, 38), (198, 146, 34), (166, 170, 28),
             (300, 98, 30), (250, 92, 28), (344, 104, 26), (212, 108, 26), (140, 196, 22)]
    for x, y, r in puffs: C(d, x, y, r + 6, fill=BLACK)
    for x, y, r in puffs: C(d, x, y, r, fill=WHITE)
    for x, y, r in puffs[:8]: d.arc([(x - r * .62) * K, (y - r * .2) * K, (x + r * .7) * K, (y + r * .78) * K], 10, 150, fill=(205, 205, 205, 255), width=int(3 * K))
    return im

M = mark()
small = lambda im, w: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
small(M, 512).save(OUT / "only-trains-mark.png")

def rimmed(im):                                          # a thin white rim so the black ring shows on the dark header
    out = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse([0, 0, im.width - 1, im.height - 1], fill=WHITE)
    inner = im.resize((round(im.width * 0.94), round(im.height * 0.94)), Image.LANCZOS)
    out.alpha_composite(inner, ((im.width - inner.width) // 2, (im.height - inner.height) // 2)); return out

def wordmark(color):
    f_light = ImageFont.truetype("C:/Windows/Fonts/bahnschrift.ttf", 300); f_bold = ImageFont.truetype("C:/Windows/Fonts/bahnschrift.ttf", 300)
    try: f_light.set_variation_by_name("Light"); f_bold.set_variation_by_name("Bold")
    except Exception: pass
    W = 4200; im = Image.new("RGBA", (W, 900), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    m = small(rimmed(M) if color[0] > 128 else M, 860); im.alpha_composite(m, (10, 20))
    x = 960; d.text((x, 450), "ONLY", font=f_light, fill=color, anchor="lm")
    x += d.textlength("ONLY ", font=f_light) + 10
    d.text((x, 450), "TRAINS", font=f_bold, fill=color, anchor="lm")
    return im.crop(im.getbbox())

for name, color in (("only-trains-logo.png", (255, 255, 255, 255)), ("only-trains-logo-dark.png", (17, 17, 17, 255))):
    w = wordmark(color); small(w, 1200).save(OUT / name); print(name, small(w, 1200).size)
buf = io.BytesIO(); small(M, 128).save(buf, "PNG")
(OUT / "favicon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128">'
                                 f'<image width="128" height="128" xlink:href="data:image/png;base64,{base64.b64encode(buf.getvalue()).decode()}"/></svg>', encoding="utf-8")
print("mark + favicon")
