// /tasks/tasks.js
// A simple task manager -- FUNCTION -- with markdown-like linking to notes and tags
// Creates and edits tasks, parses #tags and [[mentions]], shows linked notes, and supports search + filters.


(function(){
  const $ = (s,el=document)=> el.querySelector(s);
  const $$ = (s,el=document)=> Array.from(el.querySelectorAll(s));
  const root = document.querySelector("main .container") || document.body;

  // UI skeleton (injects inside your <main> content area)
  const wrap = document.createElement("section");
  wrap.className = "nl";
  wrap.innerHTML = `
    <div class="task-header">
      <h2>Tasks</h2>
      <button class="btn" id="newTaskBtn">+ New Task</button>
    </div>

    <div class="toolbar">
      <input id="q" type="search" placeholder="Search tasks, notes & tags..." />
      <button class="btn" id="filterOpen">Open</button>
      <button class="btn" id="filterDone">Done</button>
      <button class="btn" id="clearFilters">Clear</button>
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

    <div class="grid" id="list"></div>
  `;
  root.appendChild(wrap);

  let editingId = null;
  let statusFilter = null; // "open" | "done" | null

  $("#newTaskBtn").addEventListener("click", ()=> openEditor());
  $("#saveTask").addEventListener("click", saveEditor);
  $("#cancelTask").addEventListener("click", closeEditor);
  $("#filterOpen").addEventListener("click", ()=>{ statusFilter = "open"; render(); });
  $("#filterDone").addEventListener("click", ()=>{ statusFilter = "done"; render(); });
  $("#clearFilters").addEventListener("click", ()=>{ statusFilter=null; $("#q").value=""; render(); });
  $("#q").addEventListener("input", ()=> render());

  function openEditor(item){
    editingId = item?.id || null;
    $("#editorArea").style.display = "block";
    $("#tTitle").value = item?.title || "";
    $("#tContent").value = item?.content || "";
    $("#tDue").value = item?.due ? item.due.slice(0,10) : "";
  }
  function closeEditor(){ editingId=null; $("#editorArea").style.display="none"; }

  function saveEditor(){
    const title = $("#tTitle").value.trim() || "Untitled task";
    const content = $("#tContent").value.trim();
    const due = $("#tDue").value || null;

    // parse tags & mentions from both title and content
    const ex1 = Linker.extract(title); const ex2 = Linker.extract(content);
    const tags = Array.from(new Set([...(ex1.tags||[]), ...(ex2.tags||[])]));

    const item = AppStorage.upsert({
      id: editingId || undefined,
      type: AppStorage.TYPES.TASK,
      title, content, tags, due,
      status: itemStatus(editingId) || "open",
    });

    // if mentions resolve to items, nothing else to do — rendering will linkify
    closeEditor();
    render();
  }

  function itemStatus(id){ return id ? (AppStorage.get(id)?.status || "open") : "open"; }

  function toggleDone(id){
    const it = AppStorage.get(id); if(!it) return;
    it.status = it.status === "done" ? "open" : "done";
    AppStorage.upsert(it);
    render();
  }

  function remove(id){ if(confirm("Delete this task?")){ AppStorage.remove(id); render(); } }

  function render(){
    const q = $("#q").value.trim();
    let items = q ? AppStorage.search(q).filter(x=>x.type==='task') : AppStorage.list('task');
    if(statusFilter) items = items.filter(x=> (x.status||"open")===statusFilter);

    const list = $("#list"); list.innerHTML = "";

    items.sort((a,b)=>{
      // open first, then due date ascending, then updated desc
      const sa = a.status==="done"?1:0, sb = b.status==="done"?1:0;
      if(sa!==sb) return sa-sb;
      if(a.due && b.due && a.due!==b.due) return a.due.localeCompare(b.due);
      return (b.updatedAt||"").localeCompare(a.updatedAt||"");
    });

    items.forEach(it=>{
      const card = document.createElement('article');
      card.className = 'card';
      card.setAttribute('data-id', it.id);
      card.innerHTML = `
        <div class="controls">
          <button class="icon-btn" data-act="edit" title="Edit">✏</button>
          <button class="icon-btn" data-act="toggle" title="Toggle done">✔</button>
          <button class="icon-btn" data-act="del" title="Delete">🗑</button>
        </div>
        <div class="title">${Linker.linkify(it.title)}</div>
        <div class="meta">
          <span class="pill ${it.status==='done'?'done':'open'}">${it.status||'open'}</span>
          ${it.due? `<span class="due">Due: ${it.due}</span>`:''}
        </div>
        <div class="content">${Linker.linkify((it.content||"").replace(/\n/g,'<br>'))}</div>
        ${(it.tags&&it.tags.length)? `<div class="tags">${it.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}</div>`:''}
        <div style="margin-top:.6rem">
          <a href="/notes/notes.html?q=${encodeURIComponent(it.title)}" class="mention">Related notes →</a>
        </div>
      `;

      card.addEventListener('click', (e)=>{
        const act = e.target.getAttribute('data-act');
        if(!act) return;
        if(act==='edit') openEditor(it);
        if(act==='toggle') toggleDone(it.id);
        if(act==='del') remove(it.id);
        e.stopPropagation();
      });

      // When clicking a resolved mention, set jump target for other page
      card.addEventListener('click', (e)=>{
        const a = e.target.closest('a.mention[data-id]');
        if(a){ Linker.setJump(a.dataset.id); }
      });

      $("#list").appendChild(card);
    });

    // highlight if we navigated here via ?id=...
    Linker.jumpIfNeeded(wrap);

    // If URL param id is present, also highlight it
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    if(id){ const el = wrap.querySelector(`[data-id="${id}"]`); if(el) el.classList.add('highlight'); }
  }

  render();
})();


