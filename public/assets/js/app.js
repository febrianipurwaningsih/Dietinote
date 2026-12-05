/* =====================================================================
   Dietinote — app.js
   Welcome, state global, identitas (Step 1), navigasi stepper,
   pratinjau (Step 7), penyimpanan lokal (autosave).
===================================================================== */
"use strict";

let S = null; /* state global */

const App = {

STEPS: [
  { n: 1, label: "Identitas" },
  { n: 2, label: "Assessment" },
  { n: 3, label: "Diagnosis (PES)" },
  { n: 4, label: "Intervensi" },
  { n: 5, label: "Monev" },
  { n: 6, label: "Preskripsi Diet" },
  { n: 7, label: "Meal Plan" },
  { n: 8, label: "Unduh PDF" }
],
STORE_KEY: "dietinote_state_v1",

defaultState(mode){
  return {
    mode: mode || "dewasa",
    step: 1,
    dietisien: { nama: "", kota: "" },
    pasien: { nama: "", tglLahir: "", jk: "L", telp: "", alamat: "", pekerjaan: "", tglKunjungan: Calc.todayISO(), diagnosis: "" },
    antro: { bb: null, tb: null, hamil: false, lila: null, bbSebelumHamil: null, trimester: "2", usiaHamil: null, menyusui: false, menyusuiPeriode: "1" },
    anak: { caraUkur: "telentang", lila: null, lk: null, edema: false, klinisLain: "" },
    keb: {
      metode: mode === "anak" ? "eer" : "mifflin",
      bbPilihan: "auto", act: 1.2, stress: 1.0,
      perkeniUmur: "<40", perkeniAkt: "istirahat", bodyType: 0, bodyTypePct: -25, stresMet: 0,
      ginjalKey: "ggk-60",
      eerAF: 1.0, giziBurukUsed: false,
      gbEnergiPerKg: 200, gbProteinPerKg: 5, gbCairanPerKg: 170,
      proteinMode: "pct", proteinPct: 15, proteinGkg: 0.8, lemakPct: 30,
      adjEnable: false, adjKalori: "",
      tambahan: []
    },
    biokimia: [],
    ttv: { sistolik: null, diastolik: null, rr: null, nadi: null, suhu: null },
    fisik: [],
    recall: [], ffq: [],
    ekologi: { pekerjaan: "", aktivitas: "", merokok: false, alkohol: false, edukasi: "belum" },
    farmako: [],
    sum: { antro: { text: "", dirty: false }, biokimia: { text: "", dirty: false }, fisik: { text: "", dirty: false }, dietary: { text: "", dirty: false }, ekologi: { text: "", dirty: false }, farmako: { text: "", dirty: false } },
    diagnosis: [], intervensi: [], monev: [],
    preskripsi: { jenis: "", tujuan: "", prinsip: "", syarat: "" },
    mealplan: { jenis: "", kalori: null, times: [] }
  };
},

/* ------------------------------------------------- ornamen bintang */
/* Latar belakang bintang berkelap-kelip (murni dekoratif; tanpa efek pada logika).
   Terdiri dari 3 lapis titik bintang kecil + ornamen bintang 4 sudut. */
initStarfield(){
  const sf = document.getElementById("starfield");
  if (!sf || sf.dataset.ready) return;
  sf.dataset.ready = "1";
  const palettes = ["20,184,166", "201,162,59", "125,160,180", "94,234,212", "226,195,111"];
  /* tiga lapis titik bintang kecil — tiap lapis berkedip dengan tempo berbeda */
  [[52, .62, 3.6], [32, .5, 5.2], [22, .42, 6.8]].forEach(([n, alpha, dur], li) => {
    const shadows = [];
    for (let i = 0; i < n; i++){
      const x = (Math.random() * 100).toFixed(2) + "vw";
      const y = (Math.random() * 100).toFixed(2) + "vh";
      const c = palettes[Math.floor(Math.random() * palettes.length)];
      shadows.push(`${x} ${y} 0 0 rgba(${c},${alpha})`);
    }
    const el = document.createElement("div");
    el.className = "stars-layer";
    el.style.boxShadow = shadows.join(",");
    el.style.animationDuration = dur + "s";
    el.style.animationDelay = (-li * 1.4) + "s";
    sf.appendChild(el);
  });
  /* ornamen bintang 4 sudut berkelap-kelip */
  const spots = [[7,15],[19,80],[36,8],[63,86],[81,17],[91,60],[27,45],[71,47],[50,91],[11,54],[86,36],[43,27],[5,68],[95,32]];
  spots.forEach((p, i) => {
    const s = document.createElement("div");
    s.className = "sparkle sc" + (i % 3);
    const size = 12 + (i % 4) * 5;
    s.style.left = p[0] + "vw";
    s.style.top = p[1] + "vh";
    s.style.width = s.style.height = size + "px";
    s.style.animationDelay = (i * 0.55) + "s";
    s.style.animationDuration = (2.8 + (i % 5) * 0.7) + "s";
    sf.appendChild(s);
  });
},

/* ------------------------------------------------- boot */
boot(){
  this.initStarfield();
  /* delegasi global: kotak kesimpulan editable (dirty tracking) */
  document.addEventListener("input", e => {
    const ta = e.target.closest("[data-sumkey]");
    if (ta && S){
      const k = ta.dataset.sumkey;
      S.sum[k].text = ta.value;
      S.sum[k].dirty = ta.value.trim() !== (Assessment["gen_" + k] ? Assessment["gen_" + k]() : "");
      this.save();
    }
  });
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-sum-refresh]");
    if (btn && S){
      const k = btn.dataset.sumRefresh;
      S.sum[k].dirty = false;
      Assessment.autoSummary(k);
    }
  });
  document.getElementById("btn-start-dewasa").addEventListener("click", () => this.start("dewasa"));
  document.getElementById("btn-start-anak").addEventListener("click", () => this.start("anak"));
  document.getElementById("btn-continue").addEventListener("click", () => {
    const saved = this.loadSaved();
    if (saved){ this.start(saved.mode, saved); }
  });
  document.getElementById("btn-discard").addEventListener("click", () => {
    UI.confirm("Hapus seluruh data pengisian tersimpan?", () => {
      localStorage.removeItem(this.STORE_KEY);
      document.getElementById("welcome-continue").hidden = true;
      UI.toast("Data tersimpan dihapus", true);
    });
  });
  document.getElementById("btn-back-home").addEventListener("click", () => {
    this.save();
    document.getElementById("screen-form").hidden = true;
    document.getElementById("screen-welcome").hidden = false;
    this.checkSaved();
  });
  document.getElementById("btn-download-top").addEventListener("click", () => Pdf.downloadPDF());
  document.getElementById("btn-print-top").addEventListener("click", () => Pdf.printDoc());
  document.getElementById("btn-prev").addEventListener("click", () => this.go(S.step - 1));
  document.getElementById("btn-next").addEventListener("click", () => this.go(S.step + 1));
  this.checkSaved();
},

