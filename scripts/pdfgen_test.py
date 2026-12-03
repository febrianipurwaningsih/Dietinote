#!/usr/bin/env python3
"""Reproduce Dietinote PDF download, save the PDF, and analyze page quality.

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
  App.start("dewasa");
  S.mode = "dewasa";
  S.dietisien = { nama: "Febriani Purwaningsih, S.Gz", kota: "Bandung" };
  Object.assign(S.pasien, { nama: "bcdbjd", tglLahir: "1991-07-07", jk: "P",
    telp: "09898989", alamat: "sbdjsbdk", pekerjaan: "vbvujhdbj",
    tglKunjungan: "2026-12-03", diagnosis: "oiwhfioew" });
  Object.assign(S.antro, { bb: 60, tb: 154, hamil: true, lila: 29,
    bbSebelumHamil: 51, trimester: "2", usiaHamil: 20, menyusui: false });
  Object.assign(S.keb, { metode: "mifflin", act: 1.375, stress: 1.0,
    proteinMode: "pct", proteinPct: 20, lemakPct: 25 });
  S.biokimia = [
    { id: "hb", sexMatch: "P", name: "Hemoglobin (Hb)", bd: "BD-1.10.1", value: 10.5, unit: "g/dL", rangeText: "12 - 15.5", custom: false },
    { id: "gdp", sexMatch: null, name: "Gula Darah Puasa", bd: "BD-1.10.7", value: 95, unit: "mg/dL", rangeText: "70 - 100", custom: false },
    { id: "alb", sexMatch: null, name: "Albumin", bd: "BD-1.10.8", value: 3.9, unit: "g/dL", rangeText: "3.5 - 5.2", custom: false }
  ];
  Object.assign(S.ttv, { sistolik: 110, diastolik: 70, rr: 18, nadi: 80, suhu: 36.5 });
  const food = (n, e, p, l, k) => ({ nama: n, energi: e, protein: p, lemak: l, karbohidrat: k, serat: 1.5 });
  S.recall = [
    { food: food("Nasi putih", 180, 3.5, 0.3, 40), grams: 200 },
    { food: food("Ayam goreng", 250, 22, 15, 8), grams: 100 },
    { food: food("Sayur bayam", 40, 3, 0.5, 6), grams: 100 },
    { food: food("Pisang", 90, 1.2, 0.4, 23), grams: 120 },
    { food: food("Tahu", 80, 8, 4.8, 1.9), grams: 100 }
  ];
  S.ffq = [
    { food: food("Nasi putih", 180, 3.5, 0.3, 40), dailyGrams: 300 },
    { food: food("Telur ayam", 155, 12.6, 10.6, 1.1), dailyGrams: 60 },
    { food: food("Susu kental manis", 321, 8.1, 8.7, 54.8), dailyGrams: 30 }
  ];
  S.sum.antro.text = "BB 60 kg, TB 154 cm, IMT awal (BB sebelum hamil) 21,5 kg/m2 (normal).\nIbu hamil trimester II dengan usia kehamilan 20 minggu.\nBBIH 55,6 kg; kenaikan BB terkendali.";
  S.sum.biokimia.text = "Hb 10,5 g/dL (rendah) menunjukkan anemia ringan pada ibu hamil.\nGDP dan albumin dalam batas normal.";
  S.sum.fisik.text = "TD 110/70 mmHg, nadi 80x/menit, RR 18x/menit, suhu 36,5 derajat C. Keadaan umum baik.";
  S.sum.dietary.text = "Energi recall 24 jam di bawah kebutuhan. Asupan protein hewani rendah, frekuensi makan belum teratur.";
  S.sum.ekologi.text = "Ibu rumah tangga, aktivitas ringan, tidak merokok, tidak mengonsumsi alkohol, belum pernah mendapat edukasi gizi.";
  S.sum.farmako.text = "Tidak ada obat yang dikonsumsi saat ini.";
  S.diagnosis = [
    { code: "NC-2.2", pLabel: "Asupan protein tidak adequat", etiologi: "asupan protein hewani yang rendah", tanda: "konsumsi protein 45% dari kebutuhan" },
    { code: "NI-1.3", pLabel: "Risiko ketidakcukupan zat besi", etiologi: "anemia ringan pada kehamilan", tanda: "Hb 10,5 g/dL" }
  ];
  S.intervensi = [
    { code: "ND-1.2", title: "Peningkatan asupan protein hewani", teks: "Anjurkan konsumsi lauk hewani 2 porsi per hari (telur, ikan, ayam) dan susu 1 gelas per hari." },
    { code: "ND-3.1", title: "Edukasi gizi", teks: "Edukasi pemilihan sumber zat besi dan vitamin C untuk meningkatkan absorpsi besi; berikan contoh menu." }
  ];
  S.monev = [
    { code: "ND-1.2", label: "Asupan protein hewani", target: "Konsumsi protein hewani 2 porsi/hari\nProtein total 88 g/hari", metode: "Recall 24 jam dan food record 3 hari\nKunjungan ulang 2 minggu" },
    { code: "ND-3.1", label: "Pengetahuan gizi", target: "Hb naik menjadi > 11 g/dL\nSkor pengetahuan gizi meningkat", metode: "Cek laboratorium Hb bulan berikutnya\nKuesioner pengetahuan gizi" }
  ];
  Object.assign(S.preskripsi, {
    jenis: "Diet Ibu Hamil Trimester II",
    tujuan: "1. Memenuhi kebutuhan energi dan zat gizi ibu hamil trimester II\n2. Memperbaiki status zat besi\n3. Menjaga kenaikan berat badan sesuai target",
    prinsip: "1. Energi cukup sesuai kebutuhan\n2. Protein hewani cukup\n3. Zat besi dan asam folat ditingkatkan",
    syarat: "1. Makan 3x makan utama + 2x selingan\n2. Lauk hewani minimal 2 porsi per hari\n3. Konsumsi sumber vitamin C"
  });
  return "state ok";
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
