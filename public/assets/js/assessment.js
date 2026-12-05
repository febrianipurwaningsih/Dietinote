/* =====================================================================
   Dietinote — assessment.js
   Step 2: Assessment Gizi (AD, BD, PD, FH, CH, Farmakologi)
   Antropometri + perhitungan kebutuhan gizi (dewasa & anak),
   biokimia, fisik/klinis (TTV + temuan), dietary history (recall & FFQ),
   ekologi, farmakologi — dengan kotak kesimpulan otomatis yang editable.
===================================================================== */
"use strict";

const Assessment = {

/* ============================================================= RENDER */
render(){
  const root = document.getElementById("step-2");
  const anak = S.mode === "anak";
  root.innerHTML = `
  <div class="card">
    <div class="card-title"><span class="code">STEP 2</span> Assessment Gizi (Pengkajian Gizi)</div>
  </div>

  <div class="acc open" id="acc-antro">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code">AD</span><span class="acc-title">${anak ? "Antropometri &amp; Kondisi Klinis Anak (Z-Score WHO)" : "Antropometri (AD)"}</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="antro-body"></div></div>
  </div>

  <div class="acc" id="acc-keb">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#0369A1">NP-1.1</span><span class="acc-title">Perhitungan Kebutuhan Gizi</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="keb-body"></div></div>
  </div>

  <div class="acc" id="acc-bio">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#B45309">BD</span><span class="acc-title">Biokimia, Data Pemeriksaan Medis &amp; Prosedur</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="bio-body"></div></div>
  </div>

  <div class="acc" id="acc-fisik">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#7C3AED">PD</span><span class="acc-title">Fisik / Klinis (TTV &amp; Temuan Fisik Terfokus Gizi)</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="fisik-body"></div></div>
  </div>

  <div class="acc" id="acc-diet">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#0E7490">FH</span><span class="acc-title">Dietary History (Recall 24 Jam &amp; SQ-FFQ)</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="diet-body"></div></div>
  </div>

  <div class="acc" id="acc-eko">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#475569">CH</span><span class="acc-title">Ekologi / Riwayat Personal</span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="eko-body"></div></div>
  </div>

  <div class="acc" id="acc-farmako">
    <button class="acc-head" type="button" data-acc>
      <span class="acc-code" style="background:#9F1239">FH-3.1</span><span class="acc-title">Farmakologi <span class="badge b-gray" style="margin-left:4px">Opsional</span></span>
      <svg class="acc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>
    </button>
    <div class="acc-body"><div id="farmako-body"></div></div>
  </div>`;

  UI.$$(".acc-head", root).forEach(h => h.addEventListener("click", () => h.parentElement.classList.toggle("open")));
  this.renderAntro();
  this.renderKeb();
  this.renderBio();
  this.renderFisik();
  this.renderDiet();
  this.renderEko();
  this.renderFarmako();
},

/* ================================================== ANTROPENTRI */
renderAntro(){
  const el = document.getElementById("antro-body");
  if (S.mode === "anak") return this.renderAntroAnak(el);
  const a = S.antro, usia = App.usia();
  el.innerHTML = `
  <div class="grid g3">
    <div class="field"><label>Berat Badan (kg) <span class="ch">AD-1.1.2</span></label>
      <input type="number" step="0.1" id="antro-bb" value="${a.bb ?? ""}" placeholder="mis. 60"></div>
    <div class="field"><label>Tinggi Badan (cm) <span class="ch">AD-1.1.1</span></label>
      <input type="number" step="0.1" id="antro-tb" value="${a.tb ?? ""}" placeholder="mis. 160"></div>
    <div class="field"><label>Usia <span class="ch">AD-1.1.1/CH-1.1.1</span></label>
      <input type="text" id="antro-usia-auto" value="${usia ? Calc.usiaTahunText(usia) : ""}" disabled></div>
  </div>
  <div class="check-row" style="max-width:420px">
    <input type="checkbox" id="antro-hamil" ${a.hamil ? "checked" : ""}>
    <label for="antro-hamil" style="font-size:.88rem">Pasien Ibu Hamil</label>
  </div>
  <div class="grid g4" id="hamil-wrap" style="margin-top:12px;${a.hamil ? "" : "display:none"}">
    <div class="field"><label>BB Sebelum Hamil (kg) <span class="ch">AD-1.1.2</span></label>
      <input type="number" step="0.1" id="antro-bbsh" value="${a.bbSebelumHamil ?? ""}" placeholder="mis. 52"></div>
    <div class="field"><label>Trimester Kehamilan</label>
      <select id="antro-trimester">
        <option value="1" ${a.trimester === "1" ? "selected" : ""}>Trimester 1</option>
        <option value="2" ${a.trimester === "2" ? "selected" : ""}>Trimester 2</option>
        <option value="3" ${a.trimester === "3" ? "selected" : ""}>Trimester 3</option>
      </select></div>
    <div class="field"><label>Usia Kehamilan (minggu)</label>
      <input type="number" step="1" min="1" max="42" id="antro-usiahamil" value="${a.usiaHamil ?? Calc.trimesterMinggu[a.trimester || "2"]}" placeholder="mis. 27"></div>
    <div class="field"><label>LILA — Lingkar Lengan Atas (cm) <span class="ch">AD-1.1.7</span></label>
      <input type="number" step="0.1" id="antro-lila" value="${a.lila ?? ""}" placeholder="mis. 23.0">
      <div class="hint">Deteksi risiko KEK: WUS 15-49 th dengan LILA &lt; 23,5 cm</div></div>
  </div>
  <div id="antro-result"></div>
  ${this._summaryHTML("antro")}`;

  const bbI = document.getElementById("antro-bb"), tbI = document.getElementById("antro-tb"), lilaI = document.getElementById("antro-lila");
  const bbshI = document.getElementById("antro-bbsh"), triI = document.getElementById("antro-trimester"), uhI = document.getElementById("antro-usiahamil");
  const upd = () => {
    S.antro.bb = Calc.num(bbI.value); S.antro.tb = Calc.num(tbI.value); S.antro.lila = Calc.num(lilaI.value);
    S.antro.bbSebelumHamil = Calc.num(bbshI.value); S.antro.usiaHamil = Calc.num(uhI.value);
    this.updateAntroResult(); this.updateKebResult(); this.autoSummary("antro"); App.save();
  };
  [bbI, tbI, lilaI, bbshI, uhI].forEach(i => i.addEventListener("input", upd));
  triI.addEventListener("change", e => {
    S.antro.trimester = e.target.value;
    /* usia kehamilan otomatis mengikuti trimester (masih dapat diubah manual) */
    const defM = Calc.trimesterMinggu[S.antro.trimester] || 27;
    S.antro.usiaHamil = defM; uhI.value = defM;
    this.updateAntroResult(); this.updateKebResult(); this.autoSummary("antro"); App.save();
  });
  document.getElementById("antro-hamil").addEventListener("change", e => {
    S.antro.hamil = e.target.checked;
    if (S.antro.hamil){
      /* ibu hamil & ibu menyusui saling eksklusif — matikan ceklis ibu menyusui (ada di bagian Perhitungan Kebutuhan Gizi) */
      if (S.antro.menyusui){
        S.antro.menyusui = false;
        const mb = document.getElementById("keb-menyusui"); if (mb) mb.checked = false;
        const mp = document.getElementById("keb-menyusui-periode"); if (mp) mp.style.display = "none";
      }
      if (!S.antro.usiaHamil){ S.antro.usiaHamil = Calc.trimesterMinggu[S.antro.trimester || "2"] || 27; uhI.value = S.antro.usiaHamil; }
    }
    document.getElementById("hamil-wrap").style.display = S.antro.hamil ? "" : "none";
    const msWrap = document.getElementById("keb-menyusui-wrap");
    if (msWrap) msWrap.style.display = S.antro.hamil ? "none" : "";
    this.updateKebVisible();
    this.updateAntroResult(); this.updateKebResult(); this.autoSummary("antro"); App.save();
  });
  this.updateAntroResult();
  this.autoSummary("antro");
},

renderAntroAnak(el){
  const a = S.antro, k = S.anak;
  const usia = App.usia();
  el.innerHTML = `
  <div class="grid g3">
    <div class="field"><label>Usia <span class="ch">CH-1.1.1</span></label>
      <input type="text" id="antro-usia-auto" value="${usia ? usia.text + " (" + Calc.r1(usia.totalMonths) + " bulan)" : ""}" disabled></div>
    <div class="field"><label>Berat Badan (kg) <span class="ch">AD-1.1.2</span></label>
      <input type="number" step="0.01" id="antro-bb" value="${a.bb ?? ""}" placeholder="mis. 9.5"></div>
    <div class="field"><label>Panjang/Tinggi Badan (cm) <span class="ch">AD-1.1.1</span></label>
      <input type="number" step="0.1" id="antro-tb" value="${a.tb ?? ""}" placeholder="mis. 75"></div>
  </div>
  <div class="grid g3" style="margin-top:12px">
    <div class="field"><label>Cara Ukur</label>
      <select id="anak-cara">
        <option value="telentang" ${k.caraUkur === "telentang" ? "selected" : ""}>Berbaring / telentang (PB)</option>
        <option value="berdiri" ${k.caraUkur === "berdiri" ? "selected" : ""}>Berdiri (TB)</option>
      </select></div>
    <div class="field"><label>LILA (cm) <span class="ch">AD-1.1.7</span></label>
      <input type="number" step="0.1" id="anak-lila" value="${k.lila ?? ""}" placeholder="opsional (3-60 bln)"></div>
    <div class="field"><label>Lingkar Kepala / LK (cm) <span class="ch">AD-1.1.3</span></label>
      <input type="number" step="0.1" id="anak-lk" value="${k.lk ?? ""}" placeholder="opsional (0-60 bln)"></div>
  </div>
  <div class="check-row" style="max-width:420px;margin-top:10px">
    <input type="checkbox" id="anak-edema" ${k.edema ? "checked" : ""}>
    <label for="anak-edema" style="font-size:.88rem">Odema Klinis</label>
  </div>
  <div id="antro-result"></div>
  ${this._summaryHTML("antro")}`;

  const bbI = document.getElementById("antro-bb"), tbI = document.getElementById("antro-tb");
  const upd = () => {
    S.antro.bb = Calc.num(bbI.value); S.antro.tb = Calc.num(tbI.value);
    S.anak.lila = Calc.num(document.getElementById("anak-lila").value);
    S.anak.lk = Calc.num(document.getElementById("anak-lk").value);
    this.updateAntroResult(); this.updateKebResult(); this.autoSummary("antro"); App.save();
  };
  ["antro-bb","antro-tb","anak-lila","anak-lk"].forEach(id => document.getElementById(id).addEventListener("input", upd));
  document.getElementById("anak-cara").addEventListener("change", e => { S.anak.caraUkur = e.target.value; this.updateAntroResult(); this.autoSummary("antro"); this.updateKebResult(); App.save(); });
  document.getElementById("anak-edema").addEventListener("change", e => { S.anak.edema = e.target.checked; this.updateAntroResult(); this.autoSummary("antro"); App.save(); });
  this.updateAntroResult();
  this.autoSummary("antro");
},

updateAntroResult(){
  const box = document.getElementById("antro-result");
  if (!box) return;
  const a = S.antro, usia = App.usia(), jk = S.pasien.jk;
  if (S.mode === "anak"){
    if (!a.bb || !a.tb || !usia || a.bb <= 0 || a.tb <= 0){ box.innerHTML = ""; return; }
    const zs = Calc.zScoreAll(jk, usia.totalMonths, a.bb, a.tb, S.anak.caraUkur, S.anak.edema, S.anak.lk, S.anak.lila);
    const imt = Calc.imt(a.bb, a.tb);
    const bbiN = Calc.bbiAnak(usia);
    let rows = "";
    for (const z of zs){
      rows += `<tr><td><b>${z.index}</b>${z.note ? `<br><small style="color:var(--ink-3)">${UI.esc(z.note)}</small>` : ""}</td>
        <td class="mono">${z.z >= 0 ? "+" : ""}${z.z}</td>
        <td><span class="badge b-${z.tone === "green" ? "green" : z.tone === "amber" ? "amber" : z.tone === "red" ? "red" : "blue"}">${UI.esc(z.category)}</span></td></tr>`;
    }
    box.innerHTML = `
    <div class="result-box">
      <div class="result-grid" style="margin-bottom:10px">
        <div class="result-item"><div class="lbl">IMT</div><div class="val">${Calc.fmt(imt)} <small>kg/m²</small></div></div>
        ${bbiN ? `<div class="result-item"><div class="lbl">BBI (Nelson 2007)</div><div class="val">${bbiN.bbi} <small>kg</small></div></div>` : ""}
      </div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Indeks WHO</th><th>Z-Score</th><th>Interpretasi</th></tr></thead><tbody>${rows || `<tr><td colspan="3" style="color:var(--ink-3)">Usia di luar rentang referensi PSG Balita (0-60 bulan) — hanya IMT/U yang dinilai.</td></tr>`}</tbody></table></div>
      ${bbiN ? `<div class="formula">${UI.esc(bbiN.rumus)} = ${Calc.fmt(bbiN.bbi)} kg</div>` : ""}
    </div>`;
    return;
  }
  /* ---- Ibu hamil: IMT awal (BB sebelum hamil) & BBIH sesuai Gambar 1 ---- */
  if (a.hamil){
    if (!a.tb || a.tb <= 0 || !a.bbSebelumHamil || a.bbSebelumHamil <= 0){
      box.innerHTML = `<div class="warn-note">Isi TB dan BB sebelum hamil untuk menghitung IMT awal &amp; BBIH ibu hamil.</div>`;
      return;
    }
    const usiaTahun = usia ? usia.years : null;
    const imtAwal = Calc.imt(a.bbSebelumHamil, a.tb);
    const kat = Calc.imtHamilTarget(imtAwal);
    const tone = imtAwal < 18.5 ? "amber" : imtAwal < 25 ? "green" : imtAwal < 30 ? "amber" : "red";
    const bbih = a.usiaHamil ? Calc.bbih(a.tb, a.usiaHamil) : null;
    const lila = a.lila ? Calc.lilaInterpret(a.lila, usiaTahun, jk) : null;
    const naik = a.bb ? Calc.r1(a.bb - a.bbSebelumHamil) : null;
    box.innerHTML = `
    <div class="result-box">
      <div class="result-grid">
        <div class="result-item"><div class="lbl">IMT Awal (sebelum hamil)</div><div class="val">${Calc.fmt(imtAwal)} <small>kg/m\u00b2</small></div>
          <span class="badge b-${tone}">${kat.label}</span></div>
        ${bbih ? `<div class="result-item"><div class="lbl">BBIH</div><div class="val">${Calc.fmt(bbih.bbih)} <small>kg</small></div>
          <span class="badge b-blue">Trimester ${a.trimester || "-"} \u2014 ${a.usiaHamil} minggu</span></div>` : ""}
        <div class="result-item"><div class="lbl">Target Kenaikan BB</div><div class="val">${kat.target}</div>
          <div class="hint" style="font-size:.72rem">Berdasarkan IMT awal sebelum hamil</div></div>
        ${naik !== null ? `<div class="result-item"><div class="lbl">Kenaikan BB saat ini</div><div class="val">${naik >= 0 ? "+" : ""}${Calc.fmt(naik)} <small>kg</small></div>
          <span class="badge b-gray">dari BB sebelum hamil ${Calc.fmt(a.bbSebelumHamil)} kg</span></div>` : ""}
        ${lila ? `<div class="result-item"><div class="lbl">LILA (NCHS ${lila.range} th)</div><div class="val">${lila.pct}%</div>
          <span class="badge b-${lila.status === "Normal" ? "green" : lila.status === "Kurus" ? "amber" : "red"}">${lila.status}</span>
          ${lila.kek ? `<span class="badge b-red">Risiko KEK (LILA &lt; 23,5 cm)</span>` : ""}</div>` : ""}
      </div>
      <div class="formula">IMT awal = BB sebelum hamil \u00f7 TB\u00b2 = ${Calc.fmt(a.bbSebelumHamil)} \u00f7 ${Calc.fmt(a.tb / 100, 2)}\u00b2 = ${Calc.fmt(imtAwal)} kg/m\u00b2 (${kat.label})
${bbih ? `BBIH = BBI sebelum hamil + (usia kehamilan dalam minggu \u00d7 0,35 kg) = ${Calc.fmt(bbih.bbiSebelum)} + (${a.usiaHamil} \u00d7 0,35) = ${Calc.fmt(bbih.bbih)} kg` : ""}
Target kenaikan berat badan (IMT awal ${kat.label.split(" (")[0]}): ${kat.target}
${a.bb && bbih ? `Kenaikan BB saat ini = BB saat ini \u2013 BB sebelum hamil = ${Calc.fmt(a.bb)} \u2013 ${Calc.fmt(a.bbSebelumHamil)} = ${naik >= 0 ? "+" : ""}${Calc.fmt(naik)} kg` : ""}
${lila ? `%LILA = (LILA \u00f7 LLA standar NCHS) \u00d7 100 = ${a.lila} \u00f7 ${lila.std} \u00d7 100 = ${lila.pct}%` : ""}</div>
    </div>`;
    return;
  }
  if (!a.bb || !a.tb || a.bb <= 0 || a.tb <= 0){ box.innerHTML = ""; return; }
  const imt = Calc.imt(a.bb, a.tb), kat = Calc.imtClassify(imt);
  const usiaTahun = usia ? usia.years : null;
  const bbi = Calc.bbiDewasa(a.tb, usiaTahun, jk);
  const pct = bbi ? a.bb / bbi.bbi * 100 : null;
  const bba = bbi && pct !== null && pct > 120 ? Calc.bbAdjusted(bbi.bbi, a.bb) : null;
  const lila = a.hamil && a.lila ? Calc.lilaInterpret(a.lila, usiaTahun, jk) : null;
  box.innerHTML = `
  <div class="result-box">
    <div class="result-grid">
      <div class="result-item"><div class="lbl">IMT</div><div class="val">${Calc.fmt(imt)} <small>kg/m²</small></div>
        <span class="badge b-${kat.tone}">${kat.label}</span>
        <div class="hint" style="font-size:.72rem">Klasifikasi Permenkes RI 2014: &lt;18,5 BB Kurang; 18,5-25 Normal; 25,1-27 BB Berlebih; &gt;27 Obesitas</div></div>
      ${bbi ? `<div class="result-item"><div class="lbl">BBI (${bbi.bbi === a.tb - 100 ? "Broca II" : "Broca I"})</div><div class="val">${Calc.fmt(bbi.bbi)} <small>kg</small></div>
        ${pct !== null ? `<span class="badge b-${pct > 109 ? "amber" : pct > 99 ? "green" : "red"}">%BBI ${Calc.fmt(pct)}% — ${Calc.pctBBIClassify(pct)}</span>` : ""}</div>` : ""}
      ${bba ? `<div class="result-item"><div class="lbl">BB Adjusted (Krenitsky 2005)</div><div class="val">${Calc.fmt(bba.bba)} <small>kg</small></div>
        <span class="badge b-amber">%BBI &gt; 120% — gunakan BB adjusted</span></div>` : ""}
      ${lila ? `<div class="result-item"><div class="lbl">LILA (NCHS ${lila.range} th)</div><div class="val">${lila.pct}%</div>
        <span class="badge b-${lila.status === "Normal" ? "green" : lila.status === "Kurus" ? "amber" : "red"}">${lila.status}</span>
        ${lila.kek ? `<span class="badge b-red">Risiko KEK (LILA &lt; 23,5 cm)</span>` : ""}</div>` : ""}
    </div>
    <div class="formula">IMT = BB \u00f7 TB\u00b2 = ${Calc.fmt(a.bb)} \u00f7 ${Calc.fmt(a.tb / 100, 2)}\u00b2 = ${Calc.fmt(imt)} kg/m\u00b2
${bbi ? UI.esc(bbi.rumus) + " = " + Calc.fmt(bbi.bbi) + " kg" : ""}
${bba ? "BB Adjusted (Krenitsky 2005): BBA = BBI + 0,25 \u00d7 (BB aktual \u2013 BBI) = " + Calc.fmt(bbi.bbi) + " + 0,25 \u00d7 (" + Calc.fmt(a.bb) + " \u2013 " + Calc.fmt(bbi.bbi) + ") = " + Calc.fmt(bba.bba) + " kg" : ""}
${lila ? "%LILA = (LILA \u00f7 LLA standar NCHS) \u00d7 100 = " + a.lila + " \u00f7 " + lila.std + " \u00d7 100 = " + lila.pct + "%" : ""}</div>
  </div>`;
},

/* ================================================== KEBUTUHAN GIZI */
renderKeb(){
  const el = document.getElementById("keb-body");
  const anak = S.mode === "anak";
  el.innerHTML = `
  ${anak ? `
  <div class="sub-title" style="font-weight:700;color:var(--teal-dark);margin-bottom:10px">Energi — Rumus EER Anak (0-18 th)</div>
  <div class="seg blue" id="keb-mode"></div>
  <div id="keb-giziburuk"></div>
  <div id="keb-eer" style="margin-top:12px"></div>
  <div id="keb-eer-result"></div>
  ` : `
  <div class="sub-title" style="font-weight:700;color:var(--teal-dark);margin-bottom:10px">Energi Utama — Pilih Metode Perhitungan</div>
  <div class="seg blue" id="keb-mode"></div>
  <div class="keb-menyusui" id="keb-opsi-wrap">
    <div class="check-row keb-menyusui-check" id="keb-menyusui-wrap" style="${S.antro.hamil ? "display:none;" : ""}">
      <input type="checkbox" id="keb-menyusui" ${S.antro.menyusui ? "checked" : ""}>
      <label for="keb-menyusui">Pasien Ibu Menyusui</label>
    </div>
    <div class="field keb-menyusui-periode" id="keb-menyusui-periode" style="${S.antro.menyusui ? "" : "display:none"}">
      <label>Periode Menyusui</label>
      <select id="keb-menyusui-pilih">
        <option value="1" ${S.antro.menyusuiPeriode === "1" ? "selected" : ""}>6 Bulan Pertama</option>
        <option value="2" ${S.antro.menyusuiPeriode === "2" ? "selected" : ""}>6 Bulan Kedua</option>
      </select>
    </div>
    <div class="check-row" id="keb-def-check" style="flex:0 0 auto">
      <input type="checkbox" id="keb-def" ${S.keb.adjMode === "defisit" ? "checked" : ""}>
      <label for="keb-def">Defisit Kalori</label>
    </div>
    <div class="check-row" id="keb-sur-check" style="flex:0 0 auto">
      <input type="checkbox" id="keb-sur" ${S.keb.adjMode === "surplus" ? "checked" : ""}>
      <label for="keb-sur">Surplus Kalori</label>
    </div>
    <div id="keb-adj-wrap" style="${S.keb.adjMode ? "" : "display:none"};flex:1 1 100%;margin-top:2px">
      <div class="field" style="margin:0;max-width:340px">
        <label id="keb-adj-label">${S.keb.adjMode === "surplus" ? "Jumlah Surplus Kalori (kkal/hari)" : "Jumlah Defisit Kalori (kkal/hari)"}</label>
        <input type="number" min="0" step="any" inputmode="decimal" id="keb-adj-val" value="${UI.esc((S.keb.adjKalori || "").replace(/[-+\u2212\u2013\s]/g, ""))}" placeholder="mis. 300">
      </div>
      <div class="hint" id="keb-adj-hint">${S.keb.adjMode === "surplus" ? "Cukup tulis angka (mis. 300) \u2014 energi akhir otomatis ditambah; zat gizi lain mengikuti." : "Cukup tulis angka (mis. 300) \u2014 energi akhir otomatis dikurangi; zat gizi lain mengikuti."}</div>
      <div class="hint" id="keb-adj-preview" style="color:var(--teal-dark);font-weight:600"></div>
    </div>
  </div>
  <div id="keb-mifflin" style="margin-top:12px"></div>
  <div id="keb-perkeni" style="margin-top:12px"></div>
  <div id="keb-ginjal" style="margin-top:12px"></div>
  <div id="keb-energy-result"></div>
  `}
  <hr class="divider">
  <div class="sub-title" style="font-weight:700;color:var(--teal-dark);margin:12px 0">Makronutrien</div>
  <div id="keb-makro"></div>
  <hr class="divider">
  <div class="sub-title" style="font-weight:700;color:var(--teal-dark);margin:12px 0">Kebutuhan Zat Gizi Mikro / Lainnya
    <button class="btn btn-ghost btn-sm" id="btn-akg" type="button" style="margin-left:auto">
      <svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 5h16v2H4zm0 6h16v2H4zm0 6h16v2H4z" fill="currentColor"/></svg> Lihat AKG 2019 (referensi)</button>
  </div>
  <div id="keb-tambahan"></div>`;

  const modes = anak
    ? [{ value: "eer", label: "Rumus EER" }, { value: "giziburuk", label: "Kondisi Gizi Buruk" }]
    : [{ value: "mifflin", label: "Mifflin-St. Jeor (Utama)" }, { value: "perkeni", label: "PERKENI 2015 (Diabetes)" }, { value: "ginjal", label: "PERNEFRI (Gagal Ginjal)" }];
  UI.seg(document.getElementById("keb-mode"), modes, S.keb.metode, v => {
    S.keb.metode = v; App.save(); this.updateKebVisible(); this.updateKebResult();
  });
  /* ibu menyusui: ceklis & periode — tambahan kebutuhan AKG 2019 (Permenkes 28/2019) */
  if (!anak){
    const msCb = document.getElementById("keb-menyusui");
    const msPer = document.getElementById("keb-menyusui-periode");
    const msSel = document.getElementById("keb-menyusui-pilih");
    if (msCb) msCb.addEventListener("change", e => {
      S.antro.menyusui = e.target.checked;
      if (msPer) msPer.style.display = S.antro.menyusui ? "" : "none";
      this.updateKebResult(); this.autoSummary("antro"); App.save();
    });
    if (msSel) msSel.addEventListener("change", e => {
      S.antro.menyusuiPeriode = e.target.value;
      this.updateKebResult(); this.autoSummary("antro"); App.save();
    });
    /* defisit/surplus kalori: dua ceklis terpisah (saling eksklusif) di samping
       ibu menyusui — input cukup angka; defisit mengurangi energi, surplus menambah.
       Zat gizi lain (protein, lemak, karbohidrat) otomatis mengikuti energi akhir. */
    const defCb = document.getElementById("keb-def");
    const surCb = document.getElementById("keb-sur");
    const adjWrap = document.getElementById("keb-adj-wrap");
    const adjInput = document.getElementById("keb-adj-val");
    const adjLabel = document.getElementById("keb-adj-label");
    const adjHint = document.getElementById("keb-adj-hint");
    const setAdjMode = mode => {
      S.keb.adjMode = mode;
      if (defCb) defCb.checked = mode === "defisit";
      if (surCb) surCb.checked = mode === "surplus";
      if (adjWrap) adjWrap.style.display = mode ? "" : "none";
      if (adjLabel) adjLabel.textContent = mode === "surplus" ? "Jumlah Surplus Kalori (kkal/hari)" : "Jumlah Defisit Kalori (kkal/hari)";
      if (adjHint) adjHint.textContent = mode === "surplus"
        ? "Cukup tulis angka (mis. 300) \u2014 energi akhir otomatis ditambah; zat gizi lain mengikuti."
        : "Cukup tulis angka (mis. 300) \u2014 energi akhir otomatis dikurangi; zat gizi lain mengikuti.";
      this.updateKebResult(); App.save();
    };
    if (defCb) defCb.addEventListener("change", e => setAdjMode(e.target.checked ? "defisit" : ""));
    if (surCb) surCb.addEventListener("change", e => setAdjMode(e.target.checked ? "surplus" : ""));
    if (adjInput) adjInput.addEventListener("input", e => {
      S.keb.adjKalori = e.target.value;
      this.updateKebResult(); App.save();
    });
  }
  this.updateKebVisible();
  this.renderMakro();
  this.renderTambahan();
  document.getElementById("btn-akg").addEventListener("click", () => this.akgModal());
  this.updateKebResult();
},

updateKebVisible(){
  const anak = S.mode === "anak";
  if (anak){
    document.getElementById("keb-giziburuk").style.display = S.keb.metode === "giziburuk" ? "" : "none";
    document.getElementById("keb-eer").style.display = S.keb.metode === "eer" ? "" : "none";
  } else {
    document.getElementById("keb-mifflin").style.display = S.keb.metode === "mifflin" ? "" : "none";
    document.getElementById("keb-perkeni").style.display = S.keb.metode === "perkeni" ? "" : "none";
    document.getElementById("keb-ginjal").style.display = S.keb.metode === "ginjal" ? "" : "none";
  }
  if (anak && S.keb.metode === "eer") this.renderEerInputs();
  if (anak && S.keb.metode === "giziburuk") this.renderGiziBurukInputs();
  if (!anak && S.keb.metode === "mifflin") this.renderMifflinInputs();
  if (!anak && S.keb.metode === "perkeni") this.renderPerkeniInputs();
  if (!anak && S.keb.metode === "ginjal") this.renderGinjalInputs();
},

/* ---- Mifflin (dewasa) ---- */
renderMifflinInputs(){
  const el = document.getElementById("keb-mifflin");
  const a = S.antro, usia = App.usia(), usiaTahun = usia ? usia.years : null;
  const bbiRes = a.tb ? Calc.bbiDewasa(a.tb, usiaTahun, S.pasien.jk) : null;
  const pct = bbiRes && a.bb ? a.bb / bbiRes.bbi * 100 : null;
  const bba = bbiRes && pct !== null && pct > 120 ? Calc.bbAdjusted(bbiRes.bbi, a.bb) : null;
  el.innerHTML = `
  <div class="grid g3">
    ${a.hamil ? `
    <div class="field"><label>BB untuk perhitungan</label>
      <input type="text" value="BB Sebelum Hamil${a.bbSebelumHamil ? " \u2014 " + Calc.fmt(a.bbSebelumHamil) + " kg" : ""} (otomatis)" disabled></div>` : `
    <div class="field"><label>BB untuk perhitungan</label>
      <select id="mif-bbpilih">
        <option value="auto" ${S.keb.bbPilihan === "auto" ? "selected" : ""}>Otomatis (BB Aktual${a.bb ? " \u2014 " + Calc.fmt(a.bb) + " kg" : ""})</option>
        <option value="adjusted" ${S.keb.bbPilihan === "adjusted" ? "selected" : ""}>BB Adjusted (jika %BBI &gt; 120%)${bba ? " \u2014 " + Calc.fmt(bba.bba) + " kg" : ""}</option>
        <option value="bbi" ${S.keb.bbPilihan === "bbi" ? "selected" : ""}>BBI (jika underweight/overweight)${bbiRes ? " \u2014 " + Calc.fmt(bbiRes.bbi) + " kg" : ""}</option>
      </select></div>`}
    <div class="field"><label>Faktor Aktivitas</label>
      <input type="number" step="0.001" min="1" id="mif-act" value="${S.keb.act}" placeholder="mis. 1.2">
      <div class="hint">Sedenter 1,2 \u00b7 Ringan 1,375 \u00b7 Sedang 1,55 \u00b7 Berat 1,725</div></div>
    <div class="field"><label>Faktor Stres</label>
      <input type="number" step="0.01" id="mif-stress" value="${S.keb.stress}" placeholder="1.0">
      <div class="hint">Tanpa stres 1,0 \u00b7 Demam +0,13/\u00b0C (di atas 37\u00b0C) \u00b7 Sepsis 1,3-1,5${S.ttv.suhu && S.ttv.suhu > 37 ? ` \u00b7 <b>Disarankan: ${(1 + 0.13 * (S.ttv.suhu - 37)).toFixed(2)} (dari suhu ${S.ttv.suhu}\u00b0C)</b>` : ""}</div></div>
  </div>`;
  const bbSel = document.getElementById("mif-bbpilih");
  if (bbSel) bbSel.addEventListener("change", e => { S.keb.bbPilihan = e.target.value; this.updateKebResult(); App.save(); });
  document.getElementById("mif-act").addEventListener("input", e => { S.keb.act = Calc.num(e.target.value) || 1.2; this.updateKebResult(); App.save(); });
  document.getElementById("mif-stress").addEventListener("input", e => { S.keb.stress = Calc.num(e.target.value) || 1; this.updateKebResult(); App.save(); });
},

/* ---- PERKENI (dewasa) ---- */
renderPerkeniInputs(){
  const el = document.getElementById("keb-perkeni");
  const a = S.antro, usia = App.usia(), usiaTahun = usia ? usia.years : null;
  const umurKey = usiaTahun === null ? "<40" : usiaTahun < 40 ? "<40" : usiaTahun < 60 ? "40-59" : usiaTahun < 70 ? "60-69" : ">70";
  el.innerHTML = `
  <div class="info-note" style="margin-top:0"><b>PERKENI 2015:</b> BMR = (\u2642 30 / \u2640 25 kkal/kg) \u00d7 BB. Koreksi: umur (\u2013%), aktivitas (+%), body type (gemuk \u201320 s.d. \u201330% / kurus +20 s.d. +30% / normal 0), stres metabolik (+10 s.d. +30%).</div>
  <div class="grid g4" style="margin-top:12px">
    <div class="field"><label>BB untuk perhitungan</label>
      <select id="pk-bbpilih">
        <option value="auto" ${S.keb.bbPilihan === "auto" ? "selected" : ""}>Otomatis (BB Aktual)</option>
        <option value="aktual" ${S.keb.bbPilihan === "aktual" ? "selected" : ""}>BB Aktual (${a.bb ?? "-"} kg)</option>
        <option value="bbi" ${S.keb.bbPilihan === "bbi" ? "selected" : ""}>BBI (Broca)</option>
      </select></div>
    <div class="field"><label>Kelompok Umur</label>
      <select id="pk-umur">${Object.entries(Calc.perkeniUmur).map(([k, v]) => `<option value="${k}" ${umurKey === k ? "selected" : ""}>${v.label} (\u2013${v.pct}%)</option>`).join("")}</select></div>
    <div class="field"><label>Aktivitas Fisik</label>
      <select id="pk-akt">${Object.entries(Calc.perkeniAktivitas).map(([k, v]) => `<option value="${k}" ${S.keb.perkeniAkt === k ? "selected" : ""}>${v.label}</option>`).join("")}</select></div>
    <div class="field"><label>Body Type (status gizi)</label>
      <select id="pk-bt">
        <option value="0" ${S.keb.bodyType === 0 ? "selected" : ""}>Normal (0%)</option>
        <option value="-25" ${S.keb.bodyType === -25 ? "selected" : ""}>Gemuk (\u201325%)</option>
        <option value="25" ${S.keb.bodyType === 25 ? "selected" : ""}>Kurus (+25%)</option>
        <option value="custom" ${S.keb.bodyType === "custom" ? "selected" : ""}>Input manual %</option>
      </select>
      <input type="number" step="1" id="pk-bt-manual" value="${typeof S.keb.bodyTypePct === "number" ? S.keb.bodyTypePct : -25}" style="margin-top:6px;${S.keb.bodyType === "custom" ? "" : "display:none"}" placeholder="mis. -25 / 25"></div>
    <div class="field"><label>Stres Metabolik (%)</label>
      <input type="number" step="1" id="pk-stres" value="${S.keb.stresMet}" placeholder="mis. 15 (10-30%)">
      <div class="hint">+10 s.d. +30%</div></div>
  </div>`;
  document.getElementById("pk-bbpilih").addEventListener("change", e => { S.keb.bbPilihan = e.target.value; this.updateKebResult(); App.save(); });
  document.getElementById("pk-umur").addEventListener("change", e => { S.keb.perkeniUmur = e.target.value; this.updateKebResult(); App.save(); });
  document.getElementById("pk-akt").addEventListener("change", e => { S.keb.perkeniAkt = e.target.value; this.updateKebResult(); App.save(); });
  const btSel = document.getElementById("pk-bt"), btMan = document.getElementById("pk-bt-manual");
  btSel.addEventListener("change", e => {
    S.keb.bodyType = e.target.value === "custom" ? "custom" : Calc.num(e.target.value);
    btMan.style.display = e.target.value === "custom" ? "" : "none";
    this.updateKebResult(); App.save();
  });
  btMan.addEventListener("input", e => { S.keb.bodyTypePct = Calc.num(e.target.value) || 0; this.updateKebResult(); App.save(); });
  document.getElementById("pk-stres").addEventListener("input", e => { S.keb.stresMet = Calc.num(e.target.value) || 0; this.updateKebResult(); App.save(); });
},

/* ---- Ginjal / PERNEFRI (dewasa) ---- */
renderGinjalInputs(){
  const el = document.getElementById("keb-ginjal");
  el.innerHTML = `
  <div class="grid g2">
    <div class="field"><label>Kondisi Gagal Ginjal (PERNEFRI)</label>
      <select id="gj-key">${Calc.ginjal.map(g => `<option value="${g.id}" ${S.keb.ginjalKey === g.id ? "selected" : ""}>${g.label}</option>`).join("")}</select>
      <div class="hint">Rumus 35 kkal/kgBB </div></div>
    <div class="field"><label>BB untuk perhitungan</label>
      <select id="gj-bbpilih">
        <option value="auto" ${S.keb.bbPilihan === "auto" ? "selected" : ""}>Otomatis (BB Aktual)</option>
        <option value="aktual" ${S.keb.bbPilihan === "aktual" ? "selected" : ""}>BB Aktual (${S.antro.bb ?? "-"} kg)</option>
        <option value="bbi" ${S.keb.bbPilihan === "bbi" ? "selected" : ""}>BBI (Broca)</option>
      </select></div>
  </div>`;
  document.getElementById("gj-key").addEventListener("change", e => { S.keb.ginjalKey = e.target.value; this.updateKebResult(); App.save(); });
  document.getElementById("gj-bbpilih").addEventListener("change", e => { S.keb.bbPilihan = e.target.value; this.updateKebResult(); App.save(); });
},

/* ---- EER anak ---- */
renderEerInputs(){
  const el = document.getElementById("keb-eer");
  el.innerHTML = `
  <div class="grid g2">
    <div class="field"><label>Faktor Aktivitas Fisik (AF)</label>
      <select id="eer-af">${Calc.eerAF.map(f => `<option value="${f.v}" ${S.keb.eerAF === f.v ? "selected" : ""}>${f.label}</option>`).join("")}</select>
      <div class="hint">AF berlaku untuk usia 3-18 tahun; usia &lt; 36 bulan memakai rumus tetap tanpa AF</div></div>
    <div class="field"><label>Data terhubung</label>
      <input type="text" value="BB ${S.antro.bb ?? "-"} kg \u00b7 TB ${S.antro.tb ?? "-"} cm \u00b7 ${App.usia() ? App.usia().text : "usia belum diisi"}" disabled></div>
  </div>
  <div class="formula">0-3 bln: EER = (89\u00d7BB) + 75 \u00b7 4-6 bln: (89\u00d7BB) \u2013 44 \u00b7 7-12 bln: (89\u00d7BB) \u2013 78 \u00b7 13-36 bln: (89\u00d7BB) \u2013 80\n3-8 th L: 108,5 \u2013 61,9\u00d7U + AF\u00d7{(26,7\u00d7BB) + (903\u00d7TB m)} \u00b7 3-8 th P: 155,3 \u2013 30,8\u00d7U + AF\u00d7{(10\u00d7BB) + (934\u00d7TB m)}\n9-18 th L: 113,5 \u2013 61,9\u00d7U + AF\u00d7{(26,7\u00d7BB) + (903\u00d7TB m)} \u00b7 9-18 th P: 160,3 \u2013 30,8\u00d7U + AF\u00d7{(10\u00d7BB) + (934\u00d7TB m)}</div>`;
  document.getElementById("eer-af").addEventListener("change", e => { S.keb.eerAF = Calc.num(e.target.value) || 1; this.updateKebResult(); App.save(); });
},

/* ---- Gizi buruk anak ---- */
renderGiziBurukInputs(){
  const el = document.getElementById("keb-giziburuk");
  const gb = Calc.giziBuruk;
  el.innerHTML = `
  <div class="grid g3"></div>
  <div class="grid g3" style="margin-top:12px">
    <div class="field"><label>Energi (kkal/kgBB/hari)</label>
      <input type="number" step="1" id="gb-en" value="${S.keb.gbEnergiPerKg}" placeholder="${gb.energiMin}-${gb.energiMax}">
      <div class="hint">Rekomendasi ${gb.energiMin}-${gb.energiMax} kkal/kgBB/hari</div></div>
    <div class="field"><label>Protein (g/kgBB/hari)</label>
      <input type="number" step="0.1" id="gb-pr" value="${S.keb.gbProteinPerKg}" placeholder="${gb.proteinMin}-${gb.proteinMax}">
      <div class="hint">Rekomendasi ${gb.proteinMin}-${gb.proteinMax} g/kgBB/hari</div></div>
    <div class="field"><label>Cairan (mL/kgBB/hari)</label>
      <input type="number" step="1" id="gb-ca" value="${S.keb.gbCairanPerKg}" placeholder="${gb.cairanMin}-${gb.cairanMax}">
      <div class="hint">Rekomendasi ${gb.cairanMin}-${gb.cairanMax} mL/kgBB/hari</div></div>
  </div>`;
  ["gb-en","gb-pr","gb-ca"].forEach(id => document.getElementById(id).addEventListener("input", e => {
    if (id === "gb-en") S.keb.gbEnergiPerKg = Calc.num(e.target.value) || 0;
    if (id === "gb-pr") S.keb.gbProteinPerKg = Calc.num(e.target.value) || 0;
    if (id === "gb-ca") S.keb.gbCairanPerKg = Calc.num(e.target.value) || 0;
    this.updateKebResult(); this.renderMakro(); App.save();
  }));
},

/* ---- hasil energi ---- */
updateKebResult(){
  const anak = S.mode === "anak";
  const resId = anak ? "keb-eer-result" : "keb-energy-result";
  const box = document.getElementById(resId);
  if (!box) return;
  const k = this.kebutuhan();
  if (!k){
    const msg = (!anak && S.antro.hamil && (!S.antro.bbSebelumHamil || S.antro.bbSebelumHamil <= 0))
      ? "Centang Pasien Ibu Hamil aktif \u2014 isi BB sebelum hamil untuk menghitung kebutuhan gizi ibu hamil."
      : `Lengkapi data antropometri (BB/TB${anak ? " dan tanggal lahir" : ""}) untuk menghitung kebutuhan energi.`;
    box.innerHTML = `<div class="warn-note">${msg}</div>`;
    const prev0 = document.getElementById("keb-adj-preview");
    if (prev0 && S.keb.adjMode) prev0.textContent = "Lengkapi data antropometri untuk melihat efek penyesuaian kalori.";
    this.updateMakroResult(); return;
  }
  const info = this.hamilMenyusuiInfo();
  const adjAbsUI = k.adj ? (Number.isInteger(Math.abs(k.adj)) ? Calc.fmtInt(Math.abs(k.adj)) : Calc.fmt(Math.abs(k.adj), 1)) : "";
  box.innerHTML = `
  <div class="result-box">
    <div class="result-grid">
      <div class="result-item"><div class="lbl">Total Kebutuhan Energi</div><div class="val">${Calc.fmtInt(k.energy)} <small>kkal/hari</small></div></div>
      ${k.bmr ? `<div class="result-item"><div class="lbl">${k.bmrLabel || "BMR"}</div><div class="val">${Calc.fmtInt(k.bmr)} <small>kkal/hari</small></div></div>` : ""}
      ${k.bbUsed !== null && k.bbUsed !== undefined ? `<div class="result-item"><div class="lbl">BB digunakan</div><div class="val">${Calc.fmt(k.bbUsed)} <small>kg (${k.bbUsedNote})</small></div></div>` : ""}
    </div>
    <div class="formula">${UI.esc(k.rumus)}</div>
    ${info ? `<div class="info-note" style="margin-top:10px"><b>Tambahan ${info.label} (AKG 2019 \u2014 Permenkes 28/2019):</b> energi +${Calc.fmt(info.add.energi, 0)} kkal \u00b7 protein +${Calc.fmt(info.add.protein)} g \u00b7 lemak +${Calc.fmt(info.add.lemak)} g \u00b7 karbohidrat +${Calc.fmt(info.add.karbohidrat)} g</div>` : ""}
    ${k.adj ? `<div class="info-note" style="margin-top:10px"><b>${k.adj < 0 ? "Defisit" : "Surplus"} kalori:</b> ${Calc.fmtInt(k.energyTanpaAdj)} ${k.adj > 0 ? "+" : "\u2212"} ${adjAbsUI} = <b>${Calc.fmtInt(k.energy)} kkal/hari</b>. Kebutuhan zat gizi lain mengikuti energi akhir.</div>` : ""}
  </div>`;
  /* pratinjau efek penyesuaian di bawah kolom angka defisit/surplus */
  const prev = document.getElementById("keb-adj-preview");
  if (prev){
    prev.innerHTML = k.adj
      ? `Energi: ${Calc.fmtInt(k.energyTanpaAdj)} ${k.adj > 0 ? "+" : "\u2212"} ${adjAbsUI} = <b>${Calc.fmtInt(k.energy)} kkal/hari</b>`
      : (S.keb.adjMode ? `Masukkan jumlah ${S.keb.adjMode === "surplus" ? "surplus" : "defisit"} kalori (mis. 300 kkal)` : "");
  }
  this.updateMakroResult();
},

/* ---- makronutrien ---- */
renderMakro(){
  const el = document.getElementById("keb-makro");
  if (!el) return;
  const k = S.keb;
  el.innerHTML = `
  <div class="grid g4">
    <div class="field">
      <label>Mode Protein</label>
      <div class="seg" id="pr-mode"></div>
    </div>
    <div class="field" id="pr-input-wrap"></div>
    <div class="field"><label>Lemak (% total energi)</label>
      <input type="number" step="0.5" id="lm-pct" value="${k.lemakPct}" placeholder="mis. 30">
      <div class="hint">Umumnya 20-30% total energi</div></div>
    <div class="field"><label>Karbohidrat (% total energi)</label>
      <input type="text" id="kh-pct" disabled>
      <div class="hint">Sisa otomatis: 100% \u2013 %Protein \u2013 %Lemak</div></div>
  </div>
  <div id="makro-result"></div>`;
  UI.seg(document.getElementById("pr-mode"), [{ value: "pct", label: "% Energi" }, { value: "gkg", label: "g/kg BB" }], k.proteinMode, v => { k.proteinMode = v; this.renderMakro(); App.save(); });
  const wrap = document.getElementById("pr-input-wrap");
  wrap.innerHTML = k.proteinMode === "pct"
    ? `<label>Protein (% total energi)</label><input type="number" step="0.5" id="pr-pct" value="${k.proteinPct}" placeholder="mis. 15">
`
    : `<label>Protein (g/kg BB)</label><input type="number" step="0.05" id="pr-gkg" value="${k.proteinGkg}" placeholder="mis. 1.0">
       <div class="hint" id="pr-guide-hint"></div>`;
  if (k.proteinMode === "gkg"){
    const guide = (S.mode === "anak" && k.metode === "giziburuk") ? "" : "Normal 0,8-1,0 \u00b7 Stres ringan 1,0-1,2 \u00b7 Stres sedang 1,2-1,5 \u00b7 Stres berat 1,5-2,0 \u00b7 GG non-dialisis 0,6-0,8 \u00b7 Penyakit hati 1,0-1,5 g/kgBB";
    document.getElementById("pr-guide-hint").textContent = guide;
  }
  const wire = (id, fn) => { const i = document.getElementById(id); if (i) i.addEventListener("input", e => { fn(e); this.updateMakroResult(); this.updateKebResult(); App.save(); }); };
  wire("pr-pct", e => k.proteinPct = Calc.num(e.target.value) || 0);
  wire("pr-gkg", e => k.proteinGkg = Calc.num(e.target.value) || 0);
  wire("lm-pct", e => k.lemakPct = Calc.num(e.target.value) || 0);
  this.updateMakroResult();
},

updateMakroResult(){
  const kEl = document.getElementById("kh-pct"), box = document.getElementById("makro-result");
  if (!box) return;
  const r = this.makroHasil();
  if (kEl) kEl.value = r ? (r.khPct !== null ? Calc.fmt(r.khPct) + " %" : "-") : "-";
  if (!r){ box.innerHTML = ""; return; }
  const eN = r.energyNormal;
  /* tahap 1 — perhitungan normal dari energi dasar */
  const pHint = r.proteinFrom === "g/kg"
    ? `${S.mode === "anak" && S.keb.metode === "giziburuk" ? S.keb.gbProteinPerKg : S.keb.proteinGkg} g/kg \u00d7 ${Calc.fmt(r.bbProtein)} kg`
    : `${S.keb.proteinPct}% \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 4`;
  box.innerHTML = `
  <div class="result-box">
    <div class="result-box-tag">Perhitungan Normal</div>
    <div class="result-grid">
      <div class="result-item"><div class="lbl">Protein</div><div class="val">${Calc.fmt(r.proteinN)} <small>g/hari</small></div>
        <div class="hint">${pHint}</div></div>
      <div class="result-item"><div class="lbl">Lemak</div><div class="val">${Calc.fmt(r.lemakN)} <small>g/hari</small></div>
        <div class="hint">${S.keb.lemakPct}% \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 9</div></div>
      <div class="result-item"><div class="lbl">Karbohidrat</div><div class="val">${Calc.fmt(r.karboN)} <small>g/hari</small></div>
        <div class="hint">${Calc.fmt(r.khPct)}% energi (sisa) \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 4</div></div>
      <div class="result-item"><div class="lbl">Energi Makro</div><div class="val">${Calc.fmtInt(r.energyFromMacroN)} <small>kkal</small></div>
        <div class="hint">P\u00d74 + L\u00d79 + KH\u00d74</div></div>
    </div>
  </div>
  ${r.info ? `
  <div class="result-box result-current">
    <div class="result-current-title">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2 13.9 9 20.7 10.9 13.9 12.8 12 19.6 10.1 12.8 3.3 10.9 10.1 9Z" fill="currentColor"/></svg>
      <span>Kebutuhan Saat Ini — dengan Tambahan ${r.info.label} (AKG 2019)</span>
    </div>
    <div class="result-grid">
      <div class="result-item"><div class="lbl">Energi</div><div class="val">${Calc.fmtInt(r.energy)} <small>kkal/hari</small></div>
        <div class="hint">Energi dasar ${Calc.fmtInt(eN)} + ${Calc.fmt(r.addE, 0)} kkal</div></div>
      <div class="result-item"><div class="lbl">Protein</div><div class="val">${Calc.fmt(r.protein)} <small>g/hari</small></div>
        <div class="hint">${Calc.fmt(r.proteinN)} + ${Calc.fmt(r.addP)} g</div></div>
      <div class="result-item"><div class="lbl">Lemak</div><div class="val">${Calc.fmt(r.lemak)} <small>g/hari</small></div>
        <div class="hint">${Calc.fmt(r.lemakN)} + ${Calc.fmt(r.addL)} g</div></div>
      <div class="result-item"><div class="lbl">Karbohidrat</div><div class="val">${Calc.fmt(r.karbo)} <small>g/hari</small></div>
        <div class="hint">${Calc.fmt(r.karboN)} + ${Calc.fmt(r.addK)} g</div></div>
    </div>
  </div>` : ""}`;
},

/* ---- tambahan zat gizi ---- */
renderTambahan(){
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
},

akgModal(){
  const usia = App.usia();
  const jk = S.pasien.jk;
  /* kelompok AKG direkomendasikan otomatis dari jenis kelamin & usia pasien
     (AKG 2019 — Permenkes No. 28 Tahun 2019), mis. laki-laki 29 th ->
     "Dewasa 19–29 tahun Laki-laki" */
  const groupKey = usia ? Calc.akgGroup(usia.decimalYears, jk) : "d1929L";
  const g = window.AKG2019.groups.find(x => x.id === groupKey);
  const genderLabel = g && g.gender === "L" ? " Laki-laki" : g && g.gender === "P" ? " Perempuan" : "";
  const namaKelompok = (g ? g.label : groupKey) + genderLabel;
  const rowsAll = [];
  for (const cat of ["makro", "vitamin", "mineral"]){
    for (const n of window.AKG2019[cat]){
      const v = n.values[groupKey];
      if (v === undefined || v === null) continue;
      rowsAll.push(`<tr><td>${UI.esc(n.name)}</td><td class="mono" style="text-align:right">${typeof v === "string" && v.startsWith("+") ? UI.esc(v) : Calc.fmt(v, typeof v < 10 ? 1 : 0)}</td><td>${UI.esc(n.unit)}</td></tr>`);
    }
  }
  /* keterangan pencocokan: bukti kelompok dipilih dari data pasien yang sudah diisi */
  const matchNote = usia
    ? `Kelompok <b>${UI.esc(namaKelompok)}</b> direkomendasikan otomatis sesuai jenis kelamin (${jk === "L" ? "laki-laki" : "perempuan"}) dan usia pasien (${UI.esc(usia.text)}).`
    : `Tanggal lahir pasien belum diisi \u2014 ditampilkan kelompok default <b>${UI.esc(namaKelompok)}</b>. Lengkapi identitas pasien pada STEP 1 agar kelompok AKG terpilih otomatis.`;
  UI.modal({
    title: `AKG 2019 \u2014 ${UI.esc(namaKelompok)}`,
    wide: true,
    bodyHTML: `<div class="info-note" style="margin-top:0">${matchNote} Angka Kecukupan Gizi 2019 (Permenkes No. 28 Tahun 2019). Nilai bertanda (+) merupakan tambahan atas kebutuhan dasar.</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Zat Gizi</th><th style="text-align:right">AKG</th><th>Satuan</th></tr></thead><tbody>${rowsAll.join("")}</tbody></table></div>`,
    footHTML: `<span style="font-size:.78rem;color:var(--ink-3)">Sumber: Permenkes 28/2019</span><button class="btn btn-primary btn-sm" onclick="UI.closeModal()">Tutup</button>`
  });
},

/* ================================================== PERHITUNGAN TERPUSAT */
/* Info tambahan gizi ibu hamil / ibu menyusui (AKG 2019) */
hamilMenyusuiInfo(){
  if (S.mode === "anak") return null;
  const a = S.antro;
  if (a.hamil){
    if (!a.bbSebelumHamil || a.bbSebelumHamil <= 0) return null;
    const t = a.trimester === "1" || a.trimester === "3" ? a.trimester : "2";
    return { kind: "hamil", groupKey: "hamilT" + t, trimester: t, minggu: a.usiaHamil, label: `kehamilan Trimester ${t}`, add: Calc.akgTambahan("hamilT" + t) };
  }
  if (a.menyusui){
    const p = a.menyusuiPeriode === "2" ? "2" : "1";
    return { kind: "menyusui", groupKey: "menyusui" + p, periode: p, label: p === "1" ? "menyusui 6 bulan pertama" : "menyusui 6 bulan kedua", add: Calc.akgTambahan("menyusui" + p) };
  }
  return null;
},

/* Jumlah penyesuaian kalori dari dua ceklis terpisah: Defisit Kalori (energi
   akhir dikurangi) / Surplus Kalori (ditambah). Input cukup angka — tanda
   minus/plus yang terketik tetap diabaikan (dipakai nilai mutlaknya). */
adjNilai(){
  const mode = S.keb.adjMode;
  if (mode !== "defisit" && mode !== "surplus") return 0;
  const raw = String(S.keb.adjKalori ?? "").replace(/[-+\u2212\u2013\s]/g, "").replace(",", ".");
  const v = parseFloat(raw);
  if (!isFinite(v) || v <= 0) return 0;
  return mode === "defisit" ? -v : v;
},

kebutuhan(){
  const a = S.antro, usia = App.usia(), jk = S.pasien.jk;
  const usiaTahun = usia ? usia.years : null;
  const k = S.keb;
  /* penyesuaian defisit/surplus kalori: dijumlahkan ke hasil akhir energi di
     semua metode; zat gizi lain (% energi) otomatis mengikuti lewat energyNormal */
  const adj = this.adjNilai();
  /* tampilan angka penyesuaian: bulat tanpa desimal, pecahan 1 desimal */
  const adjAbs = adj === 0 ? "" : Number.isInteger(Math.abs(adj)) ? Calc.fmtInt(Math.abs(adj)) : Calc.fmt(Math.abs(adj), 1);
  const adjTxt = adj === 0 ? "" : `\n${adj < 0 ? "Defisit" : "Surplus"} kalori: ${adj < 0 ? "\u2212" : "+"}${adjAbs} kkal`;
  const adjTotal = (base, total) => adj === 0 ? "" : `\nEnergi akhir = ${Calc.fmtInt(base)} ${adj > 0 ? "+" : "\u2212"} ${adjAbs} = ${Calc.fmtInt(total)} kkal/hari`;
  if (S.mode === "anak"){
    if (!a.bb || a.bb <= 0 || !usia) return null;
    if (k.metode === "giziburuk"){
      if (!k.gbEnergiPerKg) return null;
      const energy = Math.round(k.gbEnergiPerKg * a.bb + adj);
      return {
        metode: "giziburuk", energy, energyNormal: energy, bmr: null, bbUsed: a.bb, bbUsedNote: "BB aktual", adj, energyTanpaAdj: Math.round(k.gbEnergiPerKg * a.bb),
        rumus: `Gizi buruk rawat jalan:\nEnergi = ${k.gbEnergiPerKg} kkal/kgBB \u00d7 ${Calc.fmt(a.bb)} kg = ${Calc.fmtInt(Math.round(k.gbEnergiPerKg * a.bb))} kkal/hari\nProtein = ${k.gbProteinPerKg || "-"} g/kgBB \u00d7 ${Calc.fmt(a.bb)} kg = ${k.gbProteinPerKg ? Calc.fmt(k.gbProteinPerKg * a.bb) : "-"} g/hari\nCairan = ${k.gbCairanPerKg || "-"} mL/kgBB \u00d7 ${Calc.fmt(a.bb)} kg = ${k.gbCairanPerKg ? Calc.fmtInt(k.gbCairanPerKg * a.bb) : "-"} mL/hari${adjTxt}${adjTotal(Math.round(k.gbEnergiPerKg * a.bb), energy)}`,
        proteinGkg: k.gbProteinPerKg, cairan: k.gbCairanPerKg ? Math.round(k.gbCairanPerKg * a.bb) : null
      };
    }
    if (!a.tb || a.tb <= 0) return null;
    const eer = Calc.eerAnak(usia.totalMonths, a.bb, a.tb, jk, k.eerAF);
    if (!eer) return null;
    return {
      metode: "eer", energy: Math.round(eer.val + adj), energyNormal: Math.round(eer.val + adj), bmr: null, bbUsed: a.bb, bbUsedNote: "BB aktual", adj, energyTanpaAdj: Math.round(eer.val),
      rumus: `${eer.rumus}\nEER = ${Calc.fmtInt(Math.round(eer.val))} kkal/hari${adjTxt}${adjTotal(Math.round(eer.val), Math.round(eer.val + adj))}`
    };
  }
  /* dewasa */
  if (!a.tb || a.tb <= 0 || usiaTahun === null) return null;
  if (a.hamil && (!a.bbSebelumHamil || a.bbSebelumHamil <= 0)) return null;
  if (!a.hamil && (!a.bb || a.bb <= 0)) return null;
  /* tambahan energi ibu hamil / menyusui (AKG 2019) */
  const info = this.hamilMenyusuiInfo();
  const tambahanE = info && info.add.energi ? info.add.energi : 0;
  const imt = Calc.imt(a.bb, a.tb);
  const bbiRes = Calc.bbiDewasa(a.tb, usiaTahun, jk);
  const bbi = bbiRes ? bbiRes.bbi : null;
  let bbUsed = a.bb, bbUsedNote = "BB aktual";
  if (k.bbPilihan === "bbi" && bbi){ bbUsed = bbi; bbUsedNote = "BBI (Broca)"; }
  else if (k.bbPilihan === "adjusted" && bbi){ const bba = Calc.bbAdjusted(bbi, a.bb); if (bba){ bbUsed = bba.bba; bbUsedNote = "BB Adjusted (Krenitsky)"; } }
  if (a.hamil){ bbUsed = a.bbSebelumHamil; bbUsedNote = "BB sebelum hamil (Mifflin-St. Jeor ibu hamil)"; }
  if (k.metode === "mifflin"){
    const bmr = Calc.mifflin(bbUsed, a.tb, usiaTahun, jk);
    const tee = Math.round(bmr * (k.act || 1.2) * (k.stress || 1));
    const energy = Math.round(tee + tambahanE + adj);
    return {
      metode: "mifflin", energy, energyNormal: Math.round(tee + adj), bmr: Math.round(bmr), bbUsed, bbUsedNote, bmrLabel: "BMR (Mifflin-St. Jeor)", adj, energyTanpaAdj: Math.round(tee + tambahanE),
      rumus: `BMR (Mifflin-St. Jeor, ${jk === "L" ? "Laki-laki" : "Perempuan"}${a.hamil ? ", BB aktual sebelum hamil" : ""}):\n${jk === "L" ? `(10 \u00d7 BB) + (6,25 \u00d7 TB) \u2013 (5 \u00d7 U) + 5 = (10 \u00d7 ${Calc.fmt(bbUsed)}) + (6,25 \u00d7 ${a.tb}) \u2013 (5 \u00d7 ${usiaTahun}) + 5` : `(10 \u00d7 BB) + (6,25 \u00d7 TB) \u2013 (5 \u00d7 U) \u2013 161 = (10 \u00d7 ${Calc.fmt(bbUsed)}) + (6,25 \u00d7 ${a.tb}) \u2013 (5 \u00d7 ${usiaTahun}) \u2013 161`} = ${Calc.fmtInt(Math.round(bmr))} kkal\nTEE = BMR \u00d7 Faktor Aktivitas \u00d7 Faktor Stres = ${Calc.fmtInt(Math.round(bmr))} \u00d7 ${k.act || 1.2} \u00d7 ${k.stress || 1} = ${Calc.fmtInt(tee)} kkal${tambahanE ? `\nTambahan energi ${info.label} (AKG 2019): +${tambahanE} kkal` : ""}${adjTxt}${(tambahanE || adj) ? `\nEnergi akhir = ${Calc.fmtInt(tee)}${tambahanE ? " + " + Calc.fmtInt(tambahanE) : ""}${adj ? " " + (adj > 0 ? "+" : "\u2212") + " " + adjAbs : ""} = ${Calc.fmtInt(energy)} kkal/hari` : ""}`
    };
  }
  if (k.metode === "perkeni"){
    const umurKey = usiaTahun < 40 ? "<40" : usiaTahun < 60 ? "40-59" : usiaTahun < 70 ? "60-69" : ">70";
    const bt = k.bodyType === "custom" ? (k.bodyTypePct || 0) : (k.bodyType || 0);
    const p = Calc.perkeni(bbUsed, jk, umurKey, k.perkeniAkt, bt, k.stresMet);
    const u = Calc.perkeniUmur[umurKey], act = Calc.perkeniAktivitas[k.perkeniAkt];
    const energy = Math.round(p.energy + tambahanE + adj);
    return {
      metode: "perkeni", energy, energyNormal: Math.round(p.energy + adj), bmr: p.bmr, bbUsed, bbUsedNote, bmrLabel: "BMR (PERKENI 2015)", adj, energyTanpaAdj: Math.round(p.energy + tambahanE),
      rumus: `PERKENI 2015:\nBMR = ${jk === "L" ? "30" : "25"} kkal/kg \u00d7 ${Calc.fmt(bbUsed)} kg = ${Calc.fmtInt(p.bmr)} kkal\nKoreksi umur: \u2013${u.pct}% \u00d7 ${Calc.fmtInt(p.bmr)} = ${p.ageCorr}\nKoreksi aktivitas (${act.label}): +${act.pct}% \u00d7 ${Calc.fmtInt(p.bmr)} = +${p.actCorr}${p.btPct ? `\nKoreksi body type (${p.btPct > 0 ? "+" : ""}${p.btPct}%): ${p.btCorr > 0 ? "+" : ""}${p.btCorr}` : ""}${p.stPct ? `\nKoreksi stres metabolik (+${p.stPct}%): +${p.stCorr}` : ""}\nEnergi = ${p.bmr}${p.ageCorr ? " " + (p.ageCorr > 0 ? "+" : "") + p.ageCorr : ""} +${p.actCorr}${p.btPct ? " " + (p.btCorr > 0 ? "+" : "") + p.btCorr : ""}${p.stPct ? " +" + p.stCorr : ""} = ${Calc.fmtInt(p.energy)} kkal${tambahanE ? `\nTambahan energi ${info.label} (AKG 2019): +${tambahanE} kkal` : ""}${adjTxt}${(tambahanE || adj) ? `\nEnergi akhir = ${Calc.fmtInt(p.energy)}${tambahanE ? " + " + Calc.fmtInt(tambahanE) : ""}${adj ? " " + (adj > 0 ? "+" : "\u2212") + " " + adjAbs : ""} = ${Calc.fmtInt(energy)} kkal/hari` : ""}`
    };
  }
  if (k.metode === "ginjal"){
    const g = Calc.ginjal.find(x => x.id === k.ginjalKey) || Calc.ginjal[0];
    const base = Math.round(g.kkalPerKg * bbUsed);
    const energyNormal = Math.round(base + adj);
    const energy = Math.round(base + tambahanE + adj);
    return {
      metode: "ginjal", energy, energyNormal, bmr: null, bbUsed, bbUsedNote, bmrLabel: null, adj, energyTanpaAdj: Math.round(base + tambahanE),
      rumus: `Gagal Ginjal (PERNEFRI) \u2014 ${g.label}:\nEnergi = ${Calc.fmt(g.kkalPerKg)} kkal/kg \u00d7 ${Calc.fmt(bbUsed)} kg = ${Calc.fmtInt(base)} kkal${tambahanE ? `\nTambahan energi ${info.label} (AKG 2019): +${tambahanE} kkal` : ""}${adjTxt}${(tambahanE || adj) ? `\nEnergi akhir = ${Calc.fmtInt(base)}${tambahanE ? " + " + Calc.fmtInt(tambahanE) : ""}${adj ? " " + (adj > 0 ? "+" : "\u2212") + " " + adjAbs : ""} = ${Calc.fmtInt(energy)} kkal/hari` : ""}`
    };
  }
  return null;
},

makroHasil(){
  const keb = this.kebutuhan();
  if (!keb) return null;
  const k = S.keb;
  const a = S.antro, usia = App.usia();
  /* tambahan zat gizi ibu hamil / ibu menyusui (AKG 2019) — ditambahkan DI ATAS hasil perhitungan normal */
  const info = this.hamilMenyusuiInfo();
  const addE = info && info.add.energi ? info.add.energi : 0;
  const addP = info && info.add.protein ? info.add.protein : 0;
  const addL = info && info.add.lemak ? info.add.lemak : 0;
  const addK = info && info.add.karbohidrat ? info.add.karbohidrat : 0;
  let bbProtein;
  if (S.mode === "anak"){ bbProtein = a.bb; if (!bbProtein) return null; }
  else {
    const bbiRes = a.tb ? Calc.bbiDewasa(a.tb, usia ? usia.years : null, S.pasien.jk) : null;
    bbProtein = a.bb;
    if (k.bbPilihan === "bbi" && bbiRes) bbProtein = bbiRes.bbi;
    else if (k.bbPilihan === "adjusted" && bbiRes){ const bba = Calc.bbAdjusted(bbiRes.bbi, a.bb); if (bba) bbProtein = bba.bba; }
    if (a.hamil && a.bbSebelumHamil) bbProtein = a.bbSebelumHamil;
  }
  /* ---- TAHAP 1: perhitungan normal (energi dasar hasil rumus, tanpa tambahan) ---- */
  const eN = keb.energyNormal !== null && keb.energyNormal !== undefined ? keb.energyNormal : keb.energy;
  let proteinN, proteinFrom;
  if (S.mode === "anak" && k.metode === "giziburuk" && k.gbProteinPerKg){
    proteinN = Calc.r1(k.gbProteinPerKg * bbProtein); proteinFrom = "g/kg";
  } else if (k.proteinMode === "gkg"){
    proteinN = Calc.r1(k.proteinGkg * bbProtein); proteinFrom = "g/kg";
  } else {
    proteinN = Calc.r1(eN * (k.proteinPct || 0) / 100 / 4); proteinFrom = "%";
  }
  const pPctActualN = eN > 0 ? Calc.r1(proteinN * 4 / eN * 100) : null;
  const lPct = k.lemakPct || 0;
  const khPct = Calc.r1(100 - (pPctActualN ?? 0) - lPct);
  const lemakN = Calc.r1(eN * lPct / 100 / 9);
  const karboN = Calc.r1(eN * khPct / 100 / 4);
  /* ---- TAHAP 2: kebutuhan saat ini = normal + tambahan AKG 2019 (hamil/menyusui) ----
     catatan: energi mengikuti hasil rumus (mis. Mifflin-St. Jeor) + tambahan kkal,
     BUKAN penjumlahan kalori dari P/L/KH */
  const energy = keb.energy;
  const protein = Calc.r1(proteinN + addP);
  const lemak = Calc.r1(lemakN + addL);
  const karbo = Calc.r1(karboN + addK);
  const pPctActual = energy > 0 ? Calc.r1(protein * 4 / energy * 100) : null;
  const energyFromMacro = Math.round(protein * 4 + lemak * 9 + karbo * 4);
  const energyFromMacroN = Math.round(proteinN * 4 + lemakN * 9 + karboN * 4);
  return { energy, protein, lemak, karbo, proteinFrom, pPctActual, khPct, bbProtein, energyFromMacro, info, addE, addP, addL, addK,
    energyNormal: eN, proteinN, lemakN, karboN, pPctActualN, energyFromMacroN };
},

/* ================================================== BIOKIMIA */
renderBio(){
  const el = document.getElementById("bio-body");
  const rows = S.biokimia.map((b, i) => `
    <tr>
      <td><b>${UI.esc(b.name)}</b>${b.bd ? ` <span class="badge b-gray">${UI.esc(b.bd)}</span>` : ""}${b.custom ? ` <span class="badge b-blue">manual</span>` : ""}</td>
      <td><input type="number" step="any" data-bio="${i}" data-f="value" value="${b.value ?? ""}" placeholder="hasil lab"></td>
      <td class="mono" style="white-space:nowrap">${UI.esc(b.rangeText)}</td>
      <td data-bio-status="${i}">${this._bioStatusHTML(b)}</td>
      <td style="white-space:nowrap"><input type="text" data-bio="${i}" data-f="note" value="${UI.esc(b.note || "")}" placeholder="catatan" style="min-width:90px"></td>
      <td><button class="del" data-bio-del="${i}" type="button" title="Hapus">\u00d7</button></td>
    </tr>`).join("");
  el.innerHTML = `
    <button class="btn btn-outline" id="btn-add-bio" type="button">+ Tambah Data Biokimia</button>
    ${S.biokimia.length ? `
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Parameter</th><th>Hasil</th><th>Nilai Rujukan</th><th>Status</th><th>Catatan</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <div class="warn-note" style="font-size:.75rem">Nilai rujukan bervariasi antar laboratorium/metode \u2014 sesuaikan dengan nilai rujukan lembar hasil lab bila berbeda.</div>` : `<div class="empty-hint">Belum ada data biokimia.</div>`}
    ${this._summaryHTML("biokimia")}`;
  document.getElementById("btn-add-bio").addEventListener("click", () => this.bioModal());
  UI.$$("[data-bio]", el).forEach(inp => inp.addEventListener("input", e => {
    const i = +inp.dataset.bio, f = inp.dataset.f;
    S.biokimia[i][f] = f === "value" ? Calc.num(e.target.value) : e.target.value;
    if (f === "value"){
      const stat = this._bioStatusHTML(S.biokimia[i]);
      document.querySelector(`[data-bio-status="${i}"]`).innerHTML = stat;
    }
    this.autoSummary("biokimia"); App.save();
  }));
  UI.$$("[data-bio-del]", el).forEach(b => b.addEventListener("click", () => {
    S.biokimia.splice(+b.dataset.bioDel, 1); this.renderBio(); App.save();
  }));
  this.autoSummary("biokimia");
},

_bioStatusHTML(b){
  if (b.value === null || b.value === undefined || b.custom && !isFinite(b.value)) return `<span class="badge b-gray">-</span>`;
  let res;
  if (b.custom){
    if (b.refMin !== null && b.refMax !== null && isFinite(b.refMin) && isFinite(b.refMax)){
      res = b.value < b.refMin ? { status: "Rendah", label: "Rendah terhadap rentang rujukan" } : b.value > b.refMax ? { status: "Tinggi", label: "Tinggi terhadap rentang rujukan" } : { status: "Normal", label: "Normal" };
    } else res = { status: "?", label: "Rentang rujukan belum lengkap" };
  } else {
    const param = window.BIOCHEM.find(p => p.id === b.id && p.sex === b.sexMatch && p.name === b.name) || window.BIOCHEM.find(p => p.id === b.id && p.name === b.name);
    res = param ? Calc.biochemInterpret(param, b.value) : { status: "?", label: "" };
  }
  if (!res) res = { status: "?", label: "" };
  const tone = res.status === "Normal" ? "green" : res.status === "Rendah" ? "red" : res.status === "Tinggi" ? "amber" : "gray";
  return `<span class="badge b-${tone}">${UI.esc(res.status)}</span>${res.label ? `<div style="font-size:.72rem;margin-top:3px;color:var(--ink-2)">${UI.esc(res.label)}</div>` : ""}`;
},

bioModal(){
  const sex = S.pasien.jk || "L";
  const list = Calc.biochemMatch(sex);
  const bodyHTML = `
  <div class="search-wrap" style="margin-bottom:12px">
    <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2" fill="none"/></svg>
    <input class="search-input" id="bio-search" placeholder="Cari parameter biokimia (mis. Hb, Leukosit, GDP, Kreatinin...)">
  </div>
  <div id="bio-list"></div>
  <hr class="divider">
  <div class="sub-title" style="margin-bottom:8px">Tambah Parameter Manual</div>
  <div class="add-row" style="grid-template-columns:1.4fr .8fr .7fr .7fr auto">
    <div class="field"><label>Nama pemeriksaan</label><input type="text" id="bio-manual-nama" placeholder="mis. Prealbumin"></div>
    <div class="field"><label>Hasil pasien</label><input type="number" step="any" id="bio-manual-val" placeholder="angka"></div>
    <div class="field"><label>Rujukan min</label><input type="number" step="any" id="bio-manual-min" placeholder="mis. 20"></div>
    <div class="field"><label>Rujukan maks</label><input type="number" step="any" id="bio-manual-max" placeholder="mis. 40"></div>
    <button class="btn btn-outline btn-sm" id="bio-manual-add" type="button" style="height:38px">Tambah</button>
  </div>
  <div class="field" style="margin-top:6px"><label>Satuan (opsional)</label><input type="text" id="bio-manual-unit" placeholder="mis. mg/dL"></div>`;
  UI.modal({
    title: "Tambah Data Biokimia (BD)",
    wide: true,
    bodyHTML,
    footHTML: `<span style="font-size:.78rem;color:var(--ink-3)">Klik parameter untuk menambahkan ke daftar, lalu isi angka hasil lab.</span><button class="btn btn-primary btn-sm" id="bio-done" type="button">Selesai</button>`,
    onOpen: (ov) => {
      const listEl = ov.querySelector("#bio-list");
      const renderList = (filter) => {
        const q = (filter || "").toLowerCase();
        const items = list.filter(p => !q || p.name.toLowerCase().includes(q) || (p.bd || "").toLowerCase().includes(q)).slice(0, 80);
        listEl.innerHTML = items.length ? items.map(p => `
          <button class="search-item" type="button" data-p='${UI.esc(JSON.stringify(p))}' style="border:1px solid var(--line-soft);border-radius:8px;margin-bottom:5px">
            <div style="display:flex;justify-content:space-between;gap:8px">
              <span><b>${UI.esc(p.name)}</b> ${p.bd ? `<span class="badge b-gray">${UI.esc(p.bd)}</span>` : ""}</span>
              <span style="color:var(--ink-3);font-size:.78rem;white-space:nowrap">${p.min}${p.unit ? " " + p.unit : ""} - ${p.max}${p.unit ? " " + p.unit : ""}</span>
            </div>
            ${p.extra ? `<small>${UI.esc(p.extra)}</small>` : ""}
          </button>`).join("") : `<div class="empty-hint">Parameter tidak ditemukan \u2014 gunakan <b>Tambah Parameter Manual</b> di bawah.</div>`;
        UI.$$("button.search-item", listEl).forEach(b => b.addEventListener("click", () => {
          const p = JSON.parse(b.dataset.p);
          S.biokimia.push({ id: p.id, sexMatch: p.sex || null, name: p.name, bd: p.bd || "", value: null, unit: p.unit || "", rangeText: Calc.biochemRangeText(p), custom: false });
          UI.toast(p.name + " ditambahkan", true);
          Assessment.renderBio(); App.save();
        }));
      };
      const searchEl = ov.querySelector("#bio-search");
      searchEl.addEventListener("input", () => renderList(searchEl.value));
      renderList("");
      ov.querySelector("#bio-manual-add").addEventListener("click", () => {
        const nama = ov.querySelector("#bio-manual-nama").value.trim();
        const val = Calc.num(ov.querySelector("#bio-manual-val").value);
        const min = Calc.num(ov.querySelector("#bio-manual-min").value);
        const max = Calc.num(ov.querySelector("#bio-manual-max").value);
        const unit = ov.querySelector("#bio-manual-unit").value.trim();
        if (!nama || val === null){ UI.toast("Lengkapi nama dan hasil pasien"); return; }
        const rangeText = (min !== null && max !== null) ? `${min}${unit ? " " + unit : ""} - ${max}${unit ? " " + unit : ""}` : "-";
        S.biokimia.push({ id: "manual-" + Date.now(), name: nama, bd: "", value: val, unit, custom: true, refMin: min, refMax: max, rangeText });
        ov.querySelector("#bio-manual-nama").value = ""; ov.querySelector("#bio-manual-val").value = ""; ov.querySelector("#bio-manual-min").value = ""; ov.querySelector("#bio-manual-max").value = ""; ov.querySelector("#bio-manual-unit").value = "";
        UI.toast(nama + " ditambahkan (manual)", true);
        Assessment.renderBio(); App.save();
      });
      ov.querySelector("#bio-done").addEventListener("click", () => UI.closeModal());
    }
  });
},

/* ================================================== FISIK / KLINIS */
PD_EXTRA: [
  { code: "PD-1.1.5", label: "Mual" }, { code: "PD-1.1.5", label: "Muntah" },
  { code: "PD-1.1.5", label: "Anoreksia (penurunan nafsu makan)" }, { code: "PD-1.1.5", label: "Penurunan asupan makan" },
  { code: "PD-1.1.5", label: "Disfagia (sulit menelan)" }, { code: "PD-1.1.5", label: "Diare" },
  { code: "PD-1.1.5", label: "Konstipasi" }, { code: "PD-1.1.5", label: "Stomatitis" },
  { code: "PD-1.1.5", label: "Kandidiasis oral (sariawan)" }, { code: "PD-1.1.5", label: "Glossitis" },
  { code: "PD-1.1.5", label: "Cheilosis" }, { code: "PD-1.1.4", label: "Oedema" },
  { code: "PD-1.1.4", label: "Ascites" }, { code: "PD-1.1.4", label: "Penurunan massa otot (wasting)" },
  { code: "PD-1.1.4", label: "Penurunan lemak subkutan" }, { code: "PD-1.1.6", label: "Konjunktiva pucat" },
  { code: "PD-1.1.6", label: "Ikterus (sklera kuning)" }, { code: "PD-1.1.8", label: "Kulit kering (xerosis)" },
  { code: "PD-1.1.8", label: "Hiperpigmentasi kulit" }, { code: "PD-1.1.8", label: "Koilonychia (kuku sendok)" },
  { code: "PD-1.1.8", label: "Rambut mudah dicabut" }, { code: "PD-1.1.3", label: "Sesak napas" },
  { code: "PD-1.1.7", label: "Gangguan kesadaran" }, { code: "PD-1.1.1", label: "Lesu / lemah" },
  { code: "PD-1.1.1", label: "Keringat malam" }
],

renderFisik(){
  const el = document.getElementById("fisik-body");
  const t = S.ttv, usia = App.usia(), y = usia ? usia.years : null, mo = usia ? usia.months : 0;
  el.innerHTML = `
  <div class="sub-title" style="margin-bottom:10px">Tanda-Tanda Vital (TTV) <span class="badge b-gray">PD-1.1.9</span></div>
  <div class="grid g5" style="gap:10px">
    <div class="field"><label>Tekanan Darah (mmHg)</label>
      <div style="display:flex;gap:6px">
        <input type="number" id="ttv-sis" value="${t.sistolik ?? ""}" placeholder="sistolik">
        <span style="align-self:center;color:var(--ink-3)">/</span>
        <input type="number" id="ttv-dia" value="${t.diastolik ?? ""}" placeholder="diastolik">
      </div>
      <div class="auto-val" id="ttv-td-status"></div></div>
    <div class="field"><label>RR (x/menit)</label>
      <input type="number" id="ttv-rr" value="${t.rr ?? ""}" placeholder="mis. 18">
      <div class="auto-val" id="ttv-rr-status"></div></div>
    <div class="field"><label>Nadi (x/menit)</label>
      <input type="number" id="ttv-nadi" value="${t.nadi ?? ""}" placeholder="mis. 80">
      <div class="auto-val" id="ttv-nadi-status"></div></div>
    <div class="field"><label>Suhu (\u00b0C)</label>
      <input type="number" step="0.1" id="ttv-suhu" value="${t.suhu ?? ""}" placeholder="mis. 36.8">
      <div class="auto-val" id="ttv-suhu-status"></div></div>
    <div class="field"><label>Interpretasi TTV</label>
      <div id="ttv-all"></div></div>
  </div>
  <hr class="divider">
  <div class="sub-title" style="margin-bottom:10px">Pemeriksaan Fisik Terfokus Gizi <span class="badge b-gray">PD-1.1</span>
    <button class="btn btn-outline btn-sm" id="btn-add-fisik" type="button" style="margin-left:auto">+ Tambah Pemeriksaan Fisik</button></div>
  <div id="fisik-list"></div>
  ${this._summaryHTML("fisik")}`;

  const upd = () => {
    S.ttv.sistolik = Calc.num(document.getElementById("ttv-sis").value);
    S.ttv.diastolik = Calc.num(document.getElementById("ttv-dia").value);
    S.ttv.rr = Calc.num(document.getElementById("ttv-rr").value);
    S.ttv.nadi = Calc.num(document.getElementById("ttv-nadi").value);
    S.ttv.suhu = Calc.num(document.getElementById("ttv-suhu").value);
    this.updateTTVStatus(); this.autoSummary("fisik"); App.save();
  };
  ["ttv-sis","ttv-dia","ttv-rr","ttv-nadi","ttv-suhu"].forEach(id => document.getElementById(id).addEventListener("input", upd));
  document.getElementById("btn-add-fisik").addEventListener("click", () => this.fisikModal());
  this.renderFisikList();
  this.updateTTVStatus();
  this.autoSummary("fisik");
},

updateTTVStatus(){
  const t = S.ttv, usia = App.usia();
  const y = usia ? usia.years : null, mo = usia ? usia.months : 0;
  const set = (id, r) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!r){ el.style.display = "none"; return; }
    el.style.display = "";
    el.textContent = `${r.label} (${r.ref || r.note || ""})`;
    el.style.background = r.tone === "green" ? "#EAF7EF" : r.tone === "amber" ? "#FEF6E7" : "#FDEDED";
    el.style.color = r.tone === "green" ? "var(--green)" : r.tone === "amber" ? "var(--amber)" : "var(--red)";
  };
  const td = (t.sistolik !== null || t.diastolik !== null) ? Calc.tdInterpret(t.sistolik, t.diastolik) : null;
  set("ttv-td-status", td && S.mode === "dewasa" ? td : (td && S.mode === "anak" ? { ...td, note: "", ref: "TD anak dinilai sesuai persentil usia" } : null));
  set("ttv-rr-status", Calc.rrInterpret(t.rr, y ?? 30, mo));
  set("ttv-nadi-status", Calc.nadiInterpret(t.nadi, y ?? 30, mo));
  set("ttv-suhu-status", Calc.suhuInterpret(t.suhu, y ?? 30));
  const all = document.getElementById("ttv-all");
  if (all) all.innerHTML = (td ? `<span class="badge b-${td.tone}">TD: ${td.label}</span> ` : "") +
    (t.rr !== null ? `<span class="badge b-${Calc.rrInterpret(t.rr, y ?? 30, mo)?.tone}">RR: ${Calc.rrInterpret(t.rr, y ?? 30, mo)?.label}</span> ` : "") +
    (t.nadi !== null ? `<span class="badge b-${Calc.nadiInterpret(t.nadi, y ?? 30, mo)?.tone}">Nadi: ${Calc.nadiInterpret(t.nadi, y ?? 30, mo)?.label}</span> ` : "") +
    (t.suhu !== null ? `<span class="badge b-${Calc.suhuInterpret(t.suhu, y ?? 30)?.tone}">Suhu: ${Calc.suhuInterpret(t.suhu, y ?? 30)?.label}</span>` : "");
},

