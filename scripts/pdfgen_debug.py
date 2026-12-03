#!/usr/bin/env python3
"""Debug pagination: dump element positions + spacers in the export holder."""
import http.server, socketserver, threading, os, sys
ROOT = "/home/z/my-project/download/dietinote"
PORT = 8921
os.chdir(ROOT)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), Q)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

DEBUG_JS = r"""
() => {
  App.start("dewasa");
  S.mode = "dewasa";
  Object.assign(S.pasien, { nama: "bcdbjd", tglLahir: "1991-07-07", jk: "P",
    telp: "09898989", alamat: "sbdjsbdk", pekerjaan: "vbvujhdbj",
    tglKunjungan: "2026-12-03", diagnosis: "oiwhfioew" });
  Object.assign(S.antro, { bb: 60, tb: 154, hamil: true, lila: 29,
    bbSebelumHamil: 51, trimester: "2", usiaHamil: 20, menyusui: false });
  Object.assign(S.keb, { metode: "mifflin", act: 1.375, proteinPct: 20, lemakPct: 25 });
  S.biokimia = [
    { id: "hb", name: "Hemoglobin (Hb)", bd: "BD-1.10.1", value: 10.5, unit: "g/dL", rangeText: "12 - 15.5" },
    { id: "gdp", name: "Gula Darah Puasa", bd: "BD-1.10.7", value: 95, unit: "mg/dL", rangeText: "70 - 100" },
    { id: "alb", name: "Albumin", bd: "BD-1.10.8", value: 3.9, unit: "g/dL", rangeText: "3.5 - 5.2" }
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
  S.sum.antro.text = "BB 60 kg, TB 154 cm, IMT awal 21,5 normal.";
  S.sum.biokimia.text = "Hb 10,5 g/dL rendah.";
  S.sum.fisik.text = "TD 110/70 mmHg, keadaan umum baik.";
  S.sum.dietary.text = "Energi recall 24 jam di bawah kebutuhan.";
  S.sum.ekologi.text = "Ibu rumah tangga, aktivitas ringan.";
  S.sum.farmako.text = "Tidak ada obat.";
  S.diagnosis = [
    { code: "NC-2.2", pLabel: "Asupan protein tidak adequat", etiologi: "asupan protein hewani rendah", tanda: "konsumsi protein 45% dari kebutuhan" },
    { code: "NI-1.3", pLabel: "Risiko ketidakcukupan zat besi", etiologi: "anemia ringan pada kehamilan", tanda: "Hb 10,5 g/dL" }
  ];
  S.intervensi = [
    { code: "ND-1.2", title: "Peningkatan asupan protein hewani", teks: "Anjurkan konsumsi lauk hewani 2 porsi per hari." },
    { code: "ND-3.1", title: "Edukasi gizi", teks: "Edukasi pemilihan sumber zat besi dan vitamin C." }
  ];
  S.monev = [
    { code: "ND-1.2", label: "Asupan protein hewani", target: "Konsumsi protein hewani 2 porsi/hari", metode: "Recall 24 jam" },
    { code: "ND-3.1", label: "Pengetahuan gizi", target: "Hb naik menjadi > 11 g/dL", metode: "Cek laboratorium Hb" }
  ];
  Object.assign(S.preskripsi, { jenis: "Diet Ibu Hamil Trimester II",
    tujuan: "1. Memenuhi kebutuhan energi\n2. Memperbaiki status zat besi",
    prinsip: "1. Energi cukup\n2. Protein hewani cukup",
    syarat: "1. Makan 3x makan utama + 2x selingan\n2. Lauk hewani minimal 2 porsi" });

  /* replikasi langkah downloadPDF sampai sebelum html2pdf */
  Pdf._preparePrintRoot();
  Pdf._fixHtml2pdfGeometry();
  const root = document.getElementById("print-root");
  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-9999px;top:0;width:215mm;background:#fff";
  const clone = root.querySelector(".doc").cloneNode(true);
  clone.querySelectorAll(".page-foot").forEach(el => el.remove());
  const page = clone.querySelector(".doc-page");
  if (page) page.style.padding = "0 25.4mm";
  holder.appendChild(clone);
  document.body.appendChild(holder);

  const dump = (label) => {
    const base = holder.getBoundingClientRect().top;
    const out = { label, base, items: [] };
    holder.querySelectorAll("h2.sec, h3.sub, table, .kesimpulan, .dn-spacer").forEach(el => {
      const r = el.getBoundingClientRect();
      const t = el.textContent.trim().slice(0, 34).replace(/\s+/g, " ");
      out.items.push({
        tag: el.tagName + (el.className ? "." + el.className.split(" ")[0] : ""),
        text: t,
        top: Math.round(r.top - base),
        h: Math.round(r.height),
        page: Math.floor((r.top - base) / 1020) + 1
      });
    });
    return out;
  };
  const before = dump("before");
  Pdf._preparePagination(holder);
  const after = dump("after");
  holder.remove();
  return { before, after };
}
"""

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    page.goto(f"http://127.0.0.1:{PORT}/index.html")
    page.wait_for_function("typeof App === 'object' && typeof Pdf === 'object'", timeout=15000)
    page.wait_for_timeout(500)
    res = page.evaluate(DEBUG_JS)
    for phase in ("before", "after"):
        print(f"===== {phase} =====")
        for it in res[phase]["items"]:
            print(f'  p{it["page"]}  top={it["top"]:>5}  h={it["h"]:>4}  {it["tag"]:<22} {it["text"]}')
    b.close()
httpd.shutdown(); httpd.server_close()
