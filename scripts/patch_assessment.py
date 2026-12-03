#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Patch assessment.js Dietinote — revisi UI & logika (anchor-based span replace)."""
import sys

PATH = "/home/z/my-project/download/dietinote/assets/js/assessment.js"
src = open(PATH, encoding="utf-8").read()
fails = []

def replace_span(start_anchor, end_anchor, new, include_end=True, occurrence=1):
    """Ganti teks dari start_anchor sampai (termasuk) end_anchor dengan new."""
    global src
    i = -1
    for _ in range(occurrence):
        i = src.find(start_anchor, i + 1)
        if i < 0:
            fails.append(f"START NOT FOUND: {start_anchor[:60]!r}")
            return
    j = src.find(end_anchor, i + len(start_anchor))
    if j < 0:
        fails.append(f"END NOT FOUND: {end_anchor[:60]!r}")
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

# ---------------------------------------------------------------- 1. Mifflin rewrite
replace_span(
    '  const imt = a.bb && a.tb ? Calc.imt(a.bb, a.tb) : null;\n  const autoUseBBI',
    'document.getElementById("mif-stress").addEventListener("input", e => { S.keb.stress = Calc.num(e.target.value) || 1; this.updateKebResult(); App.save(); });\n},',
    r'''  const bbiRes = a.tb ? Calc.bbiDewasa(a.tb, usiaTahun, S.pasien.jk) : null;
  const pct = bbiRes && a.bb ? a.bb / bbiRes.bbi * 100 : null;
  const bba = bbiRes && pct !== null && pct > 120 ? Calc.bbAdjusted(bbiRes.bbi, a.bb) : null;
  el.innerHTML = `
  <div class="grid g3">
    <div class="field"><label>BB untuk perhitungan</label>
      <select id="mif-bbpilih">
        <option value="auto" ${S.keb.bbPilihan === "auto" ? "selected" : ""}>Otomatis (BB Aktual${a.bb ? " \u2014 " + Calc.fmt(a.bb) + " kg" : ""})</option>
        <option value="adjusted" ${S.keb.bbPilihan === "adjusted" ? "selected" : ""}>BB Adjusted (jika %BBI &gt; 120%)${bba ? " \u2014 " + Calc.fmt(bba.bba) + " kg" : ""}</option>
        <option value="bbi" ${S.keb.bbPilihan === "bbi" ? "selected" : ""}>BBI (jika underweight/overweight)${bbiRes ? " \u2014 " + Calc.fmt(bbiRes.bbi) + " kg" : ""}</option>
      </select></div>
    <div class="field"><label>Faktor Aktivitas</label>
      <input type="number" step="0.001" min="1" id="mif-act" value="${S.keb.act}" placeholder="mis. 1.2">
      <div class="hint">Sedenter 1,2 \u00b7 Ringan 1,375 \u00b7 Sedang 1,55 \u00b7 Berat 1,725</div></div>
    <div class="field"><label>Faktor Stres</label>
      <input type="number" step="0.01" id="mif-stress" value="${S.keb.stress}" placeholder="1.0">
      <div class="hint">Tanpa stres 1,0 \u00b7 Demam +0,13/\u00b0C (di atas 37\u00b0C) \u00b7 Sepsis 1,3-1,5${S.ttv.suhu && S.ttv.suhu > 37 ? ` \u00b7 <b>Disarankan: ${(1 + 0.13 * (S.ttv.suhu - 37)).toFixed(2)} (dari suhu ${S.ttv.suhu}\u00b0C)</b>` : ""}</div></div>
  </div>`;
  document.getElementById("mif-bbpilih").addEventListener("change", e => { S.keb.bbPilihan = e.target.value; this.updateKebResult(); App.save(); });
  document.getElementById("mif-act").addEventListener("input", e => { S.keb.act = Calc.num(e.target.value) || 1.2; this.updateKebResult(); App.save(); });
  document.getElementById("mif-stress").addEventListener("input", e => { S.keb.stress = Calc.num(e.target.value) || 1; this.updateKebResult(); App.save(); });
},''')

# ---------------------------------------------------------------- 2. PERKENI & ginjal label
replace('>Otomatis (BB/BBI)<', '>Otomatis (BB Aktual)<', 2)
replace('(sesuai daftar Kebutuhan Energi Jenis Diet Dietitudy)', '')

