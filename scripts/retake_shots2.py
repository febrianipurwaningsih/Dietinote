#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Retake focused screenshots: keb-menyusui row, makro dua kartu (menyusui & hamil), antro tanpa ceklis menyusui."""
import http.server, threading, functools, json, os
from playwright.sync_api import sync_playwright

ROOT = "/home/z/my-project/download/dietinote"
SHOT = "/home/z/my-project/download/preview_dietinote"
PORT = 8128

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

def clean(page):
    page.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); }")
    page.wait_for_timeout(250)

SETUP = r"""
(cfg) => {
  const A = window.Assessment;
  window.App.start("dewasa");
  S.dietisien.nama = "Febriani Purwaningsih, S.Gz"; S.dietisien.kota = "Surabaya";
  S.pasien.nama = cfg.nama; S.pasien.tglLahir = "1992-06-15"; S.pasien.jk = "P";
  S.pasien.telp = "0812-1111-2222"; S.pasien.alamat = "Jl. Kenanga No. 3, Surabaya";
  S.pasien.pekerjaan = "Ibu rumah tangga"; S.pasien.tglKunjungan = "2026-12-03";
  S.pasien.diagnosis = cfg.dx;
  S.antro.bb = cfg.bb; S.antro.tb = 155; S.antro.hamil = cfg.hamil; S.antro.menyusui = cfg.menyusui;
  S.antro.trimester = "1"; S.antro.bbSebelumHamil = cfg.bbsh; S.antro.usiaHamil = cfg.uh;
  S.antro.menyusuiPeriode = cfg.periode || "1";
  S.keb.metode = "mifflin"; S.keb.bbPilihan = "auto"; S.keb.act = 1.2; S.keb.stress = 1.0;
  S.keb.proteinMode = "pct"; S.keb.proteinPct = cfg.p; S.keb.lemakPct = cfg.l; S.keb.tambahan = [];
  S.biokimia = []; S.ttv = { sistolik: null, diastolik: null, rr: null, nadi: null, suhu: null };
  S.fisik = []; S.recall = []; S.ffq = []; S.farmako = [];
  S.ekologi = { aktivitas: "Aktivitas rumah tangga ringan", merokok: false, alkohol: false, edukasi: "belum" };
  A.render();
  Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
  App.go(2);
  document.getElementById('acc-keb').classList.add('open');
  return true;
}
"""

def snap_el(page, sel, name, pad=14):
    """Screenshot an element via full-page clip (document coordinates, no scrolling needed)."""
    rect = page.evaluate("""(sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y + window.scrollY, w: el.offsetWidth, h: el.offsetHeight };
    }""", sel)
    if not rect or rect["w"] < 5:
        print("MISSING:", sel); return
    clean(page)
    page.screenshot(path=f"{SHOT}/{name}", full_page=True,
                    clip={"x": max(0, rect["x"] - pad), "y": max(0, rect["y"] - pad),
                          "width": rect["w"] + pad * 2, "height": rect["h"] + pad * 2})
    print("SNAP:", name)

def main():
    httpd = serve()
    url = f"http://127.0.0.1:{PORT}/index.html"
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 1080}, device_scale_factor=1.5, locale="id-ID")
        page = ctx.new_page()
        page.goto(url, wait_until="load"); page.wait_for_timeout(500)

        # --- A. MENYUSUI: baris ceklis + dua kartu makro ---
        page.evaluate(SETUP, {"nama": "Ny. Sinta", "dx": "-", "bb": 60, "hamil": False, "menyusui": True,
                              "bbsh": None, "uh": None, "p": 20, "l": 25, "periode": "1"})
        page.wait_for_timeout(300)
        snap_el(page, "#keb-menyusui-wrap", "09a_menyusui_ceklis.png")
        snap_el(page, "#keb-energy-result", "09b_menyusui_energi.png")
        snap_el(page, "#makro-result", "09_menyusui_kebutuhan.png")

        # --- B. HAMIL T1: dua kartu makro ---
        page.evaluate(SETUP, {"nama": "Ny. Ratna", "dx": "Kehamilan Trimester 1", "bb": 54.5, "hamil": True, "menyusui": False,
                              "bbsh": 53, "uh": 12, "p": 20, "l": 25})
        page.wait_for_timeout(300)
        snap_el(page, "#makro-result", "10_hamil_makro_dua_kartu.png")
        snap_el(page, "#keb-energy-result", "10b_hamil_energi.png")
        # antro tanpa ceklis menyusui (gambar 1)
        page.evaluate("() => { document.getElementById('acc-antro').classList.add('open'); }")
        page.wait_for_timeout(200)
        snap_el(page, "#antro-body", "07_hamil_step2_antro.png")

        ctx.close(); browser.close()
    httpd.shutdown()

if __name__ == "__main__":
    main()
