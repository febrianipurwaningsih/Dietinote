#!/usr/bin/env python3
"""Process the new Dietinote logo: crop to content, pad to square, resize, export."""
from PIL import Image
import os

SRC = "/tmp/gambar2_new.png"
OUT_DIRS = [
    "/home/z/my-project/download/dietinote/assets/img",
    "/home/z/my-project/public/assets/img",
]

img = Image.open(SRC).convert("RGBA")
w, h = img.size
alpha = img.getchannel("A")

# 1) Bounding box of non-transparent content
bbox = alpha.getbbox()
if bbox:
    img = img.crop(bbox)
w, h = img.size
print(f"content bbox size: {w}x{h}")

# 2) Pad to square with ~4% margin so the logo breathes
side = int(max(w, h) * 1.08)
side = max(side, 1)
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.paste(img, ((side - w) // 2, (side - h) // 2), img)

# 3) Export: main logo (512) + favicon (96)
for name, size in (("logo.png", 512), ("logo-96.png", 96)):
    out = canvas.resize((size, size), Image.LANCZOS)
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
        path = os.path.join(d, name)
        out.save(path, "PNG", optimize=True)
        print(f"saved {path} ({os.path.getsize(path)} bytes)")

# Report dominant solid colors of the final crop (sanity check)
from collections import Counter
c = Counter()
px = canvas.load()
for y in range(0, side, max(1, side // 64)):
    for x in range(0, side, max(1, side // 64)):
        r, g, b, a = px[x, y]
        if a > 200:
            c[(r // 32 * 32, g // 32 * 32, b // 32 * 32)] += 1
print("dominant colors:", c.most_common(6))