renderFisikList(){
  const el = document.getElementById("fisik-list");
  if (!el) return;
  const isSebut = f => /\(sebutkan\)/i.test(f.label);
  if (!S.fisik.length){ el.innerHTML = `<div class="empty-hint">Belum ada temuan pemeriksaan fisik. Klik <b>+ Tambah Pemeriksaan Fisik</b> (mis. mual; muntah; penurunan asupan makan; oedema/ascites + / \u2013).</div>`; return; }
  el.innerHTML = `<div class="chips">${S.fisik.map((f, i) => isSebut(f) ? `
    <span class="chip pd-text-chip">
      <span class="chip-code">${UI.esc(f.code)}</span>
      ${UI.esc(f.label.replace(/\s*\(sebutkan\)/i, ""))}
      <input type="text" data-fisik-detail="${i}" value="${UI.esc(f.detail || "")}" placeholder="ketik temuan\u2026" autocomplete="off">
      <button data-fisik-del="${i}" type="button" title="Hapus">\u00d7</button>
    </span>` : `
    <span class="chip">
      <span class="chip-code">${UI.esc(f.code)}</span>
      ${UI.esc(f.label)}
      <select data-fisik="${i}" style="border:1px solid var(--line);border-radius:99px;padding:1px 4px;font-size:.75rem;font-weight:700;color:${f.ada ? "var(--green)" : "var(--ink-3)"};background:${f.ada ? "#EAF7EF" : "#EEF3F4"}">
        <option value="1" ${f.ada ? "selected" : ""}>+</option>
        <option value="0" ${!f.ada ? "selected" : ""}>\u2013</option>
      </select>
      <button data-fisik-del="${i}" type="button" title="Hapus">\u00d7</button>
    </span>`).join("")}</div>`;
  /* item (sebutkan): temuan diketik langsung oleh ahli gizi */
  UI.$$("[data-fisik-detail]", el).forEach(inp => inp.addEventListener("input", e => {
    const f = S.fisik[+inp.dataset.fisikDetail];
    f.detail = e.target.value;
    f.ada = !!e.target.value.trim(); /* terisi = ada temuan */
    this.autoSummary("fisik"); App.save();
  }));
  UI.$$("[data-fisik]", el).forEach(sel => sel.addEventListener("change", e => {
    S.fisik[+sel.dataset.fisik].ada = e.target.value === "1";
    this.renderFisikList(); this.autoSummary("fisik"); App.save();
  }));
  UI.$$("[data-fisik-del]", el).forEach(b => b.addEventListener("click", () => {
    S.fisik.splice(+b.dataset.fisikDel, 1); this.renderFisikList(); this.autoSummary("fisik"); App.save();
  }));
},

