/* =====================================================================
   Dietinote — pdf.js
   Dokumen hasil: layout medis rumah sakit (F4 215×330 mm) dengan urutan:
   Kop -> I. Identitas -> II. Assessment -> III. Diagnosis (PES)
   -> IV. Intervensi -> V. Monev -> VI. Preskripsi Diet
   -> VII. Rincian Perhitungan -> (Anak) Lampiran Grafik Pertumbuhan
   -> Footer Pengesahan (Dietisien).
   Export: html2pdf.js (unduh langsung) / dialog cetak (Save as PDF).
===================================================================== */
"use strict";

const Pdf = {

BULAN: ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],

tglID(iso){
  if (!iso) return "-";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d)) return iso;
  return `${d.getDate()} ${this.BULAN[d.getMonth()]} ${d.getFullYear()}`;
},
esc(s){ return UI.esc(s); },

nl2br(s){ return this.esc(s).replace(/\n/g, "<br>"); },

/* ------------------------------------------------------ build dokumen */
buildHTML(){
  const anak = S.mode === "anak";
  const usia = App.usia();
  const keb = Assessment.kebutuhan();
  const mk = Assessment.makroHasil();
  const p = S.pasien, d = S.dietisien;

  const statusBadge = (txt, cls) => `<span class="doc-badge ${cls}">${txt}</span>`;

  /* ---------- KOP ---------- */
  const kop = `
  <div class="doc-kop">
    <div class="kop-title">
      <h1>NUTRITION CARE PROCESS (NCP)</h1>
      <div class="kop-sub">Proses Asuhan Gizi Terstandar (PAGT) \u2014 Laporan Asuhan Gizi <b>${anak ? "Anak" : "Dewasa"}</b></div>
    </div>
    <div class="kop-meta">
      <div><b>Tanggal Kunjungan:</b><br>${this.tglID(p.tglKunjungan)}</div>
    </div>
  </div>`;

  /* ---------- I. IDENTITAS ---------- */
  const ident = `
  <div class="sec-block">
  <h2 class="sec">I. Identitas Pasien <span class="lbl-code">CLIENT HISTORY (CH)</span></h2>
  <table class="pair-table">
    <tr><td class="k">Nama / Inisial</td><td>: <b>${this.esc(p.nama || "-")}</b></td></tr>
    <tr><td class="k">Tanggal Lahir <span class="lbl-code">CH</span></td><td>: ${this.tglID(p.tglLahir)}</td></tr>
    <tr><td class="k">Usia <span class="lbl-code">CH-1.1.1</span></td><td>: ${usia ? (anak ? usia.text + " (" + Calc.r1(usia.totalMonths) + " bulan)" : Calc.usiaTahunText(usia)) : "-"}</td></tr>
    <tr><td class="k">Jenis Kelamin <span class="lbl-code">CH-1.1.2</span></td><td>: ${p.jk === "L" ? "Laki-laki" : "Perempuan"}</td></tr>
    <tr><td class="k">Nomor Telepon</td><td>: ${this.esc(p.telp || "-")}</td></tr>
    <tr><td class="k">Alamat <span class="lbl-code">CH-3.1.5</span></td><td>: ${this.esc(p.alamat || "-")}</td></tr>
    ${anak ? "" : `<tr><td class="k">Pekerjaan <span class="lbl-code">CH-3.1.6</span></td><td>: ${this.esc(p.pekerjaan || "-")}</td></tr>`}
    <tr><td class="k">Tanggal Kunjungan</td><td>: ${this.tglID(p.tglKunjungan)}</td></tr>
    <tr><td class="k">Diagnosis Medis Utama <span class="lbl-code">CH-2.1</span></td><td>: <b>${this.esc(p.diagnosis || "-")}</b></td></tr>
  </table>
  </div>`;

  /* ---------- II. ASSESSMENT ---------- */
  const kes = (title, key) => `<div class="kesimpulan"><b>Kesimpulan ${title}:</b><br>${this.nl2br(S.sum[key].text || "-")}</div>`;

  /* antropometri */
  let antroRows = "";
  const imt = S.antro.bb && S.antro.tb ? Calc.imt(S.antro.bb, S.antro.tb) : null;
  if (anak){
    const zs = usia ? Calc.zScoreAll(p.jk, usia.totalMonths, S.antro.bb, S.antro.tb, S.anak.caraUkur, S.anak.edema, S.anak.lk, S.anak.lila) : [];
    antroRows = zs.map(z => `<tr><td><b>${z.index}</b></td><td>${z.z >= 0 ? "+" : ""}${z.z} SD</td><td>${this.esc(z.category)}${z.note ? ` <i>(${this.esc(z.note)})</i>` : ""}</td></tr>`).join("");
    const bbiN = usia ? Calc.bbiAnak(usia) : null;
    antroRows += `<tr><td><b>IMT</b></td><td>${imt !== null ? Calc.fmt(imt) + " kg/m\u00b2" : "-"}</td><td>${bbiN ? "BBI (Nelson 2007): " + bbiN.bbi + " kg" : ""}</td></tr>`;
  } else {
    const usiaTahun = usia ? usia.years : null;
    if (S.antro.hamil){
      /* ---- Ibu hamil: IMT awal (BB sebelum hamil) & BBIH sesuai Gambar 1 ---- */
      const bbsh = S.antro.bbSebelumHamil;
      const imtAwal = bbsh && S.antro.tb ? Calc.imt(bbsh, S.antro.tb) : null;
      const kat = imtAwal !== null ? Calc.imtHamilTarget(imtAwal) : null;
      const bbih = S.antro.usiaHamil && S.antro.tb ? Calc.bbih(S.antro.tb, S.antro.usiaHamil) : null;
      const lilaH = S.antro.lila ? Calc.lilaInterpret(S.antro.lila, usiaTahun, p.jk) : null;
      antroRows = `
      <tr><td class="k">Berat Badan Saat Ini <span class="lbl-code">AD-1.1.2</span></td><td>: ${S.antro.bb ?? "-"} kg</td></tr>
      <tr><td class="k">Tinggi Badan <span class="lbl-code">AD-1.1.1</span></td><td>: ${S.antro.tb ?? "-"} cm</td></tr>
      <tr><td class="k">Kondisi Kehamilan</td><td>: <b>Ibu hamil Trimester ${S.antro.trimester || "-"}${S.antro.usiaHamil ? " \u2014 usia kehamilan " + S.antro.usiaHamil + " minggu" : ""}</b></td></tr>
      <tr><td class="k">BB Sebelum Hamil</td><td>: ${bbsh ?? "-"} kg</td></tr>
      <tr><td class="k">IMT Awal (sebelum hamil) <span class="lbl-code">AD-1.1.5</span></td><td>: ${imtAwal !== null ? Calc.fmt(imtAwal) + " kg/m\u00b2 (" + kat.label + ")" : "-"}</td></tr>
      ${bbih ? `<tr><td class="k">BBIH <span class="lbl-code">AD-1.1.5</span></td><td>: <b>${Calc.fmt(bbih.bbih)} kg</b> \u2014 BBIH = BBI sebelum hamil + (usia kehamilan \u00d7 0,35 kg) = ${Calc.fmt(bbih.bbiSebelum)} + (${S.antro.usiaHamil} \u00d7 0,35) = ${Calc.fmt(bbih.bbih)} kg</td></tr>` : ""}
      ${kat ? `<tr><td class="k">Target Kenaikan BB</td><td>: ${kat.target} (berdasarkan IMT awal ${kat.label})</td></tr>` : ""}
      <tr><td class="k">LILA <span class="lbl-code">AD-1.1.7</span></td><td>: ${S.antro.lila ?? "-"} cm${lilaH ? " \u2014 %LILA " + lilaH.pct + "% (" + lilaH.status + ")" + (lilaH.kek ? " \u2014 <b>Risiko KEK (WUS, LILA &lt; 23,5 cm)</b>" : "") : ""}</td></tr>`;
    } else {
      const bbi = S.antro.tb ? Calc.bbiDewasa(S.antro.tb, usiaTahun, p.jk) : null;
      const pct = bbi && S.antro.bb ? S.antro.bb / bbi.bbi * 100 : null;
      antroRows = `
      <tr><td class="k">Berat Badan <span class="lbl-code">AD-1.1.2</span></td><td>: ${S.antro.bb ?? "-"} kg</td></tr>
      <tr><td class="k">Tinggi Badan <span class="lbl-code">AD-1.1.1</span></td><td>: ${S.antro.tb ?? "-"} cm</td></tr>
      <tr><td class="k">IMT <span class="lbl-code">AD-1.1.5</span></td><td>: ${imt !== null ? Calc.fmt(imt) + " kg/m\u00b2 (" + Calc.imtClassify(imt).label + " \u2014 Permenkes RI 2014)" : "-"}</td></tr>
      <tr><td class="k">BBI (Broca)</td><td>: ${bbi ? bbi.bbi + " kg (" + bbi.rumus.split(":")[0] + ")" : "-"}${pct !== null ? " \u2014 %BBI " + Calc.fmt(pct) + "% (" + Calc.pctBBIClassify(pct) + ")" : ""}${pct !== null && pct > 120 && bbi ? ` \u2014 <b>BB Adjusted (Krenitsky 2005)</b>: BBA = BBI + 0,25 \u00d7 (BB aktual \u2013 BBI) = ${Calc.fmt(bbi.bbi)} + 0,25 \u00d7 (${Calc.fmt(S.antro.bb)} \u2013 ${Calc.fmt(bbi.bbi)}) = ${Calc.fmt(bbi.bbi + 0.25 * (S.antro.bb - bbi.bbi))} kg` : ""}</td></tr>
      ${S.antro.menyusui ? `<tr><td class="k">Kondisi Menyusui</td><td>: <b>Ibu menyusui (${S.antro.menyusuiPeriode === "2" ? "6 bulan kedua" : "6 bulan pertama"})</b></td></tr>` : ""}`;
    }
  }
  const antroTbl = anak
    ? `<table><thead><tr><th style="width:18%">Indeks WHO</th><th style="width:22%">Hasil</th><th>Interpretasi</th></tr></thead><tbody>${antroRows || `<tr><td colspan="3">Data antropometri belum lengkap.</td></tr>`}</tbody></table>`
    : `<table class="pair-table">${antroRows}</table>`;

  /* biokimia */
  const bioRows = S.biokimia.length ? S.biokimia.map(b => {
    const st = Assessment._bioStatusHTML(b);
    const m = st.match(/badge b-(\w+)">(\w+)</);
    const status = m ? m[2] : "-";
    const cls = m ? (m[1] === "green" ? "warna-status-ok" : m[1] === "red" ? "warna-status-lo" : m[1] === "amber" ? "warna-status-hi" : "") : "";
    return `<tr><td>${this.esc(b.name)}${b.bd ? ` <span class="lbl-code">${this.esc(b.bd)}</span>` : ""}</td><td>${b.value ?? "-"}${b.unit ? " " + this.esc(b.unit) : ""}</td><td>${this.esc(b.rangeText)}</td><td class="${cls}">${status}</td></tr>`;
  }).join("") : `<tr><td colspan="4">Tidak ada data biokimia.</td></tr>`;

  /* fisik */
  const t = S.ttv, yy = usia ? usia.years : null, mo = usia ? usia.months : 0;
  const tdI = (t.sistolik !== null || t.diastolik !== null) ? Calc.tdInterpret(t.sistolik, t.diastolik) : null;
  const fisikRows = [
    tdI ? `<tr><td>Tekanan Darah <span class="lbl-code">PD-1.1.9</span></td><td>${t.sistolik ?? "-"} / ${t.diastolik ?? "-"} mmHg</td><td>${anak ? "Dinilai sesuai persentil usia" : tdI.label}</td></tr>` : "",
    t.rr !== null ? `<tr><td>Respiration Rate <span class="lbl-code">PD-1.1.9</span></td><td>${t.rr} x/menit</td><td>${Calc.rrInterpret(t.rr, yy ?? 30, mo).label} (rujukan ${Calc.rrInterpret(t.rr, yy ?? 30, mo).ref})</td></tr>` : "",
    t.nadi !== null ? `<tr><td>Nadi <span class="lbl-code">PD-1.1.9</span></td><td>${t.nadi} x/menit</td><td>${Calc.nadiInterpret(t.nadi, yy ?? 30, mo).label} (rujukan ${Calc.nadiInterpret(t.nadi, yy ?? 30, mo).ref})</td></tr>` : "",
    t.suhu !== null ? `<tr><td>Suhu <span class="lbl-code">PD-1.1.9</span></td><td>${Calc.fmt(t.suhu)} \u00b0C</td><td>${Calc.suhuInterpret(t.suhu, yy ?? 30).label} (rujukan ${Calc.suhuInterpret(t.suhu, yy ?? 30).ref})</td></tr>` : ""
  ].filter(Boolean).join("");
  /* item "(sebutkan)": temuan diketik ahli gizi — tampilkan teksnya (bukan +/-) */
  const isSebut = f => /\(sebutkan\)/i.test(f.label);
  const fisikFindings = S.fisik.length
    ? S.fisik.filter(f => !(isSebut(f) && !f.ada)).map(f => isSebut(f)
        ? `<li><b>${this.esc(f.label.replace(/\s*\(sebutkan\)/i, ""))}</b> <span class="lbl-code">${this.esc(f.code)}</span> : ${this.esc(f.detail || "-")}</li>`
        : `<li><b>${this.esc(f.label)}</b> <span class="lbl-code">${this.esc(f.code)}</span> : ${f.ada ? "Ada (+)" : "Tidak (\u2013)"}</li>`
      ).join("") || "<li>Tidak ada temuan pemeriksaan fisik tambahan yang diinput.</li>"
    : "<li>Tidak ada temuan pemeriksaan fisik tambahan yang diinput.</li>";

  /* dietary */
  const dietPart = (label, items, daily) => {
    if (!items.length) return "";
    const tot = Calc.foodTotals(items, daily);
    const mkRow = (labelZ, val, pct, unit) => {
      let cat = "";
      if (pct !== null){ const g = Calc.gibson(pct); cat = ` \u2014 ${Calc.fmt(pct, 0)}% kebutuhan (${g.label})`; }
      return `<tr><td>${labelZ}</td><td style="text-align:right">${Calc.fmtInt(val)} ${unit}</td><td>${cat || "-"}</td></tr>`;
    };
    let rows = mkRow("Energi", tot.energi, keb ? tot.energi / keb.energy * 100 : null, "kkal");
    if (mk){
      rows += mkRow("Protein", tot.protein, tot.protein / mk.protein * 100, "g");
      rows += mkRow("Lemak", tot.lemak, tot.lemak / mk.lemak * 100, "g");
      rows += mkRow("Karbohidrat", tot.karbohidrat, tot.karbohidrat / mk.karbo * 100, "g");
    }
    const usia2 = App.usia();
    const gk = usia2 ? Calc.akgGroup(usia2.decimalYears, S.pasien.jk) : null;
    const akgSerat = gk ? Calc.akgGet(gk, "serat") : null;
    rows += mkRow("Serat", tot.serat, akgSerat ? tot.serat / akgSerat * 100 : null, "g");
    return `<h3 class="sub">${label} <span class="lbl-code">FH-1.2.2</span></h3><table><thead><tr><th>Zat Gizi</th><th style="text-align:right">Total Asupan</th><th>% Kecukupan (Gibson 2005)</th></tr></thead><tbody>${rows}</tbody></table>`;
  };
  const dietTables = dietPart("Recall 24 Jam", S.recall, false) + dietPart("SQ-FFQ 3 Bulan Terakhir", S.ffq, true) || "<p>Tidak ada data dietary history.</p>";

  /* ---------- ekologi ---------- */
  const e = S.ekologi;
  const ekologiTbl = `
  <table class="pair-table">
    ${anak ? "" : `<tr><td class="k">Pekerjaan <span class="lbl-code">CH-3.1.6</span></td><td>: ${this.esc(S.pasien.pekerjaan || "-")}</td></tr>`}
    <tr><td class="k">Aktivitas Sehari-hari <span class="lbl-code">CH-1.1.10</span></td><td>: ${this.esc(e.aktivitas || "-")}</td></tr>
    ${anak
      ? `<tr><td class="k">Riwayat Paparan Asap Rokok <span class="lbl-code">CH-1.1.8</span></td><td>: ${e.merokok ? "Ada (+)" : "Tidak ada (\u2013)"}${e.merokok && (e.rokokOleh || e.rokokLama) ? ` \u2014 perokok: ${this.esc(e.rokokOleh || "-")}; lama terpapar: ${this.esc(e.rokokLama || "-")}` : ""}</td></tr>`
      : `<tr><td class="k">Riwayat Merokok <span class="lbl-code">CH-1.1.8</span></td><td>: ${e.merokok ? "Ada (+)" : "Tidak ada (\u2013)"}</td></tr>
    <tr><td class="k">Riwayat Alkohol <span class="lbl-code">FH-1.4.1</span></td><td>: ${e.alkohol ? "Ada (+)" : "Tidak ada (\u2013)"}</td></tr>`}
    <tr><td class="k">Riwayat Edukasi Gizi <span class="lbl-code">FH-2.1.2.2</span></td><td>: ${e.edukasi === "sudah" ? "Sudah pernah" : "Belum pernah"}</td></tr>
  </table>`;

  /* farmakologi */
  let farmakoTbl = "<p>Tidak ada data farmakologi.</p>";
  if (S.farmako.length){
    farmakoTbl = `<table><thead><tr><th style="width:22%">Obat</th><th style="width:24%">Golongan</th><th>Interaksi Obat\u2013Makanan &amp; Dampak pada Status Gizi</th></tr></thead><tbody>
    ${S.farmako.map(f => `<tr><td><b>${this.esc(f.nama)}</b></td><td>${this.esc(f.matched ? f.golongan : "-")}</td><td>${f.matched ? this.esc(f.interaksi) + " <i>" + this.esc(f.gizi) + "</i>" : "Periksa manual referensi interaksi obat\u2013makanan."}</td></tr>`).join("")}
    </tbody></table>`;
  }

  const assess = `
  <div class="sec-block">
  <h2 class="sec">II. Assessment Gizi (Pengkajian Gizi)</h2>
  <h3 class="sub">A. Antropometri <span class="lbl-code">AD</span></h3>
  ${antroTbl}
  ${kes("Antropometri", "antro")}
  <h3 class="sub">B. Biokimia <span class="lbl-code">BD</span></h3>
  <table><thead><tr><th>Parameter</th><th>Hasil</th><th>Nilai Rujukan</th><th>Status</th></tr></thead><tbody>${bioRows}</tbody></table>
  ${kes("Biokimia", "biokimia")}
  <h3 class="sub">C. Fisik / Klinis <span class="lbl-code">PD</span></h3>
  ${fisikRows ? `<table><thead><tr><th style="width:30%">Tanda Vital</th><th style="width:26%">Hasil</th><th>Interpretasi</th></tr></thead><tbody>${fisikRows}</tbody></table>` : "<p>Tanda-tanda vital belum diisi.</p>"}
  <p style="font-size:9.5pt;margin:4pt 0 2pt"><b>Temuan fisik terfokus gizi:</b></p><ul class="doc-list">${fisikFindings}</ul>
  ${kes("Fisik/Klinis", "fisik")}
  <h3 class="sub">D. Dietary History <span class="lbl-code">FH</span></h3>
  ${dietTables}
  ${kes("Dietary History", "dietary")}
  <h3 class="sub">E. Ekologi / Riwayat Personal <span class="lbl-code">CH</span></h3>
  ${ekologiTbl}
  ${kes("Ekologi", "ekologi")}
  <h3 class="sub">F. Farmakologi <span class="lbl-code">FH-3.1</span></h3>
  ${farmakoTbl}
  ${kes("Farmakologi", "farmako")}
  </div>`;

  /* ---------- III. DIAGNOSIS (PES: satu kalimat utuh; P dicetak tebal) ---------- */
  const pesSentence = (x) => {
    let e = (x.etiologi || "").trim();
    let s = (x.tanda || "").trim();
    if (e && !/^(berkaitan|terkait|berhubungan)\b/i.test(e)) e = "berkaitan dengan " + e;
    if (s && !/^ditandai\b/i.test(s)) s = "ditandai dengan " + s;
    e = e.replace(/[.,;\s]+$/, "");
    s = s.replace(/[.,;\s]+$/, "");
    let out = x.pLabel
      ? `<b>${this.esc(x.code || "-")} ${this.esc(x.pLabel)}</b>`
      : `<b>${this.esc(x.code || "Diagnosis gizi")}</b>`;
    if (e) out += " " + this.esc(e);
    if (s) out += " " + this.esc(s);
    return out + ".";
  };
  const diagList = S.diagnosis.length
    ? `<ol class="doc-list pes-list">${S.diagnosis.map(x => `<li class="pes-item">${pesSentence(x)}</li>`).join("")}</ol>`
    : "<p>Belum ada diagnosis gizi.</p>";

  /* ---------- IV. INTERVENSI ---------- */
  const intvList = S.intervensi.length
    ? `<ol class="doc-list">${S.intervensi.map(v => `<li><b>${this.esc(v.code)}${v.title ? " \u2014 " + this.esc(v.title) : ""}:</b> ${this.esc(v.teks || "-")}</li>`).join("")}</ol>`
    : "<p>Belum ada rencana intervensi.</p>";

  /* ---------- V. MONEV ---------- */
  const monevList = S.monev.length
    ? `<table><thead><tr><th style="width:6%">No</th><th style="width:34%">Kode &amp; Indikator</th><th>Target Hasil</th><th style="width:26%">Metode Evaluasi</th></tr></thead>
       <tbody>${S.monev.map((m, i) => `<tr><td>${i + 1}</td><td><b>${this.esc(m.code)}</b> \u2014 ${this.esc(m.label || "")}</td><td>${this.nl2br(m.target || "-")}</td><td>${this.nl2br(m.metode || "-")}</td></tr>`).join("")}</tbody></table>`
    : "<p>Belum ada rencana monev.</p>";

  /* ---------- VI. PRESKRIPSI ---------- */
  const pres = `
  <table class="pair-table">
    <tr><td class="k">Jenis Diet</td><td>: <b>${this.esc(S.preskripsi.jenis || "-")}</b></td></tr>
  </table>
  <p style="font-size:10pt;margin:6pt 0 2pt"><b>Tujuan Diet:</b></p><div class="flow-block">${this.nl2br(S.preskripsi.tujuan || "-")}</div>
  <p style="font-size:10pt;margin:6pt 0 2pt"><b>Prinsip Diet:</b></p><div class="flow-block">${this.nl2br(S.preskripsi.prinsip || "-")}</div>
  <p style="font-size:10pt;margin:6pt 0 2pt"><b>Syarat Diet:</b></p><div class="flow-block">${this.nl2br(S.preskripsi.syarat || "-")}</div>`;

  /* ---------- VII. RINCIAN PERHITUNGAN ---------- */
  let rincian = "";
  if (!keb || !mk){
    rincian = "<p>Perhitungan kebutuhan gizi belum lengkap (lengkapi antropometri pada Step 2).</p>";
  } else {
    const lines = [];
    const info = Assessment.hamilMenyusuiInfo();
    lines.push(`<b>BB terukur:</b> ${S.antro.bb} kg; <b>TB terukur:</b> ${S.antro.tb} cm; <b>Usia:</b> ${usia ? (anak ? usia.text : Calc.usiaTahunText(usia)) : "-"}`);
    if (S.antro.hamil){
      /* ---- rincian khusus ibu hamil (Gambar 1) ---- */
      const imtAwal = S.antro.bbSebelumHamil && S.antro.tb ? Calc.imt(S.antro.bbSebelumHamil, S.antro.tb) : null;
      const kat = imtAwal !== null ? Calc.imtHamilTarget(imtAwal) : null;
      const bbih = S.antro.usiaHamil && S.antro.tb ? Calc.bbih(S.antro.tb, S.antro.usiaHamil) : null;
      lines.push(`<b>Ibu hamil Trimester ${S.antro.trimester || "-"}${S.antro.usiaHamil ? " \u2014 usia kehamilan " + S.antro.usiaHamil + " minggu" : ""}; BB sebelum hamil: ${S.antro.bbSebelumHamil ?? "-"} kg</b>`);
      if (imtAwal !== null) lines.push(`<b>IMT awal (sebelum hamil)</b> = BB sebelum hamil \u00f7 TB\u00b2 = ${S.antro.bbSebelumHamil} \u00f7 (${Calc.fmt(S.antro.tb / 100, 2)})\u00b2 = ${Calc.fmt(imtAwal)} kg/m\u00b2 (${kat.label})`);
      if (bbih) lines.push(`<b>BBIH</b> = BBI sebelum hamil + (usia kehamilan \u00d7 0,35 kg) = ${Calc.fmt(bbih.bbiSebelum)} + (${S.antro.usiaHamil} \u00d7 0,35) = ${Calc.fmt(bbih.bbih)} kg`);
      if (kat) lines.push(`<b>Target kenaikan berat badan</b> (berdasarkan IMT awal ${kat.label}): ${kat.target}`);
    } else if (S.antro.menyusui){
      lines.push(`<b>Ibu menyusui (${S.antro.menyusuiPeriode === "2" ? "6 bulan kedua" : "6 bulan pertama"}) \u2014 kebutuhan dasar ditambah tambahan AKG 2019 berikut:</b>`);
    }
    if (imt !== null && !S.antro.hamil) lines.push(`<b>IMT</b> = ${S.antro.bb} \u00f7 (${S.antro.tb / 100})\u00b2 = ${Calc.fmt(imt)} kg/m\u00b2 (${Calc.imtClassify(imt).label})`);
    lines.push(`<b>Energi:</b><span class="f">${this.nl2br(keb.rumus)}</span>`);
    lines.push(`<b>Energi total (kebutuhan saat ini): ${Calc.fmtInt(keb.energy)} kkal/hari</b>`);
    if (keb.adj){
      const aAbs = Number.isInteger(Math.abs(keb.adj)) ? Calc.fmtInt(Math.abs(keb.adj)) : Calc.fmt(Math.abs(keb.adj), 1);
      lines.push(`<b>${keb.adj < 0 ? "Defisit" : "Surplus"} kalori:</b> <span class="f">${Calc.fmtInt(keb.energyTanpaAdj)} ${keb.adj > 0 ? "+" : "\u2212"} ${aAbs} = ${Calc.fmtInt(keb.energy)} kkal/hari</span> \u2014 kebutuhan zat gizi lain mengikuti energi akhir.`);
    }
    if (info){
      lines.push(`<b>Tambahan ${info.label} (AKG 2019 \u2014 Permenkes 28/2019):</b> <span class="f">energi +${Calc.fmt(info.add.energi, 0)} kkal; protein +${Calc.fmt(info.add.protein)} g; lemak +${Calc.fmt(info.add.lemak)} g; karbohidrat +${Calc.fmt(info.add.karbohidrat)} g</span>`);
    }
    /* makronutrien: tahap 1 = perhitungan normal dari energi dasar (tanpa tambahan) */
    const eN = keb.energyNormal !== null && keb.energyNormal !== undefined ? keb.energyNormal : keb.energy;
    lines.push(`<b>Makronutrien \u2014 perhitungan normal (energi dasar ${Calc.fmtInt(eN)} kkal/hari):</b>`);
    if (keb.metode === "giziburuk" || S.keb.proteinMode === "gkg"){
      lines.push(`<b>Protein</b> (g/kgBB): <span class="f">Protein = ${S.mode === "anak" && S.keb.metode === "giziburuk" ? S.keb.gbProteinPerKg : S.keb.proteinGkg} g/kg \u00d7 ${Calc.fmt(mk.bbProtein)} kg = ${Calc.fmt(mk.proteinN)} g/hari (${Calc.fmt(mk.pPctActualN ?? 0)}% energi)</span>`);
    } else {
      lines.push(`<b>Protein</b> (${S.keb.proteinPct}% energi): <span class="f">Protein = ${S.keb.proteinPct}% \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 4 = ${Calc.fmt(mk.proteinN)} g/hari</span>`);
    }
    lines.push(`<b>Lemak</b> (${S.keb.lemakPct}% energi): <span class="f">Lemak = ${S.keb.lemakPct}% \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 9 = ${Calc.fmt(mk.lemakN)} g/hari</span>`);
    lines.push(`<b>Karbohidrat</b> (sisa ${Calc.fmt(mk.khPct)}% energi): <span class="f">Karbohidrat = ${Calc.fmt(mk.khPct)}% \u00d7 ${Calc.fmtInt(eN)} kkal \u00f7 4 = ${Calc.fmt(mk.karboN)} g/hari</span>`);
    /* tahap 2 (khusus ibu hamil / ibu menyusui): kebutuhan saat ini = normal + tambahan AKG 2019;
       energi berdasarkan hasil rumus (mis. Mifflin-St. Jeor) + tambahan kkal */
    if (info){
      lines.push(`<b>Kebutuhan saat ini \u2014 normal + tambahan ${info.label} (AKG 2019):</b> <span class="f">Energi = ${Calc.fmtInt(eN)} + ${Calc.fmt(info.add.energi, 0)} = ${Calc.fmtInt(keb.energy)} kkal/hari; Protein = ${Calc.fmt(mk.proteinN)} + ${Calc.fmt(mk.addP)} = ${Calc.fmt(mk.protein)} g/hari; Lemak = ${Calc.fmt(mk.lemakN)} + ${Calc.fmt(mk.addL)} = ${Calc.fmt(mk.lemak)} g/hari; Karbohidrat = ${Calc.fmt(mk.karboN)} + ${Calc.fmt(mk.addK)} = ${Calc.fmt(mk.karbo)} g/hari</span>`);
    }
    if (keb.cairan) lines.push(`<b>Cairan</b>: ${Calc.fmtInt(keb.cairan)} mL/hari (${S.keb.gbCairanPerKg} mL/kgBB)`);
    if (S.keb.tambahan.length){
      lines.push("<b>Kebutuhan zat gizi lainnya:</b><ul class=\"doc-list\">" + S.keb.tambahan.filter(x => x.nama).map(x => `<li>${this.esc(x.nama)}: ${this.esc(x.target)} ${this.esc(x.satuan)}</li>`).join("") + "</ul>");
    }
    rincian = `<div class="rincian">${lines.map(l => `<div>${l}</div>`).join("")}</div>`;
    if (anak && usia){
      const zs = Calc.zScoreAll(p.jk, usia.totalMonths, S.antro.bb, S.antro.tb, S.anak.caraUkur, S.anak.edema, S.anak.lk, S.anak.lila);
      if (zs.length) rincian += `<p style="margin-top:6pt"><b>Hasil Z-Score Antropometri (WHO):</b> ${zs.map(z => `${z.index} = ${z.z >= 0 ? "+" : ""}${z.z} SD (${z.category})`).join("; ")}.</p>`;
    }
  }

  /* ---------- LAMPIRAN GRAFIK (ANAK) ---------- */
  let grafik = "";
  if (anak && usia && S.antro.bb && S.antro.tb){
    const charts = Charts.fourCharts(p.jk, usia.totalMonths, S.antro.bb, S.antro.tb, S.anak.caraUkur, S.anak.edema);
    grafik = `
    <div class="sec-block" style="page-break-before:always">
      <h2 class="sec">Lampiran: Grafik Pertumbuhan (KMS / WHO)</h2>
      <div class="g4-grid">
        ${charts.map(c => `<div class="gcell"><div class="g-title">${this.esc(c.title)}</div>${Charts.growthChart(c.key, p.jk, usia.totalMonths, c.point, true)}${c.zText ? `<div class="g-z">${this.esc(c.zText)}</div>` : ""}</div>`).join("")}
      </div>
    </div>`;
  }

  /* ---------- TANDA TANGAN ---------- */
  const tglTTD = this.tglID(p.tglKunjungan || Calc.todayISO());
  const kota = (d.kota || "").trim();
  const ttd = `
  <div class="ttd-block">
    <div class="ttd">
      <div>${kota ? kota + ", " : ""}${tglTTD}</div>
      <div style="margin-top:4pt">Dietisien yang Bertugas,</div>
      <div class="ttd-space"></div>
      <div class="ttd-name">${this.esc(d.nama || "(Nama Dietisien)")}</div>
    </div>
  </div>`;

  /* ---------- FOOTER SETIAP HALAMAN ---------- */
  const foot = `
  <div class="page-foot"><span>Dokumen ini dihasilkan dengan Dietinote \u2014 Website NCP Digital 2026</span><span>NCP ${anak ? "Anak" : "Dewasa"}</span></div>`;

  /* ---------- MEAL PLAN (bagian VII — Mealplan.toDocHTML) ---------- */
  const mealplanHTML = (typeof Mealplan !== "undefined" && S.mealplan && S.mealplan.times && S.mealplan.times.length)
    ? Mealplan.toDocHTML()
    : "";

  return `
  <div class="doc">
    <div class="doc-page">
      ${kop}
      ${ident}
      ${assess}
      <h2 class="sec">III. Diagnosis Gizi (PES Statement)</h2>
      ${diagList}
      <h2 class="sec">IV. Intervensi Gizi</h2>
      ${intvList}
      <h2 class="sec">V. Monitoring dan Evaluasi</h2>
      ${monevList}
      <h2 class="sec">VI. Preskripsi Diet</h2>
      ${pres}
      ${mealplanHTML}
      <h2 class="sec">${mealplanHTML ? "VIII" : "VII"}. Rincian Perhitungan Kebutuhan Gizi</h2>
      ${rincian}
      ${grafik}
      ${ttd}
      ${foot}
    </div>
  </div>`;
},

/* ------------------------------------------------------ preview (step 7) */
renderPreview(){
  const shell = document.getElementById("preview-shell");
  if (!shell) return;
  shell.innerHTML = this.buildHTML();
  const doc = shell.querySelector(".doc");
  if (!doc) return;
  /* 812,6 px = 215 mm — lebar sama dengan kanvas ekspor PDF agar pratinjau = hasil */
  const w = Math.max(320, shell.clientWidth - 44);
  const scale = Math.min(1, w / 812.6);
  doc.style.width = "812.6px";
  doc.style.transform = `scale(${scale})`;
  doc.style.transformOrigin = "top left";
  shell.style.height = (doc.offsetHeight * scale + 34) + "px";
},

/* ------------------------------------------------------ export */
_preparePrintRoot(){
  const root = document.getElementById("print-root");
  root.innerHTML = this.buildHTML();
  root.classList.add("pdf-mode");
  return root;
},

filename(){
  const p = S.pasien;
  const base = `NCP_${S.mode === "anak" ? "Anak" : "Dewasa"}_${(p.nama || "Pasien").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-")}`;
  const tgl = (p.tglKunjungan || Calc.todayISO()).replace(/-/g, "");
  return `${base}_${tgl}.pdf`;
},

/* Perbaiki geometri container html2pdf (sekali saja).
   Bawaan html2pdf meletakkan container selebar area-inner dengan
   left:0;right:0;margin:auto di dalam overlay fixed selebar jendela —
   posisinya bergantung pada lebar jendela browser sehingga hasil kanvas
   bisa tergeser dan teks sisi kiri terpotong. Di sini container dibuat
   menempel deterministik di pojok kiri-atas viewport selebar kertas,
   tanpa pemotongan (overflow visible), sehingga hasil identik di semua
   ukuran jendela. */
_fixHtml2pdfGeometry(){
  if (typeof html2pdf === "undefined" || !html2pdf.Worker) return;
  const proto = html2pdf.Worker.prototype;
  if (proto.__dietinoteFixed) return;
  proto.__dietinoteFixed = true;
  const prevToContainer = proto.toContainer;
  proto.toContainer = function(){
    return prevToContainer.call(this).then(function(){
      const ov = this.prop.overlay, ct = this.prop.container;
      if (!ov || !ct) return;
      const w = this.prop.pageSize.inner.width + this.prop.pageSize.unit;
      ov.style.cssText = "position:fixed;left:0;top:0;right:auto;bottom:auto;width:" + w +
        ";height:auto;overflow:visible;margin:0;opacity:0;pointer-events:none;z-index:-1";
      ct.style.cssText = "position:absolute;left:0;top:0;right:auto;bottom:auto;width:" + w +
        ";height:auto;margin:0;background:#fff";
    });
  };
},

/* Pra-paginasi salinan ekspor (sebelum html2pdf) — dihitung dalam satu
   simulasi maju lalu disisipkan sekaligus agar tidak ada spacer basi:
   1) elemen pendek (tabel, baris, kotak kesimpulan, dst.) yang melintasi
      batas halaman didorong utuh ke halaman berikutnya — logika sama
      dengan plugin pagebreak html2pdf, dijalankan lebih dulu;
   2) judul seksi tidak boleh yatim: bila isi pertama setelah judul
      mulai terpotong ke halaman berikutnya, judul ikut didorong;
   3) elemen ber-gaya break-before:always (lampiran grafik) mulai di
      halaman baru. */
_preparePagination(holder){
  const PAGE_H = 1020.5; /* tinggi halaman ekspor dlm px CSS: floor(813 px x 270/215) / 2 */
  const AVOID_SEL = "table, .sec-block, tr, .pes-item, .gcell, .kesimpulan, " +
    ".rincian > div, .ttd-block, .doc-kop, .doc-list li, p, h2, h3, .f, .flow-block";
  const HEAD_SEL = "h2.sec, h3.sub";
  const base = holder.getBoundingClientRect().top;
  const rect = el => {
    const r = el.getBoundingClientRect();
    return { top: r.top - base, h: r.height };
  };

  /* kumpulkan kandidat (urutan dokumen) dengan posisi alami */
  const cand = [];
  holder.querySelectorAll(AVOID_SEL + ", " + HEAD_SEL).forEach(el => {
    const isHead = el.matches(HEAD_SEL);
    const me = rect(el);
    let ptop = null, ph = 0;
    if (isHead){
      /* isi pertama setelah judul — untuk pembungkus daftar/rincian
         (ol/ul/div.rincian) ukur anak pertamanya */
      let n = el.nextElementSibling;
      while (n && n.classList.contains("dn-spacer")) n = n.nextElementSibling;
      let probe = n;
      if (n && (/^(UL|OL)$/.test(n.tagName) || n.classList.contains("rincian"))){
        const kid = n.querySelector("li, div");
        if (kid) probe = kid;
      }
      if (probe){ const pr = rect(probe); ptop = pr.top; ph = pr.h; }
    }
    const cs = isHead ? null : getComputedStyle(el);
    cand.push({
      el, isHead, top: me.top, h: me.h, ptop, ph,
      forced: !isHead && "always" === (cs.breakBefore || cs.pageBreakBefore)
    });
  });

  /* simulasi maju: hitung dorongan kumulatif TANPA menyentuh DOM,
     agar keputusan berikutnya melihat posisi efektif terkini */
  const jobs = [];
  let shift = 0;
  for (const c of cand){
    const effTop = c.top + shift;
    const crosses = c.h > 0 && c.h <= PAGE_H &&
      Math.floor(effTop / PAGE_H) !== Math.floor((effTop + c.h) / PAGE_H);
    let pushedNow = false;
    if (crosses || c.forced && effTop % PAGE_H > 0){
      const d = PAGE_H - effTop % PAGE_H;
      shift += d; pushedNow = true;
      jobs.push({ el: c.el, h: d });
    }
    if (c.isHead && !pushedNow && c.ptop !== null){
      const pEff = c.ptop + shift;
      /* prediksi: isi pertama ikut terdorong bila melintasi batas */
      const pCross = c.ph > 0 && c.ph <= PAGE_H &&
        Math.floor(pEff / PAGE_H) !== Math.floor((pEff + c.ph) / PAGE_H);
      const pStart = pCross ? Math.ceil((pEff + 1) / PAGE_H) * PAGE_H : pEff;
      if (effTop % PAGE_H > 0 && Math.floor(effTop / PAGE_H) !== Math.floor((pStart + 40) / PAGE_H)){
        const d = PAGE_H - effTop % PAGE_H;
        shift += d;
        jobs.push({ el: c.el, h: d });
      }
    }
  }

  /* sisipkan semua spacer sekaligus */
  jobs.forEach(j => {
    const sp = document.createElement("div");
    sp.className = "dn-spacer";
    sp.style.height = j.h + "px";
    j.el.parentNode.insertBefore(sp, j.el);
  });
},

/* Rasterisasi grafik SVG (lampiran anak) menjadi canvas — html2canvas
   tidak me-render inline SVG secara utuh (kurva z, garis bantu, dan titik
   pasien hilang; hanya teks yang tampil). Canvas digambar 2x dari ukuran
   tampilan agar tetap tajam pada ekspor. */
_rasterizeSVGs(clone){
  const svgs = Array.from(clone.querySelectorAll("svg"));
  return Promise.all(svgs.map(svg => new Promise(resolve => {
    let rect = null;
    try { rect = svg.getBoundingClientRect(); } catch (e){ resolve(); return; }
    const ser = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      try{
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(rect.width * 2));
        c.height = Math.max(1, Math.round(rect.height * 2));
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.style.cssText = "width:100%;height:auto;max-height:118mm";
        svg.parentNode.replaceChild(c, svg);
      } catch (e){ /* gagal rasterisasi: biarkan SVG apa adanya */ }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ser);
  })));
},

