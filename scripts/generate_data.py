#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate Dietinote data JS files from extracted Dietitudy data."""
import json, re, os

RES = "/home/z/my-project/research"
OUT = "/home/z/my-project/download/dietinote/assets/js"
os.makedirs(OUT, exist_ok=True)

def w(name, js):
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write(js)
    print(f"{name}: {os.path.getsize(path)} bytes")

# ---------- 1. TKPI ----------
tkpi = json.load(open(f"{RES}/tkpi.json", encoding="utf-8"))
w("data-tkpi.js", "/* TKPI 2019 (Kemenkes RI) - 1.146 bahan pangan, data identik dengan menu Cek Kandungan Gizi Dietitudy */\nwindow.TKPI=" + json.dumps(tkpi, ensure_ascii=False, separators=(",", ":")) + ";\n")

# ---------- 2. PAGT terminology ----------
assess = json.load(open(f"{RES}/pagt_assessment.json", encoding="utf-8"))
diag = json.load(open(f"{RES}/pagt_diagnosis.json", encoding="utf-8"))
intv_raw = open(f"{RES}/cT_intervention.js", encoding="utf-8").read()
# build intervention list from raw eval-like via node? simpler: reuse json made earlier
# We already made pagt_intervention.json (code/label undefined) -> rebuild here from raw text
def parse_interventions(raw):
    items = []
    for m in re.finditer(r'\{code:"(NP-[\d.]+|ND-[\d.]+|E-\d|RC-\d)",title:"((?:[^"\\]|\\.)*)",description:"((?:[^"\\]|\\.)*)"\}', raw):
        code, title, desc = m.group(1), m.group(2), m.group(3)
        title = title.replace('\\"', '"')
        desc = desc.replace('\\"', '"')
        items.append({"code": code, "title": title, "description": desc})
    return items
interv = parse_interventions(intv_raw)
pagt = {"assessment": assess, "diagnosis": diag, "intervention": interv}
w("data-pagt.js", "/* Terminologi PAGT (identik dengan Terminology PAGT Dietitudy) */\nwindow.PAGT=" + json.dumps(pagt, ensure_ascii=False, separators=(",", ":")) + ";\n")

# ---------- 3. WHO z-score tables ----------
zs = json.load(open(f"{RES}/who_zscore_tables.json", encoding="utf-8"))
w("data-zscore.js", "/* Tabel WHO z-score (BB/U, PB/U, TB/U, BB/PB, BB/TB, IMT/U, LK/U, LILA/U) - identik PSG Balita Dietitudy */\nwindow.WHO_Z=" + json.dumps(zs, ensure_ascii=False, separators=(",", ":")) + ";\n")

# ---------- 4. AKG 2019 ----------
akg = json.load(open(f"{RES}/akg2019.json", encoding="utf-8"))
w("data-akg.js", "/* AKG 2019 (Permenkes 28/2019) - identik menu AKG 2019 Dietitudy */\nwindow.AKG2019=" + json.dumps(akg, ensure_ascii=False, separators=(",", ":")) + ";\n")

# ---------- 5. Diet materials -> preskripsi diet ----------
def clean_md(s):
    s = s.replace('\\"', '"')
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)
    s = re.sub(r"\*(.+?)\*", r"\1", s)
    s = re.sub(r"`(.+?)`", r"\1", s)
    s = re.sub(r"\[(.+?)\]\((.+?)\)", r"\1", s)
    return s.strip()

def table_row_to_narrative(header, cells):
    cells = [c for c in cells]
    if not any(cells):
        return None
    if len(cells) == 1:
        return f"\u2022 {cells[0]}"
    if len(cells) == 2:
        return f"\u2022 {cells[0]}: {cells[1]}"
    parts = []
    for i in range(1, len(cells)):
        h = header[i] if i < len(header) and header[i] else "Keterangan"
        if cells[i]:
            parts.append(f"{h} {cells[i]}")
    return f"\u2022 {cells[0]} \u2014 " + "; ".join(parts)

def md_to_text(md):
    lines = md.split("\n")
    out, table = [], []
    def flush():
        nonlocal table
        if not table:
            return
        header = table[0]
        for row in table[1:]:
            t = table_row_to_narrative(header, row)
            if t:
                out.append(t)
        table = []
    for line in lines:
        s = line.strip()
        if not s:
            continue
        if s.startswith("|"):
            cells = [clean_md(c) for c in s.strip("|").split("|")]
            if all(re.fullmatch(r"[-: ]*", c) for c in cells):
                continue
            table.append(cells)
            continue
        flush()
        if s.startswith("####"):
            out.append("\u25b8 " + clean_md(s.lstrip("#")))
        elif s.startswith("###"):
            out.append("\u25b8 " + clean_md(s.lstrip("#")))
        elif s.startswith("##"):
            out.append(clean_md(s.lstrip("#")))
        elif s.startswith("- ") or s.startswith("* "):
            out.append("\u2022 " + clean_md(s[2:]))
        elif re.match(r"^\d+[\.\)]\s", s):
            out.append(clean_md(s))
        else:
            out.append(clean_md(s))
    flush()
    return "\n".join(out)

