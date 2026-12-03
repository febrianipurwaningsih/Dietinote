#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Dietinote — uji alur baru:
1. Dewasa normal (tanpa tambahan) — makro dari energi dasar
2. Ibu menyusui (ceklis di Perhitungan Kebutuhan Gizi) — kartu normal + kebutuhan saat ini
3. Ibu hamil — kartu normal + kebutuhan saat ini + PDF rincian
4. Footer bold, penempatan ceklis, PDF export
"""
import http.server, threading, functools, json, os
from playwright.sync_api import sync_playwright

ROOT = "/home/z/my-project/download/dietinote"
SHOT_DIR = "/home/z/my-project/download/preview_dietinote"
PORT = 8127
os.makedirs(SHOT_DIR, exist_ok=True)

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

def clean(page):
    page.evaluate("() => { document.querySelectorAll('#toast-root .toast, #toast-root > *').forEach(t => t.remove()); window.scrollTo(0, 0); }")
    page.wait_for_timeout(250)

SETUP_BASE = r"""
(cfg) => {
  const A = window.Assessment;
  window.App.start("dewasa");
  S.dietisien.nama = "Febriani Purwaningsih, S.Gz"; S.dietisien.kota = "Surabaya";
  S.pasien.nama = cfg.nama; S.pasien.tglLahir = "1992-06-15"; S.pasien.jk = "P";
  S.pasien.telp = "0812-1111-2222"; S.pasien.alamat = "Jl. Kenanga No. 3, Surabaya";
  S.pasien.pekerjaan = "Ibu rumah tangga"; S.pasien.tglKunjungan = "2026-12-03";
  S.pasien.diagnosis = cfg.dx;
  S.antro.bb = cfg.bb; S.antro.tb = cfg.tb; S.antro.hamil = false; S.antro.menyusui = false;
  S.antro.trimester = "1"; S.antro.bbSebelumHamil = null; S.antro.usiaHamil = null;
  S.keb.metode = "mifflin"; S.keb.bbPilihan = "auto"; S.keb.act = 1.2; S.keb.stress = 1.0;
  S.keb.proteinMode = "pct"; S.keb.proteinPct = cfg.p; S.keb.lemakPct = cfg.l; S.keb.tambahan = [];
  S.biokimia = []; S.ttv = { sistolik: null, diastolik: null, rr: null, nadi: null, suhu: null };
  S.fisik = []; S.recall = []; S.ffq = []; S.farmako = [];
  S.ekologi = { aktivitas: "Aktivitas rumah tangga ringan", merokok: false, alkohol: false, edukasi: "belum" };
  A.render();
  Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
  return true;
}
"""

def main():
    httpd = serve()
    url = f"http://127.0.0.1:{PORT}/index.html"
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5, locale="id-ID")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_timeout(500)

        # ---------- 1. footer bold ----------
        foot = page.evaluate("""() => {
          return { welcome: document.querySelector('.welcome-footer b')?.textContent,
                   boldhtml: document.querySelector('.welcome-footer p:nth-child(2) b')?.outerHTML };
        }""")
        print("FOOTER_BOLD:", json.dumps(foot, ensure_ascii=False))

        # ---------- 2. DEWASA NORMAL ----------
        page.evaluate(SETUP_BASE, {"nama": "Ny. Sinta", "dx": "-", "bb": 60, "tb": 155, "p": 20, "l": 25})
        res = page.evaluate("""() => {
          const A = window.Assessment;
          const keb = A.kebutuhan(), mk = A.makroHasil();
          return { energy: keb.energy, energyNormal: keb.energyNormal,
                   protein: mk.protein, lemak: mk.lemak, karbo: mk.karbo,
                   proteinN: mk.proteinN, lemakN: mk.lemakN, karboN: mk.karboN,
                   khPct: mk.khPct, info: mk.info, addE: mk.addE };
        }""")
        print("DEWASA_NORMAL:", json.dumps(res))
        # BMR = 10*60+6.25*155-5*34-161 = 1237.75; TEE = round(1237.75*1.2) = 1485
        assert res["energy"] == 1485 and res["energyNormal"] == 1485, "energi dewasa normal salah"
        # proteinN = r1(1485*0.2/4)=74.3 ; lemakN = r1(1485*0.25/9)=41.3 ; karboN = r1(1485*0.55/4)=204.2
        assert abs(res["proteinN"] - 74.3) < 0.01 and abs(res["lemakN"] - 41.3) < 0.01 and abs(res["karboN"] - 204.2) < 0.01, "makro normal salah"
        assert res["info"] is None, "info seharusnya null (tanpa hamil/menyusui)"
        print("DEWASA_NORMAL: assertions OK")

        # ---------- 3. IBU MENYUSUI (ceklis di Perhitungan Kebutuhan Gizi) ----------
        page.evaluate("""() => {
          document.getElementById('acc-keb').classList.add('open');
          App.go(2);
        }""")
        page.wait_for_timeout(300)
        pos = page.evaluate("""() => {
          return {
            antroMenyusui: !!document.getElementById('antro-menyusui'),
            antroHamil: !!document.getElementById('antro-hamil'),
            kebMenyusui: !!document.getElementById('keb-menyusui'),
            kebMenyusuiVisible: (() => { const el = document.getElementById('keb-menyusui-wrap'); return el && el.offsetParent !== null; })(),
            periodeHidden: (() => { const el = document.getElementById('keb-menyusui-periode'); return el && el.style.display === 'none'; })()
          };
        }""")
        print("MENYUSUI_POSISI:", json.dumps(pos))
        assert pos["antroMenyusui"] is False, "ceklis menyusui masih ada di antro"
        assert pos["antroHamil"] is True, "ceklis hamil hilang dari antro"
        assert pos["kebMenyusui"] is True, "ceklis menyusui tidak ada di keb"
        assert pos["kebMenyusuiVisible"] is True, "baris menyusui tidak tampil saat tidak hamil"
        assert pos["periodeHidden"] is True, "dropdown periode seharusnya tersembunyi sebelum diceklis"

        # klik ceklis menyusui via DOM event
        page.evaluate("""() => {
          const cb = document.getElementById('keb-menyusui');
          cb.checked = true;
          cb.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(250)
        res = page.evaluate("""() => {
          const A = window.Assessment;
          const keb = A.kebutuhan(), mk = A.makroHasil();
          return { energy: keb.energy, energyNormal: keb.energyNormal,
                   proteinN: mk.proteinN, lemakN: mk.lemakN, karboN: mk.karboN,
                   protein: mk.protein, lemak: mk.lemak, karbo: mk.karbo,
                   info: mk.info && mk.info.label, addE: mk.addE, addP: mk.addP, addL: mk.addL, addK: mk.addK,
                   periodeTampil: document.getElementById('keb-menyusui-periode').style.display !== 'none',
                   kartuNormal: !!document.querySelector('#makro-result .result-box:not(.result-current)'),
                   kartuSaatIni: !!document.querySelector('#makro-result .result-current'),
                   teksSaatIni: document.querySelector('#makro-result .result-current-title')?.textContent.trim(),
                   jumlahKartu: document.querySelectorAll('#makro-result .result-box').length };
        }""")
        print("MENYUSUI_HASIL:", json.dumps(res, ensure_ascii=False))
        # menyusui 6 bulan pertama: +330 kkal, +20 P, +2.2 L, +45 KH
        assert res["energyNormal"] == 1485 and res["energy"] == 1815, "energi menyusui salah"
        assert abs(res["protein"] - (74.3 + 20)) < 0.05, f"protein menyusui salah: {res['protein']}"
        assert abs(res["lemak"] - (41.3 + 2.2)) < 0.05, f"lemak menyusui salah: {res['lemak']}"
        assert abs(res["karbo"] - (204.2 + 45)) < 0.05, f"karbo menyusui salah: {res['karbo']}"
        assert res["jumlahKartu"] == 2, "harus ada 2 kartu (normal + saat ini)"
        assert res["kartuSaatIni"] and "Kebutuhan Saat Ini" in res["teksSaatIni"], "kartu kebutuhan saat ini tidak ada"
        print("MENYUSUI: assertions OK")

        # ganti periode ke 6 bulan kedua
        page.evaluate("""() => {
          const sel = document.getElementById('keb-menyusui-pilih');
          sel.value = '2';
          sel.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(200)
        res2 = page.evaluate("""() => { const A = window.Assessment; const k = A.kebutuhan(); return { energy: k.energy, energyNormal: k.energyNormal }; }""")
        print("MENYUSUI_PERIODE2:", json.dumps(res2))
        assert res2["energy"] == 1485 + 400, "tambahan menyusui 6 bulan kedua (+400) salah"
        print("MENYUSUI_PERIODE2: assertions OK")

        # screenshot: kebutuhan gizi dengan menyusui (kembali ke periode 1)
        page.evaluate("""() => {
          const sel = document.getElementById('keb-menyusui-pilih');
          sel.value = '1';
          sel.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(200)
        clean(page)
        page.screenshot(path=f"{SHOT_DIR}/09_menyusui_kebutuhan.png")

        # cek rincian PDF menyusui
        rinc = page.evaluate("""() => {
          Pdf.renderPreview();
          const r = document.querySelector('#preview-shell .rincian');
          return r ? r.innerText : 'NOT FOUND';
        }""")
        print("MENYUSUI_RINCIAN:", " | ".join(rinc.split("\\n")[:16]))
        assert "perhitungan normal" in rinc and "Kebutuhan saat ini" in rinc, "rincian PDF menyusui belum memuat dua tahap"
        assert "1.485 + 330 = 1.815" in rinc.replace("\u00a0", " "), "baris energi menyusui tidak ditemukan"

        # uncheck menyusui, lalu ceklis hamil di antro -> baris menyusui harus hilang
        page.evaluate("""() => {
          const cb = document.getElementById('keb-menyusui');
          cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true}));
          const hb = document.getElementById('antro-hamil');
          hb.checked = true; hb.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(250)
        excl = page.evaluate("""() => {
          const kebWrap = document.getElementById('keb-menyusui-wrap');
          return { menyusuiState: S.antro.menyusui, hamilState: S.antro.hamil,
                   kebWrapHidden: kebWrap && kebWrap.style.display === 'none' };
        }""")
        print("EKSKLUSIF:", json.dumps(excl))
        assert excl["menyusuiState"] is False and excl["hamilState"] is True and excl["kebWrapHidden"] is True, "logika eksklusif hamil/menyusui salah"

        # ---------- 4. IBU HAMIL (T1, skenario gambar 3) ----------
        page.evaluate("""() => {
          S.antro.trimester = '1'; S.antro.bbSebelumHamil = 53; S.antro.usiaHamil = 12; S.antro.bb = 54.5;
          const A = window.Assessment; A.render();
          Object.keys(S.sum).forEach(k => { S.sum[k].dirty = false; A.autoSummary(k); });
        }""")
        page.wait_for_timeout(300)
        res = page.evaluate("""() => {
          const A = window.Assessment;
          const keb = A.kebutuhan(), mk = A.makroHasil();
          return { energy: keb.energy, energyNormal: keb.energyNormal, bmr: keb.bmr,
                   proteinN: mk.proteinN, lemakN: mk.lemakN, karboN: mk.karboN,
                   protein: mk.protein, lemak: mk.lemak, karbo: mk.karbo,
                   info: mk.info && mk.info.label, khPct: mk.khPct,
                   jumlahKartu: document.querySelectorAll('#makro-result .result-box').length };
        }""")
        print("HAMIL_T1:", json.dumps(res))
        # BMR = 10*53+6.25*155-5*35-161 (usia 2026-1991=35) -> cek dinamis
        # protein 20% lemak 25% -> kh 55%
        assert res["jumlahKartu"] == 2, "hamil: harus ada 2 kartu"
        assert res["energy"] == res["energyNormal"] + 180, "tambahan energi T1 (+180) salah"
        assert abs(res["protein"] - (res["proteinN"] + 1.0)) < 0.05, "tambahan protein T1 (+1) salah"
        assert abs(res["lemak"] - (res["lemakN"] + 2.3)) < 0.05, "tambahan lemak T1 (+2.3) salah"
        assert abs(res["karbo"] - (res["karboN"] + 25.0)) < 0.05, "tambahan karbo T1 (+25) salah"
        print("HAMIL_T1: assertions OK")

        clean(page)
        page.screenshot(path=f"{SHOT_DIR}/10_hamil_makro_dua_kartu.png")

        # rincian PDF hamil
        rinc = page.evaluate("""() => {
          Pdf.renderPreview();
          const r = document.querySelector('#preview-shell .rincian');
          return r ? r.innerText : 'NOT FOUND';
        }""")
        print("HAMIL_RINCIAN:", " | ".join(rinc.split("\\n")[:18]))
        assert "Kebutuhan saat ini" in rinc and "perhitungan normal" in rinc, "rincian PDF hamil belum dua tahap"

        # ---------- 5. PDF export dewasa normal ----------
        page.evaluate(SETUP_BASE, {"nama": "Ny. Sinta", "dx": "-", "bb": 60, "tb": 155, "p": 15, "l": 30})
        page.wait_for_timeout(300)
        page.evaluate("() => Pdf._preparePrintRoot()")
        page.pdf(path="/home/z/my-project/download/Contoh_NCP_Dewasa_Dietinote.pdf", format="A4", print_background=True, prefer_css_page_size=True)
        print("PDF dewasa OK")

        # ---------- 6. screenshot welcome (desain baru + bintang) ----------
        page.evaluate("() => { localStorage.clear(); }")
        page.reload(wait_until="load")
        page.wait_for_timeout(600)
        n_stars = page.evaluate("""() => ({
            sparkles: document.querySelectorAll('#starfield .sparkle').length,
            layers: document.querySelectorAll('#starfield .stars-layer').length,
            fontLoaded: document.fonts.check('700 16px "Plus Jakarta Sans"')
        })""")
        print("STARFIELD:", json.dumps(n_stars))
        assert n_stars["sparkles"] == 14 and n_stars["layers"] == 3, "starfield tidak terbentuk"
        page.screenshot(path=f"{SHOT_DIR}/01_welcome.png", full_page=False)
        page.screenshot(path=f"{SHOT_DIR}/11_welcome_full.png", full_page=True)

        if errors:
            print("PAGE ERRORS:", errors)
        ctx.close(); browser.close()
    httpd.shutdown()

if __name__ == "__main__":
    main()