# ---------------------------------------------------------------- 3. EER hints
replace('AF untuk usia 3-18 tahun (Tabel 2.4); usia', 'AF berlaku untuk usia 3-18 tahun; usia')
replace('Tabel 2.2 &amp; 2.3 (Gambar 5):\\n', '')

# ---------------------------------------------------------------- 4. gizi buruk: hapus warn-note
replace_span(
    '  <div class="warn-note"><b>Kebutuhan gizi anak gizi buruk rawat jalan (Gambar 6):</b>',
    '</div>\n  <div class="grid g3" style="margin-top:12px">',
    '  <div class="grid g3">',
    include_end=False)

# ---------------------------------------------------------------- 5. kebutuhan(): bbUsed logic (dewasa)
replace_span(
    '  let bbUsed = a.bb, bbUsedNote = "BB aktual";\n  if (k.bbPilihan === "bbi"',
    '(BB berlebih/obesitas)"; } }',
    r'''  let bbUsed = a.bb, bbUsedNote = "BB aktual";
  if (k.bbPilihan === "bbi" && bbi){ bbUsed = bbi; bbUsedNote = "BBI (Broca)"; }
  else if (k.bbPilihan === "adjusted" && bbi){ const bba = Calc.bbAdjusted(bbi, a.bb); if (bba){ bbUsed = bba.bba; bbUsedNote = "BB Adjusted (Krenitsky)"; } }''')

# gizi buruk rumus: hapus "(Gambar 6)"
replace('rumus: `Gizi buruk rawat jalan (Gambar 6):\\n', 'rumus: `Gizi buruk rawat jalan:\\n')

# ---------------------------------------------------------------- 6. makroHasil bbProtein
replace_span(
    '  else {\n    const imt = a.bb && a.tb ? Calc.imt(a.bb, a.tb) : null;\n    const bbiRes = a.tb ? Calc.bbiDewasa',
    'if (bbiRes) bbProtein = bbiRes.bbi;\n  }',
    r'''  else {
    const bbiRes = a.tb ? Calc.bbiDewasa(a.tb, usia ? usia.years : null, S.pasien.jk) : null;
    bbProtein = a.bb;
    if (k.bbPilihan === "bbi" && bbiRes) bbProtein = bbiRes.bbi;
    else if (k.bbPilihan === "adjusted" && bbiRes){ const bba = Calc.bbAdjusted(bbiRes.bbi, a.bb); if (bba) bbProtein = bba.bba; }
  }''')

# ---------------------------------------------------------------- 7. renderMakro: hint & panduan protein
replace('       <div class="hint">Default Kalkulator Gizi Dietitudy: P 15% \\u00b7 L 30% \\u00b7 KH 55%</div>`\n',
        '`\n')
replace('const guide = (S.mode === "anak" && k.metode === "giziburuk") ? "Gizi buruk (Gambar 6): 4-6 g/kgBB/hari" : "Panduan (Dietitudy): Normal',
        'const guide = (S.mode === "anak" && k.metode === "giziburuk") ? "" : "Normal')

# ---------------------------------------------------------------- 8. AKG modal texts
replace(' \\u2014 data identik menu AKG 2019 Dietitudy.', '')
replace('Sumber: Permenkes 28/2019 via Dietitudy', 'Sumber: Permenkes 28/2019')

# ---------------------------------------------------------------- 9. TTV subtitle
replace(' <span style="font-weight:400;color:var(--ink-3);font-size:.75rem">Interpretasi sesuai Gambar 1 (TD, Nadi) &amp; Gambar 2 (RR, Suhu)</span>', '')

# ---------------------------------------------------------------- 10. modal footer texts
replace('Klik parameter untuk menambahkan ke daftar, lalu isi angka hasil lab. Kode BD mengikuti terminologi PAGT Dietitudy.',
        'Klik parameter untuk menambahkan ke daftar, lalu isi angka hasil lab.')
replace('Kode PD mengikuti terminologi PAGT Dietitudy; pilih ada (+) / tidak', 'Pilih ada (+) / tidak')

