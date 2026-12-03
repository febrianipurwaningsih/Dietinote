#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Patch pdf.js Dietinote — F4, footer tiap halaman, kop, PES bold, ekologi anak."""
import sys

PATH = "/home/z/my-project/download/dietinote/assets/js/pdf.js"
src = open(PATH, encoding="utf-8").read()
fails = []

def replace_span(start_anchor, end_anchor, new, include_end=True):
    global src
    i = src.find(start_anchor)
    if i < 0:
        fails.append(f"START NOT FOUND: {start_anchor[:70]!r}")
        return
    j = src.find(end_anchor, i + len(start_anchor))
    if j < 0:
        fails.append(f"END NOT FOUND: {end_anchor[:70]!r}")
        return
    if include_end:
        j += len(end_anchor)
    src = src[:i] + new + src[j:]

def replace(old, new, count=1):
    global src
    n = src.count(old)
    if n < count:
        fails.append(f"NOT FOUND ({n}/{count}): {old[:70]!r}")
        return
    src = src.replace(old, new, count)

# ------------------------------------------------------------- 1. KOP: hapus logo & nama pasien
replace_span('  /* ---------- KOP ---------- */\n  const kop = `', '</div>`;\n\n  /* ---------- I. IDENTITAS',
'''  /* ---------- KOP ---------- */
  const kop = `
  <div class="doc-kop">
    <div class="kop-title">
      <h1>NUTRITION CARE PROCESS (NCP)</h1>
      <div class="kop-sub">Proses Asuhan Gizi Terstandar (PAGT) \\u2014 Laporan Asuhan Gizi <b>${anak ? "Anak" : "Dewasa"}</b></div>
    </div>
    <div class="kop-meta">
      <div><b>Tanggal Kunjungan:</b><br>${this.tglID(p.tglKunjungan)}</div>
    </div>
  </div>`;

  /* ---------- I. IDENTITAS''')

# ------------------------------------------------------------- 2. antro anak: hapus baris kondisi klinis
replace('    if (S.anak.klinisLain) antroRows += `<tr><td><b>Kondisi klinis</b></td><td colspan="2">${this.esc(S.anak.klinisLain)}</td></tr>`;\n', '')

# ------------------------------------------------------------- 3. Ekologi tabel
replace_span('  /* ekologi */\n  const e = S.ekologi;', '  </table>`;',
'''  /* ---------- ekologi ---------- */
  const e = S.ekologi;
  const ekologiTbl = `
  <table class="pair-table">
    ${anak ? "" : `<tr><td class="k">Pekerjaan <span class="lbl-code">CH-3.1.6</span></td><td>: ${this.esc(S.pasien.pekerjaan || "-")}</td></tr>`}
    <tr><td class="k">Aktivitas Sehari-hari <span class="lbl-code">CH-1.1.10</span></td><td>: ${this.esc(e.aktivitas || "-")}</td></tr>
    ${anak
      ? `<tr><td class="k">Riwayat Paparan Asap Rokok <span class="lbl-code">CH-1.1.8</span></td><td>: ${e.merokok ? "Ada (+)" : "Tidak ada (\\u2013)"}${e.merokok && (e.rokokOleh || e.rokokLama) ? ` \\u2014 perokok: ${this.esc(e.rokokOleh || "-")}; lama terpapar: ${this.esc(e.rokokLama || "-")}` : ""}</td></tr>`
      : `<tr><td class="k">Riwayat Merokok <span class="lbl-code">CH-1.1.8</span></td><td>: ${e.merokok ? "Ada (+)" : "Tidak ada (\\u2013)"}</td></tr>
    <tr><td class="k">Riwayat Alkohol <span class="lbl-code">FH-1.4.1</span></td><td>: ${e.alkohol ? "Ada (+)" : "Tidak ada (\\u2013)"}</td></tr>`}
    <tr><td class="k">Riwayat Edukasi Gizi <span class="lbl-code">FH-2.1.2.2</span></td><td>: ${e.edukasi === "sudah" ? "Sudah pernah" : "Belum pernah"}</td></tr>
  </table>`;''')

# ------------------------------------------------------------- 4. PES: bold hanya kode + nama problem
replace('''    let out = x.pLabel
      ? `${this.esc(x.code || "-")} <b>${this.esc(x.pLabel)}</b>`
      : `<b>${this.esc(x.code || "Diagnosis gizi")}</b>`;''',
'''    let out = x.pLabel
      ? `<b>${this.esc(x.code || "-")} ${this.esc(x.pLabel)}</b>`
      : `<b>${this.esc(x.code || "Diagnosis gizi")}</b>`;''')

# ------------------------------------------------------------- 5. doc-foot -> page-foot (footer setiap halaman)
replace('<div class="doc-foot"><span>Dokumen ini dihasilkan dengan Dietinote \\u2014 Website NCP Digital 2026</span><span>NCP ${anak ? "Anak" : "Dewasa"}</span></div>`;',
        '<div class="page-foot"><span>Dokumen ini dihasilkan dengan Dietinote \\u2014 Website NCP Digital 2026</span><span>NCP ${anak ? "Anak" : "Dewasa"}</span></div>`;')
replace('''      ${rincian}
      ${grafik}
      ${ttd}
    </div>
  </div>`;''',
'''      ${rincian}
      ${grafik}
      ${ttd}
      ${foot}
    </div>
  </div>`;''')

# ------------------------------------------------------------- 6. renderPreview: lebar F4 (215mm ~ 813px)
replace('''  const w = Math.max(320, shell.clientWidth - 44);
  const scale = Math.min(1, w / 794);
  doc.style.width = "794px";''',
'''  const w = Math.max(320, shell.clientWidth - 44);
  const scale = Math.min(1, w / 813);
  doc.style.width = "813px";''')

# ------------------------------------------------------------- 7. html2pdf: F4 + margin + footer tiap halaman
replace('''  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;background:#fff;z-index:-1";''',
'''  const holder = document.createElement("div");
  holder.className = "pdf-export"; /* menyembunyikan .page-foot pada render canvas */
  holder.style.cssText = "position:fixed;left:-9999px;top:0;width:813px;background:#fff;z-index:-1";''')

replace('''    await html2pdf().set({
      margin: [8, 8, 10, 8],
      filename: this.filename(),
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true, windowWidth: 794 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: [".sec-block", "tr", ".pes-item", ".gcell"] }
    }).from(holder.querySelector(".doc")).save();
    UI.toast("PDF berhasil diunduh", true);''',
'''    await html2pdf().set({
      margin: [30, 25.4, 30, 25.4],
      filename: this.filename(),
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true, windowWidth: 813 },
      jsPDF: { unit: "mm", format: [215, 330], orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: [".sec-block", "tr", ".pes-item", ".gcell"] }
    }).from(holder.querySelector(".doc")).toPdf().get("pdf").then(pdf => {
      /* footer tetap pada setiap halaman (di dalam margin bawah 3 cm) */
      const n = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= n; i++){
        pdf.setPage(i);
        pdf.setFontSize(7.5);
        pdf.setTextColor(107, 136, 146);
        pdf.text("Dokumen ini dihasilkan dengan Dietinote \\u2014 Website NCP Digital 2026", 25.4, 315);
        pdf.text("NCP " + (S.mode === "anak" ? "Anak" : "Dewasa"), 189.6, 315, { align: "right" });
      }
    }).save();
    UI.toast("PDF berhasil diunduh", true);''')

if fails:
    print("GAGAL:")
    for f in fails:
        print(" -", f)
    sys.exit(1)

open(PATH, "w", encoding="utf-8").write(src)
print("pdf.js dipatch OK,", len(src), "bytes")
