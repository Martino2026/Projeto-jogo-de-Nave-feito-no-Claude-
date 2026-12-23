from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parent.parent / 'icons'
for size in (180, 192, 512):
    s = 1024
    img = Image.new('RGB', (s, s), '#050a1f')
    d = ImageDraw.Draw(img)
    for x, y in ((180, 220), (800, 180), (870, 700), (240, 830), (560, 140)):
        d.ellipse((x, y, x + 18, y + 18), fill='#9fb0d0')
    d.polygon([(290, 500), (130, 512), (290, 540)], fill='#ffb14a')
    d.polygon([(860, 512), (540, 420), (280, 340), (350, 512), (280, 690), (540, 604)], fill='#dfe8f5')
    d.polygon([(660, 500), (480, 440), (420, 500)], fill='#36d3ff')
    d.polygon([(470, 570), (280, 690), (310, 560)], fill='#e0455a')
    img.resize((size, size), Image.LANCZOS).save(out / f'icon-{size}.png')