async downloadPDF(){
  this._preparePrintRoot();
  this._fixHtml2pdfGeometry();
  const root = document.getElementById("print-root");
  if (typeof html2pdf === "undefined"){
    UI.toast("Library PDF belum termuat (offline) \u2014 membuka dialog cetak: pilih \u201cSave as PDF\u201d");
    setTimeout(() => window.print(), 400);
    return;
  }
  UI.toast("Menyusun PDF... mohon tunggu", true);
  /* KRITIS: kunci scroll halaman selama ekspor. html2canvas menggeser
     tangkapan elemen ber-position:fixed sebesar scrollY jendela — tanpa ini,
     halaman pertama PDF kosong di atas, baris tabel terbelah di batas
     halaman, dan bagian bawah dokumen terpotong. Cukup scrollTo(0,0) tidak
     aman: CSS global scroll-behavior:smooth membuatnya animasi asinkron,
     dan penyisipan iframe oleh html2canvas dapat menggeser scroll kembali
     (scroll anchoring). Solusi: overflow:hidden pada <html> — dokumen tak
     bisa digulir sama sekali dan scrollY terkunci 0 — lalu pulihkan semua
     setelah ekspor selesai. */
  const sx = window.scrollX, sy = window.scrollY;
  const htmlEl = document.documentElement;
  const prevBehavior = htmlEl.style.scrollBehavior;
  const prevOverflow = htmlEl.style.overflow;
  htmlEl.style.scrollBehavior = "auto";
  htmlEl.style.overflow = "hidden";
  if (sy || sx) window.scrollTo(0, 0);
  /* Salinan off-screen. Margin kiri-kanan 25,4 mm dibawa oleh desain
     (padding .doc-page), margin atas-bawah 30 mm per halaman diatur
     html2pdf — sama persis dengan dialog cetak (@page 30mm 25.4mm). */
  const holder = document.createElement("div");
  holder.className = "pdf-export";
  holder.style.cssText = "position:fixed;left:-9999px;top:0;width:215mm;background:#fff";
  const clone = root.querySelector(".doc").cloneNode(true);
  /* Footer per-halaman digambar langsung oleh jsPDF, bukan elemen HTML */
  clone.querySelectorAll(".page-foot").forEach(el => el.remove());
  const page = clone.querySelector(".doc-page");
  if (page) page.style.padding = "0 25.4mm";
  holder.appendChild(clone);
  document.body.appendChild(holder);
  await this._rasterizeSVGs(clone);
  this._preparePagination(holder);
  /* Pemisah halaman lampiran grafik sudah dihitung _preparePagination;
     hapus gaya inline-nya pada salinan ekspor — plugin pagebreak html2pdf
     menyisipkan spacer setinggi satu halaman penuh untuk elemen
     break-before:always yang sudah berada di awal halaman. */
  clone.querySelectorAll('[style*="page-break-before"]').forEach(el => {
    el.style.removeProperty("page-break-before");
  });
  try{
    await html2pdf().set({
      margin: [30, 0, 30, 0],
      filename: this.filename(),
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, windowWidth: 1024, windowHeight: 768 },
      jsPDF: { unit: "mm", format: [215, 330], orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"],
        avoid: [".sec-block", "table", "tr", ".pes-item", ".gcell", ".kesimpulan",
          ".rincian > div", ".ttd-block", ".doc-kop", ".doc-list li"] }
    }).from(clone).toPdf().get("pdf").then(pdf => {
      /* footer pada setiap halaman (di dalam pita bawah 3 cm) */
      const n = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= n; i++){
        pdf.setPage(i);
        pdf.setDrawColor(199, 218, 221);
        pdf.setLineWidth(0.2);
        pdf.line(25.4, 312, 189.6, 312);
        pdf.setFontSize(7.5);
        pdf.setTextColor(107, 136, 146);
        pdf.text("Dokumen ini dihasilkan dengan Dietinote \u2014 Website NCP Digital 2026", 25.4, 316);
        pdf.text("NCP " + (S.mode === "anak" ? "Anak" : "Dewasa"), 189.6, 316, { align: "right" });
      }
    }).save();
    UI.toast("PDF berhasil diunduh", true);
  } catch (err){
    UI.toast("Gagal menyusun PDF \u2014 membuka dialog cetak sebagai alternatif");
    setTimeout(() => window.print(), 400);
  } finally {
    if (sy || sx) window.scrollTo(sx, sy);
    htmlEl.style.scrollBehavior = prevBehavior;
    htmlEl.style.overflow = prevOverflow;
    holder.remove();
    document.querySelectorAll(".html2pdf__overlay").forEach(el => el.remove());
  }
},

printDoc(){
  this._preparePrintRoot();
  setTimeout(() => window.print(), 150);
}
};
window.Pdf = Pdf;