def extract_section(content, keyword):
    """Return text of all '## <keyword>...' sections."""
    lines = content.split("\n")
    out, capturing = [], False
    for line in lines:
        s = line.strip()
        hm = re.match(r"^##\s+(.*)$", s)
        if hm:
            title = hm.group(1).strip()
            if title.lower().startswith(keyword):
                capturing = True
                if title.lower() != keyword and not re.fullmatch(keyword + r"\s*diet\b", title.lower()):
                    out.append("\u25b8 " + clean_md(title))
                continue
            else:
                capturing = False
                continue
        if capturing:
            out.append(line)
    return md_to_text("\n".join(out))

mats = json.load(open(f"{RES}/materials.json", encoding="utf-8"))
diet_cats = {"Gizi Klinik": "dewasa", "Diet dan Terapi Gizi Anak": "anak"}
diets = []
for m in mats:
    if m.get("category") not in diet_cats:
        continue
    title = m["title"]
    if title in ("Interaksi Obat dengan Makanan", "Pangan Fungsional", "Standar Pelayanan Gizi Rumah Sakit", "Bentuk Makanan Rumah Sakit", "Diet pada Penyakit Tiroid"):
        # non-diet / handled elsewhere; keep tiroid? Diet pada Penyakit Tiroid is a diet -> include
        if title != "Diet pada Penyakit Tiroid":
            continue
    tujuan = extract_section(m["content"], "tujuan")
    prinsip = extract_section(m["content"], "prinsip")
    syarat = extract_section(m["content"], "syarat")
    if not (tujuan or prinsip or syarat):
        continue
    diets.append({
        "title": title,
        "category": m["category"],
        "scope": diet_cats[m["category"]],
        "tujuan": tujuan,
        "prinsip": prinsip,
        "syarat": syarat,
    })
