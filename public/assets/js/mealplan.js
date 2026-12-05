/* =====================================================================
   Dietinote — mealplan.js
   STEP 7: Pembagian Menu Sehari (Meal Plan)
   Template rekomendasi: data-mealplan.js (dewasa 17 tingkat 1000-2800 kkal; anak 24 tingkat
   500-2800 kkal — menu khusus anak 500-1300, bahan TKPI 2019).
   Nilai gizi dihitung real-time: (Berat / 100) x nilai TKPI 2019 per 100 g.
   Integrasi: jenis diet otomatis dari Preskripsi Diet (Step 6), kebutuhan
   gizi dari perhitungan Assessment (Step 2), cetak/unduh via pdf.js.
===================================================================== */
"use strict";

const Mealplan = {

/* ---------- Pemetaan judul diet (window.DIETS) -> rekomendasi meal plan ---------- */
DIET_MAP: {
  /* dewasa */
  "Diet Diabetes Mellitus": "Diet DM (Tepat Jadwal, Jumlah, dan Jenis)",
  "Diet Diare dan Divertikulitis": "Diet Rendah Serat, Rendah Lemak",
  "Diet Penyakit Hati": "Diet Hati / Diet Rendah Lemak",
  "Diet Penyakit Jantung": "Diet Rendah Garam / Diet Jantung",
  "Diet Penyakit Ginjal Kronis": "Diet Rendah Protein",
  "Diet PGK dengan Hemodialisis, CAPD, Transplantasi": "Diet Tinggi Protein (Dialisis)",
  "Diet Gangguan Ginjal Akut": "Diet Ginjal Akut (Protein & Cairan Sesuai Fase)",
  "Diet Rendah Natrium / DASH": "Diet Rendah Garam / DASH",
  "Diet Dislipidemia": "Diet Rendah Lemak dan Kolesterol",
  "Diet Gout Artritis": "Diet Rendah Purin",
  "Diet Konstipasi": "Diet Tinggi Serat",
  "Diet Dispepsia": "Diet Mudah Cerna, Porsi Kecil Sering",
  "Diet Energi Rendah": "Diet Energi Rendah (Defisit \u00b1500 kkal)",
  "Diet Tinggi Energi Tinggi Protein": "Diet Tinggi Energi Tinggi Protein",
  "Diet Tuberkulosis": "Diet Tinggi Energi Tinggi Protein",
  "Diet Kanker": "Diet Tinggi Energi Tinggi Protein",
  "Diet Luka Bakar": "Diet Tinggi Energi Tinggi Protein",
  "Diet AIDS/HIV": "Diet Tinggi Energi Tinggi Protein",
  "Diet PPOK": "Diet Tinggi Protein, Lemak Sedang",
  "Diet Stroke": "Diet Rendah Garam, Konsistensi Sesuai Kemampuan Menelan",
  "Diet Disfagia (IDDSI)": "Diet Konsistensi Modifikasi (IDDSI)",
  "Diet Pasca Hematemesis Melena": "Diet Bertahap Cair \u2192 Lunak / Mudah Cerna",
  "Diet Pra Bedah dan Pasca Bedah": "Diet Bertahap Sesuai Toleransi Pencernaan",
  "Diet Penyakit Kantung Empedu": "Diet Rendah Lemak",
  "Diet Hiperemesis Gravidarum": "Diet Kering + Cair, Porsi Kecil Sering",
  "Diet Pre-eklamsia": "Diet Rendah Garam",
  "Diet Sindrom Nefrotik": "Diet Rendah Garam, Protein Sesuai Kondisi",
  "Diet Batu Ginjal dan Saluran Kemih": "Diet Cukup Cairan, Sesuai Jenis Batu",
  "Diet Short Bowel Syndrome": "Diet Modifikasi Short Bowel (Padat Gizi, Porsi Kecil)",
  "Diet Transplantasi Hati": "Diet Tinggi Protein, Rendah Garam",
  "Diet Penyakit Autoimun (Lupus)": "Diet Seimbang, Rendah Garam",
  "Diet Alergi": "Diet Eliminasi (Hindari Alergen Teridentifikasi)",
  "Diet Hipersensitivitas Zat Gizi & Alergi Makanan": "Diet Eliminasi (Hindari Alergen Teridentifikasi)",
  "Diet Vegetarian": "Diet Vegetarian (Sumber Protein Nabati)",
  "Diet pada Penyakit Tiroid": "Diet Sesuai Kondisi Tiroid (Hipertiroid: Tinggi Energi)",
  "Diet Geriatri": "Diet Mudah Kunyah & Cerna, Padat Gizi",
  "Diet Gangguan Jiwa": "Diet Seimbang (Perhatikan Interaksi Obat)",
  /* anak */
  "Diet Anak Diabetes Melitus": "Diet DM Anak (Tepat Jadwal, Jumlah, dan Jenis)",
  "Diet Anak Gizi Buruk": "Diet Tinggi Energi Tinggi Protein (Pemulihan)",
  "Diet Anak Gizi Kurang": "Diet Tinggi Energi Tinggi Protein",
  "Diet Anak Obesitas": "Diet Energi Terkontrol (Pertumbuhan Tetap Normal)",
  "Diet Anak Stunting": "Diet Tinggi Energi Tinggi Protein, Padat Gizi",
  "Diet Epilepsi (Ketogenik)": "Diet Ketogenik (Tinggi Lemak, Rendah Karbohidrat)",
  "Diet Atresia Bilier": "Diet Tinggi Kalori, Rendah Lemak (MCT)",
  "Diet Penyakit Kolestasis Anak": "Diet Tinggi Kalori, Rendah Lemak (MCT)",
  "Diet Autisme Anak": "Diet Seimbang (Eliminasi Sesuai Anjuran Terapis)",
  "Diet Cerebral Palsy": "Diet Konsistensi Modifikasi, Padat Gizi",
  "Diet Gangguan Saluran Cerna Atas": "Diet Lunak / Mudah Cerna, Porsi Kecil Sering",
  "Diet Gangguan Saluran Cerna Bawah": "Diet Rendah Serat",
  "Diet Hepatitis Akut Anak": "Diet Hati / Rendah Lemak",
  "Diet Kelainan Jantung Anak": "Diet Rendah Garam",
  "Diet Bayi Prematur & BBLR": "Diet Tinggi Energi Tinggi Protein (ASI Fortifikasi)",
  "Diet Penyakit Infeksi Anak": "Diet Tinggi Energi Tinggi Protein",
  "Diet Penyakit Keganasan Anak": "Diet Tinggi Energi Tinggi Protein",
  "Diet Penyakit Kritis Anak (PICU)": "Diet Tinggi Energi Tinggi Protein",
  "Diet Perioperatif Anak": "Diet Bertahap Sesuai Toleransi Pencernaan",
  "Diet Sindrom Down": "Diet Padat Gizi, Kontrol Kalori",
  "Diet Talasemia Anak": "Diet Rendah Besi (Bila Sering Transfusi)",
  "Diet Luka Bakar Anak": "Diet Tinggi Energi Tinggi Protein",
  "Diet Gagal Ginjal Akut Anak": "Diet Ginjal Akut (Protein & Cairan Sesuai Fase)",
  "Diet Penyakit Ginjal Kronik Anak": "Diet Rendah Protein",
  "Diet Transplantasi Ginjal Anak": "Diet Seimbang, Rendah Garam",
  "Diet Transplantasi Hati Anak": "Diet Tinggi Protein, Rendah Garam",
  "Diet Sindroma Nefrotik Anak": "Diet Rendah Garam, Protein Sesuai Kondisi"
},

/* Kata kunci cadangan bila judul diet diketik manual / tidak persis sama */
KEYWORDS: [
  ["diabet", "Diet DM (Tepat Jadwal, Jumlah, dan Jenis)"],
  ["dm ", "Diet DM (Tepat Jadwal, Jumlah, dan Jenis)"],
  ["diare", "Diet Rendah Serat, Rendah Lemak"],
  ["divertikul", "Diet Rendah Serat, Rendah Lemak"],
  ["hati", "Diet Hati / Diet Rendah Lemak"],
  ["hepat", "Diet Hati / Diet Rendah Lemak"],
  ["sirosis", "Diet Hati / Diet Rendah Lemak"],
  ["jantung", "Diet Rendah Garam / Diet Jantung"],
  ["hipertensi", "Diet Rendah Garam / Diet Jantung"],
  ["dash", "Diet Rendah Garam / Diet Jantung"],
  ["natrium", "Diet Rendah Garam / Diet Jantung"],
  ["garam", "Diet Rendah Garam / Diet Jantung"],
  ["ginjal", "Diet Rendah Protein"],
  ["hemodial", "Diet Tinggi Protein (Dialisis)"],
  ["capd", "Diet Tinggi Protein (Dialisis)"],
  ["dislipid", "Diet Rendah Lemak dan Kolesterol"],
  ["kolesterol", "Diet Rendah Lemak dan Kolesterol"],
  ["gout", "Diet Rendah Purin"],
  ["asam urat", "Diet Rendah Purin"],
  ["purin", "Diet Rendah Purin"],
  ["konstipasi", "Diet Tinggi Serat"],
  ["sembelit", "Diet Tinggi Serat"],
  ["dispepsia", "Diet Mudah Cerna, Porsi Kecil Sering"],
  ["maag", "Diet Mudah Cerna, Porsi Kecil Sering"],
  ["gastritis", "Diet Mudah Cerna, Porsi Kecil Sering"],
  ["stroke", "Diet Rendah Garam, Konsistensi Sesuai Kemampuan Menelan"],
  ["disfagia", "Diet Konsistensi Modifikasi (IDDSI)"],
  ["iddsi", "Diet Konsistensi Modifikasi (IDDSI)"],
  ["empedu", "Diet Rendah Lemak"],
  ["kanker", "Diet Tinggi Energi Tinggi Protein"],
  ["tuberkulosis", "Diet Tinggi Energi Tinggi Protein"],
  ["ppo", "Diet Tinggi Protein, Lemak Sedang"],
  ["luka bakar", "Diet Tinggi Energi Tinggi Protein"],
  ["hiv", "Diet Tinggi Energi Tinggi Protein"],
  ["aids", "Diet Tinggi Energi Tinggi Protein"],
  ["obesitas", "Diet Energi Rendah (Defisit \u00b1500 kkal)"],
  ["energi rendah", "Diet Energi Rendah (Defisit \u00b1500 kkal)"],
  ["tiroid", "Diet Sesuai Kondisi Tiroid (Hipertiroid: Tinggi Energi)"],
  ["geriatri", "Diet Mudah Kunyah & Cerna, Padat Gizi"],
  ["nefrotik", "Diet Rendah Garam, Protein Sesuai Kondisi"],
  ["hiperemesis", "Diet Kering + Cair, Porsi Kecil Sering"],
  ["eklamps", "Diet Rendah Garam"],
  ["alergi", "Diet Eliminasi (Hindari Alergen Teridentifikasi)"],
  ["vegetarian", "Diet Vegetarian (Sumber Protein Nabati)"],
  ["ketogenik", "Diet Ketogenik (Tinggi Lemak, Rendah Karbohidrat)"],
  ["stunting", "Diet Tinggi Energi Tinggi Protein, Padat Gizi"],
  ["gizi buruk", "Diet Tinggi Energi Tinggi Protein (Pemulihan)"],
  ["gizi kurang", "Diet Tinggi Energi Tinggi Protein"]
],

/* ---------- resolusi rekomendasi dari judul preskripsi ---------- */
rekomendasiJenis(jenis){
  if (!jenis) return "";
  const t = jenis.toLowerCase().trim();
  const exact = Object.keys(this.DIET_MAP).find(k => k.toLowerCase() === t);
  if (exact) return this.DIET_MAP[exact];
  const partial = Object.keys(this.DIET_MAP).find(k => k.toLowerCase().includes(t) || t.includes(k.toLowerCase()));
  if (partial) return this.DIET_MAP[partial];
  for (const [kw, label] of this.KEYWORDS){
    if (t.includes(kw)) return label;
  }
  return "";
},

/* ---------- tingkat kalori & template sesuai mode pasien ----------
   Dewasa: 17 tingkat 1000-2800 kkal. Anak: menu khusus anak 500-1300 kkal
   (nasi tim/nasi, telur, ayam, ikan, tahu, sayur, buah, susu) + tingkat
   1400-2800 memakai template dewasa (remaja). */
levelsFor(){
  const db = window.MEALPLAN_DB;
  return (S.mode === "anak" && db.anak) ? db.anak.levels : db.levels;
},
menuFor(level){
  const db = window.MEALPLAN_DB;
  const key = String(level);
  if (S.mode === "anak" && db.anak && db.anak.menus[key]) return db.anak.menus[key];
  return db.menus[key] || null;
},

/* ---------- rekomendasi tingkat kalori terdekat ---------- */
rekomendasiKalori(){
  const k = (typeof Assessment !== "undefined" && Assessment.kebutuhan()) ? Assessment.kebutuhan() : null;
  if (!k || !k.energy) return { level: null, energy: null };
  const levels = this.levelsFor();
  let best = levels[0];
  for (const lv of levels) if (Math.abs(lv - k.energy) < Math.abs(best - k.energy)) best = lv;
  return { level: best, energy: k.energy };
},

/* ---------- indeks TKPI by kode (malas dibangun sekali) ---------- */
_byCode(code){
  if (!this._tkpiIdx){
    this._tkpiIdx = {};
    window.TKPI.forEach(f => { this._tkpiIdx[f.code] = f; });
  }
  return code ? (this._tkpiIdx[code] || null) : null;
},

/* gizi satu baris bahan: (berat/100) x nilai per 100 g — null bila tidak terhitung */
bahanGizi(b){
  const f = this._byCode(b && b.code);
  if (!f || !b.berat || b.berat <= 0) return null;
  const k = b.berat / 100;
  return {
    e: f.energi * k, p: f.protein * k, l: f.lemak * k, kh: f.karbohidrat * k, s: (f.serat || 0) * k
  };
},

timeTotal(t){
  const tot = { e: 0, p: 0, l: 0, kh: 0, s: 0, n: 0 };
  for (const it of t.items) for (const b of it.bahan){
    const g = this.bahanGizi(b);
    if (!g) continue;
    tot.e += g.e; tot.p += g.p; tot.l += g.l; tot.kh += g.kh; tot.s += g.s; tot.n++;
  }
  return tot;
},

totals(){
  const tot = { e: 0, p: 0, l: 0, kh: 0, s: 0 };
  for (const t of S.mealplan.times){
    const tt = this.timeTotal(t);
    tot.e += tt.e; tot.p += tt.p; tot.l += tt.l; tot.kh += tt.kh; tot.s += tt.s;
  }
  return tot;
},

/* =====================================================================
   RENDER STEP 7
===================================================================== */
render(){
  const root = document.getElementById("step-7");
  const mp = S.mealplan;
  const lvList = this.levelsFor();
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 7</span> Pembagian Menu Sehari (Meal Plan)</div>
    <div class="grid g2">
      <div class="field">
        <label>Jenis Diet (Meal Plan)</label>
        <input type="text" id="mp-jenis" value="${UI.esc(mp.jenis || "")}" placeholder="mis. Diet DM (Tepat Jadwal, Jumlah, dan Jenis)" autocomplete="off">
      </div>
      <div class="field">
        <label>Target Kalori (${lvList.length} tingkat: ${lvList[0]}\u2013${lvList[lvList.length - 1]} kkal)</label>
        <div class="mp-levels" id="mp-levels"></div>
        <div class="hint" id="mp-rekom-hint"></div>
      </div>
    </div>
    <div class="info-note" id="mp-batasan" style="display:none"></div>
  </div>

  <div class="warn-note" id="mp-note">Menu berikut adalah rekomendasi dasar Gizi Seimbang yang dapat diedit atau dihapus bahan/cara pengolahannya oleh ahli gizi sesuai jenis diet di atas.</div>

  <div id="mp-times"></div>

  <div class="card">
    <div class="card-title">Perbandingan Total Asupan Sehari vs Kebutuhan Gizi Pasien</div>
    <div id="mp-ringkasan"></div>
  </div>`;

  /* input jenis diet: edit manual bebas */
  const jenisInput = document.getElementById("mp-jenis");
  jenisInput.addEventListener("input", () => { S.mealplan.jenis = jenisInput.value; App.save(); });

  this.refreshRekom();
  this._renderBatasan();
  this._renderTimes();
  this._renderRingkasan();
},

/* Render ulang pil tingkat kalori + rekomendasi otomatis. Dipanggil setiap
   kali memasuki STEP 7 (App.go) agar rekomendasi selalu mengikuti kebutuhan
   energi pasien terkini dari perhitungan STEP 2 — bukan saat halaman dibuka. */
refreshRekom(){
  const levelsEl = document.getElementById("mp-levels");
  if (!levelsEl) return;
  const hintEl = document.getElementById("mp-rekom-hint");
  const mp = S.mealplan;
  const rec = this.rekomendasiKalori();
  const levels = this.levelsFor();
  levelsEl.innerHTML = levels.map(lv => `
    <button type="button" class="mp-level${mp.kalori === lv ? " on" : ""}${rec.level === lv ? " rec" : ""}" data-mp-level="${lv}">
      ${lv}${rec.level === lv ? " \u2605" : ""}
    </button>`).join("");
  levelsEl.querySelectorAll("[data-mp-level]").forEach(b => b.addEventListener("click", () => {
    this.loadLevel(+b.dataset.mpLevel);
  }));
  if (hintEl) hintEl.innerHTML = rec.energy
    ? `\u2605 <b>${rec.level} kkal</b> \u2014 paling mendekati kebutuhan energi pasien ${Calc.fmtInt(rec.energy)} kkal/hari.`
    : "";
},

_renderBatasan(){
  const el = document.getElementById("mp-batasan");
  if (!el) return;
  const tpl = S.mealplan.kalori ? this.menuFor(S.mealplan.kalori) : null;
  if (tpl && tpl.batasan){
    el.style.display = "";
    el.innerHTML = `<b>${UI.esc(tpl.nama)}.</b> ${UI.esc(tpl.batasan)}`;
  } else el.style.display = "none";
},

/* ---------- muat template tingkat kalori ke state (deep copy) ---------- */
loadLevel(level){
  const tpl = this.menuFor(level);
  if (!tpl) return;
  S.mealplan.kalori = level;
  S.mealplan.times = tpl.times.map(t => ({
    name: t.name, jam: t.jam,
    items: t.items.map(it => ({
      nama: it.nama,
      bahan: it.bahan.map(b => ({ code: b.code, name: b.name, urt: b.urt, berat: b.berat }))
    }))
  }));
  this._renderBatasan();
  this._renderTimes();
  this._renderRingkasan();
  App.save();
  UI.toast("Template menu " + level + " kkal dimuat \u2014 silakan sesuaikan sesuai jenis diet", true);
},

/* =====================================================================
   TABEL PER WAKTU MAKAN
===================================================================== */
_renderTimes(){
  const root = document.getElementById("mp-times");
  const times = S.mealplan.times;
  let html = times.map((t, ti) => this._timeCardHTML(t, ti)).join("");

  /* kartu tambah waktu makan dinamis */
  html += `
  <div class="card mp-add-time">
    <div class="card-title">Tambah Waktu Makan Baru</div>
    <div class="add-row">
      <div class="field"><label>Nama Waktu Makan</label>
        <input type="text" id="mp-new-time-name" placeholder="mis. Snack Malam"></div>
      <div class="field"><label>Jam</label>
        <input type="text" id="mp-new-time-jam" placeholder="mis. 21.00" style="max-width:120px"></div>
      <button class="btn btn-outline btn-sm" id="mp-new-time-btn" type="button">+ Tambah Waktu Makan</button>
    </div>
  </div>`;
  root.innerHTML = html;

  times.forEach((t, ti) => this._wireTime(ti));
  document.getElementById("mp-new-time-btn").addEventListener("click", () => {
    const name = document.getElementById("mp-new-time-name").value.trim();
    const jam = document.getElementById("mp-new-time-jam").value.trim();
    if (!name){ UI.toast("Isi nama waktu makan terlebih dahulu"); return; }
    S.mealplan.times.push({ name, jam: jam || "-", items: [] });
    this._renderTimes();
    this._renderRingkasan();
    App.save();
    UI.toast("Waktu makan \u201c" + name + (jam ? " Jam " + jam : "") + "\u201d ditambahkan", true);
  });
  /* isi sel gizi, subtotal, dan ringkasan setelah render struktur */
  this._updateNumbers();
},

_timeCardHTML(t, ti){
  const sub = this.timeTotal(t);
  const rows = [];
  t.items.forEach((it, ii) => {
    it.bahan.forEach((b, bi) => {
      const first = bi === 0;
      rows.push(`
      <tr>
        ${first ? `<td rowspan="${Math.max(1, it.bahan.length)}" class="mp-food-cell">
          <input type="text" data-mp-nama="${ti}.${ii}" value="${UI.esc(it.nama)}" placeholder="Nama masakan (mis. Ayam Kukus Lengkuas)">
          <div class="mp-food-actions">
            <button type="button" class="btn btn-ghost btn-xs" data-mp-addbahan="${ti}.${ii}">+ Bahan</button>
            <button type="button" class="btn btn-ghost btn-xs mp-del-menu" data-mp-delmenu="${ti}.${ii}">\u00d7 Hapus Menu</button>
          </div>
        </td>` : ""}
        <td class="mp-bahan-cell"><input type="text" data-mp-bahan="${ti}.${ii}.${bi}" value="${UI.esc(b.name)}" placeholder="Cari bahan TKPI 2019\u2026" autocomplete="off"></td>
        <td><input type="text" data-mp-urt="${ti}.${ii}.${bi}" value="${UI.esc(b.urt)}" placeholder="mis. 1 mangkok"></td>
        <td><input type="number" step="any" min="0" class="mp-berat" data-mp-berat="${ti}.${ii}.${bi}" value="${b.berat || ""}" placeholder="0"></td>
        <td class="mono" data-mp-g="${ti}.${ii}.${bi}.e">\u2013</td>
        <td class="mono" data-mp-g="${ti}.${ii}.${bi}.p">\u2013</td>
        <td class="mono" data-mp-g="${ti}.${ii}.${bi}.l">\u2013</td>
        <td class="mono" data-mp-g="${ti}.${ii}.${bi}.kh">\u2013</td>
        <td class="mono" data-mp-g="${ti}.${ii}.${bi}.s">\u2013</td>
        <td><button class="del" data-mp-delbahan="${ti}.${ii}.${bi}" type="button" title="Hapus baris bahan">\u00d7</button></td>
      </tr>`);
    });
    /* item tanpa bahan sama sekali (baru ditambahkan) */
    if (!it.bahan.length){
      rows.push(`
      <tr>
        <td rowspan="1" class="mp-food-cell">
          <input type="text" data-mp-nama="${ti}.${ii}" value="${UI.esc(it.nama)}" placeholder="Nama masakan (mis. Ayam Kukus Lengkuas)">
          <div class="mp-food-actions">
            <button type="button" class="btn btn-ghost btn-xs" data-mp-addbahan="${ti}.${ii}">+ Bahan</button>
            <button type="button" class="btn btn-ghost btn-xs mp-del-menu" data-mp-delmenu="${ti}.${ii}">\u00d7 Hapus Menu</button>
          </div>
        </td>
        <td class="mp-bahan-cell"><input type="text" data-mp-bahan="${ti}.${ii}.0" value="" placeholder="Cari bahan TKPI 2019\u2026" autocomplete="off"></td>
        <td><input type="text" data-mp-urt="${ti}.${ii}.0" value="" placeholder="mis. 1 mangkok"></td>
        <td><input type="number" step="any" min="0" class="mp-berat" data-mp-berat="${ti}.${ii}.0" value="" placeholder="0"></td>
        <td class="mono">\u2013</td><td class="mono">\u2013</td><td class="mono">\u2013</td><td class="mono">\u2013</td><td class="mono">\u2013</td>
        <td></td>
      </tr>`);
      it.bahan.push({ code: null, name: "", urt: "", berat: 0 });
    }
  });

  return `
  <div class="card mp-time-card" data-ti="${ti}">
    <div class="card-title">
      <span class="mp-time-name">${UI.esc(t.name)}${t.jam ? " Jam " + UI.esc(t.jam) : ""}</span>
      <span class="card-title-actions">
        <button type="button" class="btn btn-outline btn-xs" data-mp-addmenu="${ti}">+ Tambah Menu Makanan</button>
        <button type="button" class="btn btn-ghost btn-xs mp-del-time" data-mp-deltime="${ti}">\u00d7 Hapus Waktu Makan</button>
      </span>
    </div>
    ${t.items.length ? `
    <div class="tbl-wrap"><table class="tbl mp-tbl">
      <thead><tr>
        <th>Nama Makanan / Masakan</th><th>Jenis Bahan (TKPI 2019)</th><th>URT</th>
        <th>Berat (gr)</th><th>Energi (kkal)</th><th>Protein (gr)</th><th>Lemak (gr)</th><th>Karbohidrat (gr)</th><th>Serat (gr)</th><th></th>
      </tr></thead>
      <tbody>${rows.join("")}</tbody>
      <tfoot><tr class="mp-subtotal">
        <td colspan="4">Subtotal ${UI.esc(t.name)}${t.jam ? " Jam " + UI.esc(t.jam) : ""}</td>
        <td class="mono" data-mp-sub="${ti}.e">\u2013</td>
        <td class="mono" data-mp-sub="${ti}.p">\u2013</td>
        <td class="mono" data-mp-sub="${ti}.l">\u2013</td>
        <td class="mono" data-mp-sub="${ti}.kh">\u2013</td>
        <td class="mono" data-mp-sub="${ti}.s">\u2013</td>
        <td></td>
      </tr></tfoot>
    </table></div>` : `<div class="empty-hint">Belum ada menu pada waktu makan ini \u2014 klik \u201c+ Tambah Menu Makanan\u201d.</div>`}
  </div>`;
},

_wireTime(ti){
  /* semua elemen interaktif dicari lewat container kartu ti */
  document.querySelectorAll(`.mp-time-card[data-ti="${ti}"]`).forEach(card => {
    /* edit nama makanan */
    card.querySelectorAll("[data-mp-nama]").forEach(inp => inp.addEventListener("input", () => {
      const [a, b] = inp.dataset.mpNama.split(".").map(Number);
      S.mealplan.times[a].items[b].nama = inp.value;
      App.save();
    }));
    /* bahan: autocomplete TKPI + edit manual (invalidasi kode) */
    card.querySelectorAll("[data-mp-bahan]").forEach(inp => {
      const key = () => inp.dataset.mpBahan.split(".").map(Number);
      UI.attachSearch(inp, window.TKPI, opt => {
        const [a, b, c] = key();
        const bh = S.mealplan.times[a].items[b].bahan[c];
        bh.code = opt.code; bh.name = opt.name;
        inp.value = opt.name;
        if (!bh.berat || bh.berat <= 0){
          bh.berat = 100;
          const bInp = card.querySelector(`[data-mp-berat="${a}.${b}.${c}"]`);
          if (bInp) bInp.value = 100;
        }
        this._updateNumbers();
        App.save();
      }, opt => ({ label: opt.name, sub: `${opt.code} \u00b7 ${opt.energi} kkal \u00b7 P ${opt.protein} g \u00b7 L ${opt.lemak} g \u00b7 KH ${opt.karbohidrat} g` }));
      inp.addEventListener("input", () => {
        const [a, b, c] = key();
        const bh = S.mealplan.times[a].items[b].bahan[c];
        bh.name = inp.value; bh.code = null; /* teks manual: tidak terhitung */
        this._updateNumbers();
      });
    });
    /* URT */
    card.querySelectorAll("[data-mp-urt]").forEach(inp => inp.addEventListener("input", () => {
      const [a, b, c] = inp.dataset.mpUrt.split(".").map(Number);
      S.mealplan.times[a].items[b].bahan[c].urt = inp.value;
      App.save();
    }));
    /* berat: hitung ulang real-time */
    card.querySelectorAll("[data-mp-berat]").forEach(inp => {
      const h = () => {
        const [a, b, c] = inp.dataset.mpBerat.split(".").map(Number);
        S.mealplan.times[a].items[b].bahan[c].berat = Calc.num(inp.value) || 0;
        this._updateNumbers();
      };
      inp.addEventListener("input", h);
      inp.addEventListener("change", () => { h(); App.save(); });
    });
    /* hapus bahan */
    card.querySelectorAll("[data-mp-delbahan]").forEach(btn => btn.addEventListener("click", () => {
      const [a, b, c] = btn.dataset.mpDelbahan.split(".").map(Number);
      const items = S.mealplan.times[a].items;
      items[b].bahan.splice(c, 1);
      if (!items[b].bahan.length) items.splice(b, 1); /* menu tanpa bahan terhapus */
      this._renderTimes(); this._renderRingkasan(); App.save();
    }));
    /* tambah bahan pada item */
    card.querySelectorAll("[data-mp-addbahan]").forEach(btn => btn.addEventListener("click", () => {
      const [a, b] = btn.dataset.mpAddbahan.split(".").map(Number);
      S.mealplan.times[a].items[b].bahan.push({ code: null, name: "", urt: "", berat: 0 });
      this._renderTimes(); App.save();
    }));
    /* hapus menu (seluruh item beserta bahan-bahannya) */
    card.querySelectorAll("[data-mp-delmenu]").forEach(btn => btn.addEventListener("click", () => {
      const [a, b] = btn.dataset.mpDelmenu.split(".").map(Number);
      S.mealplan.times[a].items.splice(b, 1);
      this._renderTimes(); this._renderRingkasan(); App.save();
    }));
    /* tambah menu makanan */
    card.querySelectorAll("[data-mp-addmenu]").forEach(btn => btn.addEventListener("click", () => {
      const a = +btn.dataset.mpAddmenu;
      S.mealplan.times[a].items.push({ nama: "", bahan: [] });
      this._renderTimes(); App.save();
    }));
    /* hapus waktu makan */
    card.querySelectorAll("[data-mp-deltime]").forEach(btn => btn.addEventListener("click", () => {
      const a = +btn.dataset.mpDeltime;
      const t = S.mealplan.times[a];
      UI.confirm(`Hapus waktu makan \u201c${t.name}${t.jam ? " Jam " + t.jam : ""}\u201d beserta seluruh menunya?`, () => {
        S.mealplan.times.splice(a, 1);
        this._renderTimes(); this._renderRingkasan(); App.save();
        UI.toast("Waktu makan dihapus");
      });
    }));
  });
},

/* ---------- pembaruan angka (tanpa render ulang: fokus input tetap) ---------- */
_updateNumbers(){
  const pick = (o, k) => k === "e" ? o.e : k === "p" ? o.p : k === "l" ? o.l : k === "s" ? o.s : o.kh;
  document.querySelectorAll("[data-mp-g]").forEach(cell => {
    const [a, b, c, k] = cell.dataset.mpG.split(".");
    const t = S.mealplan.times[+a];
    const it = t && t.items[+b];
    const bh = it && it.bahan[+c];
    const g = bh ? this.bahanGizi(bh) : null;
    cell.textContent = g ? Calc.fmt(pick(g, k)) : "\u2013";
  });
  document.querySelectorAll("[data-mp-sub]").forEach(cell => {
    const [a, k] = cell.dataset.mpSub.split(".");
    const t = S.mealplan.times[+a];
    const sub = t ? this.timeTotal(t) : { e: 0, p: 0, l: 0, kh: 0, s: 0 };
    cell.textContent = sub.n ? Calc.fmt(pick(sub, k)) : "\u2013";
  });
  this._renderRingkasan();
},

/* =====================================================================
   RINGKASAN PERBANDINGAN ASUPAN vs KEBUTUHAN
===================================================================== */
kebutuhanGizi(){
  const k = (typeof Assessment !== "undefined") ? Assessment.kebutuhan() : null;
  const mk = (typeof Assessment !== "undefined") ? Assessment.makroHasil() : null;
  if (!k || !k.energy) return null;
  /* kebutuhan serat: AKG 2019 sesuai usia & jenis kelamin pasien */
  let serat = null;
  const usia = (typeof App !== "undefined" && App.usia) ? App.usia() : null;
  if (usia && usia.decimalYears && typeof Calc !== "undefined" && Calc.akgGet){
    serat = Calc.akgGet(Calc.akgGroup(usia.decimalYears, S.pasien.jk), "serat") || null;
  }
  return {
    e: k.energy,
    p: mk ? mk.protein : null,
    l: mk ? mk.lemak : null,
    kh: mk ? mk.karbo : null,
    s: serat
  };
},

_renderRingkasan(){
  const el = document.getElementById("mp-ringkasan");
  if (!el) return;
  const tot = this.totals();
  const kb = this.kebutuhanGizi();
  if (!S.mealplan.times.length){
    el.innerHTML = `<div class="empty-hint">Belum ada menu \u2014 pilih target kalori di atas untuk memuat template, atau susun menu manual.</div>`;
    return;
  }
  const pct = (a, b) => (b && b > 0) ? (a / b * 100) : null;
  const cell = (v, unit, p) => {
    const cls = p === null ? "" : (p >= 90 && p <= 110) ? "mp-ok" : "mp-warn";
    return `<td class="mono ${cls}">${v === null ? "\u2013" : Calc.fmt(v) + " " + unit}${p === null ? "" : `<br><small>${Calc.fmt(p)}%</small>`}</td>`;
  };
  const row = (label, sub, vals, ps) => `
    <tr><td><b>${label}</b>${sub ? `<br><small style="color:var(--ink-3)">${sub}</small>` : ""}</td>
    ${vals.map((v, i) => cell(v, i === 0 ? "kkal" : "g", ps[i])).join("")}</tr>`;
  el.innerHTML = `
  <div class="tbl-wrap"><table class="tbl">
    <thead><tr><th style="width:22%"></th><th>Energi</th><th>Protein</th><th>Lemak</th><th>Karbohidrat</th><th>Serat</th></tr></thead>
    <tbody>
    ${row("Total Asupan Sehari", "", [tot.e, tot.p, tot.l, tot.kh, tot.s],
      [pct(tot.e, kb && kb.e), pct(tot.p, kb && kb.p), pct(tot.l, kb && kb.l), pct(tot.kh, kb && kb.kh), pct(tot.s, kb && kb.s)])}
    ${kb ? row("Kebutuhan Gizi Pasien", "",
      [kb.e, kb.p, kb.l, kb.kh, kb.s], [null, null, null, null, null]) : ""}
    ${kb ? row("Selisih (asupan \u2013 kebutuhan)", "",
      [tot.e - kb.e, kb.p !== null ? tot.p - kb.p : null, kb.l !== null ? tot.l - kb.l : null, kb.kh !== null ? tot.kh - kb.kh : null, kb.s !== null ? tot.s - kb.s : null],
      [null, null, null, null, null]) : ""}
    </tbody>
  </table></div>
  ${kb ? (tot.e >= kb.e * 0.9 && tot.e <= kb.e * 1.1
      ? `<div class="info-note">Total energi meal plan berada dalam rentang \u00b110% kebutuhan pasien.</div>`
      : `<div class="warn-note">Total energi meal plan ${tot.e > kb.e ? "melebihi" : "kurang dari"} kebutuhan pasien lebih dari 10% \u2014 pertimbangkan menyesuaikan tingkat kalori atau gramasi bahan.</div>`) : `<div class="empty-hint">Kebutuhan gizi pasien belum terhitung \u2014 lengkapi antropometri pada STEP 2.</div>`}`;
},

/* =====================================================================
   Sinkronisasi jenis diet dari Preskripsi Diet (STEP 6)
===================================================================== */
syncFromPreskripsi(){
  if (!S || !S.mealplan) return;
  const rec = this.rekomendasiJenis(S.preskripsi.jenis);
  if (!rec) return;
  S.mealplan.jenis = rec;
  const inp = document.getElementById("mp-jenis");
  if (inp) inp.value = rec;
  App.save();
},

/* =====================================================================
   HTML untuk dokumen PDF (dipakai pdf.js — gaya .doc)
===================================================================== */
toDocHTML(){
  const mp = S.mealplan;
  if (!mp || !mp.times || !mp.times.length) return "";
  const fmt = v => v === null || v === undefined ? "\u2013" : Calc.fmt(v);
  const kb = this.kebutuhanGizi();
  const tot = this.totals();
  const pct = (a, b) => (b && b > 0) ? Calc.fmt(a / b * 100) + "%" : "\u2013";

  const timeTables = mp.times.map(t => {
    const sub = this.timeTotal(t);
    const rows = [];
    t.items.forEach(it => {
      it.bahan.forEach((b, bi) => {
        const g = this.bahanGizi(b);
        rows.push(`<tr>
          ${bi === 0 ? `<td rowspan="${Math.max(1, it.bahan.length)}" class="mpd-food">${UI.esc(it.nama) || "-"}</td>` : ""}
          <td>${UI.esc(b.name) || "-"}</td>
          <td>${UI.esc(b.urt) || "-"}</td>
          <td class="mono">${b.berat ? Calc.fmt(b.berat) : "-"}</td>
          <td class="mono">${g ? fmt(g.e) : "-"}</td><td class="mono">${g ? fmt(g.p) : "-"}</td>
          <td class="mono">${g ? fmt(g.l) : "-"}</td><td class="mono">${g ? fmt(g.kh) : "-"}</td>
          <td class="mono">${g ? fmt(g.s) : "-"}</td>
        </tr>`);
      });
    });
    return `
    <h3 class="sub">${UI.esc(t.name)}${t.jam ? " \u2014 Jam " + UI.esc(t.jam) : ""}</h3>
    <table class="mpd-table">
      <thead><tr><th>Nama Makanan / Masakan</th><th>Jenis Bahan (TKPI 2019)</th><th>URT</th>
      <th>Berat (gr)</th><th>Energi (kkal)</th><th>Protein (gr)</th><th>Lemak (gr)</th><th>Karbohidrat (gr)</th><th>Serat (gr)</th></tr></thead>
      <tbody>${rows.join("")}</tbody>
      <tfoot><tr><td colspan="4"><b>Subtotal ${UI.esc(t.name)}${t.jam ? " Jam " + UI.esc(t.jam) : ""}</b></td>
        <td><b>${sub.n ? fmt(sub.e) : "-"}</b></td><td><b>${sub.n ? fmt(sub.p) : "-"}</b></td>
        <td><b>${sub.n ? fmt(sub.l) : "-"}</b></td><td><b>${sub.n ? fmt(sub.kh) : "-"}</b></td>
        <td><b>${sub.n ? fmt(sub.s) : "-"}</b></td></tr></tfoot>
    </table>`;
  }).join("");

  const cmpRows = `
    <tr><td class="k">Total Asupan Sehari</td>
      <td class="mono">${fmt(tot.e)} kkal</td><td class="mono">${fmt(tot.p)} g</td><td class="mono">${fmt(tot.l)} g</td><td class="mono">${fmt(tot.kh)} g</td><td class="mono">${fmt(tot.s)} g</td></tr>
    ${kb ? `<tr><td class="k">Kebutuhan Gizi Pasien</td>
      <td class="mono">${fmt(kb.e)} kkal</td><td class="mono">${kb.p !== null ? fmt(kb.p) + " g" : "-"}</td>
      <td class="mono">${kb.l !== null ? fmt(kb.l) + " g" : "-"}</td><td class="mono">${kb.kh !== null ? fmt(kb.kh) + " g" : "-"}</td>
      <td class="mono">${kb.s !== null ? fmt(kb.s) + " g" : "-"}</td></tr>
    <tr><td class="k">Persentase Pemenuhan (%)</td>
      <td class="mono">${pct(tot.e, kb.e)}</td><td class="mono">${pct(tot.p, kb.p)}</td>
      <td class="mono">${pct(tot.l, kb.l)}</td><td class="mono">${pct(tot.kh, kb.kh)}</td><td class="mono">${pct(tot.s, kb.s)}</td></tr>
    <tr><td class="k">Selisih (asupan \u2013 kebutuhan)</td>
      <td class="mono">${fmt(tot.e - kb.e)} kkal</td><td class="mono">${kb.p !== null ? fmt(tot.p - kb.p) + " g" : "-"}</td>
      <td class="mono">${kb.l !== null ? fmt(tot.l - kb.l) + " g" : "-"}</td><td class="mono">${kb.kh !== null ? fmt(tot.kh - kb.kh) + " g" : "-"}</td>
      <td class="mono">${kb.s !== null ? fmt(tot.s - kb.s) + " g" : "-"}</td></tr>` : ""}
  `;

  return `
  <h2 class="sec">VII. Pembagian Menu Sehari (Meal Plan)</h2>
  <table class="pair-table">
    <tr><td class="k">Jenis Diet (Meal Plan)</td><td>: <b>${UI.esc(mp.jenis) || "-"}</b></td></tr>
    <tr><td class="k">Target Kalori</td><td>: ${mp.kalori ? mp.kalori + " kkal/hari" : "manual (tanpa template)"}${mp.kalori ? ` \u2014 toleransi \u00b15%: ${Math.round(mp.kalori * 0.95)}\u2013${Math.round(mp.kalori * 1.05)} kkal` : ""}</td></tr>
  </table>
  <p class="f">Menu merupakan rekomendasi dasar Gizi Seimbang (Menu Meal Plan Harian Indonesia, TKPI 2019) yang telah disesuaikan oleh ahli gizi. Nilai gizi bahan dihitung dari TKPI 2019: (Berat \u00f7 100) \u00d7 nilai per 100 g.</p>
  ${timeTables}
  <h3 class="sub">Perbandingan Total Asupan Sehari vs Kebutuhan Gizi Pasien</h3>
  <table>
    <thead><tr><th style="width:26%">Keterangan</th><th>Energi</th><th>Protein</th><th>Lemak</th><th>Karbohidrat</th><th>Serat</th></tr></thead>
    <tbody>${cmpRows}</tbody>
  </table>`;
}
};

window.Mealplan = Mealplan;

/* Sinkron otomatis: ketika jenis diet dipilih pada STEP 6 (Plan.fillDiet
   dipanggil oleh picker Preskripsi Diet), rekomendasi meal plan ikut terisi. */
(function(){
  const orig = Plan.fillDiet.bind(Plan);
  Plan.fillDiet = function(title, manual){
    orig(title, manual);
    try{ Mealplan.syncFromPreskripsi(); } catch (e) { /* mealplan belum siap */ }
  };
})();
