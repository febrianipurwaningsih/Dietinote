/* =====================================================================
   Dietinote — plan.js
   Step 3: Diagnosis Gizi (PES) — rekomendasi otomatis dari temuan assessment
   Step 4: Intervensi Gizi (ND, E, RC) — draf otomatis
   Step 5: Monitoring & Evaluasi — 3 fokus utama + rekomendasi otomatis
   Step 6: Preskripsi Diet (jenis diet -> tujuan/prinsip/syarat dari Dietitudy)
===================================================================== */
"use strict";

const Plan = {

/* ================================================================ STEP 3 */
renderDiagnosis(){
  const root = document.getElementById("step-3");
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 3</span> Diagnosis Gizi (PES Statement)</div>
    <div class="card-desc">Sistem merekomendasikan diagnosis gizi berdasarkan temuan abnormal pada Assessment. Setiap baris berisi Problem (P) \u2192 Etiology (E) \u2192 Signs/Symptoms (S) dan dapat diubah/dihapus.</div>
    <div class="d-flex-btns" style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-primary" id="btn-rec-diag" type="button">
        <svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 2 1 3.8 2 5v6l5-2 5 2v-6c1-1.2 2-3 2-5a7 7 0 0 0-7-7Zm-3 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z" fill="currentColor"/></svg>
        Buat Rekomendasi Otomatis
      </button>
      <button class="btn btn-outline" id="btn-add-diag" type="button">+ Tambah Diagnosis Gizi</button>
    </div>
  </div>
  <div id="diag-list"></div>`;
  document.getElementById("btn-rec-diag").addEventListener("click", () => this.recommendDiagnosis());
  document.getElementById("btn-add-diag").addEventListener("click", () => this.addDiagnosis());
  this.renderDiagList();
},

renderDiagList(){
  const el = document.getElementById("diag-list");
  if (!el) return;
  if (!S.diagnosis.length){
    el.innerHTML = `<div class="empty-hint">Belum ada diagnosis gizi. Klik <b>Buat Rekomendasi Otomatis</b> atau <b>+ Tambah Diagnosis Gizi</b>.</div>`;
    return;
  }
  el.innerHTML = S.diagnosis.map((d, i) => `
  <div class="card" style="padding:18px">
    <div class="grid g2">
      <div class="field"><label>Problem (P) — kode PAGT</label>
        <input type="text" id="diag-p-${i}" placeholder="Ketik kode/istilah (mis. NI-2.1)" value="${UI.esc(d.pLabel ? d.code + " \u2014 " + d.pLabel : d.code)}" autocomplete="off">
        <div class="search-anchor"></div></div>
      <div style="display:flex;align-items:flex-end;gap:8px">
        <span class="badge b-blue">${UI.esc(d.code || "-")}</span>
        <button class="btn btn-danger btn-sm" data-diag-del="${i}" type="button" style="margin-left:auto" title="Hapus">
          <svg viewBox="0 0 24 24" class="ic"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z" fill="currentColor"/></svg> Hapus</button>
      </div>
    </div>
    <div class="field" style="margin-top:10px"><label>Etiology (E)</label>
      <textarea id="diag-e-${i}" style="min-height:60px" placeholder="berkaitan dengan ...">${UI.esc(d.etiologi)}</textarea></div>
    <div class="field" style="margin-top:10px"><label>Signs / Symptoms (S)</label>
      <textarea id="diag-s-${i}" style="min-height:60px" placeholder="ditandai dengan ...">${UI.esc(d.tanda)}</textarea></div>
  </div>`).join("");

  S.diagnosis.forEach((d, i) => {
    const pInput = document.getElementById("diag-p-" + i);
    UI.attachSearch(pInput, window.PAGT.diagnosis, opt => {
      d.code = opt.code; d.pLabel = opt.label;
      pInput.value = `${opt.code} \u2014 ${opt.label}`;
      App.save();
    }, opt => ({ label: `${opt.code} \u2014 ${opt.label}`, sub: opt.domain }));
    pInput.addEventListener("change", () => {
      const v = pInput.value.trim();
      const m = v.match(/^([A-Z]{2}-[\d.]+)\s*(?:\u2014|-)?\s*(.*)$/);
      if (m){ d.code = m[1]; d.pLabel = m[2] || d.pLabel; } else { d.code = v; d.pLabel = ""; }
      App.save();
    });
    document.getElementById("diag-e-" + i).addEventListener("input", e => { d.etiologi = e.target.value; App.save(); });
    document.getElementById("diag-s-" + i).addEventListener("input", e => { d.tanda = e.target.value; App.save(); });
  });
  UI.$$("[data-diag-del]", el).forEach(b => b.addEventListener("click", () => {
    S.diagnosis.splice(+b.dataset.diagDel, 1); this.renderDiagList(); App.save();
  }));
},

addDiagnosis(code = "", pLabel = "", etiologi = "", tanda = ""){
  S.diagnosis.push({ code, pLabel, etiologi, tanda });
  this.renderDiagList(); App.save();
},

recommendDiagnosis(){
  const recs = this.buildDiagnosisRecs();
  if (!recs.length){ UI.toast("Belum ditemukan temuan abnormal yang dapat direkomendasikan"); return; }
  S.diagnosis = recs;
  this.renderDiagList(); App.save();
  UI.toast(recs.length + " rekomendasi diagnosis dibuat \u2014 silakan sunting", true);
},

buildDiagnosisRecs(){
  const recs = [];
  const keb = Assessment.kebutuhan(), mk = Assessment.makroHasil();
  const imt = S.antro.bb && S.antro.tb ? Calc.imt(S.antro.bb, S.antro.tb) : null;
  const usia = App.usia();
  const nama = S.pasien.nama || "pasien";

  /* asupan energi (recall/ffq) */
  let intakePct = null, intakeLabel = "";
  for (const [items, daily, label] of [[S.recall, false, "recall 24 jam"], [S.ffq, true, "SQ-FFQ"]]){
    if (items.length && keb){
      const tot = Calc.foodTotals(items, daily);
      const p = tot.energi / keb.energy * 100;
      if (intakePct === null || Math.abs(p - 100) > Math.abs(intakePct - 100)){ intakePct = p; intakeLabel = label; }
    }
  }
  const oralSymptoms = S.fisik.filter(f => f.ada && /mual|muntah|anoreksia|penurunan asupan|disfagia|stomatitis|kandidiasis/i.test(f.label));

  if (keb && intakePct !== null && intakePct < 90){
    const g = Calc.gibson(intakePct);
    if (oralSymptoms.length){
      recs.push({ code: "NI-2.1", pLabel: "Asupan Oral Tidak Adekuat",
        etiologi: `berkaitan dengan ${oralSymptoms.map(f => f.label.toLowerCase()).join(", ")}`,
        tanda: `ditandai dengan hasil ${intakeLabel} energi ${Calc.fmtInt(Calc.foodTotals(intakeLabel === "recall 24 jam" ? S.recall : S.ffq, intakeLabel !== "recall 24 jam").energi)} kkal (${Calc.fmt(intakePct, 0)}% kebutuhan \u2014 ${g.label})` });
    } else {
      recs.push({ code: "NI-1.2", pLabel: "Asupan Energi Tidak Adekuat",
        etiologi: "berkaitan dengan asupan makanan yang belum memenuhi kebutuhan",
        tanda: `ditandai dengan hasil ${intakeLabel} energi ${Calc.fmt(intakePct, 0)}% kebutuhan (${g.label} menurut Gibson 2005)` });
    }
  }
  if (keb && intakePct !== null && intakePct >= 120){
    recs.push({ code: "NI-1.3", pLabel: "Asupan Energi Berlebih", etiologi: "berkaitan dengan asupan energi melebihi kebutuhan", tanda: `ditandai dengan hasil ${intakeLabel} energi ${Calc.fmt(intakePct, 0)}% kebutuhan (kelebihan, Gibson 2005)` });
  }
  if (mk && intakePct !== null){
    const totBest = S.recall.length ? Calc.foodTotals(S.recall, false) : Calc.foodTotals(S.ffq, true);
    if (totBest.protein / mk.protein * 100 < 80) recs.push({ code: "NI-5.6.1", pLabel: "Asupan Protein Tidak Adekuat", etiologi: "berkaitan dengan asupan protein harian yang rendah", tanda: `ditandai dengan asupan protein ${Calc.fmt(totBest.protein)} g (${Calc.fmt(totBest.protein / mk.protein * 100, 0)}% kebutuhan)` });
  }

  /* antropometri */
  if (S.mode === "anak" && usia){
    const zs = Calc.zScoreAll(S.pasien.jk, usia.totalMonths, S.antro.bb, S.antro.tb, S.anak.caraUkur, S.anak.edema, S.anak.lk, S.anak.lila);
    const giziKurang = zs.filter(z => z.z < -2);
    if (giziKurang.length){
      recs.push({ code: "NI-5.2", pLabel: "Asupan Energi-Protein Tidak Adekuat",
        etiologi: "berkaitan dengan asupan energi dan protein yang tidak memenuhi kebutuhan (gizi kurang/buruk)",
        tanda: `ditandai dengan ${giziKurang.map(z => `${z.index} ${z.z} SD (${z.category})`).join("; ")}` });
      recs.push({ code: "NC-3.5", pLabel: "Laju Pertumbuhan Tidak Optimal", etiologi: "berkaitan dengan kekurangan asupan energi-protein kronis", tanda: `ditandai dengan hasil ${giziKurang[0].index} di bawah -2 SD` });
    }
  } else if (imt !== null){
    if (imt < 18.5) recs.push({ code: "NC-3.1", pLabel: "Berat Badan Kurang", etiologi: "berkaitan dengan asupan energi yang tidak adekuat", tanda: `ditandai dengan IMT ${Calc.fmt(imt)} kg/m\u00b2 (BB Kurang menurut Permenkes RI 2014)` });
    else if (imt > 27) recs.push({ code: "NC-3.3.2", pLabel: "Obesitas (dewasa/anak)", etiologi: "berkaitan dengan asupan energi berlebih dan aktivitas fisik rendah", tanda: `ditandai dengan IMT ${Calc.fmt(imt)} kg/m\u00b2 (Obesitas menurut Permenkes RI 2014)` });
    else if (imt > 25) recs.push({ code: "NC-3.3", pLabel: "Berat Badan Lebih", etiologi: "berkaitan dengan asupan energi berlebih", tanda: `ditandai dengan IMT ${Calc.fmt(imt)} kg/m\u00b2 (BB Berlebih menurut Permenkes RI 2014)` });
  }

  /* biokimia */
  const abnBio = S.biokimia.filter(b => {
    const st = Assessment._bioStatusHTML(b);
    return b.value !== null && b.value !== undefined && (st.includes("b-red") || st.includes("b-amber"));
  });
  if (abnBio.length){
    recs.push({ code: "NC-2.2", pLabel: "Perubahan Nilai Laboratorium Terkait Gizi",
      etiologi: "berkaitan dengan kondisi medis/penyakit dan status gizi pasien",
      tanda: "ditandai dengan " + abnBio.map(b => `${b.name} ${Calc.fmt(b.value, Number.isInteger(+b.value) ? 0 : 1)}${b.unit ? " " + b.unit : ""} (${(Assessment._bioStatusHTML(b).match(/badge b-\w+">(\w+)</) || [])[1] || "abnormal"})`).join(", ") });
  }

  /* interaksi obat */
  if (S.farmako.some(f => f.matched)){
    recs.push({ code: "NC-2.3", pLabel: "Interaksi Obat dan Makanan",
      etiologi: `berkaitan dengan konsumsi ${S.farmako.filter(f => f.matched).map(f => f.nama).join(", ")}`,
      tanda: "ditandai dengan adanya potensi interaksi obat-makanan yang memengaruhi absorpsi zat gizi/efektivitas obat" });
  }

  /* perilaku */
  if (S.ekologi.edukasi === "belum"){
    recs.push({ code: "NB-1.1", pLabel: "Pengetahuan yang Kurang Terkait Gizi & Makanan",
      etiologi: "berkaitan dengan belum pernahnya menerima edukasi gizi",
      tanda: "ditandai dengan riwayat edukasi gizi negatif dan risiko pemilihan makanan yang kurang tepat" });
  }

  return recs;
},

/* ================================================================ STEP 4 */
renderIntervensi(){
  const root = document.getElementById("step-4");
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 4</span> Intervensi Gizi</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-primary" id="btn-rec-intv" type="button">Buat Rekomendasi Otomatis</button>
      <button class="btn btn-outline" id="btn-add-intv" type="button">+ Tambah Intervensi</button>
    </div>
  </div>
  <div id="intv-list"></div>`;
  document.getElementById("btn-rec-intv").addEventListener("click", () => this.recommendIntervensi());
  document.getElementById("btn-add-intv").addEventListener("click", () => this.addIntervensi());
  if (!S.intervensi.length) this.recommendIntervensi(true);
  this.renderIntvList();
},

renderIntvList(){
  const el = document.getElementById("intv-list");
  if (!el) return;
  if (!S.intervensi.length){
    el.innerHTML = `<div class="empty-hint">Belum ada rencana intervensi.</div>`;
    return;
  }
  el.innerHTML = S.intervensi.map((v, i) => `
  <div class="card" style="padding:18px">
    <div class="grid g2">
      <div class="field"><label>Kode intervensi PAGT</label>
        <input type="text" id="intv-p-${i}" value="${UI.esc(v.code + (v.title ? " \u2014 " + v.title : ""))}" placeholder="Ketik kode/istilah (mis. ND-1)" autocomplete="off"></div>
      <div style="display:flex;align-items:flex-end;gap:8px">
        <span class="badge b-blue">${UI.esc(v.code)}</span>
        <button class="btn btn-danger btn-sm" data-intv-del="${i}" type="button" style="margin-left:auto">Hapus</button>
      </div>
    </div>
    <div class="field" style="margin-top:10px"><label>Rencana intervensi</label>
      <textarea id="intv-t-${i}" style="min-height:80px">${UI.esc(v.teks)}</textarea></div>
  </div>`).join("");

  S.intervensi.forEach((v, i) => {
    const pInput = document.getElementById("intv-p-" + i);
    UI.attachSearch(pInput, window.PAGT.intervention, opt => {
      v.code = opt.code; v.title = opt.title;
      pInput.value = `${opt.code} \u2014 ${opt.title}`;
      if (!document.getElementById("intv-t-" + i).value.trim()) document.getElementById("intv-t-" + i).value = opt.description;
      v.teks = document.getElementById("intv-t-" + i).value;
      App.save();
    }, opt => ({ label: `${opt.code} \u2014 ${opt.title}`, sub: opt.description.slice(0, 100) }));
    pInput.addEventListener("change", () => {
      const m = pInput.value.match(/^([A-Z]{2}-[\d.]+)\s*(?:\u2014|-)?\s*(.*)$/);
      if (m){ v.code = m[1]; v.title = m[2] || v.title; } else { v.code = pInput.value; v.title = ""; }
      App.save();
    });
    document.getElementById("intv-t-" + i).addEventListener("input", e => { v.teks = e.target.value; App.save(); });
  });
  UI.$$("[data-intv-del]", el).forEach(b => b.addEventListener("click", () => {
    S.intervensi.splice(+b.dataset.intvDel, 1); this.renderIntvList(); App.save();
  }));
},

addIntervensi(code = "", title = "", teks = ""){
  S.intervensi.push({ code, title, teks });
  this.renderIntvList(); App.save();
},

recommendIntervensi(silent){
  const keb = Assessment.kebutuhan(), mk = Assessment.makroHasil();
  const diet = S.preskripsi.jenis || "[sesuai preskripsi diet]";
  const list = [];
  let nd1 = `Pasien direkomendasikan untuk makan 3x/hari dengan 2 selingan sesuai diet ${diet} per oral dengan komposisi`;
  if (keb && mk) nd1 += ` energi ${Calc.fmtInt(keb.energy)} kkal, protein ${Calc.fmt(mk.protein)} g, lemak ${Calc.fmt(mk.lemak)} g, dan karbohidrat ${Calc.fmt(mk.karbo)} g.`;
  else nd1 += " yang sesuai dengan kebutuhan gizi pasien.";
  list.push({ code: "ND-1", title: "Makanan Utama dan Snack", teks: nd1 });
  list.push({ code: "RC-1", title: "Kolaborasi dan Rujukan dalam Asuhan Gizi", teks: "Pasien dianjurkan untuk kontrol rutin kepada DPJP dan mengonsumsi obat yang diberikan sesuai anjuran." });
  if (S.ekologi.edukasi === "sudah"){
    list.push({ code: "E-2", title: "Konseling Gizi", teks: "Pasien diberikan konseling gizi terstruktur dengan pendekatan komunikasi terapeutik dan motivasional terkait tujuan diet, prinsip, dan syarat diet serta diberikan motivasi dan dukungan untuk menjalani diet." });
  } else {
    list.push({ code: "E-1", title: "Edukasi Gizi", teks: "Pasien diberikan informasi terkait tujuan diet, prinsip, dan syarat diet serta diberikan motivasi dan dukungan untuk menjalani diet." });
  }
  /* tambahan otomatis: interaksi obat */
  if (S.farmako.some(f => f.matched)){
    list.push({ code: "ND-6", title: "Manajemen Obat Terkait Gizi", teks: `Koordinasi waktu pemberian obat (${S.farmako.map(f => f.nama).join(", ")}) terhadap makanan untuk meminimalkan interaksi obat\u2013makanan sesuai anjuran.` });
  }
  S.intervensi = list;
  this.renderIntvList(); App.save();
  if (!silent) UI.toast("Rekomendasi intervensi dibuat \u2014 silakan sunting", true);
},

/* ================================================================ STEP 5 */
renderMonev(){
  const root = document.getElementById("step-5");
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 5</span> Monitoring dan Evaluasi (Monev)</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-primary" id="btn-rec-monev" type="button">Buat Rekomendasi Otomatis</button>
      <button class="btn btn-outline" id="btn-add-monev" type="button">+ Tambah Monev</button>
    </div>
  </div>
  <div id="monev-list"></div>`;
  document.getElementById("btn-rec-monev").addEventListener("click", () => this.recommendMonev());
  document.getElementById("btn-add-monev").addEventListener("click", () => this.addMonev());
  if (!S.monev.length) this.recommendMonev(true);
  this.renderMonevList();
},

renderMonevList(){
  const el = document.getElementById("monev-list");
  if (!el) return;
  if (!S.monev.length){ el.innerHTML = `<div class="empty-hint">Belum ada rencana monev.</div>`; return; }
  el.innerHTML = `<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th style="width:60px">No</th><th style="width:32%">Kode &amp; Indikator Monev</th><th>Target Hasil</th><th style="width:26%">Metode Evaluasi</th><th></th></tr></thead>
    <tbody>${S.monev.map((m, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>
          <input type="text" id="monev-p-${i}" value="${UI.esc(m.code + (m.label ? " \u2014 " + m.label : ""))}" placeholder="Ketik kode (mis. FH-1.2.2)" autocomplete="off" style="margin-bottom:6px">
          <div><span class="badge b-blue">${UI.esc(m.code)}</span></div>
        </td>
        <td><textarea data-monev="${i}" data-f="target" style="min-height:64px;width:100%;border:1px solid var(--line);border-radius:8px;padding:8px">${UI.esc(m.target)}</textarea></td>
        <td><textarea data-monev="${i}" data-f="metode" style="min-height:64px;width:100%;border:1px solid var(--line);border-radius:8px;padding:8px">${UI.esc(m.metode)}</textarea></td>
        <td><button class="del" data-monev-del="${i}" type="button">\u00d7</button></td>
      </tr>`).join("")}</tbody></table></div>`;

  S.monev.forEach((m, i) => {
    const pInput = document.getElementById("monev-p-" + i);
    UI.attachSearch(pInput, window.PAGT.assessment, opt => {
      m.code = opt.code; m.label = opt.label;
      pInput.value = `${opt.code} \u2014 ${opt.label}`;
      App.save();
    }, opt => ({ label: `${opt.code} \u2014 ${opt.label}`, sub: opt.domain }));
    pInput.addEventListener("change", () => {
      const m2 = pInput.value.match(/^([A-Z]{2}-[\d.]+)\s*(?:\u2014|-)?\s*(.*)$/);
      if (m2){ m.code = m2[1]; m.label = m2[2] || m.label; } else { m.code = pInput.value; m.label = ""; }
      App.save();
    });
  });
  UI.$$("[data-monev]", el).forEach(ta => ta.addEventListener("input", e => {
    S.monev[+ta.dataset.monev][ta.dataset.f] = e.target.value; App.save();
  }));
  UI.$$("[data-monev-del]", el).forEach(b => b.addEventListener("click", () => {
    S.monev.splice(+b.dataset.monevDel, 1); this.renderMonevList(); App.save();
  }));
},

addMonev(code = "", label = "", target = "", metode = ""){
  S.monev.push({ code, label, target, metode });
  this.renderMonevList(); App.save();
},

recommendMonev(silent){
  const list = [];
  list.push({ code: "FH-1.2.2", label: "Asupan makanan", target: "Asupan makan pasien memenuhi \u2265 90% kebutuhan energi dan zat gizi per hari", metode: "Recall 24 jam dan observasi visual Comstock pada setiap kunjungan" });
  list.push({ code: "PD-1.1", label: "Temuan fisik terfokus gizi", target: "Tanda vital dalam rentang normal dan tidak terdapat pemburukan tanda klinis terkait gizi", metode: "Pemeriksaan fisik dan pemantauan tanda vital setiap kunjungan" });
  list.push({ code: "FH-4.1", label: "Pengetahuan gizi & makanan", target: "Pasien/keluarga mampu menjelaskan tujuan, prinsip, dan syarat diet dengan benar", metode: "Wawancara/edukasi gizi dan kuis pengetahuan gizi sederhana" });

  const abnBio = S.biokimia.filter(b => {
    const st = Assessment._bioStatusHTML(b);
    return b.value !== null && b.value !== undefined && (st.includes("b-red") || st.includes("b-amber"));
  });
  if (abnBio.length){
    list.push({ code: "BD-1.2", label: "Profil elektrolit & renal (menyesuaikan parameter abnormal)", target: `Nilai ${abnBio.map(b => b.name).join(", ")} kembali ke rentang normal`, metode: "Pemeriksaan laboratorium berkala melalui rekam medis" });
  }
  const imt = S.antro.bb && S.antro.tb ? Calc.imt(S.antro.bb, S.antro.tb) : null;
  if (imt !== null && (imt < 18.5 || imt > 25)){
    list.push({ code: "AD-1.1.2", label: "Berat badan", target: `Berat badan bergerak menuju rentang ideal (IMT 18,5-25 kg/m\u00b2; saat ini ${Calc.fmt(imt)} kg/m\u00b2)`, metode: "Pengukuran berat badan rutin setiap kunjungan" });
  }
  if (S.mode === "anak"){
    const usia = App.usia();
    if (usia && S.antro.bb && S.antro.tb){
      list.push({ code: "AD-1.1.6", label: "Indeks pola pertumbuhan/peringkat persentil", target: "Z-score antropometri anak membaik menuju \u2265 -2 SD pada semua indeks", metode: "Pengukuran antropometri dan plot pada grafik pertumbuhan WHO (KMS) setiap kunjungan" });
    }
  }
  S.monev = list;
  this.renderMonevList(); App.save();
  if (!silent) UI.toast("Rekomendasi monev dibuat \u2014 silakan sunting", true);
},

/* ================================================================ STEP 6 */
renderPreskripsi(){
  const root = document.getElementById("step-6");
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 6</span> Preskripsi Diet</div>
    <div class="field">
      <label>Jenis Diet</label>
      <input type="text" id="diet-jenis" value="${UI.esc(S.preskripsi.jenis)}" placeholder="Ketik jenis diet (mis. Diet Diabetes Mellitus, Diet Rendah Natrium / DASH...)" autocomplete="off">
      <div class="hint">${S.mode === "anak" ? "Menampilkan diet anak terlebih dahulu" : "Menampilkan diet dewasa (Gizi Klinik) terlebih dahulu"} \u2014 diet dari kategori lain tetap dapat dicari</div>
    </div>
  </div>
  <div class="grid g1" id="presk-fields">
    <div class="card">
      <div class="card-title">Tujuan Diet</div>
      <textarea id="diet-tujuan" style="min-height:110px" placeholder="Terisi otomatis sesuai jenis diet yang dipilih...">${UI.esc(S.preskripsi.tujuan)}</textarea>
    </div>
    <div class="card">
      <div class="card-title">Prinsip Diet</div>
      <textarea id="diet-prinsip" style="min-height:150px" placeholder="Terisi otomatis sesuai jenis diet yang dipilih...">${UI.esc(S.preskripsi.prinsip)}</textarea>
    </div>
    <div class="card">
      <div class="card-title">Syarat Diet</div>
      <textarea id="diet-syarat" style="min-height:150px" placeholder="Terisi otomatis sesuai jenis diet yang dipilih...">${UI.esc(S.preskripsi.syarat)}</textarea>
    </div>
  </div>
`;

  const jenisInput = document.getElementById("diet-jenis");
  const dietList = [...window.DIETS].sort((a, b) => (a.scope === S.mode ? 0 : 1) - (b.scope === S.mode ? 0 : 1));
  UI.attachSearch(jenisInput, dietList, opt => {
    S.preskripsi.jenis = opt.title;
    jenisInput.value = opt.title;
    this.fillDiet(opt.title);
    UI.toast("Materi " + opt.title + " dimuat", true);
    App.save();
  }, opt => ({ label: opt.title, sub: opt.category }));
  jenisInput.addEventListener("change", () => { S.preskripsi.jenis = jenisInput.value; App.save(); });
  document.getElementById("diet-tujuan").addEventListener("input", e => { S.preskripsi.tujuan = e.target.value; App.save(); });
  document.getElementById("diet-prinsip").addEventListener("input", e => { S.preskripsi.prinsip = e.target.value; App.save(); });
  document.getElementById("diet-syarat").addEventListener("input", e => { S.preskripsi.syarat = e.target.value; App.save(); });
},

fillDiet(title, manual){
  if (!title){ if (manual) UI.toast("Pilih jenis diet terlebih dahulu"); return; }
  const d = window.DIETS.find(x => x.title.toLowerCase() === title.toLowerCase()) || window.DIETS.find(x => x.title.toLowerCase().includes(title.toLowerCase()));
  if (!d){ if (manual) UI.toast("Jenis diet tidak ditemukan \u2014 silakan isi manual"); return; }
  S.preskripsi.tujuan = d.tujuan || "";
  S.preskripsi.prinsip = d.prinsip || "";
  S.preskripsi.syarat = d.syarat || "";
  document.getElementById("diet-tujuan").value = S.preskripsi.tujuan;
  document.getElementById("diet-prinsip").value = S.preskripsi.prinsip;
  document.getElementById("diet-syarat").value = S.preskripsi.syarat;
  App.save();
}
};
window.Plan = Plan;