fisikModal(){
  const pdCodes = window.PAGT.assessment.filter(x => x.domain === "PD");
  const combined = [...pdCodes.map(p => ({ code: p.code, label: p.label, kind: "code" })), ...this.PD_EXTRA.map(p => ({ ...p, kind: "symptom" }))];
  UI.modal({
    title: "Tambah Pemeriksaan Fisik Terfokus Gizi (PD)",
    wide: true,
    bodyHTML: `
      <div class="search-wrap" style="margin-bottom:12px">
        <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2" fill="none"/></svg>
        <input class="search-input" id="pd-search" placeholder="Cari kode PD / gejala (mis. mual, oedema, kulit...)">
      </div>
      <div id="pd-list"></div>
      <hr class="divider">
      <div class="add-row" style="grid-template-columns:2fr 1fr 1fr auto">
        <div class="field"><label>Tambah manual (nama temuan)</label><input type="text" id="pd-manual-nama" placeholder="mis. mual pagi hari"></div>
        <div class="field"><label>Kode PD (ops.)</label><input type="text" id="pd-manual-code" placeholder="mis. PD-1.1.5"></div>
        <div class="field"><label>Status</label><select id="pd-manual-ada"><option value="1">Ada (+)</option><option value="0">Tidak (\u2013)</option></select></div>
        <button class="btn btn-outline btn-sm" id="pd-manual-add" type="button" style="height:38px">Tambah</button>
      </div>`,
    footHTML: `<span style="font-size:.78rem;color:var(--ink-3)">Item <b>(sebutkan)</b>: klik, lalu ketik temuannya. Gejala umum: pilih ada (+) / tidak (\u2013).</span><button class="btn btn-primary btn-sm" id="pd-done" type="button">Selesai</button>`,
    onOpen: (ov) => {
      const listEl = ov.querySelector("#pd-list");
      const isSebut = o => /\(sebutkan\)/i.test(o.label);
      const renderList = (filter) => {
        const q = (filter || "").toLowerCase();
        const items = combined.filter(o => !q || o.label.toLowerCase().includes(q) || o.code.toLowerCase().includes(q)).slice(0, 60);
        listEl.innerHTML = items.map(o => `
          <button class="search-item" type="button" data-o='${UI.esc(JSON.stringify(o))}' style="border:1px solid var(--line-soft);border-radius:8px;margin-bottom:5px">
            <div><b>${UI.esc(o.label)}</b> <span class="badge b-gray">${UI.esc(o.code)}</span> ${o.kind === "symptom" ? '<span class="badge b-blue">gejala umum</span>' : ""}</div>
          </button>`).join("") || `<div class="empty-hint">Tidak ditemukan \u2014 gunakan tambah manual.</div>`;
        UI.$$("button.search-item", listEl).forEach(b => b.addEventListener("click", () => {
          const o = JSON.parse(b.dataset.o);
          if (S.fisik.some(f => f.label === o.label)){ UI.toast("Temuan sudah ada"); return; }
          if (isSebut(o)){
            /* item (sebutkan): buka baris ketik temuan — bukan pilihan +/- */
            const next = b.nextElementSibling;
            if (next && next.classList.contains("pd-detail-row")){ next.querySelector("input").focus(); return; }
            const row = document.createElement("div");
            row.className = "pd-detail-row";
            row.innerHTML = `
              <input type="text" class="pd-detail-input" placeholder="Sebutkan temuan (mis. ${o.code === "PD-1.1.9" ? "TD 120/80, nadi 88x/menit" : o.code === "PD-1.1.8" ? "kulit kering, bersisik" : "temuan yang dilihat/dipalpasi"})" autocomplete="off">
              <button class="btn btn-primary btn-sm" type="button">Tambah</button>`;
            b.insertAdjacentElement("afterend", row);
            const inp = row.querySelector("input");
            inp.focus();
            const tambah = () => {
              const detail = inp.value.trim();
              if (!detail){ UI.toast("Ketik temuannya terlebih dahulu"); inp.focus(); return; }
              S.fisik.push({ code: o.code, label: o.label, detail, ada: true });
              UI.toast(o.label.replace(/\s*\(sebutkan\)/i, "") + ": " + detail + " \u2014 ditambahkan", true);
              row.remove();
              Assessment.renderFisikList(); Assessment.autoSummary("fisik"); App.save();
            };
            row.querySelector("button").addEventListener("click", tambah);
            inp.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); tambah(); } });
          } else {
            S.fisik.push({ code: o.code, label: o.label, ada: true });
            UI.toast(o.label + " ditambahkan (+)", true);
            Assessment.renderFisikList(); Assessment.autoSummary("fisik"); App.save();
          }
        }));
      };
      const s = ov.querySelector("#pd-search");
      s.addEventListener("input", () => renderList(s.value));
      renderList("");
      ov.querySelector("#pd-manual-add").addEventListener("click", () => {
        const nama = ov.querySelector("#pd-manual-nama").value.trim();
        const code = ov.querySelector("#pd-manual-code").value.trim() || "PD-1.1.1";
        const ada = ov.querySelector("#pd-manual-ada").value === "1";
        if (!nama){ UI.toast("Isi nama temuan"); return; }
        S.fisik.push({ code, label: nama, ada });
        ov.querySelector("#pd-manual-nama").value = "";
        UI.toast(nama + " ditambahkan", true);
        Assessment.renderFisikList(); Assessment.autoSummary("fisik"); App.save();
      });
      ov.querySelector("#pd-done").addEventListener("click", () => UI.closeModal());
    }
  });
},

