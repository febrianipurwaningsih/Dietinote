/* =====================================================================
   Dietinote — calc.js
   Seluruh rumus, klasifikasi & konstanta identik dengan Dietitudy
   (Kalkulator Gizi, PSG Balita) serta Gambar 1-6 referensi.
===================================================================== */
"use strict";

const Calc = {

  /* ---------- Umum ---------- */
  num(v){ const n = parseFloat(v); return isFinite(n) ? n : null; },
  r1(n){ return Math.round(n * 10) / 10; },
  r2(n){ return Math.round(n * 100) / 100; },
  fmt(n, d=1){
    if (n === null || n === undefined || !isFinite(n)) return "-";
    return n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
  },
  fmtInt(n){ return isFinite(n) ? n.toLocaleString("id-ID") : "-"; },
  todayISO(){ const d = new Date(); return d.toISOString().slice(0,10); },

  /* Usia akurat dari tanggal lahir -> tanggal acuan (kunjungan/hari ini) */
  ageAt(birthISO, refISO){
    if (!birthISO) return null;
    const b = new Date(birthISO + "T00:00:00");
    let r = refISO ? new Date(refISO + "T00:00:00") : new Date();
    if (isNaN(b) || isNaN(r) || r < b) return null;
    let y = r.getFullYear() - b.getFullYear();
    let m = r.getMonth() - b.getMonth();
    let d = r.getDate() - b.getDate();
    if (d < 0){ m--; d += new Date(r.getFullYear(), r.getMonth(), 0).getDate(); }
    if (m < 0){ y--; m += 12; }
    const totalMonths = y * 12 + m;
    return {
      years: y, months: m, days: d,
      totalMonths,
      decimalYears: totalMonths / 12,
      text: y > 0 ? `${y} tahun ${m} bulan` : `${m} bulan ${d} hari`
    };
  },

  /* ---------- IMT & interpretasi (Permenkes RI 2014, identik Dietitudy) ---------- */
  imt(bb, tb){ if (!bb || !tb || tb <= 0) return null; const t = tb / 100; return bb / (t * t); },
  imtClassify(imt){
    if (imt === null || !isFinite(imt)) return null;
    if (imt < 18.5) return { label: "BB Kurang", tone: "amber" };
    if (imt <= 25)   return { label: "Normal", tone: "green" };
    if (imt <= 27)   return { label: "BB Berlebih", tone: "amber" };
    return { label: "Obesitas", tone: "red" };
  },
  imtPermenkesSegments: [
    { label: "< 18,5", cls: "BB Kurang" }, { label: "18,5 - 25,0", cls: "Normal" },
    { label: "25,1 - 27,0", cls: "BB Berlebih" }, { label: "> 27,0", cls: "Obesitas" }
  ],

  /* ---------- BBI Dewasa (Broca, identik Dietitudy) ---------- */
  /*
    Broca I (< 10 th)  : BBI = 90% x (TB - 100)
    Broca I (> 10 th)  : BBI = (TB - 100) - 10% x (TB - 100)
    Broca II           : BBI = TB - 100  (TB rendah: P<150 / L<160, atau lansia > 60 th)
  */
  bbiDewasa(tb, usiaTahun, jk){
    if (!tb || tb <= 100) return null;
    const excess = tb - 100;
    if (usiaTahun !== null && usiaTahun < 10) return { bbi: this.r1(0.9 * excess), rumus: "Broca I (< 10 th): BBI = 90% \u00d7 (TB \u2013 100)" };
    if ((usiaTahun !== null && usiaTahun > 60) || (jk === "P" && tb < 150) || (jk === "L" && tb < 160))
      return { bbi: this.r1(excess), rumus: "Broca II (TB rendah / usia > 60 th): BBI = TB \u2013 100" };
    return { bbi: this.r1(excess - 0.1 * excess), rumus: "Broca I (> 10 th): BBI = (TB \u2013 100) \u2013 10% \u00d7 (TB \u2013 100)" };
  },
  /* %BBI / Broca index (identik Dietitudy) */
  pctBBIClassify(pct){
    if (pct > 200) return "Obesitas abnormal";
    if (pct > 130) return "Obesitas";
    if (pct > 109) return "Berat badan berlebih";
    if (pct > 99)  return "Normal";
    if (pct > 79)  return "Pre gizi kurang";
    if (pct > 69)  return "Gizi kurang";
    return "Gizi buruk";
  },
  /* BB Adjusted / AIBW (Krenitsky 2005) — digunakan bila BB aktual > 120% BBI */
  bbAdjusted(bbi, bbAktual){
    if (!bbi || !bbAktual) return null;
    return {
      bba: this.r1(bbi + 0.25 * (bbAktual - bbi)),
      rumus: "BB Adjusted (Krenitsky 2005): BBA = BBI + 0,25 \u00d7 (BB aktual \u2013 BBI)"
    };
  },

  /* ---------- Ibu Hamil (Gambar 1) ---------- */
  /* BBI sebelum hamil (Broca minus 10%): (TB - 100) - 10% = 0,9 x (TB - 100) */
  bbiSebelumHamil(tb){
    if (!tb || tb <= 100) return null;
    return this.r1(0.9 * (tb - 100));
  },
  /* BBIH = BBI sebelum hamil + (usia kehamilan dalam minggu \u00d7 0,35 kg) */
  bbih(tb, usiaMinggu){
    const bbiSebelum = this.bbiSebelumHamil(tb);
    if (bbiSebelum === null || !usiaMinggu || usiaMinggu <= 0) return null;
    const kenaikan = this.r1(usiaMinggu * 0.35);
    return { bbiSebelum, kenaikan, bbih: this.r1(bbiSebelum + usiaMinggu * 0.35) };
  },
  /* Klasifikasi IMT awal (sebelum hamil) + target kenaikan BB selama kehamilan (Gambar 1) */
  imtHamilTarget(imt){
    if (imt === null || !isFinite(imt)) return null;
    if (imt < 18.5) return { label: "Kurang (IMT < 18,5)", target: "12 \u2013 18 kg" };
    if (imt < 25)   return { label: "Normal (IMT 18,5 \u2013 24,9)", target: "11,5 \u2013 16 kg" };
    if (imt < 30)   return { label: "Berlebih (IMT 25 \u2013 29,9)", target: "7 \u2013 11,5 kg" };
    return { label: "Obesitas (IMT \u2265 30)", target: "5 \u2013 9 kg" };
  },
  /* Minggu wakil akhir tiap trimester (nilai awal default usia kehamilan) */
  trimesterMinggu: { "1": 12, "2": 27, "3": 40 },

  /* ---------- Tambahan AKG 2019 (ibu hamil / ibu menyusui) ---------- */
  /* Mengambil seluruh nilai tambahan (+) AKG 2019 utk kelompok hamilT1/hamilT2/hamilT3/menyusui1/menyusui2 */
  akgTambahan(groupKey){
    const A = window.AKG2019;
    const out = {};
    for (const cat of ["makro", "vitamin", "mineral"]){
      for (const n of A[cat]){
        const v = n.values[groupKey];
        if (typeof v === "string" && v.startsWith("+")){
          const num = parseFloat(v.slice(1));
          if (isFinite(num)) out[n.key] = num;
        }
      }
    }
    return out;
  },

  /* Teks usia singkat khusus dewasa: cukup dalam tahun */
  usiaTahunText(usia){
    if (!usia) return "";
    if (usia.years > 0) return usia.years + " tahun";
    return usia.text;
  },

  /* ---------- LILA (identik Dietitudy: NCHS + KEK WUS) ---------- */
  lilaNCHS: [
    { range:"1-1,9",min:1,upper:2,pria:15.9,wanita:15.6 },{ range:"2-2,9",min:2,upper:3,pria:16.2,wanita:16 },
    { range:"3-3,9",min:3,upper:4,pria:16.7,wanita:16.7 },{ range:"4-4,9",min:4,upper:5,pria:17.1,wanita:16.9 },
    { range:"5-5,9",min:5,upper:6,pria:17.5,wanita:17.5 },{ range:"6-6,9",min:6,upper:7,pria:17.9,wanita:17.6 },
    { range:"7-7,9",min:7,upper:8,pria:18.7,wanita:18.3 },{ range:"8-8,9",min:8,upper:9,pria:19,wanita:19.5 },
    { range:"9-9,9",min:9,upper:10,pria:20,wanita:21.1 },{ range:"10-10,9",min:10,upper:11,pria:21,wanita:21 },
    { range:"11-11,9",min:11,upper:12,pria:22.3,wanita:22.4 },{ range:"12-12,9",min:12,upper:13,pria:23.1,wanita:23.7 },
    { range:"13-13,9",min:13,upper:14,pria:24.7,wanita:24.3 },{ range:"14-14,9",min:14,upper:15,pria:25.3,wanita:25.2 },
    { range:"15-15,9",min:15,upper:16,pria:26.4,wanita:25.4 },{ range:"16-16,9",min:16,upper:17,pria:27.8,wanita:25.8 },
    { range:"17-17,9",min:17,upper:18,pria:28.5,wanita:26.4 },{ range:"18-18,9",min:18,upper:19,pria:29.7,wanita:25.8 },
    { range:"19-24,9",min:19,upper:25,pria:30.8,wanita:26.5 },{ range:"25-34,9",min:25,upper:35,pria:31.9,wanita:27.7 },
    { range:"35-44,9",min:35,upper:45,pria:32.6,wanita:29 },{ range:"45-54,9",min:45,upper:55,pria:32.2,wanita:29.9 },
    { range:"55-64,9",min:55,upper:65,pria:31.2,wanita:30.3 },{ range:"65-74,9",min:65,upper:75,pria:30.7,wanita:29.9 }
  ],
  lilaInterpret(lila, usiaTahun, jk){
    if (!lila || !usiaTahun || usiaTahun < 1 || usiaTahun >= 75) return null;
    const row = this.lilaNCHS.find(r => usiaTahun >= r.min && usiaTahun < r.upper);
    if (!row) return null;
    const std = jk === "L" ? row.pria : row.wanita;
    const pct = lila / std * 100;
    let status = "Kurus";
    if (pct > 120) status = "Obesitas"; else if (pct > 110) status = "Gemuk"; else if (pct >= 90) status = "Normal";
    const wus = jk === "P" && usiaTahun >= 15 && usiaTahun <= 49;
    return { pct: this.r1(pct), status, std, range: row.range, kek: wus && lila < 23.5 };
  },

  /* ---------- Energi dewasa ---------- */
  /* Mifflin-St. Jeor (identik Dietitudy) */
  mifflin(bb, tb, usia, jk){
    if (!bb || !tb || usia === null) return null;
    return jk === "L" ? 10 * bb + 6.25 * tb - 5 * usia + 5 : 10 * bb + 6.25 * tb - 5 * usia - 161;
  },
  /* Faktor aktivitas (petunjuk Dietitudy: Sedenter 1.2 / Ringan 1.375 / Sedang 1.55 / Berat 1.725) */
  activityFactors: [
    { v: 1.2, label: "Sedenter (1,2)" }, { v: 1.375, label: "Ringan (1,375)" },
    { v: 1.55, label: "Sedang (1,55)" }, { v: 1.725, label: "Berat (1,725)" }, { v: 1.9, label: "Sangat berat / atlet (1,9)" }
  ],
  /* PERKENI 2015 (identik Dietitudy: BMR=30/25 kkal/kg + koreksi umur -%, aktivitas +%, body type %, stres metabolik +%) */
  perkeniUmur: { "<40": { label: "< 40 th", pct: 0 }, "40-59": { label: "40-59 th", pct: 5 }, "60-69": { label: "60-69 th", pct: 10 }, ">70": { label: "> 70 th", pct: 20 } },
  perkeniAktivitas: { istirahat: { label: "Istirahat (+10%)", pct: 10 }, ringan: { label: "Ringan (+20%)", pct: 20 }, sedang: { label: "Sedang (+30%)", pct: 30 }, berat: { label: "Berat (+40%)", pct: 40 }, "sangat-berat": { label: "Sangat Berat (+50%)", pct: 50 } },
  perkeni(bb, jk, umurKey, aktKey, bodyTypePct, stresPct){
    if (!bb) return null;
    const bmr = Math.round((jk === "L" ? 30 : 25) * bb);
    const u = this.perkeniUmur[umurKey] || this.perkeniUmur["<40"];
    const a = this.perkeniAktivitas[aktKey] || this.perkeniAktivitas.istirahat;
    const bt = bodyTypePct || 0, st = stresPct || 0;
    const ageCorr = -u.pct / 100 * bmr, actCorr = a.pct / 100 * bmr;
    const btCorr = bt / 100 * bmr, stCorr = st / 100 * bmr;
    const energy = Math.round(bmr + ageCorr + actCorr + btCorr + stCorr);
    return { bmr, agePct: u.pct, actPct: a.pct, btPct: bt, stPct: st, ageCorr: Math.round(ageCorr), actCorr: Math.round(actCorr), btCorr: Math.round(btCorr), stCorr: Math.round(stCorr), energy };
  },
  /* Gagal Ginjal (PERNEFRI) — kkal/kgBB sesuai daftar "Kebutuhan Energi Jenis Diet" Dietitudy */
  ginjal: [
    { id: "ggk-60", label: "GGK non-dialisis, usia < 60 th (35 kkal/kg)", kkalPerKg: 35 },
    { id: "ggk-60plus", label: "GGK non-dialisis, usia > 60 th (30 kkal/kg)", kkalPerKg: 30 },
    { id: "dialisis", label: "Gagal Ginjal Dialisis (35 kkal/kg)", kkalPerKg: 35 },
    { id: "transplantasi", label: "Transplantasi Ginjal (30-35 kkal/kg)", kkalPerKg: 32.5 }
  ],

  /* ---------- Makronutrien ---------- */
  macros(energyKcal, pPct, lPct, kPct, proteinGkg, bbForProtein){
    const e = energyKcal || 0;
    const p = pPct || 0, l = lPct || 0, k = kPct || 0;
    const out = { totalPct: this.r1(p + l + k) };
    if (proteinGkg && bbForProtein){
      out.protein = this.r1(proteinGkg * bbForProtein);
      out.proteinFrom = "g/kg";
      out.proteinPctActual = e > 0 ? this.r1(proteinGkg * bbForProtein * 4 / e * 100) : null;
    } else {
      out.protein = this.r1(e * p / 100 / 4);
      out.proteinFrom = "%";
    }
    out.lemak = this.r1(e * l / 100 / 9);
    out.karbo = this.r1(e * k / 100 / 4);
    return out;
  },
  /* Panduan protein g/kg (identik Kalkulator Protein Dietitudy) */
  proteinGuide: [
    { label: "Normal", range: "0,8 - 1,0", note: "Orang dewasa sehat" },
    { label: "Stres Ringan", range: "1,0 - 1,2", note: "Pasca operasi ringan, infeksi ringan" },
    { label: "Stres Sedang", range: "1,2 - 1,5", note: "Trauma, sepsis, luka bakar sedang" },
    { label: "Stres Berat", range: "1,5 - 2,0", note: "Luka bakar luas, sepsis berat, kritis" },
    { label: "Gagal Ginjal (non-dialisis)", range: "0,6 - 0,8", note: "Membatasi beban ureum" },
    { label: "Hepatitis / Penyakit Hati", range: "1,0 - 1,5", note: "Regenerasi sel hati" }
  ],

  /* ---------- TTV (Gambar 1 & 2) ---------- */
  tdInterpret(sis, dia){
    if (sis === null && dia === null) return null;
    const s = sis ?? 0, d = dia ?? 0;
    if (s < 120 && d < 80) return { label: "Normal", tone: "green", note: "TD normal: sistolik < 120 mmHg dan diastolik < 80 mmHg" };
    if ((s >= 120 && s <= 139) || (d >= 80 && d <= 89)) return { label: "Pre-hipertensi", tone: "amber", note: "Pre-hipertensi: 120-139 / 80-89 mmHg" };
    if ((s >= 140 && s <= 159) || (d >= 90 && d <= 99)) return { label: "Hipertensi Derajat I", tone: "red", note: "Hipertensi I: 140-159 / 90-99 mmHg" };
    if (s > 160 || d > 100) return { label: "Hipertensi Derajat II", tone: "red", note: "Hipertensi II: > 160 / > 100 mmHg" };
    return { label: "Normal", tone: "green", note: "" };
  },
  nadiRef(years, months){
    if (years <= 0 && months < 1) return { min: 140, max: 140, ref: "\u00b1 140 x/menit (neonatus)" };
    if (years < 2) return { min: 110, max: 120, ref: "110-120 x/menit (1-2 tahun)" };
    if (years <= 5) return { min: 96, max: 100, ref: "96-100 x/menit (>2-5 tahun)" };
    if (years <= 10) return { min: 80, max: 90, ref: "80-90 x/menit (>5-10 tahun)" };
    return { min: 60, max: 80, ref: "60-80 x/menit (dewasa)" };
  },
  nadiInterpret(nadi, years, months){
    if (nadi === null) return null;
    const r = this.nadiRef(years, months);
    if (nadi < r.min) return { label: "Bradikardia", tone: "amber", ref: r.ref };
    if (nadi > r.max) return { label: "Takikardia", tone: "red", ref: r.ref };
    return { label: "Normal", tone: "green", ref: r.ref };
  },
  rrRef(years, months){
    if (years <= 0 && months < 1) return { min: 30, max: 60, ref: "30-60 x/menit (neonatus)" };
    if (years < 1) return { min: 18, max: 28, ref: "\u00b1 23 x/menit (1-11 bulan)" };
    if (years < 2) return { min: 16, max: 26, ref: "\u00b1 21 x/menit (1-2 tahun)" };
    if (years < 3) return { min: 15, max: 25, ref: "\u00b1 20 x/menit (3-4 tahun)" };
    if (years < 9) return { min: 14, max: 24, ref: "\u00b1 19 x/menit (5-8 tahun)" };
    if (years < 11) return { min: 15, max: 20, ref: "15-20 x/menit (9-10 tahun)" };
    if (years < 13) return { min: 12, max: 22, ref: "\u00b1 17 x/menit (11-12 tahun)" };
    if (years < 15) return { min: 13, max: 23, ref: "\u00b1 18 x/menit (13-14 tahun)" };
    if (years < 17) return { min: 12, max: 22, ref: "\u00b1 17 x/menit (15-16 tahun)" };
    if (years < 19) return { min: 16, max: 18, ref: "16-18 x/menit (17-18 tahun)" };
    return { min: 12, max: 20, ref: "12-20 x/menit (19-60 tahun)" };
  },
  rrInterpret(rr, years, months){
    if (rr === null) return null;
    const r = this.rrRef(years, months);
    if (rr < r.min) return { label: "Bradipnea", tone: "amber", ref: r.ref };
    if (rr > r.max) return { label: "Takipnea", tone: "red", ref: r.ref };
    return { label: "Normal", tone: "green", ref: r.ref };
  },
  suhuRef(years){
    if (years <= 10) return { min: 36.4, max: 37.8, ref: "36,4-37,8 \u00b0C (0-10 tahun)" };
    if (years <= 65) return { min: 36.8, max: 37.9, ref: "36,8-37,9 \u00b0C (11-65 tahun)" };
    return { min: 35.9, max: 37.1, ref: "35,9-37,1 \u00b0C (> 65 tahun)" };
  },
  suhuInterpret(s, years){
    if (s === null) return null;
    const r = this.suhuRef(years ?? 30);
    if (s < r.min) return { label: "Hipotermia", tone: "red", ref: r.ref };
    if (s > r.max) return { label: "Hipertermia / Demam", tone: "red", ref: r.ref };
    return { label: "Normal", tone: "green", ref: r.ref };
  },

  /* ---------- Biokimia ---------- */
  biochemMatch(sex){ return window.BIOCHEM.filter(p => !p.sex || p.sex === sex); },
  biochemInterpret(param, value){
    if (value === null || !isFinite(value)) return null;
    if (param.ranges){
      for (const r of param.ranges){
        const lo = r.min !== undefined ? r.min : -Infinity;
        const hi = r.max !== undefined ? r.max : Infinity;
        if (value >= lo && value <= hi) return { status: r.label.includes("Normal") || r.label.includes("Optimal") ? "Normal" : (r.label.toLowerCase().includes("rendah") || r.label.toLowerCase().includes("hipoglik") ? "Rendah" : "Tinggi"), label: r.label };
      }
      const last = param.ranges[param.ranges.length - 1];
      return { status: "Tinggi", label: last.label };
    }
    if (value < param.min) return { status: "Rendah", label: param.lowLabel || "Rendah" };
    if (value > param.max) return { status: "Tinggi", label: param.highLabel || "Tinggi" };
    return { status: "Normal", label: "Normal" };
  },
  biochemRangeText(param){
    if (param.custom) return `${param.refMin}${param.customUnit ? " " + param.customUnit : ""} - ${param.refMax}${param.customUnit ? " " + param.customUnit : ""}`;
    const unit = param.unit ? ` ${param.unit}` : "";
    return `${param.min}${unit} - ${param.max}${unit}`;
  },

  /* ---------- Gibson 2005 (Gambar 3) ---------- */
  gibson(pct){
    if (pct === null || !isFinite(pct)) return null;
    if (pct < 70) return { label: "Defisit berat", tone: "red" };
    if (pct < 80) return { label: "Defisit sedang", tone: "red" };
    if (pct < 90) return { label: "Defisit ringan", tone: "amber" };
    if (pct < 120) return { label: "Normal", tone: "green" };
    return { label: "Kelebihan", tone: "amber" };
  },

  /* ---------- FFQ ---------- */
  ffqDailyGrams(grams, freq, unit){
    if (!grams || !freq) return 0;
    if (unit === "minggu") return grams * freq / 7;
    if (unit === "bulan") return grams * freq / 30;
    return grams * freq;
  },

  /* ---------- Total zat gizi daftar makanan (TKPI 2019) ---------- */
  foodTotals(items, daily /* bool: gunakan g/hari */){
    const t = { energi: 0, protein: 0, lemak: 0, karbohidrat: 0, serat: 0 };
    for (const it of items){
      const f = it.food;
      const g = daily ? (it.dailyGrams || 0) : (it.grams || 0);
      if (!f || !g) continue;
      const k = g / 100;
      t.energi += f.energi * k; t.protein += f.protein * k; t.lemak += f.lemak * k;
      t.karbohidrat += f.karbohidrat * k; t.serat += (f.serat || 0) * k;
    }
    return { energi: Math.round(t.energi), protein: this.r1(t.protein), lemak: this.r1(t.lemak), karbohidrat: this.r1(t.karbohidrat), serat: this.r1(t.serat) };
  },

  /* ---------- Z-Score anak (logika identik PSG Balita Dietitudy) ---------- */
  zLookup(table, x){
    const keys = Object.keys(table).map(Number).sort((a, b) => a - b);
    if (!keys.length) return null;
    if (x <= keys[0]) return table[keys[0]];
    if (x >= keys[keys.length - 1]) return table[keys[keys.length - 1]];
    let lo = keys[0], hi = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++){
      if (keys[i] <= x && keys[i + 1] >= x){ lo = keys[i]; hi = keys[i + 1]; break; }
    }
    if (lo === hi) return table[lo];
    const a = table[lo], b = table[hi], t = (x - lo) / (hi - lo);
    return a.map((v, i) => v + t * (b[i] - v));
  },
  zScore(value, arr7){
    /* arr7 = [ -3, -2, -1, 0, +1, +2, +3 ] (median indeks 3) */
    const median = arr7[3];
    let sd;
    if (value < median) sd = median - arr7[2]; else sd = arr7[4] - median;
    if (!sd) return { z: 0, median, sd: 0 };
    return { z: (value - median) / sd, median, sd };
  },
  /* Tabel mentah WHO untuk suatu indeks */
  zTableFor(indexName, sex){
    const Z = window.WHO_Z;
    if (indexName === "BB/U") return sex === "L" ? Z["BB/U-L"] : Z["BB/U-P"];
    if (indexName === "PB/U") return sex === "L" ? Z["PB/U-L"] : Z["PB/U-P"];
    if (indexName === "TB/U") return sex === "L" ? Z["TB/U-L"] : Z["TB/U-P"];
    if (indexName === "BB/PB") return sex === "L" ? Z["BB/PB-L"] : Z["BB/PB-P"];
    if (indexName === "BB/TB") return sex === "L" ? Z["BB/TB-L"] : Z["BB/TB-P"];
    if (indexName === "LK/U") return sex === "L" ? Z["LK/U-L"] : Z["LK/U-P"];
    if (indexName === "LILA/U") return sex === "L" ? Z["LILA/U-L"] : Z["LILA/U-P"];
    return null;
  },
  /* Array 7 nilai z (-3..+3) untuk indeks & nilai x (umur bln atau TB cm) */
  zArrFor(indexName, sex, x){
    if (indexName === "IMT/U"){
      const m = x;
      if (m <= 60){
        const sub = Math.floor(m) <= 24 ? (sex === "L" ? window.WHO_Z["IMT/U-L-0-24"] : window.WHO_Z["IMT/U-P-0-24"]) : (sex === "L" ? window.WHO_Z["IMT/U-L-24-60"] : window.WHO_Z["IMT/U-P-24-60"]);
        return this.zLookup(sub, m);
      }
      return this.zTableImt519(sex, m);
    }
    const table = this.zTableFor(indexName, sex);
    if (!table) return null;
    return this.zLookup(table, x);
  },
  zTableImt519(sex, ageMonths){
    /* tabel 5-19 tahun berformat key "5y1m" */
    const Z = sex === "L" ? window.WHO_Z["IMT/U-L-5-19"] : window.WHO_Z["IMT/U-P-5-19"];
    const y = Math.floor(ageMonths / 12), m = Math.floor(ageMonths % 12);
    const key = `${y}y${m}m`;
    const keys = Object.keys(Z).map(k => {
      const [yy, mm] = k.split("y");
      return { k, t: parseInt(yy) * 12 + parseInt(mm.replace("m", "")) };
    }).sort((a, b) => a.t - b.t);
    const t = y * 12 + m;
    let lo = keys[0], hi = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++){
      if (keys[i].t <= t && keys[i + 1].t >= t){ lo = keys[i]; hi = keys[i + 1]; break; }
    }
    if (lo.t === hi.t) return Z[lo.k];
    const a = Z[lo.k], b = Z[hi.k], f = (t - lo.t) / (hi.t - lo.t);
    return a.map((v, i) => v + f * (b[i] - v));
  },
  imtUClassify(z, ageMonths){
    if (ageMonths > 60){
      if (z < -3) return { category: "Gizi buruk (severely thinness)", color: "red" };
      if (z < -2) return { category: "Gizi kurang (thinness)", color: "red" };
      if (z <= 1) return { category: "Gizi baik (normal)", color: "green" };
      if (z <= 2) return { category: "Gizi lebih (overweight)", color: "amber" };
      return { category: "Obesitas (obese)", color: "red" };
    }
    if (z < -3) return { category: "Gizi buruk (severely wasted)", color: "red" };
    if (z < -2) return { category: "Gizi kurang (wasted)", color: "amber" };
    if (z <= 1) return { category: "Gizi baik (normal)", color: "green" };
    if (z <= 2) return { category: "Berisiko gizi lebih (possible risk of overweight)", color: "amber" };
    if (z <= 3) return { category: "Gizi lebih (overweight)", color: "amber" };
    return { category: "Obesitas (obese)", color: "red" };
  },
  /* Perhitungan seluruh indeks antropometri anak — identik PSG Balita Dietitudy */
  zScoreAll(sex, ageMonths, weight, heightLen, position, hasEdema, hc, muac){
    const out = [];
    const m = Math.floor(ageMonths);
    let d = heightLen, useRecumbent = false;
    if (m <= 24){ useRecumbent = true; if (position === "berdiri") d = heightLen - 0.7; }
    else { useRecumbent = false; if (position === "telentang") d = heightLen - 0.7; }
    const notes = [];
    if (useRecumbent && position === "berdiri") notes.push("TB ukur berdiri dikoreksi -0,7 cm (berdiri \u2192 PB)");
    if (!useRecumbent && position === "telentang") notes.push("PB ukur telentang dikoreksi -0,7 cm (telentang \u2192 TB)");

    if (m >= 0 && m <= 60 && weight > 0){
      const arr = this.zArrFor("BB/U", sex, m);
      if (arr){
        const { z, median, sd } = this.zScore(weight, arr);
        const c = z < -3 ? { category: "Berat badan sangat kurang (severely underweight)", color: "red" }
          : z < -2 ? { category: "Berat badan kurang (underweight)", color: "amber" }
          : z <= 1 ? { category: "Berat badan normal", color: "green" }
          : { category: "Risiko berat badan lebih", color: "amber" };
        out.push({ index: "BB/U", z: this.r2(z), category: c.category, tone: c.color, median, sd });
      }
    }
    if (m >= 0 && m <= 60 && d > 0){
      const idx = useRecumbent ? "PB/U" : "TB/U";
      const arr = this.zArrFor(idx, sex, m);
      if (arr){
        const { z, median, sd } = this.zScore(d, arr);
        const c = z < -3 ? { category: "Sangat pendek (severely stunted)", color: "red" }
          : z < -2 ? { category: "Pendek (stunted)", color: "amber" }
          : z <= 3 ? { category: "Normal", color: "green" }
          : { category: "Tinggi", color: "blue" };
        out.push({ index: idx, z: this.r2(z), category: c.category, tone: c.color, median, sd, note: notes.join(" ") });
      }
    }
    if (m >= 0 && m <= 60 && weight > 0 && d > 0){
      const idx = useRecumbent ? "BB/PB" : "BB/TB";
      const arr = this.zArrFor(idx, sex, d);
      if (arr){
        const { z, median, sd } = this.zScore(weight, arr);
        let c, note;
        if (hasEdema){ c = { category: "Gizi buruk (severely wasted) \u2014 odema klinis", color: "red" }; note = "Odema klinis (+) \u2192 gizi buruk"; }
        else if (z < -3) c = { category: "Gizi buruk (severely wasted)", color: "red" };
        else if (z < -2) c = { category: "Gizi kurang (wasted)", color: "amber" };
        else if (z <= 1) c = { category: "Gizi baik (normal)", color: "green" };
        else if (z <= 2) c = { category: "Berisiko gizi lebih (possible risk of overweight)", color: "amber" };
        else if (z <= 3) c = { category: "Gizi lebih (overweight)", color: "amber" };
        else c = { category: "Obesitas (obese)", color: "red" };
        out.push({ index: idx, z: this.r2(z), category: c.category, tone: c.color, median, sd, note });
      }
    }
    if (ageMonths > 0 && weight > 0 && d > 0){
      const imt = weight / Math.pow(d / 100, 2);
      const arr = this.zArrFor("IMT/U", sex, ageMonths);
      if (arr){
        const { z, median, sd } = this.zScore(imt, arr);
        const c = this.imtUClassify(z, m);
        out.push({ index: "IMT/U", z: this.r2(z), category: c.category, tone: c.color, median: this.r2(median), sd: this.r2(sd), note: `IMT = ${this.r2(imt)} kg/m\u00b2` });
      }
    }
    if (hc > 0 && m >= 0 && m <= 60){
      const arr = this.zArrFor("LK/U", sex, m);
      if (arr){
        const { z, median, sd } = this.zScore(hc, arr);
        const c = z < -3 ? { category: "Sangat kurang (microcephaly, SD < -3)", color: "red" }
          : z < -2 ? { category: "Kurang (SD -3 s.d. <-2)", color: "amber" }
          : z <= 2 ? { category: "Normal (SD -2 s.d. +2)", color: "green" }
          : z <= 3 ? { category: "Berlebih (SD +2 s.d. +3)", color: "amber" }
          : { category: "Sangat berlebih (SD > +3, macrocephaly)", color: "blue" };
        out.push({ index: "LK/U", z: this.r2(z), category: c.category, tone: c.color, median, sd });
      }
    }
    if (muac > 0 && m >= 3 && m <= 60){
      const arr = this.zArrFor("LILA/U", sex, m);
      if (arr){
        const { z, median, sd } = this.zScore(muac, arr);
        const c = z < -3 ? { category: "Sangat kurang (severely malnourished, SD < -3)", color: "red" }
          : z < -2 ? { category: "Kurang (moderate malnutrition, SD -3 s.d. <-2)", color: "amber" }
          : z <= 2 ? { category: "Normal (SD -2 s.d. +2)", color: "green" }
          : { category: "Berlebih (SD > +2)", color: "amber" };
        out.push({ index: "LILA/U", z: this.r2(z), category: c.category, tone: c.color, median, sd });
      }
    }
    return out;
  },

  /* BBI anak — Rumus Nelson (2007) sesuai Dietitudy */
  bbiAnak(usia){
    if (!usia) return null;
    const { totalMonths, years } = usia;
    if (totalMonths >= 3 && totalMonths <= 12) return { bbi: this.r1((totalMonths + 9) / 2), rumus: "Nelson (2007) bayi 3-12 bln: BBI = (usia bulan + 9) \u00f7 2" };
    if (years >= 1 && years <= 6) return { bbi: this.r1(2 * years + 8), rumus: "Nelson (2007) anak 1-6 th: BBI = (usia tahun \u00d7 2) + 8" };
    if (years > 6 && years <= 12) return { bbi: this.r1((7 * years - 5) / 2), rumus: "Nelson (2007) anak 7-12 th: BBI = (usia tahun \u00d7 7 \u2013 5) \u00f7 2" };
    return null;
  },

  /* ---------- EER anak (Gambar 5) ---------- */
  eerAnak(ageMonths, bb, tbCm, sex, af){
    const m = ageMonths, y = m / 12;
    if (m >= 0 && m <= 3)  return { val: 89 * bb + 75, rumus: `EER = (89 \u00d7 BB) + 75 = (89 \u00d7 ${bb}) + 75` };
    if (m <= 6)  return { val: 89 * bb - 44, rumus: `EER = (89 \u00d7 BB) \u2013 44 = (89 \u00d7 ${bb}) \u2013 44` };
    if (m <= 12) return { val: 89 * bb - 78, rumus: `EER = (89 \u00d7 BB) \u2013 78 = (89 \u00d7 ${bb}) \u2013 78` };
    if (m <= 36) return { val: 89 * bb - 80, rumus: `EER = (89 \u00d7 BB) \u2013 80 = (89 \u00d7 ${bb}) \u2013 80` };
    const tbM = tbCm / 100, A = af || 1;
    if (y >= 3 && y <= 8){
      if (sex === "L") return { val: 108.5 - 61.9 * y + A * (26.7 * bb + 903 * tbM), rumus: `EER = 108,5 \u2013 (61,9 \u00d7 ${this.r1(y)} th) + ${A} \u00d7 {(26,7 \u00d7 ${bb} kg) + (903 \u00d7 ${tbM.toFixed(2)} m)}` };
      return { val: 155.3 - 30.8 * y + A * (10 * bb + 934 * tbM), rumus: `EER = 155,3 \u2013 (30,8 \u00d7 ${this.r1(y)} th) + ${A} \u00d7 {(10 \u00d7 ${bb} kg) + (934 \u00d7 ${tbM.toFixed(2)} m)}` };
    }
    if (y > 8 && y <= 18){
      if (sex === "L") return { val: 113.5 - 61.9 * y + A * (26.7 * bb + 903 * tbM), rumus: `EER = 113,5 \u2013 (61,9 \u00d7 ${this.r1(y)} th) + ${A} \u00d7 {(26,7 \u00d7 ${bb} kg) + (903 \u00d7 ${tbM.toFixed(2)} m)}` };
      return { val: 160.3 - 30.8 * y + A * (10 * bb + 934 * tbM), rumus: `EER = 160,3 \u2013 (30,8 \u00d7 ${this.r1(y)} th) + ${A} \u00d7 {(10 \u00d7 ${bb} kg) + (934 \u00d7 ${tbM.toFixed(2)} m)}` };
    }
    return null;
  },
  /* Faktor aktivitas EER (Tabel 2.4 / DRI) */
  eerAF: [
    { v: 1.0, label: "Sedentari (1,0)" }, { v: 1.13, label: "Aktivitas rendah (1,13)" },
    { v: 1.26, label: "Aktif (1,26)" }, { v: 1.42, label: "Sangat aktif \u2014 laki-laki (1,42)" },
    { v: 1.56, label: "Sangat aktif \u2014 perempuan (1,56)" }, { v: 1.31, label: "Aktif \u2014 perempuan (1,31)" }
  ],
  /* Kebutuhan gizi buruk rawat jalan (Gambar 6): Energi 150-220 kkal/kg, Protein 4-6 g/kg, Cairan 150-200 ml/kg */
  giziBuruk: { energiMin: 150, energiMax: 220, proteinMin: 4, proteinMax: 6, cairanMin: 150, cairanMax: 200 },

  /* ---------- AKG 2019 ---------- */
  akgGroup(ageYears, sex, pregnantOrLactating){
    const y = ageYears;
    const s = (L, P) => sex === "P" ? P : L;
    if (y < 0.5) return "b05";
    if (y < 1) return "b611";
    if (y < 3) return "a13";
    if (y < 6) return "a46";
    if (y < 9) return "a79";
    if (y < 12) return s("a1012L", "a1012P");
    if (y < 15) return s("r1315L", "r1315P");
    if (y < 18) return s("r1618L", "r1618P");
    if (y < 29) return s("d1929L", "d1929P");
    if (y < 49) return s("d3049L", "d3049P");
    if (y < 64) return s("d5064L", "d5064P");
    if (y <= 80) return s("l6580L", "l6580P");
    return s("l80L", "l80P");
  },
  akgGet(groupKey, nutrientKey){
    const A = window.AKG2019;
    for (const cat of ["makro", "vitamin", "mineral"]){
      const n = A[cat].find(x => x.key === nutrientKey);
      if (n) return n.values[groupKey];
    }
    return null;
  },
  akgGroupLabel(groupKey){ const g = window.AKG2019.groups.find(g => g.id === groupKey); return g ? g.label : groupKey; },

  /* ---------- Obat: pencarian golongan & interaksi ---------- */
  drugMatch(name){
    if (!name) return [];
    const q = name.toLowerCase().trim();
    if (q.length < 3) return [];
    const hits = [];
    for (const d of window.DRUGS){
      const generics = d.generik.join(" ").toLowerCase();
      const hay = (d.kelas + " " + d.golongan + " " + generics).toLowerCase();
      let score = 0;
      for (const g of d.generik) if (g.length >= 3 && (q.includes(g.toLowerCase()) || g.toLowerCase().includes(q))) score = Math.max(score, 3);
      if (q.length >= 4 && d.kelas.toLowerCase().includes(q)) score = Math.max(score, 2);
      for (const word of q.split(/\s+/)){
        if (word.length >= 5 && generics.includes(word)) score = Math.max(score, 1);
      }
      if (score > 0) hits.push({ drug: d, score });
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.map(h => h.drug);
  }
};
window.Calc = Calc;
