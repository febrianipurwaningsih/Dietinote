#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Patch plan.js Dietinote — pembersihan teks & tombol."""
import sys

PATH = "/home/z/my-project/download/dietinote/assets/js/plan.js"
src = open(PATH, encoding="utf-8").read()
fails = []

def replace(old, new, count=1):
    global src
    n = src.count(old)
    if n < count:
        fails.append(f"NOT FOUND ({n}/{count}): {old[:70]!r}")
        return
    src = src.replace(old, new, count)

# 1. Diagnosis card-desc: hapus "(kode PAGT identik Dietitudy)"
replace('Sistem merekomendasikan diagnosis gizi berdasarkan temuan abnormal pada Assessment (kode PAGT identik Dietitudy). Setiap baris',
        'Sistem merekomendasikan diagnosis gizi berdasarkan temuan abnormal pada Assessment. Setiap baris')

# 2. Intervensi card-desc: hapus seluruhnya
replace('    <div class="card-desc">Kode dan terminologi intervensi PAGT (NP, ND, E, RC) identik Dietitudy. Secara default ditampilkan 3 rekomendasi utama berisi draf kalimat yang dapat diedit. E-1/E-2 otomatis mengikuti riwayat edukasi gizi pada bagian Ekologi.</div>\n', '')

# 3. Monev card-desc: hapus seluruhnya
replace('    <div class="card-desc">Kode monev mengikuti terminologi PAGT (domain AD/BD/PD/FH/CH) identik Dietitudy. Tiga fokus utama selalu direkomendasikan di awal: FH-1.2.2 asupan makan, PD-1.1 pemeriksaan fisik/klinis, FH-4.1 pengetahuan gizi. Indikator target dan metode evaluasi terisi template otomatis dan dapat diedit.</div>\n', '')

# 4. Preskripsi card-desc: hapus seluruhnya
replace('    <div class="card-desc">Pilih jenis diet (seluruh daftar dari Ruang Belajar <b>Gizi Klinik</b> dan <b>Diet dan Terapi Gizi Anak</b> Dietitudy). Kotak Tujuan, Prinsip, dan Syarat Diet terisi otomatis sesuai materi (tabel materi dikonversi menjadi poin naratif) dan sepenuhnya dapat diedit.</div>\n', '')

# 5. Placeholder textarea diet: hapus referensi materi Dietitudy
replace('placeholder="Terisi otomatis dari materi Dietitudy..."', 'placeholder="Terisi otomatis sesuai jenis diet yang dipilih..."', 3)

# 6. Hapus tombol "Muat ulang dari materi Dietitudy" + listener
replace('  <button class="btn btn-outline" id="btn-diet-reload" type="button">\\u21bb Muat Ulang dari Materi Dietitudy</button>', '')
replace('  document.getElementById("btn-diet-reload").addEventListener("click", () => this.fillDiet(S.preskripsi.jenis, true));\n', '')

# 7. Label pilihan jenis diet: hapus "\\u00b7 Dietitudy"
replace('}, opt => ({ label: opt.title, sub: opt.category + " \\u00b7 Dietitudy" }));',
        '}, opt => ({ label: opt.title, sub: opt.category }));')

# 8. Toast & pesan fillDiet: hapus kata Dietitudy
replace('UI.toast("Jenis diet tidak ditemukan pada materi Dietitudy \\u2014 silakan isi manual")',
        'UI.toast("Jenis diet tidak ditemukan \\u2014 silakan isi manual")')

if fails:
    print("GAGAL:")
    for f in fails:
        print(" -", f)
    sys.exit(1)

open(PATH, "w", encoding="utf-8").write(src)
print("plan.js dipatch OK,", len(src), "bytes")