# ---------------------------------------------------------------- 11. renderDiet: hapus deskripsi recall & potong FFQ
replace('      <p style="font-size:.82rem;color:var(--ink-3);margin-bottom:10px">Cari bahan makanan dari database TKPI 2019 (identik Cek Kandungan Gizi Dietitudy), isi berat (gram). Total energi, protein, lemak, karbohidrat, dan serat dihitung otomatis.</p>\n', '')
replace(' Sistem mengonversi ke asupan harian rata-rata (mis. telur 50 g \\u00d7 4x/minggu = 28,57 g/hari).', '')

# ---------------------------------------------------------------- 12. foodModal: dailyGrams selalu diperbarui
replace('''        UI.$$("[data-ff]", listEl).forEach(inp => inp.addEventListener("input", () => {
          const i = +inp.dataset.ff, k = inp.dataset.k;
          items[i][k] = k === "unit" ? inp.value : (Calc.num(inp.value) || 0);
          if (isFFQ){
            const dEl = ov.querySelector(`[data-ff-daily="${i}"]`);
            if (dEl) dEl.textContent = Calc.fmt(Calc.ffqDailyGrams(items[i].grams, items[i].freq, items[i].unit), 2);
          }
          renderTotals();
        }));''', r'''        UI.$$("[data-ff]", listEl).forEach(inp => {
          const h = () => {
            const i = +inp.dataset.ff, k = inp.dataset.k;
            items[i][k] = k === "unit" ? inp.value : (Calc.num(inp.value) || 0);
            if (isFFQ){
              /* total dihitung dari gram rata-rata per hari */
              items[i].dailyGrams = Calc.ffqDailyGrams(items[i].grams, items[i].freq, items[i].unit);
              const dEl = ov.querySelector(`[data-ff-daily="${i}"]`);
              if (dEl) dEl.textContent = Calc.fmt(items[i].dailyGrams, 2);
            }
            renderTotals();
          };
          inp.addEventListener("input", h);
          inp.addEventListener("change", h);
        });''')

# ---------------------------------------------------------------- 13. renderEko rewrite
replace_span('renderEko(){\n  const el = document.getElementById("eko-body");',
             '  if (!S.ekologi.pekerjaan && S.pasien.pekerjaan){ S.ekologi.pekerjaan = S.pasien.pekerjaan; document.getElementById("eko-pekerjaan").value = S.ekologi.pekerjaan; }\n  this.autoSummary("ekologi");\n},',
             r'''renderEko(){
  const el = document.getElementById("eko-body");
  const e = S.ekologi;
  const anak = S.mode === "anak";
  el.innerHTML = `
  <div class="grid g2">
    <div class="field"><label>Aktivitas Sehari-hari <span class="ch">CH-1.1.10</span></label>
      <input type="text" id="eko-aktivitas" value="${UI.esc(e.aktivitas)}" placeholder="${anak ? "mis. bermain di luar rumah, sekolah TK/SD" : "mis. kerja kantoran, jarang olahraga"}"></div>
    <div class="field"><label>${anak ? "Riwayat Paparan Asap Rokok" : "Riwayat Merokok"} <span class="ch">CH-1.1.8</span></label>
      <div class="pill-radios" id="eko-rokok">
        <label><input type="radio" name="rokok" value="ya" ${e.merokok ? "checked" : ""}><span>Ya (+)</span></label>
        <label><input type="radio" name="rokok" value="tidak" ${!e.merokok ? "checked" : ""}><span>Tidak (\u2013)</span></label>
      </div>
      ${anak ? `
      <div class="grid g2" id="paparan-detail" style="margin-top:8px;${e.merokok ? "" : "display:none"}">
        <div class="field"><label>Yang merokok</label>
          <input type="text" id="eko-rokok-oleh" value="${UI.esc(e.rokokOleh || "")}" placeholder="mis. Ayah / Kakek"></div>
        <div class="field"><label>Lama terpapar</label>
          <input type="text" id="eko-rokok-lama" value="${UI.esc(e.rokokLama || "")}" placeholder="mis. 3 tahun"></div>
      </div>` : ""}
    </div>
  </div>
  <div class="grid ${anak ? "g2" : "g3"}" style="margin-top:14px">
    ${anak ? "" : `
    <div class="field"><label>Riwayat Alkohol <span class="ch">FH-1.4.1</span></label>
      <div class="pill-radios" id="eko-alkohol">
        <label><input type="radio" name="alkohol" value="ya" ${e.alkohol ? "checked" : ""}><span>Ya (+)</span></label>
        <label><input type="radio" name="alkohol" value="tidak" ${!e.alkohol ? "checked" : ""}><span>Tidak (\u2013)</span></label>
      </div></div>`}
    <div class="field"><label>Riwayat Edukasi Gizi <span class="ch">FH-2.1.2.2</span></label>
      <div class="pill-radios" id="eko-edukasi">
        <label><input type="radio" name="edukasi" value="belum" ${e.edukasi === "belum" ? "checked" : ""}><span>Belum pernah</span></label>
        <label><input type="radio" name="edukasi" value="sudah" ${e.edukasi === "sudah" ? "checked" : ""}><span>Sudah pernah</span></label>
      </div></div>
  </div>
  ${this._summaryHTML("ekologi")}`;
  document.getElementById("eko-aktivitas").addEventListener("change", ev => { S.ekologi.aktivitas = ev.target.value; this.autoSummary("ekologi"); App.save(); });
  const wireRadio = (id, fn) => UI.$$("input", document.getElementById(id)).forEach(r => r.addEventListener("change", () => { fn(r.value); this.autoSummary("ekologi"); App.save(); }));
  if (anak){
    wireRadio("eko-rokok", v => {
      S.ekologi.merokok = v === "ya";
      const d = document.getElementById("paparan-detail");
      if (d) d.style.display = v === "ya" ? "" : "none";
    });
    document.getElementById("eko-rokok-oleh").addEventListener("change", ev => { S.ekologi.rokokOleh = ev.target.value; this.autoSummary("ekologi"); App.save(); });
    document.getElementById("eko-rokok-lama").addEventListener("change", ev => { S.ekologi.rokokLama = ev.target.value; this.autoSummary("ekologi"); App.save(); });
  } else {
    wireRadio("eko-rokok", v => S.ekologi.merokok = v === "ya");
    wireRadio("eko-alkohol", v => S.ekologi.alkohol = v === "ya");
  }
  wireRadio("eko-edukasi", v => S.ekologi.edukasi = v);
  this.autoSummary("ekologi");
},''')