/* ================================================== DIETARY HISTORY */
renderDiet(){
  const el = document.getElementById("diet-body");
  const mkSummary = (title, items, which) => {
    if (!items.length) return "";
    const tot = Calc.foodTotals(items, which === "ffq");
    const keb = this.kebutuhan(), mk = this.makroHasil();
    const rows = ["energi","protein","lemak","karbohidrat","serat"].map(key => {
      const label = { energi: "Energi (kkal)", protein: "Protein (g)", lemak: "Lemak (g)", karbohidrat: "Karbohidrat (g)", serat: "Serat (g)" }[key];
      let pct = null, cat = null;
      if (keb && mk){
        if (key === "energi") pct = keb.energy ? tot.energi / keb.energy * 100 : null;
        else if (key !== "serat"){ const mkKey = key === "karbohidrat" ? "karbo" : key; pct = mk[mkKey] ? tot[key] / mk[mkKey] * 100 : null; }
        else {
          const usia = App.usia();
          const gk = usia ? Calc.akgGroup(usia.decimalYears, S.pasien.jk) : null;
          const akgSerat = gk ? Calc.akgGet(gk, "serat") : null;
          if (akgSerat) { pct = tot.serat / akgSerat * 100; }
        }
      }
      if (pct !== null){ const g = Calc.gibson(pct); cat = `<span class="badge b-${g.tone}">${Calc.fmt(pct, 0)}% \u2014 ${g.label}</span>`; }
      return `<tr><td>${label}</td><td class="mono" style="text-align:right">${Calc.fmtInt(tot[key])}</td><td>${cat || `<span class="badge b-gray">${keb ? "100% dasar kebutuhan" : "isi kebutuhan gizi"}</span>`}</td></tr>`;
    }).join("");
    return `
    <div class="result-box" style="margin-top:12px">
      <div class="sub-title" style="margin-bottom:6px">${title} \u2014 Ringkasan total</div>
      <div class="tbl-wrap" style="margin-top:0"><table class="tbl"><thead><tr><th>Zat Gizi</th><th style="text-align:right">Total Asupan</th><th>% Kecukupan vs Kebutuhan (Gibson 2005)</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
  };
  el.innerHTML = `
  <div class="grid g2">
    <div class="subblock" style="margin:0">
      <div class="sub-title"><span class="badge b-blue" style="background:var(--blue-light)">FH-1.2.2</span> Recall 24 Jam</div>
      <button class="btn btn-blue" id="btn-recall" type="button">Isi Recall 24 Jam (${S.recall.length} bahan)</button>
      ${mkSummary("Recall 24 Jam", S.recall, "recall")}
    </div>
    <div class="subblock" style="margin:0">
      <div class="sub-title"><span class="badge b-blue" style="background:var(--blue-light)">FH-1.2</span> SQ-FFQ 3 Bulan Terakhir</div>
      <p style="font-size:.82rem;color:var(--ink-3);margin-bottom:10px">Cari bahan makanan TKPI, isi berat per kali makan dan frekuensi konsumsi (kali/hari, kali/minggu, kali/bulan).</p>
      <button class="btn btn-blue" id="btn-ffq" type="button">Isi SQ-FFQ (${S.ffq.length} bahan)</button>
      ${mkSummary("SQ-FFQ 3 Bulan", S.ffq, "ffq")}
    </div>
  </div>
  ${this._summaryHTML("dietary")}`;
  document.getElementById("btn-recall").addEventListener("click", () => this.foodModal("recall"));
  document.getElementById("btn-ffq").addEventListener("click", () => this.foodModal("ffq"));
  this.autoSummary("dietary");
},

foodModal(kind){
  const isFFQ = kind === "ffq";
  const items = isFFQ ? S.ffq : S.recall;
  const foodSearchHTML = `
    <div class="search-wrap" style="margin-bottom:10px">
      <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2" fill="none"/></svg>
      <input class="search-input" id="food-search" placeholder="Cari bahan makanan TKPI 2019 (mis. beras, ayam, tempe, bayam)">
    </div>
    <div id="food-results"></div>`;
  UI.modal({
    title: (isFFQ ? "SQ-FFQ 3 Bulan Terakhir" : "Recall 24 Jam") + " \u2014 Pencarian Bahan Makanan (TKPI 2019)",
    wide: true,
    bodyHTML: `${foodSearchHTML}
      <hr class="divider">
      <div class="sub-title" style="margin-bottom:8px">Daftar Makanan (maks. 50)</div>
      <div id="food-list"></div>`,
    footHTML: `<div id="food-totals"></div><button class="btn btn-primary btn-sm" id="food-save" type="button">Simpan</button>`,
    onOpen: (ov) => {
      const renderList = () => {
        const listEl = ov.querySelector("#food-list");
        if (!items.length){ listEl.innerHTML = `<div class="empty-hint">Belum ada bahan makanan \u2014 cari dan klik pada hasil pencarian.</div>`; return; }
        listEl.innerHTML = `<div class="tbl-wrap" style="margin:0"><table class="tbl"><thead><tr>
          <th>Bahan Makanan</th><th style="width:110px">Berat (g)</th>
          ${isFFQ ? "<th style='width:90px'>Frekuensi</th><th style='width:120px'>Satuan waktu</th><th>G/hari</th>" : "<th>kandungan /100g</th>"}
          <th></th></tr></thead><tbody>
          ${items.map((it, i) => `
          <tr data-fi="${i}">
            <td><b>${UI.esc(it.food.name)}</b><br><small style="color:var(--ink-3)">${it.food.code} \u00b7 ${it.food.energi} kkal \u00b7 P ${it.food.protein} g \u00b7 L ${it.food.lemak} g \u00b7 KH ${it.food.karbohidrat} g \u00b7 Serat ${it.food.serat || 0} g</small></td>
            <td><input type="number" step="any" min="0" data-ff="${i}" data-k="grams" value="${it.grams}"></td>
            ${isFFQ ? `
            <td><input type="number" step="any" min="0" data-ff="${i}" data-k="freq" value="${it.freq}"></td>
            <td><select data-ff="${i}" data-k="unit">
              <option value="hari" ${it.unit === "hari" ? "selected" : ""}>kali/hari</option>
              <option value="minggu" ${it.unit === "minggu" ? "selected" : ""}>kali/minggu</option>
              <option value="bulan" ${it.unit === "bulan" ? "selected" : ""}>kali/bulan</option>
            </select></td>
            <td class="mono" data-ff-daily="${i}">${Calc.fmt(Calc.ffqDailyGrams(it.grams, it.freq, it.unit), 2)}</td>` : `
            <td class="mono" data-ff-kand="${i}">${Calc.fmtInt(it.grams / 100 * it.food.energi)} kkal</td>`}
            <td><button class="del" data-ff-del="${i}" type="button">\u00d7</button></td>
          </tr>`).join("")}
        </tbody></table></div>`;
        UI.$$("[data-ff]", listEl).forEach(inp => {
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
        });
        UI.$$("[data-ff-del]", listEl).forEach(b => b.addEventListener("click", () => {
          items.splice(+b.dataset.ffDel, 1); renderList(); renderTotals();
        }));
      };
      const renderTotals = () => {
        const tEl = ov.querySelector("#food-totals");
        const tot = Calc.foodTotals(items, isFFQ);
        tEl.innerHTML = `<b style="color:var(--teal-dark)">${Calc.fmtInt(tot.energi)} kkal</b> \u00b7 P ${Calc.fmt(tot.protein)} g \u00b7 L ${Calc.fmt(tot.lemak)} g \u00b7 KH ${Calc.fmt(tot.karbohidrat)} g \u00b7 Serat ${Calc.fmt(tot.serat)} g`;
      };
      const resEl = ov.querySelector("#food-results");
      const searchEl = ov.querySelector("#food-search");
      const doSearch = () => {
        const q = searchEl.value.toLowerCase().trim();
        if (!q){ resEl.innerHTML = ""; return; }
        const terms = q.split(/\s+/).filter(Boolean);
        let found = window.TKPI.filter(f => terms.every(t => f.name.toLowerCase().includes(t)));
        if (!found.length) found = window.TKPI.filter(f => terms.some(t => f.name.toLowerCase().includes(t)));
        found = found.slice(0, 25);
        resEl.innerHTML = found.map((f, idx) => `
          <button class="search-item" type="button" style="border:1px solid var(--line-soft);border-radius:8px;margin-bottom:5px">
            <div style="display:flex;justify-content:space-between"><b>${UI.esc(f.name)}</b><span style="color:var(--ink-3);font-size:.78rem">${f.code}</span></div>
            <small>${f.energi} kkal \u00b7 Protein ${f.protein} g \u00b7 Lemak ${f.lemak} g \u00b7 KH ${f.karbohidrat} g \u00b7 Serat ${f.serat || 0} g</small>
          </button>`).join("") || `<div class="empty-hint">Bahan tidak ditemukan \u2014 coba kata kunci lain.</div>`;
        UI.$$("button.search-item", resEl).forEach(b => b.addEventListener("click", () => {
          if (items.length >= 50){ UI.toast("Maksimal 50 bahan"); return; }
          items.push({ food: found[UI.$$("button.search-item", resEl).indexOf(b)], grams: 100, freq: 1, unit: "hari", dailyGrams: 100 });
          searchEl.value = ""; resEl.innerHTML = "";
          UI.toast("Bahan ditambahkan", true);
          renderList(); renderTotals();
        }));
      };
      searchEl.addEventListener("input", doSearch);
      ov.querySelector("#food-save").addEventListener("click", () => {
        UI.closeModal();
        Assessment.renderDiet(); Assessment.autoSummary("dietary"); App.save();
        UI.toast((isFFQ ? "SQ-FFQ" : "Recall 24 jam") + " tersimpan", true);
      });
      renderList(); renderTotals();
    }
  });
},

/* ================================================== EKOLOGI */
renderEko(){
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
},

/* ================================================== FARMAKOLOGI */
renderFarmako(){
  const el = document.getElementById("farmako-body");
  const cards = S.farmako.map((f, i) => `
    <div class="subblock" style="margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <b>${UI.esc(f.nama)}</b>
        ${f.matched ? `<span class="badge b-blue">${UI.esc(f.golongan)}</span>` : `<span class="badge b-gray">tidak ada di database interaksi</span>`}
        <button class="btn btn-danger btn-sm" data-fk-del="${i}" type="button" style="margin-left:auto">Hapus</button>
      </div>
      ${f.matched ? `
        <p style="font-size:.83rem;margin-top:8px"><b>Golongan:</b> ${UI.esc(f.kelas)}</p>
        <p style="font-size:.83rem"><b>Interaksi obat\u2013makanan:</b> ${UI.esc(f.interaksi)}</p>
        <p style="font-size:.83rem"><b>Dampak pada status gizi:</b> ${UI.esc(f.gizi)}</p>` : `
        <p style="font-size:.83rem;margin-top:8px;color:var(--ink-3)">Periksa manual interaksi obat-makanan pada referensi (mis. drugs.com/drug_interactions.html) bila diperlukan.</p>`}
    </div>`).join("");
  el.innerHTML = `
  <p style="font-size:.82rem;color:var(--ink-3);margin-bottom:10px">Opsional \u2014 boleh dikosongkan bila pasien tidak mengonsumsi obat.</p>
  <button class="btn btn-outline" id="btn-add-obat" type="button">+ Tambah Obat</button>
  ${S.farmako.length ? cards : `<div class="empty-hint">Belum ada data farmakologi.</div>`}
  ${this._summaryHTML("farmako")}`;
  document.getElementById("btn-add-obat").addEventListener("click", () => this.obatModal());
  UI.$$("[data-fk-del]", el).forEach(b => b.addEventListener("click", () => {
    S.farmako.splice(+b.dataset.fkDel, 1); this.renderFarmako(); App.save();
  }));
  this.autoSummary("farmako");
},

obatModal(){
  UI.modal({
    title: "Tambah Obat \u2014 Identifikasi Interaksi Obat & Makanan",
    bodyHTML: `
      <div class="field"><label>Nama / sediaan obat</label>
        <input type="text" id="obat-nama" placeholder="mis. metformin 500 mg, omeprazole, simvastatin">
        <div class="hint">Ketik nama generik/merek; sistem mencocokkan golongan obat secara otomatis</div></div>
      <div id="obat-match" style="margin-top:10px"></div>`,
    footHTML: `<button class="btn btn-primary btn-sm" id="obat-done" type="button">Selesai</button>`,
    onOpen: (ov) => {
      const inp = ov.querySelector("#obat-nama"), matchEl = ov.querySelector("#obat-match");
      const run = () => {
        const name = inp.value.trim();
        if (!name){ matchEl.innerHTML = ""; return; }
        const hits = Calc.drugMatch(name).slice(0, 5);
        if (!hits.length){
          matchEl.innerHTML = `<div class="warn-note">Tidak ditemukan di database interaksi. Anda tetap bisa menambahkan \u2014 catat interaksi secara manual bila perlu.</div>
            <button class="btn btn-outline btn-sm" id="obat-manual-add" type="button" style="margin-top:8px">Tambahkan "${UI.esc(name)}" (manual)</button>`;
          ov.querySelector("#obat-manual-add").addEventListener("click", () => {
            S.farmako.push({ nama: name, matched: false, kelas: "-", golongan: "-", interaksi: "", gizi: "" });
            inp.value = ""; run(); Assessment.renderFarmako(); Assessment.autoSummary("farmako"); App.save();
            UI.toast("Obat ditambahkan (manual)", true);
          });
          return;
        }
        matchEl.innerHTML = hits.map((d, i) => `
          <button class="search-item" type="button" style="border:1.5px solid ${i === 0 ? "var(--teal)" : "var(--line-soft)"};border-radius:10px;margin-bottom:7px;text-align:left">
            <div><b>${UI.esc(d.kelas)}</b> <span class="badge b-blue">${UI.esc(d.golongan)}</span></div>
            <small>${UI.esc(d.interaksi.slice(0, 110))}...</small>
          </button>`).join("");
        UI.$$("button.search-item", matchEl).forEach(b => b.addEventListener("click", () => {
          const d = hits[UI.$$("button.search-item", matchEl).indexOf(b)];
          S.farmako.push({ nama: name, matched: true, kelas: d.kelas, golongan: d.golongan, interaksi: d.interaksi, gizi: d.gizi });
          inp.value = ""; matchEl.innerHTML = "";
          Assessment.renderFarmako(); Assessment.autoSummary("farmako"); App.save();
          UI.toast("Obat ditambahkan: " + d.kelas, true);
        }));
      };
      inp.addEventListener("input", run);
      ov.querySelector("#obat-done").addEventListener("click", () => UI.closeModal());
    }
  });
},

/* ================================================== KESIMPULAN OTOMATIS */
_summaryHTML(key){
  return `<div class="summary-box" id="sum-box-${key}">
    <div class="summary-head">
      <span>Kesimpulan Otomatis (editable)</span>
      <button class="btn btn-ghost btn-sm" type="button" data-sum-refresh="${key}" title="Buat ulang kesimpulan otomatis">\u21bb Buat Ulang Otomatis</button>
    </div>
    <textarea id="sum-${key}" data-sumkey="${key}" placeholder="Kesimpulan akan terisi otomatis..."></textarea>
  </div>`;
},

autoSummary(key){
  const ta = document.getElementById("sum-" + key);
  if (!ta) return;
  if (S.sum[key].dirty){ ta.value = S.sum[key].text; return; }
  const txt = this["gen_" + key] ? this["gen_" + key]() : "";
  S.sum[key].text = txt;
  ta.value = txt;
},

wireSummaries(){ /* dipindah ke delegasi global (App.boot) */ },

gen_antro(){
  const a = S.antro, usia = App.usia(), jk = S.pasien.jk;
  const nama = S.pasien.nama ? S.pasien.nama : "pasien";
  if (!a.bb || !a.tb) return "Data antropometri belum lengkap (BB dan TB wajib diisi).";
  if (S.mode === "anak"){
    if (!usia) return "Usia belum dapat dihitung \u2014 isi tanggal lahir pasien.";
    const zs = Calc.zScoreAll(jk, usia.totalMonths, a.bb, a.tb, S.anak.caraUkur, S.anak.edema, S.anak.lk, S.anak.lila);
    const parts = zs.map(z => `${z.index} = ${z.z >= 0 ? "+" : ""}${z.z} SD (${z.category})`);
    const bbiN = Calc.bbiAnak(usia);
    let txt = `Hasil penilaian antropometri anak ${nama}, usia ${usia.text} (${Calc.r1(usia.totalMonths)} bulan), dengan BB ${a.bb} kg dan ${usia.totalMonths <= 24 ? "panjang" : "tinggi"} badan ${a.tb} cm (${S.anak.caraUkur === "telentang" ? "diukur berbaring" : "diukur berdiri"}), memperoleh hasil: ${parts.join("; ")}.`;
    if (bbiN) txt += ` Berat badan ideal menurut rumus Nelson (2007) adalah ${Calc.fmt(bbiN.bbi)} kg.`;
    if (S.anak.edema) txt += " Terdapat odema klinis yang menjadi tanda gizi buruk.";
    if (S.anak.klinisLain) txt += ` Kondisi klinis tambahan: ${S.anak.klinisLain}.`;
    return txt;
  }
  const imt = Calc.imt(a.bb, a.tb), kat = Calc.imtClassify(imt);
  const usiaTahun = usia ? usia.years : null;
  const bbi = Calc.bbiDewasa(a.tb, usiaTahun, jk);
  let txt = `Berdasarkan pengukuran antropometri, ${nama} (usia ${usia ? usia.text : "-"}) dengan BB ${Calc.fmt(a.bb)} kg dan TB ${Calc.fmt(a.tb)} cm memiliki IMT ${Calc.fmt(imt)} kg/m\u00b2 dengan kategori ${kat.label} (klasifikasi Permenkes RI 2014).`;
  if (bbi){
    const pct = a.bb / bbi.bbi * 100;
    txt += ` Berat badan ideal dihitung menggunakan rumus ${bbi.rumus.split(":")[0]} sebesar ${Calc.fmt(bbi.bbi)} kg, sehingga %BBI pasien ${Calc.fmt(pct)}% (${Calc.pctBBIClassify(pct)}).`;
    if (pct > 120){
      const bba = Calc.bbAdjusted(bbi.bbi, a.bb);
      txt += ` Karena %BBI > 120%, direkomendasikan penggunaan BB adjusted (Krenitsky 2005): BBA = BBI + 0,25 \u00d7 (BB aktual \u2013 BBI) = ${Calc.fmt(bbi.bbi)} + 0,25 \u00d7 (${Calc.fmt(a.bb)} \u2013 ${Calc.fmt(bbi.bbi)}) = ${Calc.fmt(bba.bba)} kg.`;
    }
  }
  if (a.hamil){
    const t = a.trimester === "1" || a.trimester === "3" ? a.trimester : "2";
    txt += ` Pasien merupakan ibu hamil trimester ${t}${a.usiaHamil ? ` dengan usia kehamilan ${a.usiaHamil} minggu` : ""}.`;
    if (a.bbSebelumHamil && a.bbSebelumHamil > 0 && a.tb){
      const imtAwal = Calc.imt(a.bbSebelumHamil, a.tb);
      const kat = Calc.imtHamilTarget(imtAwal);
      txt += ` Berat badan sebelum hamil ${Calc.fmt(a.bbSebelumHamil)} kg dengan tinggi badan ${Calc.fmt(a.tb)} cm menghasilkan IMT awal (sebelum hamil) ${Calc.fmt(imtAwal)} kg/m\u00b2 dengan klasifikasi ${kat.label}, sehingga target kenaikan berat badan selama kehamilan adalah ${kat.target}.`;
      const b = a.usiaHamil ? Calc.bbih(a.tb, a.usiaHamil) : null;
      if (b) txt += ` Berat badan ideal hamil: BBIH = BBI sebelum hamil + (usia kehamilan \u00d7 0,35 kg) = ${Calc.fmt(b.bbiSebelum)} + (${a.usiaHamil} \u00d7 0,35) = ${Calc.fmt(b.bbih)} kg.`;
      if (a.bb) txt += ` Kenaikan berat badan saat ini ${a.bb - a.bbSebelumHamil >= 0 ? "+" : ""}${Calc.fmt(a.bb - a.bbSebelumHamil)} kg dari berat badan sebelum hamil.`;
    }
    if (a.lila){
      const l = Calc.lilaInterpret(a.lila, usiaTahun, jk);
      if (l) txt += ` Pemeriksaan LILA ${Calc.fmt(a.lila)} cm menghasilkan %LILA ${l.pct}% (${l.status} dibanding standar NCHS)${l.kek ? " \u2014 pasien terdeteksi RISIKO KEK (LILA < 23,5 cm pada wanita usia subur) sehingga memerlukan suplementasi dan edukasi gizi untuk mencegah BBLR" : ""}.`;
    }
  } else if (a.menyusui){
    txt += ` Pasien merupakan ibu menyusui (${a.menyusuiPeriode === "2" ? "6 bulan kedua" : "6 bulan pertama"}) \u2014 kebutuhan energi dan zat gizi telah ditambahkan sesuai AKG 2019.`;
  }
  return txt;
},

gen_biokimia(){
  if (!S.biokimia.length) return "Tidak ada data biokimia yang diinput.";
  const filled = S.biokimia.filter(b => b.value !== null && b.value !== undefined);
  const abn = filled.filter(b => {
    const html = this._bioStatusHTML(b);
    return html.includes("b-red") || html.includes("b-amber");
  });
  let txt = `Pemeriksaan biokimia menunjukkan ${filled.length} parameter terisi dengan ${abn.length} parameter di luar rentang normal`;
  if (abn.length){
    txt += ": " + abn.map(b => {
      const st = this._bioStatusHTML(b);
      const m = st.match(/badge b-\w+">(\w+)</);
      return `${b.name} ${Calc.fmt(b.value, Number.isInteger(+b.value) ? 0 : 1)}${b.unit ? " " + b.unit : ""} (${m ? m[1] : "-"})`;
    }).join("; ") + ".";
  } else txt += ".";
  return txt;
},

gen_fisik(){
  const t = S.ttv, usia = App.usia();
  const y = usia ? usia.years : null, mo = usia ? usia.months : 0;
  let txt = "Pemeriksaan fisik dan tanda-tanda vital: ";
  const parts = [];
  if (t.sistolik !== null || t.diastolik !== null){
    const td = Calc.tdInterpret(t.sistolik, t.diastolik);
    parts.push(`TD ${t.sistolik ?? "-"}/${t.diastolik ?? "-"} mmHg (${S.mode === "anak" ? "dinilai sesuai persentil usia" : td.label})`);
  }
  if (t.rr !== null) parts.push(`RR ${t.rr} x/menit (${Calc.rrInterpret(t.rr, y ?? 30, mo).label}; rujukan ${Calc.rrInterpret(t.rr, y ?? 30, mo).ref})`);
  if (t.nadi !== null) parts.push(`Nadi ${t.nadi} x/menit (${Calc.nadiInterpret(t.nadi, y ?? 30, mo).label}; rujukan ${Calc.nadiInterpret(t.nadi, y ?? 30, mo).ref})`);
  if (t.suhu !== null) parts.push(`Suhu ${Calc.fmt(t.suhu)} \u00b0C (${Calc.suhuInterpret(t.suhu, y ?? 30).label}; rujukan ${Calc.suhuInterpret(t.suhu, y ?? 30).ref})`);
  txt += parts.length ? parts.join(", ") + "." : "TTV belum diisi.";
  const isSebut = f => /\(sebutkan\)/i.test(f.label);
  const sebut = S.fisik.filter(f => isSebut(f) && f.ada);
  const ada = S.fisik.filter(f => !isSebut(f) && f.ada);
  const tidak = S.fisik.filter(f => !isSebut(f) && !f.ada);
  if (sebut.length) txt += ` Hasil pemeriksaan: ${sebut.map(f => `${f.label.replace(/\s*\(sebutkan\)/i, "")}: ${f.detail}`).join("; ")}.`;
  if (ada.length) txt += ` Temuan fisik terfokus gizi yang ditemukan: ${ada.map(f => `${f.label} (+)`).join(", ")}.`;
  if (tidak.length) txt += ` Temuan negatif: ${tidak.map(f => `${f.label} (\u2013)`).join(", ")}.`;
  if (!S.fisik.length) txt += " Tidak terdapat temuan pemeriksaan fisik tambahan yang diinput.";
  return txt;
},

gen_dietary(){
  const keb = this.kebutuhan();
  let txt = "";
  const part = (label, items, daily) => {
    if (!items.length) return "";
    const tot = Calc.foodTotals(items, daily);
    let t = `Hasil ${label}: total energi ${Calc.fmtInt(tot.energi)} kkal, protein ${Calc.fmt(tot.protein)} g, lemak ${Calc.fmt(tot.lemak)} g, karbohidrat ${Calc.fmt(tot.karbohidrat)} g, dan serat ${Calc.fmt(tot.serat)} g`;
    if (keb){
      const mk = this.makroHasil();
      const pct = keb.energy ? tot.energi / keb.energy * 100 : null;
      if (pct !== null) t += `, setara ${Calc.fmt(pct, 0)}% kebutuhan energi (${Calc.gibson(pct).label} menurut kategori Gibson 2005)`;
      if (mk) t += `; kecukupan protein ${Calc.fmt(tot.protein / mk.protein * 100, 0)}%, lemak ${Calc.fmt(tot.lemak / mk.lemak * 100, 0)}%, karbohidrat ${Calc.fmt(tot.karbohidrat / mk.karbo * 100, 0)}%`;
    }
    return t + ".";
  };
  txt += part("recall 24 jam", S.recall, false);
  txt += " " + part("SQ-FFQ 3 bulan terakhir", S.ffq, true);
  txt = txt.trim();
  if (!txt) txt = "Belum ada data dietary history (recall 24 jam dan/atau SQ-FFQ) yang diisi.";
  return txt;
},

gen_ekologi(){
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
},

gen_farmako(){
  if (!S.farmako.length) return "Tidak ada data farmakologi (pasien tidak mengonsumsi obat / data tidak tersedia).";
  const matched = S.farmako.filter(f => f.matched);
  let txt = `Pasien mengonsumsi obat: ${S.farmako.map(f => f.nama).join("; ")}.`;
  if (matched.length){
    txt += " Perlu perhatian interaksi obat\u2013makanan pada: " + matched.map(f => `${f.nama} (golongan ${f.golongan} \u2014 ${f.interaksi.split(".")[0].toLowerCase()})`).join("; ") + ".";
  }
  return txt;
}
};
window.Assessment = Assessment;
