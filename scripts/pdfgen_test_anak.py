#!/usr/bin/env python3
"""Reproduce Dietinote ANAK-mode PDF test, and analyze page quality.

Usage: python3 pdfgen_test.py [tag]
Serves download/dietinote on 127.0.0.1:8791, injects the same patient data as
the user's reported case, calls Pdf.downloadPDF(), captures the download,
then renders pages and reports ink coverage per page.
"""
import http.server, socketserver, threading, os, sys, subprocess, glob

ROOT = "/home/z/my-project/download/dietinote"
PORT = 8917  # updated to avoid conflicts with zombie processes
OUT = "/tmp/pdf_test"  # artifacts kept per tag below
TAG = sys.argv[1] if len(sys.argv) > 1 else "run"

STATE_JS = r"""
() => {
  App.start("anak");
  S.mode = "anak";
  S.dietisien = { nama: "Febriani Purwaningsih, S.Gz", kota: "Bandung" };
  Object.assign(S.pasien, { nama: "An. Putri P.", tglLahir: "2024-08-15", jk: "P",
    telp: "081234567890", alamat: "Jl. Melati No. 5",
    tglKunjungan: "2026-12-03", diagnosis: "Gizi kurang (underweight)" });
  Object.assign(S.antro, { bb: 9.2, tb: 82, hamil: false, lila: 13.5 });
  Object.assign(S.anak, { caraUkur: "telentang", lila: 13.5, lk: 46, edema: false, klinisLain: "" });
  Object.assign(S.keb, { metode: "eer", eerAF: 1.0, proteinPct: 15, lemakPct: 35, gbCairanPerKg: 150 });
  S.biokimia = [
    { id: "hb", name: "Hemoglobin (Hb)", bd: "BD-1.10.1", value: 10.8, unit: "g/dL", rangeText: "11 - 14" },
    { id: "alb", name: "Albumin", bd: "BD-1.10.8", value: 3.4, unit: "g/dL", rangeText: "3.5 - 5.2" }
  ];
  Object.assign(S.ttv, { sistolik: 90, diastolik: 60, rr: 28, nadi: 120, suhu: 36.8 });
  const food = (n, e, p, l, k) => ({ nama: n, energi: e, protein: p, lemak: l, karbohidrat: k, serat: 1.5 });
  S.recall = [
    { food: food("Bubur nasi", 120, 2.8, 1.0, 25), grams: 200 },
    { food: food("Telur ayam", 155, 12.6, 10.6, 1.1), grams: 50 },
    { food: food("Susu formula", 70, 1.7, 3.5, 8), grams: 200 },
    { food: food("Pisang", 90, 1.2, 0.4, 23), grams: 80 }
  ];
  S.ffq = [
    { food: food("Bubur nasi", 120, 2.8, 1.0, 25), dailyGrams: 250 },
    { food: food("Susu formula", 70, 1.7, 3.5, 8), dailyGrams: 400 }
  ];
  S.sum.antro.text = "BB 9,2 kg (BB/U -2,1 SD gizi kurang), PB 82 cm, LILA 13,5 cm.";
  S.sum.biokimia.text = "Hb 10,8 g/dL sedikit rendah; albumin 3,4 g/dL sedikit rendah.";
  S.sum.fisik.text = "KU tampak baik, kesadaran compos mentis.";
  S.sum.dietary.text = "Asupan energi 78% kebutuhan, asupan protein cukup.";
  S.sum.ekologi.text = "Anak dirawat bersama nenek, kebersihan makanan kurang terjaga.";
  S.sum.farmako.text = "Tidak ada obat.";
  S.diagnosis = [
    { code: "NC-3.1", pLabel: "Berat badan tidak sesuai dengan tinggi/ukuran", etiologi: "asupan makanan yang tidak adekuat", tanda: "BB/U -2,1 SD" }
  ];
  S.intervensi = [
    { code: "ND-1.1", title: "Modifikasi diet", teks: "Berikan makanan padat gizi 3x makan utama dan 2x selingan per hari." },
    { code: "E-1.1", title: "Edukasi pengasuh", teks: "Edukasi ibu/nenek mengenai hidangan bergizi seimbang dan kebersihan makanan." }
  ];
  S.monev = [
    { code: "ND-1.1", label: "Asupan energi", target: "Energi 100% kebutuhan", metode: "Recall 24 jam tiap kunjungan" },
    { code: "ND-1.1", label: "Berat badan", target: "Kenaikan BB 0,3 kg/bulan", metode: "Timbang BB dengan alat sama" }
  ];
  Object.assign(S.preskripsi, { jenis: "Diet Anak Gizi Kurang",
    tujuan: "1. Meningkatkan asupan energi dan zat gizi\n2. Mencapai pertumbuhan optimal",
    prinsip: "1. Energi padat gizi\n2. Frekuensi makan sering",
    syarat: "1. 3 makan utama + 2 selingan\n2. Tekstur sesuai usia" });
  return "state anak ok";
}
"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    os.chdir(ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), Q)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

def main():
    global OUT
    OUT = f"/tmp/pdf_test_{TAG}"
    httpd = serve()
    vw, vh = (int(x) for x in (sys.argv[2].split("x") if len(sys.argv) > 2 else ["1280", "900"]))
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch()
            ctx = b.new_context(viewport={"width": vw, "height": vh}, accept_downloads=True)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{PORT}/index.html")
            page.wait_for_function("typeof App === 'object' && typeof Pdf === 'object' && typeof Calc === 'object'", timeout=15000)
            page.wait_for_timeout(600)
            if len(sys.argv) > 3 and sys.argv[3] == "scroll":
                page.evaluate("window.scrollTo(0, 3000)")
                page.wait_for_timeout(200)
            print("state:", page.evaluate(STATE_JS))
            with page.expect_download(timeout=180000) as dl:
                page.evaluate("Pdf.downloadPDF()")
            d = dl.value
            os.makedirs(OUT, exist_ok=True)
            for old in glob.glob(OUT + "/*.pdf"):
                os.remove(old)
            path = os.path.join(OUT, d.suggested_filename)
            d.save_as(path)
            print("saved:", path)
            if errors:
                print("PAGE ERRORS:", *errors[:5], sep="\n  ")
            b.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    pdf = glob.glob(OUT + "/*.pdf")[0]
    subprocess.run(["rm", "-rf", OUT + "/render"], check=False)
    os.makedirs(OUT + "/render", exist_ok=True)
    subprocess.run(["pdftoppm", "-r", "60", "-jpeg", "-jpegopt", "quality=60", pdf, OUT + "/render/p"], check=True)
    from PIL import Image
    import numpy as np
    pages = sorted(glob.glob(OUT + "/render/*.jpg"))
    print(f"\n=== {TAG}: {len(pages)} pages ===")
    for f in pages:
        a = np.array(Image.open(f).convert("L"))
        ink = (a < 245).mean()
        rows = np.where((a < 245).any(axis=1))[0]
        cols = np.where((a < 245).any(axis=0))[0]
        bb = f"rows {rows[0]}-{rows[-1]}/{a.shape[0]} cols {cols[0]}-{cols[-1]}/{a.shape[1]}" if len(rows) else "EMPTY"
        flag = "  <<< NEARLY BLANK" if ink < 0.005 else ""
        print(f"{os.path.basename(f)}: ink={ink:.3f}  {bb}{flag}")

if __name__ == "__main__":
    main()