// ----experimental notion vanilla js part----
// Kanban rendering + drag and drop

function render(){
  const q = $("#q").value.trim();
  let items = q ? AppStorage.search(q).filter(x=>x.type==='task') : AppStorage.list('task');
  if(statusFilter) items = items.filter(x=> (x.status||"open")===statusFilter);

  const list = $("#list");
  list.innerHTML = `
    <div class="kanban">
      <div class="column" data-status="open"><h3>Open</h3></div>
      <div class="column" data-status="progress"><h3>In Progress</h3></div>
      <div class="column" data-status="done"><h3>Done</h3></div>
    </div>
  `;

  const cols = {
    open: list.querySelector('[data-status="open"]'),
    progress: list.querySelector('[data-status="progress"]'),
    done: list.querySelector('[data-status="done"]'),
  };

  items.forEach(it=>{
    const card = document.createElement('article');
    card.className = 'card';
    card.setAttribute('data-id', it.id);
    card.setAttribute('draggable', true);
    card.innerHTML = `
      <div class="controls">
        <button class="icon-btn" data-act="edit">✏</button>
        <button class="icon-btn" data-act="toggle">✔</button>
        <button class="icon-btn" data-act="del">🗑</button>
      </div>
      <div class="title">${Linker.linkify(it.title)}</div>
      <div class="meta">
        <span class="pill ${it.status}">${it.status}</span>
        ${it.due? `<span class="due">Due: ${it.due}</span>`:''}
      </div>
    `;

    // Controls
    card.addEventListener('click',(e)=>{
      const act = e.target.dataset.act;
      if(act==='edit') openEditor(it);
      if(act==='toggle') toggleDone(it.id);
      if(act==='del') remove(it.id);
      e.stopPropagation();
    });

    // Drag events
    card.addEventListener("dragstart", ()=>{
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", ()=>{
      card.classList.remove("dragging");
    });

    cols[it.status || "open"].appendChild(card);
  });

  // Allow dropping
  $$(".column").forEach(col=>{
    col.addEventListener("dragover",(e)=>{
      e.preventDefault();
      col.classList.add("drag-over");
    });
    col.addEventListener("dragleave",()=> col.classList.remove("drag-over"));
    col.addEventListener("drop",(e)=>{
      e.preventDefault();
      const dragging = document.querySelector(".card.dragging");
      if(!dragging) return;
      const id = dragging.dataset.id;
      const task = AppStorage.get(id);
      task.status = col.dataset.status;
      AppStorage.upsert(task);
      render();
    });
  });
}