start(mode, saved){
  S = saved || this.defaultState(mode);
  document.getElementById("screen-welcome").hidden = true;
  document.getElementById("screen-form").hidden = false;
  const badge = document.getElementById("mode-badge");
  badge.textContent = S.mode === "anak" ? "NCP Anak" : "NCP Dewasa";
  badge.className = "mode-badge" + (S.mode === "anak" ? " anak" : "");
  this.renderStepper();
  this.renderIdentitas();
  Assessment.render();
  Plan.renderDiagnosis();
  Plan.renderIntervensi();
  Plan.renderMonev();
  Plan.renderPreskripsi();
  Mealplan.render();
  this.renderPreviewStep();
  this.go(S.step || 1);
  this.save();
},

checkSaved(){
  const el = document.getElementById("welcome-continue");
  el.hidden = !this.loadSaved();
},

loadSaved(){
  try{
    const raw = localStorage.getItem(this.STORE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !data.mode) return null;
    /* gabungkan dengan default agar key baru tetap ada */
    const def = this.defaultState(data.mode);
    const merged = { ...def, ...data };
    merged.keb = { ...def.keb, ...data.keb };
    merged.sum = { ...def.sum, ...data.sum };
    merged.antro = { ...def.antro, ...(data.antro || {}) };
    merged.mealplan = { ...def.mealplan, ...(data.mealplan || {}) };
    if (!Array.isArray(merged.mealplan.times)) merged.mealplan.times = [];
    return merged;
  } catch (e){ return null; }
},

