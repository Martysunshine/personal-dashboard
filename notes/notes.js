// /notes/notes.js
// Notes with palette-based colored mentions: select text -> click 🎨 -> pick color -> inserts [[selection|color]]

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const root = document.querySelector("main .container") || document.body;

  const wrap = document.createElement("section");
  wrap.className = "nl";
  wrap.innerHTML = `
    <div class="note-header">
      <h2>Notes</h2>
    </div>

  <div class="toolbar">
    <div class="left-tools">
      <input id="q" type="search" placeholder="Search notes, tasks & tags..." />
      <button class="btn" id="clearFilters">Clear 🧼</button>
    </div>
    <div class="right-tools">
      <button class="btn" id="newNoteBtn">➕ New Note</button>
    </div>
  </div>

    <div id="editorArea" style="display:none" class="card">
      <div class="editbar">
        <span class="muted tiny">Editor tools:</span>
        <button class="icon-btn" id="btnPalette" title="Insert colored mention">🎨</button>
        <div id="paletteMenu" class="palette hidden" role="menu" aria-label="Mention color">
          <button class="swatch yellow" data-color="yellow" title="Neon Yellow"></button>
          <button class="swatch pink"   data-color="pink"   title="Neon Pink"></button>
          <button class="swatch blue"   data-color="blue"   title="Neon Blue"></button>
          <button class="swatch green"  data-color="green"  title="Neon Green"></button>
        </div>
        <button class="icon-btn" id="btnHash" title="Add tag">#tag</button>
      </div>

      <input id="nTitle" class="editor" placeholder="Note title (click 🎨 to create colored mentions)" />
      <textarea id="nContent" class="editor" placeholder="Write your note… Select text then click 🎨 to color-mention"></textarea>

      <div class="tag-field" id="tagsField">
        <div id="tagChips" class="chips"></div>
        <input id="tagInput" class="tag-input" placeholder="Add tags… (Enter)" />
      </div>

      <div style="display:flex; gap:.5rem; margin-top:.5rem">
        <button class="btn" id="saveNote">Save</button>
        <button class="btn" id="cancelNote">Cancel</button>
      </div>
    </div>

    <div class="grid" id="list"></div>
  `;
  root.appendChild(wrap);

  // ---- State ----
  let editingId = null;
  let currentTags = [];
  let lastFocused = null; // title or content for selection ops
  let paletteOpen = false;

  // ---- Refs ----
  const editorArea = $("#editorArea");
  const titleEl = $("#nTitle");
  const contentEl = $("#nContent");
  const tagInput = $("#tagInput");
  const chipsEl = $("#tagChips");
  const btnPalette = $("#btnPalette");
  const paletteMenu = $("#paletteMenu");

  // ---- Header + filters ----
  $("#newNoteBtn").addEventListener("click", () => openEditor());
  $("#saveNote").addEventListener("click", saveEditor);
  $("#cancelNote").addEventListener("click", closeEditor);
  $("#q").addEventListener("input", () => render());
  $("#clearFilters").addEventListener("click", () => {
    $("#q").value = "";
    history.replaceState(null, "", location.pathname);
    render();
  });

  // ---- Focus tracking for selection
  editorArea.addEventListener("focusin", (e) => {
    if (e.target === titleEl || e.target === contentEl) lastFocused = e.target;
  });

  // ---- Palette toggle/position
  btnPalette.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePalette();
    positionPalette(btnPalette);
  });

  document.addEventListener("click", (e) => {
    if (paletteOpen && !paletteMenu.contains(e.target) && e.target !== btnPalette) {
      hidePalette();
    }
  });

  function togglePalette() {
    paletteOpen = !paletteOpen;
    paletteMenu.classList.toggle("hidden", !paletteOpen);
  }
  function hidePalette() {
    paletteOpen = false;
    paletteMenu.classList.add("hidden");
  }

