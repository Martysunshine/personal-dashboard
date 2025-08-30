// /tasks/tasks.js — Kanban edition (Open / In Progress / Done)
// Keeps your search, edit, delete, cross-links, and storage intact.

(function(){
  const $  = (s,el=document)=> el.querySelector(s);
  const $$ = (s,el=document)=> Array.from(el.querySelectorAll(s));
  const root = document.querySelector("main .container") || document.body;

  // Inject UI skeleton (toolbar + editor + board container)
  const wrap = document.createElement("section");
  wrap.className = "nl";
  wrap.innerHTML = `
    <div class="task-header">
      <h2>Tasks</h2>
    </div>

  <div class="toolbar">
    <div class="left-tools">
      <input id="q" type="search" placeholder="Search tasks, notes & tags..." />
      <button class="btn" id="filterOpen">Open</button>
      <button class="btn" id="filterProgress">In&nbsp;Progress</button>
      <button class="btn" id="filterDone">Done</button>
      <button class="btn" id="clearFilters">Clear 🧼</button>
    </div>
    <div class="right-tools">
      <button class="btn" id="newTaskBtn">➕ New Task</button>
    </div>
  </div>

    <div id="editorArea" style="display:none" class="card">
      <input id="tTitle" class="editor" placeholder="Task title (supports [[note]] and #tags)" />
      <textarea id="tContent" class="editor" placeholder="Details…"></textarea>
      <div style="display:flex; gap:.5rem; margin-top:.5rem">
        <input id="tDue" type="date" class="btn" />
        <button class="btn" id="saveTask">Save</button>
        <button class="btn" id="cancelTask">Cancel</button>
      </div>
    </div>

    <div id="list"></div>
  `;
  root.appendChild(wrap);

  let editingId = null;
  let statusFilter = null; // "open" | "progress" | "done" | null

        // === add: simple palette to insert [[selection|color]] ===
const editorArea = document.getElementById('editorArea');
const titleEl = document.getElementById('tTitle');
const contentEl = document.getElementById('tContent');

// tiny toolbar row before title
const editbar = document.createElement('div');
editbar.className = 'editbar';
editbar.style.cssText = 'display:flex;align-items:center;gap:.5rem;margin:0 0 .6rem';
editbar.innerHTML = `<span class="muted tiny">Editor tools:</span>
<button class="btn" id="btnPalette" title="Insert colored mention">🎨</button>`;
editorArea.insertBefore(editbar, titleEl);

// pop palette
const palette = document.createElement('div');
palette.className = 'pop-menu hidden';
palette.innerHTML = `
  <div class="swatches">
    <button class="swatch yellow" data-color="yellow" title="Neon Yellow"></button>
    <button class="swatch pink"   data-color="pink"   title="Neon Pink"></button>
    <button class="swatch blue"   data-color="blue"   title="Neon Blue"></button>
    <button class="swatch green"  data-color="green"  title="Neon Green"></button>
  </div>`;
editorArea.appendChild(palette);


let lastFocused = null;
editorArea.addEventListener('focusin', (e)=>{
  if(e.target===titleEl || e.target===contentEl) lastFocused = e.target;
});

const btnPalette = document.getElementById('btnPalette');





// btnPalette.addEventListener('click', (e)=>{
//   e.stopPropagation();
//   palette.classList.toggle('hidden');
//   const r = btnPalette.getBoundingClientRect();
//   palette.style.left = `${r.left}px`;
//   palette.style.top  = `${r.bottom + 6}px`;
// });

btnPalette.addEventListener('click', (e)=>{
  e.stopPropagation();
  palette.classList.toggle('hidden');

  const er = editorArea.getBoundingClientRect();
  const br = btnPalette.getBoundingClientRect();
  palette.style.left = `${br.right - er.left + 8}px`;
  palette.style.top  = `${br.top   - er.top }px`;
});






document.addEventListener('click', (e)=>{
  if(!palette.classList.contains('hidden') && !palette.contains(e.target) && e.target !== btnPalette){
    palette.classList.add('hidden');
  }
});

palette.addEventListener('click', (e)=>{
  const btn = e.target.closest('[data-color]');
  if(!btn) return;
  const color = btn.dataset.color;
  const target = lastFocused || contentEl;
  const sel = getSel(target) || "Title";
  insertMention(target, sel, color);
  palette.classList.add('hidden');
  target.focus();
});

function getSel(inputEl){
  if(!inputEl) return "";
  const s = inputEl.selectionStart ?? 0;
  const e = inputEl.selectionEnd ?? 0;
  return (inputEl.value||"").slice(s,e);
}
function wrapWith(inputEl, before, after, fallback=""){
  const v = inputEl.value||"";
  const s = inputEl.selectionStart ?? 0;
  const e = inputEl.selectionEnd ?? 0;
  const sel = (v.slice(s,e) || fallback);
  inputEl.value = v.slice(0,s) + before + sel + after + v.slice(e);
  const pos = s + before.length + sel.length + after.length;
  inputEl.setSelectionRange(pos,pos);
  inputEl.dispatchEvent(new Event("input",{bubbles:true}));
}
function insertMention(inputEl, text, color){
  // [[text|color]]
  wrapWith(inputEl, "[[", `|${color}]]`, text);
}





  // --- Events (toolbar + editor) ---
  $("#newTaskBtn").addEventListener("click", ()=> openEditor());
  $("#saveTask").addEventListener("click", saveEditor);
  $("#cancelTask").addEventListener("click", closeEditor);

  $("#filterOpen").addEventListener("click", ()=>{ statusFilter="open"; render(); });
  $("#filterProgress").addEventListener("click", ()=>{ statusFilter="progress"; render(); });
  $("#filterDone").addEventListener("click", ()=>{ statusFilter="done"; render(); });
  $("#clearFilters").addEventListener("click", ()=>{
    statusFilter=null; $("#q").value=""; render();
  });

  $("#q").addEventListener("input", ()=> render());

  function openEditor(item){
    editingId = item?.id || null;
    $("#editorArea").style.display = "block";
    $("#tTitle").value = item?.title || "";
    $("#tContent").value = item?.content || "";
    $("#tDue").value    = item?.due ? item.due.slice(0,10) : "";
  }
  function closeEditor(){
    editingId=null;
    $("#editorArea").style.display="none";
  }

  function ensureStatus(value){
    // Normalize unknown statuses to "open" (backward-compat).
    return (value === "open" || value === "progress" || value === "done") ? value : "open";
  }

  function itemStatus(id){
    return id ? ensureStatus(AppStorage.get(id)?.status) : "open";
  }

  function saveEditor(){
    const title   = $("#tTitle").value.trim() || "Untitled task";
    const content = $("#tContent").value.trim();
    const due     = $("#tDue").value || null;

    const ex1 = Linker.extract(title);
    const ex2 = Linker.extract(content);
    const tags = Array.from(new Set([...(ex1.tags||[]), ...(ex2.tags||[])]));

    AppStorage.upsert({
      id: editingId || undefined,
      type: AppStorage.TYPES.TASK,
      title, content, tags, due,
      status: itemStatus(editingId) || "open",
    });

    closeEditor();
    render();
  }

  function toggleDone(id){
    const it = AppStorage.get(id); if(!it) return;
    // Simple toggle: done <-> open (leaves "progress" → done).
    it.status = it.status === "done" ? "open" : "done";
    AppStorage.upsert(it);
    render();
  }

  function remove(id){
    if(confirm("Delete this task?")){
      AppStorage.remove(id);
      render();
    }
  }

  // --- Drag & Drop (Kanban) ---
  function enableDnDColumns(){
    $$(".column").forEach(col=>{
      col.addEventListener("dragover", (e)=>{
        e.preventDefault();
        col.classList.add("drag-over");
      });
      col.addEventListener("dragleave", ()=> col.classList.remove("drag-over"));
      col.addEventListener("drop", (e)=>{
        e.preventDefault();
        col.classList.remove("drag-over");
        const dragging = document.querySelector(".card.dragging");
        if(!dragging) return;
        const id = dragging.dataset.id;
        const it = AppStorage.get(id);
        if(!it) return;
        it.status = col.dataset.status;               // "open" | "progress" | "done"
        it.updatedAt = new Date().toISOString();
        AppStorage.upsert(it);
        render();
      });
    });
  }

  // --- Render ---
  function render(){
    const q = $("#q").value.trim();
    let items = q ? AppStorage.search(q).filter(x=>x.type==='task') : AppStorage.list('task');

    // normalize legacy statuses
    items.forEach(it => it.status = ensureStatus(it.status));

    if(statusFilter) items = items.filter(x=> x.status===statusFilter);

    const list = $("#list");
    list.innerHTML = `
      <div class="kanban">
        <div class="column" data-status="open">
          <h3>Open</h3>
          <div class="cards"></div>
        </div>
        <div class="column" data-status="progress">
          <h3>In Progress</h3>
          <div class="cards"></div>
        </div>
        <div class="column" data-status="done">
          <h3>Done</h3>
          <div class="cards"></div>
        </div>
      </div>
    `;


    const cols = {
      open:     list.querySelector('[data-status="open"]'),
      progress: list.querySelector('[data-status="progress"]'),
      done:     list.querySelector('[data-status="done"]')
    };

const bucket = (status) => (cols[status] || cols.open).querySelector('.cards');


    // Sort: open → progress → done, within each: due asc, then updated desc
    items.sort((a,b)=>{
      const order = { open:0, progress:1, done:2 };
      const sa = order[a.status], sb = order[b.status];
      if(sa!==sb) return sa-sb;
      if(a.due && b.due && a.due!==b.due) return a.due.localeCompare(b.due);
      return (b.updatedAt||"").localeCompare(a.updatedAt||"");
    });

    // Build cards
    items.forEach(it=>{
      const card = document.createElement('article');
      card.className = 'card';
      card.setAttribute('data-id', it.id);
      card.setAttribute('draggable', 'true');



// gear emoji w/o overlapping --------------------------------
card.innerHTML = `
  <button class="gear-btn" type="button" aria-label="Actions" aria-expanded="false">⚙️</button>
  <div class="action-menu" role="menu" aria-hidden="true">
    <button class="icon-btn" data-act="edit"   title="Edit"   role="menuitem">✏</button>
    <button class="icon-btn" data-act="toggle" title="Toggle" role="menuitem">✔</button>
    <button class="icon-btn" data-act="del"    title="Delete" role="menuitem">🗑</button>
  </div>

  <div class="title">${Linker.linkify(it.title)}</div>
  <div class="meta">
    <span class="pill ${it.status}">${it.status}</span>
    ${it.due ? `<span class="due">Due: ${it.due}</span>` : ''}
  </div>
  <div class="content">${Linker.linkify((it.content||"").replace(/\n/g,'<br>'))}</div>
  ${(it.tags&&it.tags.length)? `<div class="tags">${it.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}</div>`:''}
  <div style="margin-top:.6rem">
    <a href="/notes/notes.html?q=${encodeURIComponent(it.title)}" class="mention">Related notes →</a>
  </div>
`;

// --- Actions from the menu
card.addEventListener('click',(e)=>{
  const act = e.target.getAttribute('data-act');
  if(!act) return;
  if(act==='edit')   openEditor(it);
  if(act==='toggle') toggleDone(it.id);
  if(act==='del')    remove(it.id);
  // close menu after action
  const menu = card.querySelector('.action-menu');
  const gear = card.querySelector('.gear-btn');
  if(menu && gear){ menu.classList.remove('open'); gear.setAttribute('aria-expanded','false'); }
  e.stopPropagation();
});

// --- Gear toggles menu
const gear = card.querySelector('.gear-btn');
const menu = card.querySelector('.action-menu');

gear.addEventListener('click', (e)=>{
  e.stopPropagation();
  const open = menu.classList.toggle('open');
  gear.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// --- Close menu when clicking outside this card
document.addEventListener('click', (evt)=>{
  if(!menu.classList.contains('open')) return;
  if(!card.contains(evt.target)){
    menu.classList.remove('open');
    gear.setAttribute('aria-expanded','false');
  }
}, { capture:true });

// --- DnD: ensure menu is closed while dragging
card.addEventListener("dragstart", ()=>{
  if(menu.classList.contains('open')){
    menu.classList.remove('open');
    gear.setAttribute('aria-expanded','false');
  }
  card.classList.add("dragging");
});
card.addEventListener("dragend",   ()=> card.classList.remove("dragging"));

      // (cols[it.status] || cols.open).appendChild(card);

      bucket(it.status).appendChild(card);

    });

// ----------------------overlapping gear----------------------
    //   card.innerHTML = `
    //     <div class="controls">
    //       <button class="icon-btn" data-act="edit" title="Edit">✏</button>
    //       <button class="icon-btn" data-act="toggle" title="Toggle done">✔</button>
    //       <button class="icon-btn" data-act="del" title="Delete">🗑</button>
    //     </div>
    //     <div class="title">${Linker.linkify(it.title)}</div>
    //     <div class="meta">
    //       <span class="pill ${it.status}">${it.status}</span>
    //       ${it.due ? `<span class="due">Due: ${it.due}</span>` : ''}
    //     </div>
    //     <div class="content">${Linker.linkify((it.content||"").replace(/\n/g,'<br>'))}</div>
    //     ${(it.tags&&it.tags.length)? `<div class="tags">${it.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}</div>`:''}
    //     <div style="margin-top:.6rem">
    //       <a href="/notes/notes.html?q=${encodeURIComponent(it.title)}" class="mention">Related notes →</a>
    //     </div>
    //   `;

    //   // Controls
    //   card.addEventListener('click',(e)=>{
    //     const act = e.target.getAttribute('data-act');
    //     if(!act) return;
    //     if(act==='edit')   openEditor(it);
    //     if(act==='toggle') toggleDone(it.id);
    //     if(act==='del')    remove(it.id);
    //     e.stopPropagation();
    //   });

    //   // DnD
    //   card.addEventListener("dragstart", ()=> card.classList.add("dragging"));
    //   card.addEventListener("dragend",   ()=> card.classList.remove("dragging"));


// ----------------------overlapping gear----------------------























    // Cross-page jump highlight
    Linker.jumpIfNeeded(wrap);
    const idParam = new URLSearchParams(location.search).get('id');
    if(idParam){ const el = wrap.querySelector(`[data-id="${idParam}"]`); if(el) el.classList.add('highlight'); }

    // Enable dropping on columns
    enableDnDColumns();
    setupEmptyStates();    // <-- added
  }

// --- Empty-state: show a hint in empty columns ---
function setupEmptyStates() {
  const lists = document.querySelectorAll('.column .cards');
  lists.forEach((list) => {
    // create hint once
    let hint = list.querySelector('.empty-state');
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'empty-state';
      hint.textContent = 'This container is empty — drag & drop tasks to fill it in.';
      list.appendChild(hint);
    }

    const update = () => {
      const hasTask = !!list.querySelector('.card');
      list.classList.toggle('has-items', hasTask);
    };

    // initial
    update();

    // keep synced when DOM changes
    const mo = new MutationObserver(update);
    mo.observe(list, { childList: true });

    // also after a drop (DnD events are on .column)
    const column = list.closest('.column');
    if (column) {
      column.addEventListener('drop', () => setTimeout(update, 0));
    }
  });
}
  render();
})();
