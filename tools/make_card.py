"""Draw the link-preview card (img/card.jpg, 1200x630) and the touch icon (img/apple-touch-icon.png).
Usage: python tools/make_card.py   (needs Pillow; uses Bahnschrift or Impact from Windows if present)"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAVY, CREAM, BRASS, BALLAST = (28, 43, 58), (243, 239, 228), (196, 163, 90), (139, 141, 134)
PHOTO = "amtrak-empire-builder-at-west-glacier-station"

def font(names, size, variation=None):
    for n in names:
        for d in (r"C:\Windows\Fonts", "/usr/share/fonts/truetype/dejavu", "/Library/Fonts"):
            p = os.path.join(d, n)
            if os.path.exists(p):
                f = ImageFont.truetype(p, size)
                if variation:
                    try: f.set_variation_by_name(variation)
                    except Exception: pass
                return f
    return ImageFont.load_default()

def mark(size):
    """The semaphore mark from img/mark.svg (64-unit grid), drawn at size x size."""
    s = size / 64
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=6 * s, fill=NAVY)
    d.rounded_rectangle([4 * s, 4 * s, 60 * s, 60 * s], radius=3 * s, outline=BRASS, width=max(1, round(2 * s)))
    d.rectangle([21.5 * s, 14 * s, 26.5 * s, 54 * s], fill=CREAM)
    d.rectangle([17 * s, 52 * s, 31 * s, 56 * s], fill=CREAM)
    d.polygon([(24 * s, 17 * s), (50 * s, 8 * s), (50 * s, 17 * s), (24 * s, 26 * s)], fill=CREAM)
    d.rectangle([36.5 * s, 12 * s, 39.5 * s, 21.5 * s], fill=NAVY)
    d.ellipse([19.5 * s, 26.5 * s, 28.5 * s, 35.5 * s], fill=BRASS)
    for y in (44, 50):
        d.rectangle([33 * s, (y - 1.5) * s, 53 * s, (y + 1.5) * s], fill=BALLAST)
    for x in (37, 43, 49):
        d.rectangle([(x - 1) * s, 41 * s, (x + 1) * s, 53 * s], fill=BALLAST)
    return im

def card():
    bg = Image.open(os.path.join(ROOT, "img/photos", PHOTO + ".webp")).convert("RGB")
    W, H = 1200, 630
    r = max(W / bg.width, H / bg.height)
    bg = bg.resize((round(bg.width * r), round(bg.height * r)), Image.LANCZOS)
    x, y = (bg.width - W) // 2, (bg.height - H) // 2
    bg = bg.crop((x, y, x + W, y + H))
    shade = Image.new("RGBA", (W, H))
    sd = ImageDraw.Draw(shade)
    for i in range(W):
        a = int(240 - 170 * (i / W))
        sd.line([(i, 0), (i, H)], fill=(20, 31, 43, a))
    img = Image.alpha_composite(bg.convert("RGBA"), shade)
    img.alpha_composite(mark(140), (80, 96))
    d = ImageDraw.Draw(img)
    disp = font(["bahnschrift.ttf", "impact.ttf", "DejaVuSans-Bold.ttf"], 132, "Bold Condensed")
    d.text((76, 262), "ONLY TRAINS", font=disp, fill=(255, 255, 255))
    d.text((82, 420), "The Open Database of the World's Railways", font=font(["bahnschrift.ttf", "arialbd.ttf"], 44, "SemiBold SemiCondensed"), fill=CREAM)
    d.rectangle([84, 494, 264, 500], fill=BRASS)
    d.text((84, 520), "Live train map · Locomotives · Stations · Heritage railways", font=font(["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"], 28), fill=(225, 222, 212))
    img.convert("RGB").save(os.path.join(ROOT, "img/card.jpg"), quality=86, optimize=True, progressive=True)
    mark(180).save(os.path.join(ROOT, "img/apple-touch-icon.png"))
    print("card and icon written")

card()
