# Dietinote — Nutrition Care Process (NCP) Digital

Aplikasi web untuk membantu tenaga gizi (ahli gizi / dietisien) menyusun dokumentasi
Nutrition Care Process (NCP) secara digital: dari asesment, diagnosis PES, intervensi,
monitoring-evaluasi, hingga preskripsi diet dan ekspor PDF.

## Fitur

Alur kerja berbentuk stepper 7 langkah:

1. **Identitas** — data pasien/klien
2. **Assessment** — antropometri (BB/TB/Z-score), biokimia, data AKG 2019 & TKPI
3. **Diagnosis (PES)** — Problem–Etiology–Signs/Symptoms
4. **Intervensi** — rencana intervensi gizi
5. **Monev** — monitoring & evaluasi
6. **Preskripsi Diet** — perhitungan kebutuhan energi & distribusi zat gizi
7. **Unduh PDF** — ekspor dokumen NCP siap cetak

Data tersimpan otomatis di browser (localStorage autosave) — tanpa akun, tanpa server database
wajib. Modul tersedia untuk pasien dewasa, anak, ibu hamil, dan ibu menyusui.

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Aplikasi utama | HTML + CSS + JavaScript murni (folder `public/`) |
| Wrapper server | Next.js 16 (TypeScript), React 19 |
| UI components | shadcn/ui + Radix UI, Tailwind CSS 4 |
| Database (opsional) | Prisma ORM + SQLite |
| Package manager | Bun |

Aplikasi inti (`public/index.html` + `public/assets/`) sepenuhnya statis sehingga bisa
dijalankan tanpa build, dan juga bisa dideploy statis (mis. GitHub Pages).

## Struktur Folder

```
public/              # Aplikasi Dietinote (index.html, assets/js, assets/css)
├── assets/js/       # app, assessment, diagnosis, plan, calc, pdf, data-*.js
├── assets/css/      # stylesheet
└── assets/vendor/   # html2pdf.bundle.min.js
src/                 # Next.js wrapper (app router, components/ui shadcn)
prisma/              # schema Prisma (SQLite)
scripts/             # skrip generator data & pengujian PDF
tests/               # skrip test runtime
mini-services/       # placeholder services
```

## Menjalankan Secara Lokal

Prasyarat: [Bun](https://bun.sh) (atau Node.js 20+ dengan npm/yarn/pnpm).

```bash
# 1. Install dependensi
bun install

# 2. (Opsional) Siapkan environment untuk Prisma
cp .env.example .env

# 3. Generate Prisma client + buat database lokal
bun run db:generate
bun run db:push

# 4. Jalankan dev server
bun run dev
```

Buka <http://localhost:3000> — root di-rewrite ke `public/index.html` (lihat `next.config.ts`).

Cara cepat tanpa server sama sekali: buka `public/index.html` langsung di browser.

## Build Produksi

```bash
bun run build   # output standalone di .next/standalone
bun run start
```

## Deploy

### GitHub Pages (statis, gratis)

Aplikasi inti murni statis, jadi cukup publish folder `public/`:

1. Push repo ini ke GitHub.
2. Settings → Pages → Source: GitHub Actions → pilih workflow "Static HTML" (upload folder `public/`).
3. Aplikasi akan live di `https://<username>.github.io/<repo>/`.

### Vercel (full Next.js)

1. Push repo ini ke GitHub.
2. Import repo di [vercel.com/new](https://vercel.com/new) — framework terdeteksi otomatis sebagai Next.js.
3. Tambahkan environment variable `DATABASE_URL` jika memakai Prisma.

## Environment Variables

Salin `.env.example` menjadi `.env` lalu sesuaikan:

| Variable | Contoh | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | `file:./db/custom.db` | connection string SQLite untuk Prisma |

`.env` diabaikan oleh git — jangan pernah commit file ini.

## Catatan

- Riwayat git dimulai dari commit bersih; history lama dibuang karena berisi `.env`
  dan file data personal yang tidak boleh dipublikasikan.
- Data referensi (AKG 2019, TKPI, WHO Z-score) sudah ter-bake di
  `public/assets/js/data-*.js` sehingga aplikasi berjalan offline.