save(){
  if (!S) return;
  try{ localStorage.setItem(this.STORE_KEY, JSON.stringify(S)); } catch (e){}
},

/* ------------------------------------------------- usia */
usia(){
  if (!S || !S.pasien.tglLahir) return null;
  return Calc.ageAt(S.pasien.tglLahir, S.pasien.tglKunjungan || Calc.todayISO());
},

/* ------------------------------------------------- stepper */
renderStepper(){
  const nav = document.getElementById("stepper");
  nav.innerHTML = this.STEPS.map((s, i) => `
    ${i > 0 ? '<span class="step-conn"></span>' : ""}
    <button class="step-chip" data-go="${s.n}" type="button">
      <span class="num">${s.n}</span> ${s.label}
    </button>`).join("");
  UI.$$(".step-chip", nav).forEach(b => b.addEventListener("click", () => this.go(+b.dataset.go)));
},

go(step){
  if (step > 8){ /* tombol Selesai: kembali ke halaman depan */
    this.save();
    document.getElementById("screen-form").hidden = true;
    document.getElementById("screen-welcome").hidden = false;
    this.checkSaved();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  step = Math.max(1, Math.min(8, step));
  S.step = step;
  UI.$$(".step-panel").forEach(p => { p.hidden = +p.dataset.step !== step; });
  UI.$$(".step-chip").forEach(c => {
    const n = +c.dataset.go;
    c.classList.toggle("active", n === step);
    c.classList.toggle("done", n < step);
  });
  const activeChip = UI.$(".step-chip.active");
  if (activeChip) activeChip.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  document.getElementById("btn-prev").disabled = step === 1;
  document.getElementById("btn-next").textContent = step === 8 ? "Selesai \u2197" : "Selanjutnya \u2192";
  const hints = {
    1: "Lengkapi identitas dietisien & pasien",
    2: "Lengkapi seluruh sub-bagian assessment",
    3: "Diagnosis gizi dalam format PES",
    4: "Rencana intervensi gizi",
    5: "Rencana monitoring & evaluasi",
    6: "Preskripsi diet",
    7: "Susun pembagian menu sehari (meal plan)",
    8: "Periksa pratinjau, lalu unduh PDF"
  };
  document.getElementById("step-hint").textContent = `Langkah ${step}/8 \u2014 ${hints[step]}`;
  if (step === 7 && typeof Mealplan !== "undefined") Mealplan.refreshRekom(); /* rekomendasi kalori selalu terkini dari perhitungan STEP 2 */
  if (step === 8) this.refreshPreview();
  this.save();
  window.scrollTo({ top: 0, behavior: "smooth" });
},

/* ------------------------------------------------- STEP 1: IDENTITAS */
renderIdentitas(){
  const root = document.getElementById("step-1");
  const p = S.pasien, d = S.dietisien;
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 1</span> Identitas Dietisien</div>
    <div class="grid g2">
      <div class="field"><label>Nama Dietisien yang Bertugas (termasuk gelar)</label>
        <input type="text" id="id-dietisien" value="${UI.esc(d.nama)}" placeholder="mis. Nur Aisyah, S.Gz., RD">
        <div class="hint">Akan muncul pada tanda tangan dokumen akhir</div></div>
      <div class="field"><label>Kota Praktik / Rumah Sakit</label>
        <input type="text" id="id-kota" value="${UI.esc(d.kota)}" placeholder="mis. Surabaya"></div>
    </div>
  </div>

  <div class="card">
    <div class="card-title"><span class="code">STEP 1</span> Identitas Pasien <span class="badge b-gray">CLIENT HISTORY (CH)</span></div>
    <div class="grid g2">
      <div class="field"><label>Nama Lengkap / Inisial Pasien</label>
        <input type="text" id="pas-nama" value="${UI.esc(p.nama)}" placeholder="${S.mode === "anak" ? "mis. An. Putri / An. P." : "mis. Tn. Ahmad / Ny. S"}"></div>
      <div class="field"><label>Tanggal Lahir</label>
        <input type="date" id="pas-lahir" value="${p.tglLahir}">
        <div class="auto-val" id="pas-usia-auto"></div></div>
      <div class="field"><label>Jenis Kelamin <span class="ch">CH-1.1.2</span></label>
        <select id="pas-jk">
          <option value="L" ${p.jk === "L" ? "selected" : ""}>Laki-laki</option>
          <option value="P" ${p.jk === "P" ? "selected" : ""}>Perempuan</option>
        </select></div>
      <div class="field"><label>Nomor Telepon</label>
        <input type="tel" id="pas-telp" value="${UI.esc(p.telp)}" placeholder="mis. 0812xxxxxxx">
        ${S.mode === "anak" ? `<div class="hint">Isi dengan nomor telepon orang tua</div>` : ""}</div>
      <div class="field"><label>Alamat <span class="ch">CH-3.1.5</span></label>
        <input type="text" id="pas-alamat" value="${UI.esc(p.alamat)}" placeholder="alamat domisili pasien"></div>
      ${S.mode === "anak" ? "" : `
      <div class="field"><label>Pekerjaan <span class="ch">CH-3.1.6</span></label>
        <input type="text" id="pas-pekerjaan" value="${UI.esc(p.pekerjaan)}" placeholder="mis. Guru"></div>`}
      <div class="field"><label>Tanggal Kunjungan</label>
        <input type="date" id="pas-kunjungan" value="${p.tglKunjungan || ""}"></div>
      <div class="field"><label>Diagnosis Medis Utama <span class="ch">CH-2.1</span></label>
        <input type="text" id="pas-diagnosis" value="${UI.esc(p.diagnosis)}" placeholder="mis. Diabetes Melitus Tipe 2"></div>
    </div>
  </div>`;

  const upd = () => {
    S.dietisien.nama = document.getElementById("id-dietisien").value;
    S.dietisien.kota = document.getElementById("id-kota").value;
    S.pasien.nama = document.getElementById("pas-nama").value;
    S.pasien.tglLahir = document.getElementById("pas-lahir").value;
    S.pasien.jk = document.getElementById("pas-jk").value;
    S.pasien.telp = document.getElementById("pas-telp").value;
    S.pasien.alamat = document.getElementById("pas-alamat").value;
    const pkEl = document.getElementById("pas-pekerjaan");
    if (pkEl) S.pasien.pekerjaan = pkEl.value;
    S.pasien.tglKunjungan = document.getElementById("pas-kunjungan").value || Calc.todayISO();
    S.pasien.diagnosis = document.getElementById("pas-diagnosis").value;
    this.refreshUsia();
    /* usia & JK memengaruhi perhitungan assessment */
    Assessment.updateAntroResult();
    Assessment.updateKebResult();
    Assessment.autoSummary("antro");
    App.save();
  };
  ["id-dietisien","id-kota","pas-nama","pas-lahir","pas-jk","pas-telp","pas-alamat","pas-pekerjaan","pas-kunjungan","pas-diagnosis"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", upd);
    el.addEventListener("input", () => { if (id === "pas-lahir"){ S.pasien.tglLahir = el.value; App.refreshUsia(); Assessment.updateAntroResult(); Assessment.autoSummary("antro"); } });
  });
  upd();
},

/* ------------------------------------------------- usia otomatis */
refreshUsia(){
  const usia = this.usia();
  const txt = usia ? `Usia: ${usia.text}` : "";
  const a1 = document.getElementById("pas-usia-auto");
  if (a1) a1.textContent = txt;
  /* kolom Usia pada Assessment Antropometri terisi otomatis
     (dewasa: cukup usia dalam tahun; anak: lengkap dengan bulan utk z-score) */
  const usiaField = () => usia ? (S.mode === "anak" ? `${usia.text} (${Calc.r1(usia.totalMonths)} bulan)` : Calc.usiaTahunText(usia)) : "";
  const a2 = document.getElementById("antro-usia-auto");
  if (a2) a2.value = usiaField();
  const a3 = document.getElementById("antro-usia-auto-note");
  if (a3) a3.textContent = usiaField();
},

/* ------------------------------------------------- STEP 8: PREVIEW */
renderPreviewStep(){
  const root = document.getElementById("step-8");
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 8</span> Pratinjau &amp; Unduh Dokumen</div>
    <div class="card-desc">Periksa pratinjau dokumen medis di bawah. Klik <b>Download PDF</b> untuk mengunduh langsung, atau <b>Cetak / Save as PDF</b> untuk mencetak/menyimpan melalui dialog peramban (hasil vektor paling tajam). Pastikan Anda menyimpan hasil sebelum menutup halaman.</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn btn-primary" id="btn-download-final" type="button">
        <svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M12 3v10.2l3.6-3.6L17 11l-5 5-5-5 1.4-1.4L12 13.2V3zM5 19h14v2H5z" fill="currentColor"/></svg>
        Download PDF</button>
      <button class="btn btn-outline" id="btn-print-final" type="button">
        <svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M6 2h12v5H6zM5 9h14a2 2 0 0 1 2 2v6h-4v5H7v-5H3v-6a2 2 0 0 1 2-2Zm4 7v4h6v-4Z" fill="currentColor"/></svg>
        Cetak / Save as PDF</button>
    </div>
  </div>
  <div id="preview-check" class="empty-hint" style="margin-bottom:14px"></div>
  <div class="preview-shell" id="preview-shell"></div>`;
  document.getElementById("btn-download-final").addEventListener("click", () => Pdf.downloadPDF());
  document.getElementById("btn-print-final").addEventListener("click", () => Pdf.printDoc());
},

refreshPreview(){
  Pdf.renderPreview();
  /* pemeriksaan kelengkapan */
  const c = [];
  if (!S.dietisien.nama) c.push("Nama dietisien");
  if (!S.pasien.nama) c.push("Nama pasien");
  if (!S.pasien.tglLahir) c.push("Tanggal lahir pasien");
  if (!S.pasien.tglKunjungan) c.push("Tanggal kunjungan");
  if (!S.antro.bb || !S.antro.tb) c.push("BB & TB");
  if (!S.diagnosis.length) c.push("Diagnosis gizi (PES)");
  if (!S.preskripsi.jenis) c.push("Jenis diet (preskripsi)");
  if (!S.mealplan.times.length) c.push("Pembagian menu sehari (meal plan) \u2014 opsional");
  const el = document.getElementById("preview-check");
  if (el) el.innerHTML = c.length
    ? `<b>Perlu diperhatikan:</b> data berikut belum diisi \u2014 dokumen tetap dapat diunduh: ${c.join(" \u00b7 ")}`
    : `<b>Semua data utama sudah lengkap.</b> Dokumen siap diunduh / dicetak.`;
  Assessment.wireSummaries();
}
};

document.addEventListener("DOMContentLoaded", () => App.boot());
window.App = App;
