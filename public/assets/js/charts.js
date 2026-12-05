/* =====================================================================
   Dietinote — charts.js
   Grafik pertumbuhan WHO (SVG) untuk lampiran PDF NCP Anak:
   4 grafik (BB/U, PB/U|TB/U, BB/PB|BB/TB, IMT/U) dengan kurva z -3 s.d. +3
   dan titik posisi pasien — data identik PSG Balita Dietitudy.
===================================================================== */
"use strict";

const Charts = {
  PALETTE: { "-3": "#C0392B", "-2": "#E67E22", "-1": "#BDB76B", "0": "#0F766E", "1": "#7FB069", "2": "#5B8DB8", "3": "#3E6D9B" },

  /* Tentukan konfigurasi sumbu-x untuk tiap indeks */
  axisFor(indexName, ageMonths){
    const m = ageMonths;
    if (indexName === "BB/U") return { xLabel: "Umur (bulan)", from: 0, to: 60, step: 6, ticksEvery: 6 };
    if (indexName === "PB/U") return { xLabel: "Umur (bulan)", from: 0, to: 24, step: 2, ticksEvery: 2 };
    if (indexName === "TB/U") return { xLabel: "Umur (bulan)", from: 24, to: 60, step: 3, ticksEvery: 6 };
    if (indexName === "BB/PB") return { xLabel: "Panjang Badan (cm)", from: 45, to: 110, step: 5, ticksEvery: 5 };
    if (indexName === "BB/TB") return { xLabel: "Tinggi Badan (cm)", from: 65, to: 120, step: 5, ticksEvery: 5 };
    if (indexName === "IMT/U"){
      if (m <= 60) return { xLabel: "Umur (bulan)", from: 0, to: 60, step: 6, ticksEvery: 6 };
      return { xLabel: "Umur (tahun)", from: 5, to: 19, step: 1, ticksEvery: 2, years: true };
    }
    return null;
  },

  lookupX(table, x){ return Calc.zLookup(table, x); },

  /* Buat satu grafik SVG */
  growthChart(indexName, sex, ageMonths, value, size){
    const Z = window.WHO_Z;
    const m = ageMonths;
    let table, xValue;
    if (indexName === "BB/U"){ table = sex === "L" ? Z["BB/U-L"] : Z["BB/U-P"]; xValue = m; }
    else if (indexName === "PB/U"){ table = sex === "L" ? Z["PB/U-L"] : Z["PB/U-P"]; xValue = m; }
    else if (indexName === "TB/U"){ table = sex === "L" ? Z["TB/U-L"] : Z["TB/U-P"]; xValue = m; }
    else if (indexName === "BB/PB"){ table = sex === "L" ? Z["BB/PB-L"] : Z["BB/PB-P"]; xValue = value.x; }
    else if (indexName === "BB/TB"){ table = sex === "L" ? Z["BB/TB-L"] : Z["BB/TB-P"]; xValue = value.x; }
    else if (indexName === "IMT/U"){
      const arr = Calc.zArrFor("IMT/U", sex, m);
      table = null; /* ditangani khusus lewat arr per-x */
      xValue = m;
    } else return "";
    const axis = this.axisFor(indexName, m);
    if (!axis) return "";

    const W = 460, H = 330;
    const padL = 52, padR = 14, padT = 14, padB = 40;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xs = axis.from, xe = axis.to;

    /* Rentang y: kumpulkan semua nilai z untuk menentukan min/max */
    let yMin = Infinity, yMax = -Infinity;
    const sampleX = [];
    if (axis.step){
      for (let x = xs; x <= xe + 1e-9; x += axis.step) sampleX.push(x);
    }
    if (sampleX.length < 2) sampleX.push(xs, xe);
    const series = {};
    for (let zi = 0; zi < 7; zi++) series[zi] = [];
    for (const x of sampleX){
      let arr;
      if (indexName === "IMT/U") arr = Calc.zArrFor("IMT/U", sex, axis.years ? x * 12 : x);
      else arr = this.lookupX(table, x);
      if (!arr) continue;
      for (let zi = 0; zi < 7; zi++){
        const v = arr[zi];
        series[zi].push({ x, v });
        if (v < yMin) yMin = v;
        if (v > yMax) yMax = v;
      }
    }
    if (!isFinite(yMin) || !isFinite(yMax)) return "";
    const span = yMax - yMin || 1;
    yMin -= span * 0.08; yMax += span * 0.10;
    const X = x => padL + (x - xs) / (xe - xs) * plotW;
    const Y = v => padT + (yMax - v) / (yMax - yMin) * plotH;

    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="font-family:Arial,sans-serif">`;
    /* Grid & tick sumbu-y */
    const yTicks = 6;
    for (let i = 0; i <= yTicks; i++){
      const v = yMin + (yMax - yMin) * i / yTicks;
      const y = Y(v);
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#E3EDEE" stroke-width="0.8"/>`;
      svg += `<text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#52707A">${Charts.nice(v)}</text>`;
    }
    /* Grid & tick sumbu-x */
    for (let x = xs; x <= xe + 1e-9; x += axis.ticksEvery){
      const px = X(x);
      svg += `<line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${H - padB}" stroke="#E3EDEE" stroke-width="0.8"/>`;
      svg += `<text x="${px.toFixed(1)}" y="${H - padB + 14}" text-anchor="middle" font-size="10" fill="#52707A">${axis.years ? x : x}</text>`;
    }
    /* Kurva z */
    for (let zi = 0; zi < 7; zi++){
      const pts = series[zi];
      if (pts.length < 2) continue;
      const z = zi - 3;
      const color = this.PALETTE[String(z)];
      const isMedian = z === 0;
      let d = "";
      for (let i = 0; i < pts.length; i++){
        d += (i === 0 ? "M" : "L") + X(pts[i].x).toFixed(1) + " " + Y(pts[i].v).toFixed(1) + " ";
      }
      svg += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${isMedian ? 2.2 : 1.1}" ${isMedian ? "" : "stroke-dasharray=\"0\""}/>`;
      /* label z di ujung kanan */
      const last = pts[pts.length - 1];
      svg += `<text x="${W - padR - 2}" y="${(Y(last.v) - 3).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="${color}">${z > 0 ? "+" + z : z} SD</text>`;
    }
    /* Titik pasien */
    const hasPoint = value && value.x !== null && value.x !== undefined && isFinite(value.x) && xs <= value.x && value.x <= xe;
    if (hasPoint){
      const px = X(value.x), py = Y(value.y);
      svg += `<line x1="${padL}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#B91C1C" stroke-width="0.8" stroke-dasharray="3 3"/>`;
      svg += `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${H - padB}" stroke="#B91C1C" stroke-width="0.8" stroke-dasharray="3 3"/>`;
      svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="#B91C1C" stroke="#fff" stroke-width="1.6"/>`;
      const nearRight = px > W - 110, nearTop = py < padT + 14;
      const lx = nearRight ? px - 8 : px + 8;
      const ly = nearTop ? py + 16 : py - 8;
      svg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${nearRight ? "end" : "start"}" font-size="10" font-weight="700" fill="#B91C1C">Pasien (${Charts.nice(value.y)})</text>`;
    }
    /* Label sumbu */
    svg += `<text x="${padL + plotW / 2}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#3D5C66">${axis.xLabel}</text>`;
    const yTitle = indexName === "BB/U" ? "Berat Badan (kg)" : indexName === "PB/U" ? "Panjang Badan (cm)" : indexName === "TB/U" ? "Tinggi Badan (cm)" : indexName === "BB/PB" || indexName === "BB/TB" ? "Berat Badan (kg)" : "IMT (kg/m\u00b2)";
    svg += `<text x="14" y="${padT + plotH / 2}" text-anchor="middle" font-size="10.5" fill="#3D5C66" transform="rotate(-90 14 ${padT + plotH / 2})">${yTitle}</text>`;
    svg += `<text x="${padL}" y="11" font-size="9" fill="#6B8892">Sumber: WHO Child Growth Standards \u00b7 ${sex === "L" ? "Laki-laki" : "Perempuan"}</text>`;
    svg += "</svg>";
    return svg;
  },

  nice(v){
    return Math.abs(v) >= 100 ? Math.round(v).toString() : (Math.round(v * 10) / 10).toLocaleString("id-ID");
  },

  /* 4 grafik utama untuk PDF NCP Anak */
  fourCharts(sex, ageMonths, bb, tb, position, hasEdema){
    const m = ageMonths;
    if (m === null || m === undefined || !isFinite(m)) return [];
    const useRecumbent = Math.floor(m) <= 24;
    let d = tb;
    if (useRecumbent && position === "berdiri") d = tb - 0.7;
    if (!useRecumbent && position === "telentang") d = tb - 0.7;
    const charts = [];
    charts.push({ key: "BB/U", title: "Berat Badan menurut Umur (BB/U)", point: bb !== null && m >= 0 && m <= 60 ? { x: m, y: bb } : null, zText: this._zText("BB/U", sex, m, bb) });
    charts.push({ key: useRecumbent ? "PB/U" : "TB/U", title: (useRecumbent ? "Panjang" : "Tinggi") + " Badan menurut Umur (" + (useRecumbent ? "PB/U" : "TB/U") + ")", point: tb !== null && m >= 0 && m <= 60 ? { x: m, y: d } : null, zText: this._zText(useRecumbent ? "PB/U" : "TB/U", sex, m, null, d) });
    charts.push({ key: useRecumbent ? "BB/PB" : "BB/TB", title: "Berat Badan menurut " + (useRecumbent ? "Panjang" : "Tinggi") + " Badan (" + (useRecumbent ? "BB/PB" : "BB/TB") + ")", point: bb !== null && d !== null ? { x: d, y: bb } : null, zText: this._zText(useRecumbent ? "BB/PB" : "BB/TB", sex, m, bb, d, hasEdema) });
    const imt = bb !== null && d !== null ? bb / Math.pow(d / 100, 2) : null;
    charts.push({ key: "IMT/U", title: "Indeks Massa Tubuh menurut Umur (IMT/U)", point: imt !== null ? { x: m > 60 ? Calc.r2(m / 12) : m, y: imt } : null, zText: this._zText("IMT/U", sex, m, null, d, false, imt) });
    return charts;
  },
  _zText(indexName, sex, m, bb, d, hasEdema, imtOverride){
    try{
      const x = (indexName === "BB/PB" || indexName === "BB/TB") ? d : m;
      const arr = Calc.zArrFor(indexName, sex, x);
      if (!arr) return "";
      let value;
      if (indexName === "BB/U") value = bb;
      else if (indexName === "PB/U" || indexName === "TB/U") value = d;
      else if (indexName === "BB/PB" || indexName === "BB/TB") value = bb;
      else if (indexName === "IMT/U") value = imtOverride;
      if (value === null || value === undefined) return "";
      const { z } = Calc.zScore(value, arr);
      return `Z-score: ${Calc.r2(z) >= 0 ? "+" : ""}${Calc.r2(z)} SD`;
    } catch (e){ return ""; }
  }
};
window.Charts = Charts;