function positionPalette(anchor) {
  const er = editorArea.getBoundingClientRect();
  const br = anchor.getBoundingClientRect();
  paletteMenu.style.left = `${br.right - er.left + 65}px`;
  paletteMenu.style.top  = `${br.top   - er.top }px`;
}


  // ---- Insert colored mention via palette
  paletteMenu.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-color]");
    if (!btn) return;
    const color = btn.dataset.color;
    const target = lastFocused || contentEl;
    const sel = getSelectionText(target) || "Title";
    // Insert [[selection|color]]
    wrapSelectionWith(target, "[[", `|${color}]]`, sel);
    hidePalette();
    target.focus();
  });

  // ---- #tag button: add selection as tag (and optionally into text)
  $("#btnHash").addEventListener("click", () => {
    const target = lastFocused || contentEl;
    const sel = getSelectionText(target);
    if (!sel) { tagInput.focus(); return; }
    const t = sanitizeTag(sel);
    if (!currentTags.includes(t)) {
      currentTags.push(t);
      renderChips();
    }
    insertAtCaret(target, `#${t} `);
  });

  // ---- Tag chips
  tagInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const raw = tagInput.value.trim();
      if (raw) {
        const t = sanitizeTag(raw);
        if (t && !currentTags.includes(t)) {
          currentTags.push(t);
          renderChips();
        }
      }
      tagInput.value = "";
    } else if (e.key === "Backspace" && tagInput.value === "" && currentTags.length) {
      currentTags.pop();
      renderChips();
    }
  });

  function renderChips() {
    chipsEl.innerHTML = "";
    currentTags.forEach((t, i) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.innerHTML = `#${t}<span class="x" title="Remove">×</span>`;
      chip.addEventListener("click", () => {
        currentTags.splice(i, 1);
        renderChips();
      });
      chipsEl.appendChild(chip);
    });
  }

  function sanitizeTag(s) {
    return String(s).toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]/g, "").slice(0, 30);
  }

  // ---- Editor open/close/save
  function openEditor(item) {
    editingId = item?.id || null;
    editorArea.style.display = "block";
    titleEl.value = item?.title || "";
    contentEl.value = item?.content || "";
    currentTags = Array.isArray(item?.tags) ? [...item.tags] : [];
    renderChips();
    (titleEl.value ? contentEl : titleEl).focus();
  }

  function closeEditor() {
    editingId = null;
    editorArea.style.display = "none";
    titleEl.value = "";
    contentEl.value = "";
    currentTags = [];
    renderChips();
  }

  function saveEditor() {
    const title = titleEl.value.trim() || "Untitled note";
    const content = contentEl.value.trim();

    // combine tag chips with any inline #tags in text
    const ex1 = Linker.extract(title);
    const ex2 = Linker.extract(content);
    const fromText = new Set([...(ex1.tags || []), ...(ex2.tags || [])]);
    const tags = Array.from(new Set([...currentTags, ...fromText]));

    AppStorage.upsert({
      id: editingId || undefined,
      type: AppStorage.TYPES.NOTE,
      title,
      content,
      tags,
    });

    closeEditor();
    render();
  }

  function remove(id) {
    if (confirm("Delete this note?")) {
      AppStorage.remove(id);
      render();
    }
  }

  // ---- Render list
  function render() {
    const params = new URLSearchParams(location.search);
    const qParam = $("#q").value.trim() || params.get("q") || "";
    const tagParam = params.get("tag");

    let items = qParam ? AppStorage.search(qParam) : AppStorage.list();
    items = items.filter((x) => x.type === "note");
    if (tagParam) {
      items = items.filter((x) =>
        (x.tags || []).map((s) => s.toLowerCase()).includes(tagParam.toLowerCase())
      );
    }

    const list = $("#list");
    list.innerHTML = "";

    items.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));

    items.forEach((it) => {
      const card = document.createElement("article");
      card.className = "card";
      card.setAttribute("data-id", it.id);
      card.innerHTML = `
        <button class="gear-btn" title="Actions">⚙️</button>


        <div class="title">${Linker.linkify(it.title)}</div>
        <div class="content">${Linker.linkify((it.content || "").replace(/\n/g, "<br>"))}</div>
        ${
          it.tags?.length
            ? `<div class="tags">${it.tags.map((t) => `<span class="tag">#${t}</span>`).join("")}</div>`
            : ""
        }
        <div style="margin-top:.6rem">
          <a href="/tasks/tasks.html?q=${encodeURIComponent(it.title)}" class="mention">Related tasks →</a>
        </div>
      `;

// gear and 2-item action menu (Edit/Delete) — same style as Tasks
  const gear = card.querySelector('.gear-btn');
  const menu = document.createElement('div');
  menu.className = 'action-menu';
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-hidden','true');
  menu.innerHTML = `
    <button class="icon-btn" data-act="edit" title="Edit"   role="menuitem">✏</button>
    <button class="icon-btn" data-act="del"  title="Delete" role="menuitem">🗑</button>
  `;
  card.appendChild(menu);







// function positionMenu(anchor){
//   const r = anchor.getBoundingClientRect();
//   menu.style.left = `${r.left}px`;
//   menu.style.top  = `${r.top - 8 - menu.offsetHeight}px`; // pop above
// }

function positionMenu(anchor){
  const cr = card.getBoundingClientRect();
  const gr = anchor.getBoundingClientRect();
  menu.style.left = `${gr.left - cr.left}px`;
  menu.style.top  = `${gr.top  - cr.top  - 8 - menu.offsetHeight}px`;
}





// gear.addEventListener('click', (e)=>{
//   e.stopPropagation();
//   menu.classList.toggle('hidden');
//   positionMenu(gear);
// });


gear.addEventListener('click', (e)=>{
  e.stopPropagation();
  const open = menu.classList.toggle('open');
  gear.setAttribute('aria-expanded', open ? 'true' : 'false');
  menu.setAttribute('aria-hidden', open ? 'false' : 'true');
});




// close when clicking outside this card


// document.addEventListener('click', (e)=>{
//   if(!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== gear){
//     menu.classList.add('hidden');
//   }
// });


document.addEventListener('click', (evt)=>{
  if(!menu.classList.contains('open')) return;
  if(!card.contains(evt.target)){
    menu.classList.remove('open');
    gear.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-hidden','true');
  }
}, { capture:true });





// menu actions reuse your existing logic
menu.addEventListener('click', (e)=>{
  const act = e.target.closest('.menu-btn')?.dataset.act;
  if(!act) return;
  if(act==='edit') openEditor(it);
  if(act==='del') { if(confirm("Delete this note?")){ AppStorage.remove(it.id); render(); } }
  menu.classList.add('hidden');
});


      card.addEventListener("click", (e) => {
        const act = e.target.getAttribute("data-act");
        if (!act) return;
        if (act === "edit") openEditor(it);
        if (act === "del") remove(it.id);
        e.stopPropagation();
      });

      card.addEventListener("click", (e) => {
        const a = e.target.closest("a.mention[data-id]");
        if (a) Linker.setJump(a.dataset.id);
      });

      list.appendChild(card);
    });

    Linker.jumpIfNeeded(wrap);
    const id = new URLSearchParams(location.search).get("id");
    if (id) {
      const el = wrap.querySelector(`[data-id="${id}"]`);
      if (el) el.classList.add("highlight");
    }
  }

  // ---- Text helpers (selection/caret)
  function getSelectionText(inputEl) {
    if (!inputEl) return "";
    const start = inputEl.selectionStart ?? 0;
    const end = inputEl.selectionEnd ?? 0;
    return (inputEl.value || "").slice(start, end);
  }

  function insertAtCaret(inputEl, text) {
    const v = inputEl.value || "";
    const s = inputEl.selectionStart ?? v.length;
    const e = inputEl.selectionEnd ?? v.length;
    inputEl.value = v.slice(0, s) + text + v.slice(e);
    const pos = s + text.length;
    inputEl.setSelectionRange(pos, pos);
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function wrapSelectionWith(inputEl, before, after, fallback = "Title") {
    const v = inputEl.value || "";
    const s = inputEl.selectionStart ?? 0;
    const e = inputEl.selectionEnd ?? 0;
    const sel = (v.slice(s, e) || fallback);
    const next = v.slice(0, s) + before + sel + after + v.slice(e);
    inputEl.value = next;
    const pos = s + before.length + sel.length + after.length;
    inputEl.setSelectionRange(pos, pos);
    inputEl.focus();
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
  }

  render();
})();