# ---------------------------------------------------------------- 14. gen_ekologi rewrite
replace_span('gen_ekologi(){\n  const e = S.ekologi;',
             'txt += e.edukasi === "sudah" ? " Pasien telah pernah mendapatkan edukasi gizi." : " Pasien belum pernah mendapatkan edukasi gizi sehingga berisiko memilih jenis dan jumlah makanan yang kurang tepat \\u2014 edukasi gizi direkomendasikan.";\n  return txt;\n}',
             r'''gen_ekologi(){
  const e = S.ekologi;
  const anak = S.mode === "anak";
  let txt = anak
    ? `Riwayat personal dan ekologi: pasien anak dengan aktivitas sehari-hari ${e.aktivitas || "-"}`
    : `Riwayat personal dan ekologi: pasien${S.pasien.pekerjaan ? " bekerja sebagai " + S.pasien.pekerjaan : ""} dengan aktivitas sehari-hari ${e.aktivitas || "-"}`;
  const aktiv = (e.aktivitas || "").toLowerCase();
  let level = "aktivitas fisik belum dapat dinilai";
  if (aktiv){
    if (/(tidak|jarang|sedikit|bed rest|bedrest|duduk|sedenter|kantor)/.test(aktiv)) level = "tergolong aktivitas sedenter (ringan)";
    else if (/(berat|keras|fisik|olahraga rutin|petani|buruh|kuli|ojek|kurir)/.test(aktiv)) level = "tergolong aktivitas berat";
    else level = "tergolong aktivitas cukup";
  }
  txt += ` \u2014 ${level}.`;
  if (anak){
    txt += ` Riwayat paparan asap rokok: ${e.merokok ? "ada (+)" : "tidak ada (\u2013)"}`;
    if (e.merokok) txt += ` \u2014 perokok di lingkungan pasien: ${e.rokokOleh || "-"}; lama terpapar: ${e.rokokLama || "-"}`;
    txt += ".";
  } else {
    txt += ` Riwayat merokok: ${e.merokok ? "ada (+)" : "tidak ada (\u2013)"}. Riwayat konsumsi alkohol: ${e.alkohol ? "ada (+)" : "tidak ada (\u2013)"}.`;
  }
  txt += e.edukasi === "sudah" ? " Pasien telah pernah mendapatkan edukasi gizi." : " Pasien belum pernah mendapatkan edukasi gizi sehingga berisiko memilih jenis dan jumlah makanan yang kurang tepat \u2014 edukasi gizi direkomendasikan.";
  return txt;
}''')

