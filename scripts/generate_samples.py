#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Dietinote — regenerate sample PDFs (Dewasa & Anak) + preview screenshots.
Serves the static app, injects a realistic sample state, calls the app's own
render/recommend logic, then prints to PDF via Chromium (print CSS).
"""
import http.server
import threading
import functools
import json
import os
from playwright.sync_api import sync_playwright

ROOT = "/home/z/my-project/download/dietinote"
OUT_PDF_DEWASA = "/home/z/my-project/download/Contoh_NCP_Dewasa_Dietinote.pdf"
OUT_PDF_ANAK = "/home/z/my-project/download/Contoh_NCP_Anak_Dietinote.pdf"
OUT_PDF_HAMIL = "/home/z/my-project/download/Contoh_NCP_Ibu_Hamil_Dietinote.pdf"
SHOT_DIR = "/home/z/my-project/download/preview_dietinote"
PORT = 8123
os.makedirs(SHOT_DIR, exist_ok=True)

def snap(page, name, full=False):
    """Hapus toast agar screenshot bersih, lalu ambil tangkapan."""
    page.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); window.scrollTo(0, 0); }")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{SHOT_DIR}/{name}", full_page=full)

# ---------------------------------------------------------------- HTTP server
def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

# ------------------------------------------------------------- state injection
DEWASA_SETUP = r"""
() => {
  const C = window.Calc, A = window.Assessment, P = window.Plan;
  window.App.start("dewasa");
  S.dietisien.nama = "Febriani Purwaningsih, S.Gz"; S.dietisien.kota = "Surabaya";
  S.pasien.nama = "Tn. Ahmad"; S.pasien.tglLahir = "1985-04-12"; S.pasien.jk = "L";
  S.pasien.telp = "0812-3456-7890"; S.pasien.alamat = "Jl. Pemuda No. 12, Surabaya";
  S.pasien.pekerjaan = "Karyawan"; S.pasien.tglKunjungan = "2026-12-03";
  S.pasien.diagnosis = "Diabetes Melitus Tipe 2";
  S.antro.bb = 78; S.antro.tb = 168; S.antro.hamil = false; S.antro.lila = null;
  S.keb.metode = "mifflin"; S.keb.bbPilihan = "auto"; S.keb.act = 1.2; S.keb.stress = 1.0;  S.keb.proteinMode = "pct"; S.keb.proteinPct = 15; S.keb.lemakPct = 30; S.keb.tambahan = [];
  const B = window.BIOCHEM;
  const mkB = (bd, value) => { const p = B.find(b => b.bd === bd && !b.sex);
    return { id: p.id, sexMatch: p.sex || null, name: p.name, bd: p.bd || "", value, unit: p.unit || "", rangeText: C.biochemRangeText(p), custom: false }; };
  S.biokimia = [ mkB("BD-1.5.1", 158), mkB("BD-1.7.1", 245) ];
  S.ttv = { sistolik: 145, diastolik: 92, rr: 18, nadi: 88, suhu: 37.1 };
  S.fisik = [ { code: "PD-1.1.5", label: "Mual", ada: true },
              { code: "PD-1.1.5", label: "Penurunan asupan makan", ada: true } ];
  const T = window.TKPI;
  const F = n => { const f = T.find(x => x.name === n); if (!f) throw new Error("TKPI tidak ditemukan: " + n); return f; };
  S.recall = [["Nasi", 350], ["Tahu, mentah", 50], ["Tempe kedelai + jagung", 50], ["Pisang ambon, segar", 100]]
    .map(([n, g]) => ({ food: F(n), grams: g }));
  S.ffq = [["Nasi", 150, 2, "hari"], ["Pisang ambon, segar", 50, 1, "hari"], ["Tahu, mentah", 50, 4, "minggu"],
           ["Susu sapi, segar", 100, 1, "hari"], ["Biskuit", 20, 1, "hari"]]
    .map(([n, g, fr, u]) => ({ food: F(n), grams: g, freq: fr, unit: u, dailyGrams: C.ffqDailyGrams(g, fr, u) }));
  S.ekologi = { aktivitas: "Kerja kantoran, jarang olahraga", merokok: false, alkohol: false, edukasi: "belum" };
  const d = C.drugMatch("metformin 500mg")[0];
  S.farmako = [{ nama: "metformin 500mg", matched: true, kelas: d.kelas, golongan: d.golongan, interaksi: d.interaksi, gizi: d.gizi }];
  S.preskripsi.jenis = "Diet Diabetes Mellitus";
  A.render();
  Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
  P.fillDiet("Diet Diabetes Mellitus");
  P.recommendDiagnosis();
  P.recommendIntervensi(true);
  P.recommendMonev(true);
  window.App.renderIdentitas();
  const keb = A.kebutuhan(), mk = A.makroHasil();
  return { energi: keb && Math.round(keb.energy), protein: mk && mk.protein,
           recall: C.foodTotals(S.recall, false), ffq: C.foodTotals(S.ffq, true), diag: S.diagnosis.length };
}
"""

ANAK_SETUP = r"""
() => {
  const C = window.Calc, A = window.Assessment, P = window.Plan;
  window.App.start("anak");
  S.dietisien.nama = "Febriani Purwaningsih, S.Gz"; S.dietisien.kota = "Bandung";
  S.pasien.nama = "An. Rania Putri"; S.pasien.tglLahir = "2024-08-15"; S.pasien.jk = "P";
  S.pasien.telp = "0812-9876-5432"; S.pasien.alamat = "Jl. Merdeka No. 10, Bandung";
  S.pasien.pekerjaan = "-"; S.pasien.tglKunjungan = "2026-12-02";
  S.pasien.diagnosis = "Gizi kurang (wasted) + ISPA";
  S.antro.bb = 7.2; S.antro.tb = 72;
  S.anak.caraUkur = "telentang"; S.anak.edema = false;
  /* cari LK & LILA yang menghasilkan z-score mendekati LK/U -3,29 dan LILA/U -2,17 */
  let bestLK = null, dLK = 99, bestLILA = null, dLILA = 99;
  for (let v = 40; v <= 50; v += 0.1){
    const z = C.zScoreAll("P", 27, 7.2, 72, "telentang", false, +v.toFixed(1), null).find(z => z.index === "LK/U");
    if (z){ const d = Math.abs(z.z - (-3.29)); if (d < dLK){ dLK = d; bestLK = +v.toFixed(1); } }
  }
  for (let v = 11; v <= 14; v += 0.1){
    const z = C.zScoreAll("P", 27, 7.2, 72, "telentang", false, bestLK, +v.toFixed(1)).find(z => z.index === "LILA/U");
    if (z){ const d = Math.abs(z.z - (-2.17)); if (d < dLILA){ dLILA = d; bestLILA = +v.toFixed(1); } }
  }
  S.anak.lk = bestLK; S.anak.lila = bestLILA;
  S.keb.metode = "eer"; S.keb.eerAF = 1.0; S.keb.giziBurukUsed = false;
  S.keb.proteinMode = "pct"; S.keb.proteinPct = 15; S.keb.lemakPct = 30; S.keb.tambahan = [];
  const B = window.BIOCHEM;
  const p = B.find(b => b.id === "hb" && b.sex === "P");
  S.biokimia = [{ id: p.id, sexMatch: p.sex || null, name: p.name, bd: p.bd || "", value: 10.5, unit: p.unit || "", rangeText: C.biochemRangeText(p), custom: false }];
  S.ttv = { sistolik: 92, diastolik: 58, rr: 28, nadi: 120, suhu: 37.2 };
  S.fisik = [ { code: "PD-1.1.5", label: "Mual", ada: true },
              { code: "PD-1.1.4", label: "Penurunan massa otot (wasting)", ada: true } ];
  const T = window.TKPI;
  const F = n => { const f = T.find(x => x.name === n); if (!f) throw new Error("TKPI tidak ditemukan: " + n); return f; };
  S.recall = [["Nasi tim", 150], ["Susu sapi, segar", 100], ["Telur ayam kampung, segar", 25], ["Pisang ambon, segar", 50]]
    .map(([n, g]) => ({ food: F(n), grams: g }));
  S.ffq = [];
  S.ekologi = { aktivitas: "Bermain di rumah, asupan sulit", merokok: true, rokokOleh: "Ayah", rokokLama: "2 tahun", edukasi: "belum" };
  S.farmako = [];
  S.preskripsi.jenis = "Diet Anak Gizi Kurang";
  A.render();
  Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
  P.fillDiet("Diet Anak Gizi Kurang");
  P.recommendDiagnosis();
  P.recommendIntervensi(true);
  P.recommendMonev(true);
  window.App.renderIdentitas();
  const keb = A.kebutuhan(), mk = A.makroHasil();
  const zs = C.zScoreAll("P", 27, 7.2, 72, "telentang", false, bestLK, bestLILA);
  return { energi: keb && Math.round(keb.energy), protein: mk && mk.protein,
           lk: bestLK, lila: bestLILA, zscore: zs.map(z => z.index + " " + z.z),
           recall: C.foodTotals(S.recall, false), diag: S.diagnosis.length };
}
"""

HAMIL_SETUP = r"""
() => {
  const C = window.Calc, A = window.Assessment, P = window.Plan;
  window.App.start("dewasa");
  S.dietisien.nama = "Febriani Purwaningsih, S.Gz"; S.dietisien.kota = "Surabaya";
  S.pasien.nama = "Ny. Ratna"; S.pasien.tglLahir = "1993-05-10"; S.pasien.jk = "P";
  S.pasien.telp = "0813-2211-9080"; S.pasien.alamat = "Jl. Melati No. 5, Surabaya";
  S.pasien.pekerjaan = "Ibu rumah tangga"; S.pasien.tglKunjungan = "2026-12-03";
  S.pasien.diagnosis = "Kehamilan Trimester 2 (usia kehamilan 27 minggu)";
  S.antro.bb = 58; S.antro.tb = 155;
  S.antro.hamil = true; S.antro.trimester = "2"; S.antro.usiaHamil = 27;
  S.antro.bbSebelumHamil = 52; S.antro.lila = 23.0; S.antro.menyusui = false;
  S.keb.metode = "mifflin"; S.keb.bbPilihan = "auto"; S.keb.act = 1.375; S.keb.stress = 1.0;
  S.keb.proteinMode = "pct"; S.keb.proteinPct = 15; S.keb.lemakPct = 30; S.keb.tambahan = [];
  S.biokimia = [];
  S.ttv = { sistolik: 110, diastolik: 70, rr: 18, nadi: 84, suhu: 36.7 };
  S.fisik = [ { code: "PD-1.1.5", label: "Mual", ada: true } ];
  const T = window.TKPI;
  const F = n => { const f = T.find(x => x.name === n); if (!f) throw new Error("TKPI tidak ditemukan: " + n); return f; };
  S.recall = [["Nasi", 200], ["Telur ayam kampung, segar", 50], ["Tempe kedelai + jagung", 50], ["Susu sapi, segar", 200], ["Pisang ambon, segar", 100]]
    .map(([n, g]) => ({ food: F(n), grams: g }));
  S.ffq = [["Susu sapi, segar", 200, 2, "hari"], ["Telur ayam kampung, segar", 50, 1, "hari"], ["Ikan bandeng, segar", 50, 2, "minggu"]]
    .map(([n, g, fr, u]) => ({ food: F(n), grams: g, freq: fr, unit: u, dailyGrams: C.ffqDailyGrams(g, fr, u) }));
  S.ekologi = { aktivitas: "Aktivitas rumah tangga ringan", merokok: false, alkohol: false, edukasi: "belum" };
  S.farmako = [];
  S.preskripsi.jenis = "Diet Ibu Hamil";
  A.render();
  Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
  P.fillDiet("Diet Ibu Hamil");
  const kb = A.kebutuhan(), mk0 = A.makroHasil();
  S.preskripsi.tujuan = `Memenuhi kebutuhan energi dan zat gizi ibu selama kehamilan trimester 2 guna mendukung pertumbuhan dan perkembangan janin serta menjaga kesehatan ibu.`;
  S.preskripsi.prinsip = `Energi dan zat gizi seimbang dengan tambahan AKG 2019 kehamilan trimester 2 (energi +300 kkal; protein +10 g; lemak +2,3 g; karbohidrat +40 g); makanan bervariasi dari berbagai kelompok; asupan cairan dan serat cukup; batasi gula sederhana dan lemak jenuh.`;
  S.preskripsi.syarat = `Energi ${Calc.fmtInt(kb.energy)} kkal/hari; protein ${Calc.fmt(mk0.protein)} g; lemak ${Calc.fmt(mk0.lemak)} g; karbohidrat ${Calc.fmt(mk0.karbo)} g; diberikan dalam 3 makan utama dan 2\u20133 selingan.`;
  P.recommendDiagnosis();
  P.recommendIntervensi(true);
  P.recommendMonev(true);
  window.App.renderIdentitas();
  const keb = A.kebutuhan(), mk = A.makroHasil();
  const info = A.hamilMenyusuiInfo();
  return { energi: keb && Math.round(keb.energy), protein: mk && mk.protein,
           bbih: C.bbih(155, 27).bbih, imtAwal: C.imt(52, 155),
           tambahan: info && info.add, recall: C.foodTotals(S.recall, false), diag: S.diagnosis.length };
}
"""

def main():
    httpd = serve()
    url = f"http://127.0.0.1:{PORT}/index.html"
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        base_ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")

        # ---------------- screenshots: welcome (fresh) ----------------
        page = base_ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOT_DIR}/01_welcome.png", full_page=True)

        # ---------------- DEWASA ----------------
        info = page.evaluate(DEWASA_SETUP)
        print("DEWASA:", json.dumps(info, ensure_ascii=False))
        page.wait_for_timeout(400)
        page.evaluate("() => App.go(2)")
        page.wait_for_timeout(500)
        snap(page, "02_step2_assessment.png")
        page.evaluate("() => App.go(3)")
        page.wait_for_timeout(500)
        snap(page, "03_step3_diagnosis.png", full=True)
        page.evaluate("() => App.go(7)")
        page.wait_for_timeout(900)
        snap(page, "04_step7_preview.png")
        # crop: section III. Diagnosis pada pratinjau dokumen
        page.evaluate("""() => {
          const heads = [...document.querySelectorAll('#preview-shell h2')];
          const h = heads.find(x => /III\\.\\s*Diagnosis/i.test(x.textContent));
          if (h) h.scrollIntoView({block:'start'});
        }""")
        page.wait_for_timeout(600)
        page.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); }")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOT_DIR}/05_step7_pes_sentence.png")
        # verifikasi format kalimat PES (P bold)
        pes_html = page.evaluate("""() => {
          Pdf._preparePrintRoot();
          const ol = document.querySelector('#print-root .pes-list');
          return ol ? ol.innerHTML : "PES LIST NOT FOUND";
        }""")
        print("PES_HTML:", pes_html[:600].replace("\n", " "))
        page.evaluate("() => Pdf._preparePrintRoot()")
        page.pdf(path=OUT_PDF_DEWASA, format="A4", print_background=True, prefer_css_page_size=True)
        print("PDF dewasa OK")

        # ---------------- ANAK (fresh context) ----------------
        ctx2 = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")
        page2 = ctx2.new_page()
        page2.on("pageerror", lambda e: errors.append("anak: " + str(e)))
        page2.goto(url, wait_until="load")
        page2.wait_for_timeout(300)
        info2 = page2.evaluate(ANAK_SETUP)
        print("ANAK:", json.dumps(info2, ensure_ascii=False))
        page2.wait_for_timeout(400)
        page2.evaluate("() => App.go(2)")
        page2.wait_for_timeout(600)
        snap(page2, "06_anak_step2_zscore.png")
        page2.evaluate("() => App.go(7)")
        page2.wait_for_timeout(900)
        page2.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); Pdf._preparePrintRoot(); }")
        page2.wait_for_timeout(300)
        page2.pdf(path=OUT_PDF_ANAK, format="A4", print_background=True, prefer_css_page_size=True)
        print("PDF anak OK")

        # ---------------- IBU HAMIL (fresh context) ----------------
        ctx3 = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")
        page3 = ctx3.new_page()
        page3.on("pageerror", lambda e: errors.append("hamil: " + str(e)))
        page3.goto(url, wait_until="load")
        page3.wait_for_timeout(300)
        info3 = page3.evaluate(HAMIL_SETUP)
        print("HAMIL:", json.dumps(info3, ensure_ascii=False))
        page3.wait_for_timeout(400)
        page3.evaluate("() => App.go(2)")
        page3.wait_for_timeout(600)
        snap(page3, "07_hamil_step2_antro.png")
        page3.evaluate("() => App.go(7)")
        page3.wait_for_timeout(900)
        # crop: bagian rincian perhitungan kebutuhan gizi (tambahan kehamilan)
        page3.evaluate("""() => {
          const heads = [...document.querySelectorAll('#preview-shell h2')];
          const h = heads.find(x => /VII\\.\\s*Rincian/i.test(x.textContent));
          if (h) h.scrollIntoView({block:'start'});
        }""")
        page3.wait_for_timeout(600)
        page3.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); }")
        page3.wait_for_timeout(300)
        page3.screenshot(path=f"{SHOT_DIR}/08_hamil_rincian.png")
        rincian_txt = page3.evaluate("""() => {
          const r = document.querySelector('#preview-shell .rincian');
          return r ? r.innerText : "RINCIAN NOT FOUND";
        }""")
        print("RINCIAN_HAMIL:", " | ".join(rincian_txt.split("\\n")[:14]))
        page3.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); Pdf._preparePrintRoot(); }")
        page3.wait_for_timeout(300)
        page3.pdf(path=OUT_PDF_HAMIL, format="A4", print_background=True, prefer_css_page_size=True)
        print("PDF ibu hamil OK")

        if errors:
            print("PAGE ERRORS:", errors)
        base_ctx.close(); ctx2.close()
        browser.close()
    httpd.shutdown()

if __name__ == "__main__":
    main()