diets.sort(key=lambda d: (d["scope"], d["title"]))
w("data-diet.js", "/* Materi diet (Tujuan/Prinsip/Syarat) dari Ruang Belajar Gizi Klinik & Diet dan Terapi Gizi Anak Dietitudy */\nwindow.DIETS=" + json.dumps(diets, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("diets:", len(diets))

# ---------- 6. Biokimia (nilai rujukan klinis standar, dipetakan ke kode BD Dietitudy) ----------
biochem = [
 # Hematologi
 {"id":"hb","bd":"BD-1.10.1","name":"Hemoglobin (Hb)","unit":"g/dL","sex":"L","min":14,"max":17.5,"lowLabel":"Anemia","highLabel":"Polisitemia"},
 {"id":"hb","bd":"BD-1.10.1","name":"Hemoglobin (Hb)","unit":"g/dL","sex":"P","min":12,"max":15.5,"lowLabel":"Anemia","highLabel":"Polisitemia"},
 {"id":"ht","bd":"BD-1.10.2","name":"Hematokrit (Ht)","unit":"%","sex":"L","min":41,"max":53,"lowLabel":"Anemia / Hemokonsentrasi negatif","highLabel":"Polisitemia / Dehidrasi"},
 {"id":"ht","bd":"BD-1.10.2","name":"Hematokrit (Ht)","unit":"%","sex":"P","min":36,"max":46,"lowLabel":"Anemia","highLabel":"Polisitemia / Dehidrasi"},
 {"id":"leuko","name":"Leukosit (WBC)","unit":"/\u00b5L","min":4000,"max":11000,"lowLabel":"Leukopenia","highLabel":"Leukositosis","extra":"Neutrofilia: infeksi bakteri; Limfositosis: infeksi virus"},
 {"id":"tromb","name":"Trombosit (PLT)","unit":"/\u00b5L","min":150000,"max":450000,"lowLabel":"Trombositopenia","highLabel":"Trombositosis"},
 {"id":"eritro","name":"Eritrosit (RBC)","unit":"juta/\u00b5L","sex":"L","min":4.5,"max":5.9,"lowLabel":"Eritropenia","highLabel":"Eritrositosis"},
 {"id":"eritro","name":"Eritrosit (RBC)","unit":"juta/\u00b5L","sex":"P","min":4.0,"max":5.2,"lowLabel":"Eritropenia","highLabel":"Eritrositosis"},
 {"id":"mcv","bd":"BD-1.10.3","name":"MCV (Mean Corpuscular Volume)","unit":"fL","min":80,"max":96,"lowLabel":"Mikrositer (mis. anemia defisiensi besi)","highLabel":"Makrositer (mis. anemia def. B12/folat)"},
 {"id":"mch","name":"MCH","unit":"pg","min":27,"max":31,"lowLabel":"Hipokrom","highLabel":"Hiperkrom"},
 {"id":"mchc","name":"MCHC","unit":"g/dL","min":32,"max":36,"lowLabel":"Hipokrom","highLabel":"Hiperkrom"},
 {"id":"rdw","bd":"BD-1.10.5","name":"RDW (Red cell Distribution Width)","unit":"%","min":11.5,"max":14.5,"lowLabel":"Homogenitas eritrosit tinggi","highLabel":"Anisositosis (variasi ukuran eritrosit)"},
 {"id":"led","name":"LED (Laju Endap Darah)","unit":"mm/jam","sex":"L","min":0,"max":15,"lowLabel":"Normal","highLabel":"Proses inflamasi/infeksi aktif"},
 {"id":"led","name":"LED (Laju Endap Darah)","unit":"mm/jam","sex":"P","min":0,"max":20,"lowLabel":"Normal","highLabel":"Proses inflamasi/infeksi aktif"},
 # Glukosa & endokrin
 {"id":"gdp","bd":"BD-1.5.1","name":"Glukosa Darah Puasa (GDP)","unit":"mg/dL","min":70,"max":99,"lowLabel":"Hipoglikemia (<70 mg/dL)","highLabel":"Hiperglikemia","ranges":[{"max":69,"label":"Hipoglikemia"},{"min":70,"max":99,"label":"Normal"},{"min":100,"max":125,"label":"Pra-diabetes (GDP 100\u2013125)"},{"min":126,"label":"Memenuhi kriteria DM (GDP \u2265126, konfirmasi diperlukan)"}]},
 {"id":"gdpp","name":"Glukosa 2 Jam Post Prandial (GD2PP)","unit":"mg/dL","min":70,"max":139,"lowLabel":"Hipoglikemia","highLabel":"Hiperglikemia","ranges":[{"max":69,"label":"Hipoglikemia"},{"min":70,"max":139,"label":"Normal"},{"min":140,"max":199,"label":"Toleransi glukosa terganggu (140\u2013199)"},{"min":200,"label":"Memenuhi kriteria DM (\u2265200)"}]},
 {"id":"gda","bd":"BD-1.5.2","name":"Glukosa Darah Acak (GDA)","unit":"mg/dL","min":70,"max":139,"lowLabel":"Hipoglikemia","highLabel":"Hiperglikemia","ranges":[{"max":69,"label":"Hipoglikemia"},{"min":70,"max":139,"label":"Normal"},{"min":140,"max":199,"label":"Hiperglikemia ringan\u2013sedang"},{"min":200,"label":"Hiperglikemia berat / kemungkinan DM bila ada gejala"}]},
 {"id":"hba1c","bd":"BD-1.5.3","name":"HbA1c","unit":"%","min":4,"max":5.6,"lowLabel":"Kemungkinan anemia/hemolisis memengaruhi hasil","highLabel":"Glikasi berlebih","ranges":[{"max":5.6,"label":"Normal"},{"min":5.7,"max":6.4,"label":"Pra-diabetes (5,7\u20136,4%)"},{"min":6.5,"label":"Memenuhi kriteria DM (\u22656,5%)"}]},
 {"id":"tsh","bd":"BD-1.5.9","name":"TSH (Thyroid Stimulating Hormone)","unit":"mIU/L","min":0.4,"max":4.0,"lowLabel":"Hipertiroidisme (TSH rendah)","highLabel":"Hipotiroidisme (TSH tinggi)"},
 {"id":"ft4","bd":"BD-1.5.9","name":"Free T4 (FT4)","unit":"ng/dL","min":0.8,"max":1.8,"lowLabel":"Hipotiroidisme","highLabel":"Hipertiroidisme"},
 {"id":"kortisol","bd":"BD-1.5.7","name":"Kortisol Pagi (08.00)","unit":"\u00b5g/dL","min":6.2,"max":19.4,"lowLabel":"Insufisiensi adrenal","highLabel":"Hiperkortisolisme (Cushing)"},
 # Lipid
 {"id":"koltot","bd":"BD-1.7.1","name":"Kolesterol Total","unit":"mg/dL","min":0,"max":199,"lowLabel":"\u2014","highLabel":"Hiperkolesterolemia","ranges":[{"max":199,"label":"Normal (<200)"},{"min":200,"max":239,"label":"Borderline tinggi (200\u2013239)"},{"min":240,"label":"Tinggi (\u2265240)"}]},
 {"id":"ldl","bd":"BD-1.7.3","name":"Kolesterol LDL","unit":"mg/dL","min":0,"max":99,"lowLabel":"\u2014","highLabel":"LDL tinggi","ranges":[{"max":99,"label":"Optimal (<100)"},{"min":100,"max":129,"label":"Mendekati optimal (100\u2013129)"},{"min":130,"max":159,"label":"Borderline tinggi (130\u2013159)"},{"min":160,"max":189,"label":"Tinggi (160\u2013189)"},{"min":190,"label":"Sangat tinggi (\u2265190)"}]},
 {"id":"hdl","bd":"BD-1.7.2","name":"Kolesterol HDL","unit":"mg/dL","sex":"L","min":40,"max":70,"lowLabel":"HDL rendah (risiko kardiovaskular)","highLabel":"HDL tinggi (protektif)"},
 {"id":"hdl","bd":"BD-1.7.2","name":"Kolesterol HDL","unit":"mg/dL","sex":"P","min":50,"max":80,"lowLabel":"HDL rendah (risiko kardiovaskular)","highLabel":"HDL tinggi (protektif)"},
 {"id":"tg","bd":"BD-1.7.7","name":"Trigliserida (TG)","unit":"mg/dL","min":0,"max":149,"lowLabel":"\u2014","highLabel":"Hipertrigliseridemia","ranges":[{"max":149,"label":"Normal (<150)"},{"min":150,"max":199,"label":"Borderline tinggi (150\u2013199)"},{"min":200,"max":499,"label":"Tinggi (200\u2013499)"},{"min":500,"label":"Sangat tinggi (\u2265500)"}]},
 # Ginjal & elektrolit
 {"id":"ureum","bd":"BD-1.2.1","name":"Ureum (BUN)","unit":"mg/dL","min":10,"max":40,"lowLabel":"Penurunan sintesis protein hati","highLabel":"Azotemia (prarenal/renal/postrenal)"},
 {"id":"kreat","bd":"BD-1.2.2","name":"Kreatinin Serum","unit":"mg/dL","sex":"L","min":0.7,"max":1.3,"lowLabel":"Massa otot rendah","highLabel":"Gangguan fungsi ginjal"},
 {"id":"kreat","bd":"BD-1.2.2","name":"Kreatinin Serum","unit":"mg/dL","sex":"P","min":0.6,"max":1.1,"lowLabel":"Massa otot rendah","highLabel":"Gangguan fungsi ginjal"},
 {"id":"asurat","name":"Asam Urat","unit":"mg/dL","sex":"L","min":3.4,"max":7.0,"lowLabel":"Hipurisemia","highLabel":"Hiperurisemia"},
 {"id":"asurat","name":"Asam Urat","unit":"mg/dL","sex":"P","min":2.4,"max":6.0,"lowLabel":"Hipurisemia","highLabel":"Hiperurisemia"},
 {"id":"egfr","bd":"BD-1.2.4","name":"eGFR (Laju Filtrasi Glomerulus)","unit":"mL/menit/1,73m\u00b2","min":90,"max":120,"lowLabel":"Penurunan fungsi ginjal","highLabel":"\u2014","ranges":[{"min":90,"label":"Normal (\u226590)"},{"min":60,"max":89,"label":"Penurunan ringan (G2, 60\u201389)"},{"min":30,"max":59,"label":"Penurunan sedang (G3a\u20133b, 30\u201359)"},{"min":15,"max":29,"label":"Gagal ginjal berat (G4, 15\u201329)"},{"max":14,"label":"Gagal ginjal stadium akhir (G5, <15)"}]},
 {"id":"na","bd":"BD-1.2.5","name":"Natrium (Na)","unit":"mEq/L","min":135,"max":145,"lowLabel":"Hiponatremia","highLabel":"Hipernatremia"},
 {"id":"k","bd":"BD-1.2.7","name":"Kalium (K)","unit":"mEq/L","min":3.5,"max":5.1,"lowLabel":"Hipokalemia","highLabel":"Hiperkalemia"},
 {"id":"cl","bd":"BD-1.2.6","name":"Klorida (Cl)","unit":"mEq/L","min":96,"max":106,"lowLabel":"Hipokloremia","highLabel":"Hiperkloremia"},
 {"id":"ca","bd":"BD-1.2.9","name":"Kalsium Serum (Ca)","unit":"mg/dL","min":8.5,"max":10.5,"lowLabel":"Hipokalsemia","highLabel":"Hiperkalsemia"},
 {"id":"p","bd":"BD-1.2.11","name":"Fosfor (P)","unit":"mg/dL","min":2.5,"max":4.5,"lowLabel":"Hipofosfatemia","highLabel":"Hiperfosfatemia"},
 {"id":"mg","bd":"BD-1.2.8","name":"Magnesium (Mg)","unit":"mg/dL","min":1.6,"max":2.6,"lowLabel":"Hipomagnesemia","highLabel":"Hipermagnesemia"},
 # Hati
 {"id":"bili","bd":"BD-1.4.6","name":"Bilirubin Total","unit":"mg/dL","min":0.2,"max":1.2,"lowLabel":"\u2014","highLabel":"Hiperbilirubinemia (ikterus bila >2,5\u20133)"},
 {"id":"bilid","name":"Bilirubin Direk (Konjugasi)","unit":"mg/dL","min":0,"max":0.3,"lowLabel":"\u2014","highLabel":"Ikterus obstruktif / kolestasis"},
 {"id":"sgot","bd":"BD-1.4.3","name":"SGOT (AST)","unit":"U/L","min":10,"max":35,"lowLabel":"\u2014","highLabel":"Kerusakan sel hati / miokard"},
 {"id":"sgpt","bd":"BD-1.4.2","name":"SGPT (ALT)","unit":"U/L","min":10,"max":40,"lowLabel":"\u2014","highLabel":"Kerusakan sel hati"},
 {"id":"alp","bd":"BD-1.4.1","name":"Fosfatase Alkalin (ALP)","unit":"U/L","min":40,"max":130,"lowLabel":"\u2014","highLabel":"Kolestasis / gangguan tulang"},
 {"id":"ggt","bd":"BD-1.4.4","name":"GGT (Gamma GT)","unit":"U/L","sex":"L","min":10,"max":71,"lowLabel":"\u2014","highLabel":"Kolestasis / kerusakan hati (alkohol, obat)"},
 {"id":"ggt","bd":"BD-1.4.4","name":"GGT (Gamma GT)","unit":"U/L","sex":"P","min":6,"max":42,"lowLabel":"\u2014","highLabel":"Kolestasis / kerusakan hati"},
 {"id":"alb","bd":"BD-1.11.1","name":"Albumin Serum","unit":"g/dL","min":3.5,"max":5.2,"lowLabel":"Hipoalbuminemia (malnutrisi/protein losing state)","highLabel":"Hiperalbuminemia (dehidrasi)"},
 {"id":"prot","name":"Protein Total","unit":"g/dL","min":6.4,"max":8.3,"lowLabel":"Hipoproteinemia","highLabel":"Hiperproteinemia"},
 {"id":"prealb","bd":"BD-1.11.2","name":"Prealbumin (Transtiretin)","unit":"mg/dL","min":20,"max":40,"lowLabel":"Defisiensi protein (marker cepat)","highLabel":"\u2014"},
 {"id":"amonia","bd":"BD-1.4.7","name":"Amonia Serum","unit":"\u00b5mol/L","min":11,"max":51,"lowLabel":"\u2014","highLabel":"Hiperamonemia (ensefalopati hepatik)"},
 # Inflamasi & protein status
 {"id":"crp","bd":"BD-1.6.1","name":"CRP (C-Reactive Protein)","unit":"mg/L","min":0,"max":5,"lowLabel":"\u2014","highLabel":"Proses inflamasi/infeksi akut"},
 {"id":"feritin","bd":"BD-1.10.10","name":"Ferritin","unit":"ng/mL","sex":"L","min":30,"max":400,"lowLabel":"Defisiensi zat besi (cadangan besi habis)","highLabel":"Kelebihan zat besi / inflamasi"},
 {"id":"feritin","bd":"BD-1.10.10","name":"Ferritin","unit":"ng/mL","sex":"P","min":13,"max":150,"lowLabel":"Defisiensi zat besi (cadangan besi habis)","highLabel":"Kelebihan zat besi / inflamasi"},
 {"id":"besi","bd":"BD-1.10.11","name":"Besi Serum","unit":"\u00b5g/dL","sex":"L","min":65,"max":175,"lowLabel":"Defisiensi besi","highLabel":"Kelebihan besi / hemokromatosis"},
 {"id":"besi","bd":"BD-1.10.11","name":"Besi Serum","unit":"\u00b5g/dL","sex":"P","min":50,"max":170,"lowLabel":"Defisiensi besi","highLabel":"Kelebihan besi"},
 {"id":"tibc","bd":"BD-1.10.12","name":"TIBC (Total Iron Binding Capacity)","unit":"\u00b5g/dL","min":250,"max":450,"lowLabel":"Anemia penyakit kronis","highLabel":"Defisiensi besi (TIBC meningkat)"},
 {"id":"transferin","bd":"BD-1.11.3","name":"Transferrin","unit":"mg/dL","min":200,"max":360,"lowLabel":"Malnutrisi protein / anemia penyakit kronis","highLabel":"Defisiensi besi"},
 # Vitamin
 {"id":"b12","bd":"BD-1.10.6","name":"Vitamin B12","unit":"pg/mL","min":200,"max":900,"lowLabel":"Defisiensi B12 (anemia megaloblastik)","highLabel":"Kelebihan (umumnya tidak toksik)"},
 {"id":"folat","bd":"BD-1.10.8","name":"Asam Folat","unit":"ng/mL","min":3,"max":17,"lowLabel":"Defisiensi folat (anemia megaloblastik)","highLabel":"\u2014"},
 {"id":"vitd","bd":"BD-1.13.3","name":"Vitamin D (25-OH)","unit":"ng/mL","min":30,"max":100,"lowLabel":"Defisiensi vit. D (<20) / insufisiensi (20\u201329)","highLabel":"Potensi toksisitas (>100)"},
 # Koagulasi
 {"id":"inr","bd":"BD-1.4.11","name":"INR","unit":"","min":0.8,"max":1.2,"lowLabel":"\u2014","highLabel":"Risiko perdarahan (koagulasi memanjang)"},
 {"id":"aptt","bd":"BD-1.4.10","name":"APTT","unit":"detik","min":25,"max":35,"lowLabel":"Kecenderungan trombosis","highLabel":"Risiko perdarahan"},
 {"id":"ddimer","name":"D-Dimer","unit":"\u00b5g/mL FEU","min":0,"max":0.5,"lowLabel":"\u2014","highLabel":"Kemungkinan trombosis aktif"},
]
w("data-biokimia.js", "/* Nilai rujukan biokimia klinis standar (dipetakan ke kode BD PAGT Dietitudy). Nilai rujukan dapat berbeda antar laboratorium. */\nwindow.BIOCHEM=" + json.dumps(biochem, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("biochem params:", len(biochem))

# ---------- 7. Interaksi obat-makanan ----------
drugs = [
 {"kelas":"Parasetamol (asetaminofen)","golongan":"Analgesik-antipiretik","generik":["parasetamol","paracetamol","acetaminophen","panadol","bodrex","sanmol"],"interaksi":"Konsumsi bersama makanan menurunkan risiko iritasi lambung; alkohol dan puasa meningkatkan risiko toksisitas hati.","gizi":"Hindari alkohol; batasi durasi penggunaan; asupan makanan tetap teratur."},
 {"kelas":"Suplemen zink","golongan":"Suplemen mineral","generik":["zink","zinc","seng","zinc picolinate"],"interaksi":"Menghambat absorpsi tembaga dan zat besi bila dikonsumsi bersamaan dalam jangka panjang.","gizi":"Pisahkan 2 jam dari suplemen besi; zink + vitamin C pada infeksi (mis. diare anak 10-20 mg/hari, 10-14 hari) sesuai anjuran."},
 {"kelas":"Metformin","golongan":"Antidiabetik oral (biguanid)","generik":["metformin","glucophage","fortamet"],"interaksi":"Absorpsi vitamin B12 dan folat menurun pada penggunaan jangka panjang. Konsumsi bersama makanan menurunkan gangguan lambung.","gizi":"Pantau status B12 (risiko defisiensi pada penggunaan >2 tahun); pertimbangkan suplementasi B12 dan asam folat."},
 {"kelas":"Sulfonilurea (glibenklamid, glipizid)","golongan":"Antidiabetik oral (secretagogue)","generik":["glibenklamid","glimepirip","glipizid","gliclazide","daonil","amaryl"],"interaksi":"Alkohol meningkatkan risiko hipoglikemia (efek disulfiram). Konsumsi bersama makanan untuk mengurangi hipoglikemia.","gizi":"Waktu makan teratur penting; edukasi tanda hipoglikemia."},
 {"kelas":"Insulin","golongan":"Antidiabetik (hormon)","generik":["insulin","novorapid","lantus","humulin","actrapid","mixtard"],"interaksi":"Asupan karbohidrat harus sesuai jadwal suntikan; alkohol dapat menyebabkan hipoglikemia berat.","gizi":"Konsistensi asupan karbohidrat tiap makan; hitung KH (food exchange) sesuai dosis."},
 {"kelas":"Statin (simvastatin, atorvastatin)","golongan":"Penurun lipid","generik":["simvastatin","atorvastatin","rosuvastatin","pravastatin","crestor","lipitor","zocor"],"interaksi":"Jus grapefruit menghambat CYP3A4 sehingga kadar obat meningkat (risiko miopati/rabdomiolisis). Hindari grapefruit dan suplemen red yeast rice.","gizi":"Batasi grapefruit; beri diet rendah lemak jenuh sebagai terapi komplementer."},
 {"kelas":"Fibrat (gemfibrozil, fenofibrate)","golongan":"Penurun lipid","generik":["gemfibrozil","fenofibrate","bezafibrate"],"interaksi":"Dapat meningkatkan efek hipoglikemik bila dikombinasi dengan antidiabetik; konsumsi bersama makanan.","gizi":"Diet rendah lemak dan modifikasi gaya hidup tetap diperlukan."},
 {"kelas":"Orlistat","golongan":"Anti-obesitas (penghambat lipase)","generik":["orlistat","xenical"],"interaksi":"Menghambat absorpsi lemak; defisiensi vitamin larut lemak (A, D, E, K) bila tidak disuplementasi.","gizi":"Suplemen multivitamin larut lemak dianjurkan diminum 2 jam sebelum/ sesudah orlistat."},
 {"kelas":"ACE Inhibitor (kaptopril, ramipril)","golongan":"Antihipertensi","generik":["kaptopril","ramipril","lisinopril","enalapril","captopril"],"interaksi":"Diet tinggi kalium + penghambat ACE dapat menyebabkan hiperkalemia. Garam pengganti (KCl) harus dihindari.","gizi":"Pantau kalium serum; hindari garam rendah natrium berbahan kalium."},
 {"kelas":"ARB (valsartan, losartan)","golongan":"Antihipertensi","generik":["valsartan","losartan","candesartan","irbesartan","diovan"],"interaksi":"Risiko hiperkalemia bila asupan kalium berlebihan (mis. suplemen K).","gizi":"Pantau kalium; diet DASH disesuaikan kondisi ginjal."},
 {"kelas":"Diuretik thiazid (hidroklortiazid)","golongan":"Antihipertensi/diuretik","generik":["hidroklortiazid","hctz","hydrochlorothiazide"],"interaksi":"Meningkatkan ekskresi kalium, magnesium, dan natrium; hipokalemia bila asupan K rendah.","gizi":"Perbanyak sumber K-Mg (pisang, bayam, alpukat) atau suplemen sesuai anjuran."},
 {"kelas":"Diuretik kuat (furosemid)","golongan":"Diuretik loop","generik":["furosemid","lasix"],"interaksi":"Ekskresi kalium, magnesium, zink, dan tiamin meningkat.","gizi":"Monitor elektrolit; asupan makanan kaya K (jika tidak kontraindikasi); suplementasi tiamin pada pasien CHF berat."},
 {"kelas":"Spironolakton","golongan":"Diuretik hemat kalium","generik":["spironolakton","aldactone"],"interaksi":"Risiko hiperkalemia dengan diet tinggi kalium atau garam pengganti.","gizi":"Batasi sumber kalium tinggi; pantau K serum dan fungsi ginjal."},
 {"kelas":"Warfarin","golongan":"Antikoagulan","generik":["warfarin","coumadin"],"interaksi":"Asupan vitamin K yang bervariasi (sayuran hijau) memengaruhi INR. Alkohol, bawang putih, ginkgo, dan cranberry meningkatkan risiko perdarahan.","gizi":"Jaga asupan vitamin K KONSISTEN (tidak perlu dihindari total); edukasi daftar makanan tinggi vit K (bayam, kangkung, brokoli)."},
 {"kelas":"Asam asetilsalisilat (aspirin)","golongan":"Antiplatelet/analgesik","generik":["aspirin","asam asetilsalisilat","cardioaspirin","aspilet"],"interaksi":"Konsumsi bersama makanan menurunkan iritasi lambung; alkohol meningkatkan risiko perdarahan GI.","gizi":"Hindari alkohol; makan sebelum minum obat."},
 {"kelas":"Clopidogrel","golongan":"Antiplatelet","generik":["clopidogrel","plavix"],"interaksi":"Jus grapefruit dapat mengurangi efektivitas; omeprazole mengurangi aktivasi obat.","gizi":"Hindari grapefruit; diskusikan penggunaan PPI bersama dokter."},
 {"kelas":"PPI (omeprazole, pantoprazol)","golongan":"Penghambat pompa proton","generik":["omeprazole","pantoprazol","lansoprazole","esomeprazole","esomeprazol","maag","nexium","contuloc"],"interaksi":"Menurunkan keasaman lambung sehingga absorpsi vitamin B12, kalsium karbonat, dan zat besi non-heme menurun.","gizi":"Pantau B12 dan kalsium pada penggunaan jangka panjang; kalsium sitrat lebih disukai (tidak butuh lingkungan asam)."},
 {"kelas":"Antasida (magnesium hidroksida, Al(OH)3)","golongan":"Antasida","generik":["antasida","hydrotalcite","maalox"],"interaksi":"Mengikat zat besi, kalsium, dan fosfat; menurunkan absorpsi. Susu/alkali menyebabkan sindrom susu-alkali (hiperkalsemia).","gizi":"Pisahkan 2 jam dari suplemen besi/kalsium."},
 {"kelas":"Tetrasiklin","golongan":"Antibiotik","generik":["tetrasiklin","tetracycline","doxycycline"],"interaksi":"Susu, kalsium, besi, dan magnesium membentuk khelat sehingga absorpsi obat menurun drastis.","gizi":"Konsumsi obat 1 jam sebelum/2 jam sesudah makanan/suplemen mineral."},
 {"kelas":"Kuinolon (siprofloksasin)","golongan":"Antibiotik","generik":["siprofloksasin","ciprofloxacin","levofloxacin","ofloxacin","ofloksasin"],"interaksi":"Susu dan produk kalsium menurunkan absorpsi; kafein menumpuk (obat menghambat metabolisme kafein).","gizi":"Pisahkan dari produk kaya kalsium/Fe 2 jam; batasi kopi dan teh."},
 {"kelas":"Isoniazid","golongan":"Antituberkulosis","generik":["isoniazid","inh"],"interaksi":"Keju/makanan kaya tiramin dapat memicu krisis hipertensi; defisiensi B6 (pirodoksin) pada penggunaan lama. Konsumsi dengan lambung kosong.","gizi":"Suplementasi vitamin B6 25\u201350 mg/hari; hindari keju tua dan ikan kaleng (tiramin)."},
 {"kelas":"Rifampisin","golongan":"Antituberkulosis","generik":["rifampisin","rifampicin"],"interaksi":"Menurunkan efektivitas obat lain (induksi enzim hati); minum saat lambung kosong; dapat mengganggu penyerapan beberapa nutrisi.","gizi":"Jadwal makan teratur; pantau status gizi karena TB meningkatkan kebutuhan energi-protein."},
 {"kelas":"Ketokonazol / antijamur azol","golongan":"Antijamur","generik":["ketokonazol","ketoconazole","fluconazole","fluconazol","itrakonazol"],"interaksi":"Butuh lingkungan asam lambung untuk absorpsi (jangan bersama PPI/antasida); jus grapefruit meningkatkan kadar obat.","gizi":"Konsumsi dengan minuman asam (jus jeruk) bila lambung hipoasid; hindari grapefruit."},
 {"kelas":"Levodopa (Parkinson)","golongan":"Antiparkinson","generik":["levodopa","sinemet","madopar","carbidopa"],"interaksi":"Protein/asam amino bersaing dengan transport levodopa di usus (absorpsi menurun); pyridoxine (B6) dosis tinggi mengurangi efektivitas.","gizi":"Redistribusi protein: konsentrasikan asupan protein di akhir hari; obat diminum 30\u201360 menit sebelum makan."},
 {"kelas":"Levotiroksin","golongan":"Hormon tiroid","generik":["levotiroksin","levothyroxine","euthyrox","thyroxine","eltroxin"],"interaksi":"Kalsium, besi, kedelai, dan kopi menurunkan absorpsi. Minum 30\u201360 menit sebelum sarapan dengan air putih.","gizi":"Pisahkan suplemen Ca/Fe minimal 4 jam; konsistensi asupan kedelai."},
 {"kelas":"Antiepilepsi (fenitoin, karbamazepin, valproat)","golongan":"Antikonvulsan","generik":["fenitoin","phenytoin","karbamazepin","carbamazepine","valproat","valproic","depakote","tegretol"],"interaksi":"Meningkatkan katabolisme vitamin D dan kalsium (risiko osteomalasia); valproat meningkatkan berat badan; fenitoin memengaruhi folat.","gizi":"Pantau vit. D dan kalsium; suplementasi folat (perhatikan interaksi dengan fenitoin)."},
 {"kelas":"Kortikosteroid (prednison, deksametason)","golongan":"Kortikosteroid","generik":["prednison","prednisolone","deksametason","dexamethasone","methylprednisolone","metilprednisolon"],"interaksi":"Meningkatkan glukosa darah (risiko DM steroid), retensi natrium/air, dan ekskresi kalium-kalsium; dapat meningkatkan nafsu makan.","gizi":"Batasi garam dan gula; perbanyak K dan Ca (jika tidak kontraindikasi); monitor gula darah dan berat badan."},
 {"kelas":"NSAID (ibuprofen, diklofenak)","golongan":"Antiinflamasi nonsteroid","generik":["ibuprofen","diklofenak","diclofenac","mefenamic","naproxen","naproksen","ketorolac"],"interaksi":"Konsumsi bersama makanan menurunkan risiko gastritis; alkohol meningkatkan risiko perdarahan lambung.","gizi":"Makan sebelum minum obat; hindari alkohol."},
 {"kelas":"Allopurinol","golongan":"Antihiperurisemia","generik":["allopurinol","zyloprim"],"interaksi":"Diet tinggi purin mengurangi efektivitas terapi; banyak cairan membantu mencegah batu ginjal.","gizi":"Diet rendah purin + air 2\u20133 L/hari (jika tidak kontraindikasi cairan)."},
 {"kelas":"Digoksin","golongan":"Antiaritmia / inotropik","generik":["digoksin","digoxin"],"interaksi":"Hipokalemia memperparah toksisitas digoksin; serat tinggi dalam jumlah besar menurunkan absorpsi.","gizi":"Jaga kadar kalium stabil; pisahkan obat dari makanan berserat tinggi (2 jam)."},
 {"kelas":"Kolestiramin","golongan":"Penurun lipid (bile acid sequestrant)","generik":["kolestiramin","cholestyramine"],"interaksi":"Mengikat asam empedu dan lemak sehingga menurunkan absorpsi vitamin A, D, E, K dan asam lemak.","gizi":"Suplementasi vitamin larut lemak; pisahkan 4\u20136 jam dari obat lain."},
 {"kelas":"Metotreksat","golongan":"Antineoplastik / imunosupresan","generik":["metotreksat","methotrexate"],"interaksi":"Menurunkan absorpsi folat; alkohol dan kafein meningkatkan toksisitas hati.","gizi":"Suplementasi asam folat sesuai anjuran; hindari alkohol."},
 {"kelas":"Suplemen zat besi","golongan":"Suplemen mineral","generik":["ferrous","ferro","besi","iron","sulfas ferosus","sangobion"],"interaksi":"Teh, kopi, dan kalsium menurunkan absorpsi besi non-heme; vitamin C meningkatkan absorpsi hingga 2\u20133x.","gizi":"Konsumsi besi bersama sumber vitamin C (jeruk, jambu); hindari teh/kopi 1 jam sekitar dosis."},
 {"kelas":"Suplemen kalsium","golongan":"Suplemen mineral","generik":["kalsium","calcium","kalk","osteocal"],"interaksi":"Menghambat absorpsi besi dan zink bila diminum bersamaan.","gizi":"Pisahkan dari suplemen besi 2 jam."},
 {"kelas":"Dietilkarbamazin / antelmintik","golongan":"Antiparasit","generik":["dietilkarbamazin","albendazole","albendazol","mebendazole"],"interaksi":"Konsumsi bersama makanan berlemak meningkatkan absorpsi albendazol.","gizi":"Minum bersama makanan berlemak untuk albendazol."},
 {"kelas":"Antihistamin (loratadin, siproheptadin)","golongan":"Antihistamin","generik":["loratadin","cetirizine","cetirizin","ciproheptadine","sipropheptadin","stimgrip","apetin"],"interaksi":"Siproheptadin merangsang nafsu makan (penambahan BB); antihistamin klasik menyebabkan mulut kering.","gizi":"Pantau berat badan pada siproheptadin; jaga hidrasi."},
]
w("data-obat.js", "/* Database interaksi obat-makanan (merujuk materi Interaksi Obat dengan Makanan Dietitudy dan referensi interaksi obat standar) */\nwindow.DRUGS=" + json.dumps(drugs, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("drugs:", len(drugs))
print("ALL DATA FILES GENERATED")
