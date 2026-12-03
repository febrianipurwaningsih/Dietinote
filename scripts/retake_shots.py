#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Retake screenshot 05 as a clean clip of the III. Diagnosis section in the step-7 preview."""
import http.server, threading, functools, json
from playwright.sync_api import sync_playwright

ROOT = "/home/z/my-project/download/dietinote"
SHOT_DIR = "/home/z/my-project/download/preview_dietinote"
PORT = 8124

import importlib.util, sys
spec = importlib.util.spec_from_file_location("gen", "/home/z/my-project/scripts/generate_samples.py")
# don't execute the full generator; instead copy the needed setup string
src = open("/home/z/my-project/scripts/generate_samples.py", encoding="utf-8").read()
DEWASA_SETUP = src.split('DEWASA_SETUP = r"""',1)[1].split('"""',1)[0]
ANAK_SETUP = src.split('ANAK_SETUP = r"""',1)[1].split('"""',1)[0]

serve = lambda: None
def run():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{PORT}/index.html"
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")
        page = ctx.new_page()
        page.goto(url, wait_until="load")
        page.wait_for_timeout(400)
        page.evaluate(DEWASA_SETUP)
        page.evaluate("() => App.go(7)")
        page.wait_for_timeout(1000)
        page.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); }")
        page.wait_for_timeout(300)
        # --- 05: clip section III. Diagnosis (header + seluruh list PES)
        rect = page.evaluate("""() => {
          const shell = document.getElementById('preview-shell');
          const heads = [...shell.querySelectorAll('h2')];
          const h = heads.find(x => /III\\.\\s*Diagnosis/i.test(x.textContent));
          const ol = shell.querySelector('ol.pes-list');
          if (!h || !ol) return null;
          const r1 = h.getBoundingClientRect(), r2 = ol.getBoundingClientRect();
          const x = Math.max(0, Math.min(r1.left, r2.left) - 16);
          const y = Math.max(0, r1.top + window.scrollY - 12);
          return { x: x, y: y, w: Math.min(1440 - x, Math.max(r1.right, r2.right) - x + 32), h: (r2.bottom - r1.top) + 28 };
        }""")
        print("RECT05:", json.dumps(rect))
        if rect:
            page.screenshot(path=f"{SHOT_DIR}/05_step7_pes_sentence.png", full_page=True, clip={"x": rect["x"], "y": rect["y"], "width": rect["w"], "height": rect["h"]})
        # --- 04b: close-up kop dokumen pada pratinjau
        rect2 = page.evaluate("""() => {
          const kop = document.querySelector('#preview-shell .doc-kop');
          if (!kop) return null;
          const r = kop.getBoundingClientRect();
          const p = document.querySelector('#preview-shell .doc .pair-table');
          const r2 = p ? p.getBoundingClientRect() : r;
          return { x: Math.max(0, r.left - 16), y: r.top + window.scrollY - 8, w: r.width + 32, h: (r2.bottom - r.top) + 20 };
        }""")
        print("RECT04:", json.dumps(rect2))
        if rect2:
            page.screenshot(path=f"{SHOT_DIR}/04b_kop_dokumen.png", full_page=True, clip={"x": rect2["x"], "y": rect2["y"], "width": rect2["w"], "height": rect2["h"]})
        ctx.close(); browser.close()
    httpd.shutdown()

if __name__ == "__main__":
    run()
