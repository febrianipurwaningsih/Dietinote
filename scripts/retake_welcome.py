#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Retake welcome screenshot after boosting star visibility + pixel analysis."""
import http.server, threading, functools, json
from playwright.sync_api import sync_playwright

ROOT = "/home/z/my-project/download/dietinote"
SHOT = "/home/z/my-project/download/preview_dietinote"
PORT = 8130

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")
    page = ctx.new_page()
    page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load")
    page.wait_for_timeout(700)
    page.screenshot(path=f"{SHOT}/01_welcome.png")
    page.screenshot(path=f"{SHOT}/11_welcome_full.png", full_page=True)
    n = page.evaluate("""() => ({ sparkles: document.querySelectorAll('#starfield .sparkle').length,
                                  layers: document.querySelectorAll('#starfield .stars-layer').length })""")
    print("STARFIELD:", json.dumps(n))
    ctx.close(); browser.close()
httpd.shutdown()

# pixel analysis: sample sparkle spots & count bright star pixels
from PIL import Image
im = Image.open(f"{SHOT}/01_welcome.png").convert("RGB")
W, H = im.size
spots = [[7,15],[19,80],[36,8],[63,86],[81,17],[91,60],[27,45],[71,47],[50,91],[11,54],[86,36],[43,27],[5,68],[95,32]]
found = 0
for x, y in spots:
    cx, cy = int(x/100*W), int(y/100*H)
    best = 0
    for dx in range(-24, 25, 3):
        for dy in range(-24, 25, 3):
            r, g, b = im.getpixel((min(W-1, max(0, cx+dx)), min(H-1, max(0, cy+dy))))
            best = max(best, r+g+b)
    if best > 450: found += 1
print(f"sparkle spots with bright pixels: {found}/14 (threshold 450)")
