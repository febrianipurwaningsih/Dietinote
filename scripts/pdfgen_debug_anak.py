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
    holder.querySelectorAll("h2.sec, h3.sub, table, .kesimpulan, .dn-spacer, .gcell, .ttd-block").forEach(el => {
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
