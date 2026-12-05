/* =====================================================================
   Dietinote — ui.js : helper UI generik (modal, toast, search, dsb.)
===================================================================== */
"use strict";

const UI = {
  esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  $(sel, root){ return (root || document).querySelector(sel); },
  $$(sel, root){ return Array.from((root || document).querySelectorAll(sel)); },

  toast(msg, ok){
    const root = document.getElementById("toast-root");
    const t = document.createElement("div");
    t.className = "toast" + (ok ? " ok" : "");
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 320); }, 2600);
  },

  /* ---------- Modal ---------- */
  modal({ title, bodyHTML, footHTML, wide, onOpen }){
    this.closeModal();
    const root = document.getElementById("modal-root");
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal" ${wide ? 'style="max-width:900px"' : ""}>
        <div class="modal-head">
          <h3>${title}</h3>
          <button class="close" type="button" aria-label="Tutup">\u00d7</button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
        ${footHTML ? `<div class="modal-foot">${footHTML}</div>` : ""}
      </div>`;
    root.appendChild(overlay);
    overlay.addEventListener("mousedown", e => { if (e.target === overlay) UI.closeModal(); });
    overlay.querySelector(".close").addEventListener("click", () => UI.closeModal());
    document.addEventListener("keydown", UI._escListener);
    if (onOpen) onOpen(overlay);
    return overlay;
  },
  _escListener(e){ if (e.key === "Escape") UI.closeModal(); },
  closeModal(){
    const root = document.getElementById("modal-root");
    root.innerHTML = "";
    document.removeEventListener("keydown", UI._escListener);
  },

  /* ---------- Search dropdown (dapat diklik: tombol caret + posisi tetap di bawah input) ---------- */
  attachSearch(inputEl, options, onPick, render){
    /* options: array; render(opt) -> {label, sub} */
    let resultsEl = null;

    /* bungkus input dalam .combo dan tambahkan tombol caret agar terlihat bisa diklik */
    if (!inputEl.closest(".combo")){
      const wrap = document.createElement("span");
      wrap.className = "combo";
      inputEl.insertAdjacentElement("beforebegin", wrap);
      wrap.appendChild(inputEl);
      const caret = document.createElement("button");
      caret.type = "button";
      caret.className = "combo-caret";
      caret.setAttribute("aria-label", "Buka daftar pilihan");
      caret.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16 6 10l1.4-1.4L12 13.2l4.6-4.6L18 10Z" fill="currentColor"/></svg>`;
      wrap.appendChild(caret);
      inputEl.style.paddingRight = "34px";
    }

    const repos = () => {
      if (!resultsEl) return;
      const r = inputEl.getBoundingClientRect();
      resultsEl.style.left = Math.max(8, Math.round(r.left)) + "px";
      resultsEl.style.width = Math.round(r.width) + "px";
      /* bila ruang di bawah input kurang (mis. input di dasar layar),
         buka daftar ke ATAS input agar hasil pencarian tetap terlihat */
      const vh = window.innerHeight;
      const h = Math.min(resultsEl.offsetHeight || 260, 260);
      let top = Math.round(r.bottom + 5);
      if (top + h > vh - 8) top = Math.max(8, Math.round(r.top - h - 5));
      resultsEl.style.top = top + "px";
    };
    const close = () => {
      if (resultsEl){
        resultsEl.remove();
        resultsEl = null;
        window.removeEventListener("scroll", repos, true);
        window.removeEventListener("resize", repos);
      }
    };
    const open = (filter) => {
      close();
      const q = (filter || "").toLowerCase().trim();
      let list = options;
      if (q){
        const terms = q.split(/\s+/).filter(Boolean);
        list = options.filter(o => {
          const hay = (o.code + " " + (o.label || o.title || o.name || "")).toLowerCase();
          return terms.every(t => hay.includes(t));
        });
        /* bila nilai saat ini tidak ditemukan, tetap tampilkan seluruh daftar */
        if (!list.length) list = options;
      }
      if (!list.length) return;
      list = list.slice(0, 60);
      resultsEl = document.createElement("div");
      resultsEl.className = "search-results";
      for (const opt of list){
        const b = document.createElement("button");
        b.type = "button";
        b.className = "search-item";
        const r = render ? render(opt) : { label: `${opt.code} \u2014 ${opt.label}`, sub: "" };
        b.innerHTML = `<div>${UI.esc(r.label)}</div>${r.sub ? `<small>${UI.esc(r.sub)}</small>` : ""}`;
        b.addEventListener("mousedown", e => { e.preventDefault(); close(); onPick(opt); });
        resultsEl.appendChild(b);
      }
      document.body.appendChild(resultsEl);
      resultsEl.style.position = "fixed";
      resultsEl.style.zIndex = "300";
      repos();
      window.addEventListener("scroll", repos, true);
      window.addEventListener("resize", repos);
    };
    inputEl.addEventListener("input", () => open(inputEl.value));
    inputEl.addEventListener("focus", () => open(inputEl.value));
    inputEl.addEventListener("blur", () => setTimeout(close, 150));
    inputEl.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const first = resultsEl && resultsEl.querySelector("button"); if (first){ first.dispatchEvent(new MouseEvent("mousedown")); } } });
    /* tombol caret: buka/tutup daftar saat diklik */
    const caretBtn = inputEl.closest(".combo")?.querySelector(".combo-caret");
    if (caretBtn){
      caretBtn.addEventListener("mousedown", e => {
        e.preventDefault();
        if (resultsEl) close();
        else { inputEl.focus(); open(inputEl.value); }
      });
    }
  },

  /* ---------- Konfirmasi ---------- */
  confirm(msg, onYes){
    if (window.confirm(msg)) onYes();
  },

  /* ---------- Angka aman ---------- */
  parseNum(v){ const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; },

  /* ---------- Segmen tabs ---------- */
  seg(el, options, value, onChange){
    el.className = el.className.replace(/ blue/, "");
    el.innerHTML = "";
    for (const o of options){
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = o.label;
      b.className = value === o.value ? "on" : "";
      b.addEventListener("click", () => { onChange(o.value); });
      el.appendChild(b);
    }
  }
};
window.UI = UI;