# ---------------------------------------------------------------- 15. renderFarmako text
replace('Opsional \\u2014 boleh dikosongkan bila pasien tidak mengonsumsi obat. Ketik nama/sediaan obat; sistem mengidentifikasi golongan dan potensi interaksi obat\\u2013makanan (merujuk materi Interaksi Obat dengan Makanan Dietitudy).',
        'Opsional \\u2014 boleh dikosongkan bila pasien tidak mengonsumsi obat.')

# ---------------------------------------------------------------- 16. renderTambahan: combo dropdown AKG
replace_span('renderTambahan(){\n  const el = document.getElementById("keb-tambahan");',
             'UI.$$("input[data-f]", el).forEach(inp => inp.addEventListener("change", e => {\n    S.keb.tambahan[+inp.dataset.ti][inp.dataset.f] = e.target.value; App.save();\n  }));\n},',
             r'''renderTambahan(){
  const el = document.getElementById("keb-tambahan");
  if (!el) return;
  const rows = S.keb.tambahan.map((t, i) => `
    <div class="add-row">
      <div class="field"><label>Nama zat gizi / target</label><input type="text" data-ti="${i}" data-f="nama" value="${UI.esc(t.nama)}" placeholder="mis. Natrium" autocomplete="off"></div>
      <div class="field"><label>Target</label><input type="text" data-ti="${i}" data-f="target" value="${UI.esc(t.target)}" placeholder="mis. 2000"></div>
      <div class="field"><label>Satuan</label><input type="text" data-ti="${i}" data-f="satuan" value="${UI.esc(t.satuan)}" placeholder="mis. mg"></div>
      <button class="btn btn-danger btn-sm" data-del-tambahan="${i}" type="button" title="Hapus">
        <svg viewBox="0 0 24 24" class="ic"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z" fill="currentColor"/></svg></button>
    </div>`).join("");
  el.innerHTML = `
    ${rows || `<div class="empty-hint">Belum ada kebutuhan zat gizi lain. Klik tombol di bawah untuk menambah (mis. Natrium 2000 mg).</div>`}
    <button class="btn btn-outline btn-sm" id="btn-add-tambahan" type="button">+ Tambah Kebutuhan Lain</button>`;
  document.getElementById("btn-add-tambahan").addEventListener("click", () => {
    S.keb.tambahan.push({ nama: "", target: "", satuan: "" });
    this.renderTambahan(); App.save();
  });
  UI.$$("[data-del-tambahan]", el).forEach(b => b.addEventListener("click", () => {
    S.keb.tambahan.splice(+b.dataset.delTambahan, 1); this.renderTambahan(); App.save();
  }));
  UI.$$("input[data-f]", el).forEach(inp => inp.addEventListener("change", e => {
    S.keb.tambahan[+inp.dataset.ti][inp.dataset.f] = e.target.value; App.save();
  }));
  /* dropdown zat gizi (AKG 2019) \u2014 seragam dengan dropdown lainnya */
  const akgOpts = [...window.AKG2019.makro, ...window.AKG2019.vitamin, ...window.AKG2019.mineral]
    .map(n => ({ code: n.key, label: n.name, unit: n.unit }));
  UI.$$("[data-f='nama']", el).forEach(inp => {
    UI.attachSearch(inp, akgOpts, opt => {
      const i = +inp.dataset.ti;
      S.keb.tambahan[i].nama = opt.label;
      inp.value = opt.label;
      if (!S.keb.tambahan[i].satuan){
        S.keb.tambahan[i].satuan = opt.unit || "";
        const sEl = document.querySelector(`[data-ti="${i}"][data-f="satuan"]`);
        if (sEl) sEl.value = S.keb.tambahan[i].satuan;
      }
      App.save();
    }, opt => ({ label: opt.label, sub: opt.unit || "zat gizi" }));
  });
},''')

# ---------------------------------------------------------------- tulis hasil
if fails:
    print("GAGAL:")
    for f in fails:
        print(" -", f)
    sys.exit(1)

open(PATH, "w", encoding="utf-8").write(src)
print("assessment.js dipatch OK,", len(src), "bytes")
