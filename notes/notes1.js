// /notes/notes.js

// Notes get markdown‑lite text area, tag/mention parsing, cross‑links back to tasks, and global search/tag filters.

(function(){
  const $ = (s,el=document)=> el.querySelector(s);
  const root = document.querySelector("main .container") || document.body;

  const wrap = document.createElement("section");
  wrap.className = "nl";
  wrap.innerHTML = `
    <div class="note-header">
      <h2>Notes</h2>
      <button class="btn" id="newNoteBtn">+ New Note</button>
    </div>

    <div class="toolbar">
      <input id="q" type="search" placeholder="Search notes, tasks & tags..." />
      <button class="btn" id="clearFilters">Clear</button>
    </div>

    <div id="editorArea" style="display:none" class="card">
      <input id="nTitle" class="editor" placeholder="Note title (supports [[task]] & #tags)" />
      <textarea id="nContent" class="editor" placeholder="Write your note… Use [[Task name]] to link, #tags for filters"></textarea>
      <div style="display:flex; gap:.5rem; margin-top:.5rem">
        <button class="btn" id="saveNote">Save</button>
        <button class="btn" id="cancelNote">Cancel</button>
      </div>
    </div>

    <div class="grid" id="list"></div>
  `;
  root.appendChild(wrap);

  let editingId = null;

  $("#newNoteBtn").addEventListener("click", ()=> openEditor());
  $("#saveNote").addEventListener("click", saveEditor);
  $("#cancelNote").addEventListener("click", closeEditor);
  $("#q").addEventListener("input", ()=> render());

  function openEditor(item){
    editingId = item?.id || null;
    $("#editorArea").style.display = "block";
    $("#nTitle").value = item?.title || "";
    $("#nContent").value = item?.content || "";
  }
  function closeEditor(){ editingId=null; $("#editorArea").style.display="none"; }

  function saveEditor(){
    const title = $("#nTitle").value.trim() || "Untitled note";
    const content = $("#nContent").value.trim();

    const ex1 = Linker.extract(title); const ex2 = Linker.extract(content);
    const tags = Array.from(new Set([...(ex1.tags||[]), ...(ex2.tags||[])]));

    AppStorage.upsert({
      id: editingId || undefined,
      type: AppStorage.TYPES.NOTE,
      title, content, tags,
    });

    closeEditor();
    render();
  }

  function remove(id){ if(confirm("Delete this note?")){ AppStorage.remove(id); render(); } }

  function render(){
    // URL filters: ?q=, ?tag=, ?id=
    const params = new URLSearchParams(location.search);
    const qParam = $("#q").value.trim() || params.get('q') || '';
    const tagParam = params.get('tag');
    let items = qParam ? AppStorage.search(qParam) : AppStorage.list();
    items = items.filter(x=> x.type==='note');
    if(tagParam){ items = items.filter(x=> (x.tags||[]).map(s=>s.toLowerCase()).includes(tagParam.toLowerCase())); }

    const list = $("#list"); list.innerHTML = "";

    items.sort((a,b)=> (b.updatedAt||"").localeCompare(a.updatedAt||""));

    items.forEach(it=>{
      const card = document.createElement('article');
      card.className = 'card';
      card.setAttribute('data-id', it.id);
      card.innerHTML = `
        <div class="controls">
          <button class="icon-btn" data-act="edit" title="Edit">✏</button>
          <button class="icon-btn" data-act="del" title="Delete">🗑</button>
        </div>
        <div class="title">${Linker.linkify(it.title)}</div>
        <div class="content">${Linker.linkify((it.content||"").replace(/\n/g,'<br>'))}</div>
        ${(it.tags&&it.tags.length)? `<div class="tags">${it.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}</div>`:''}
        <div style="margin-top:.6rem">
          <a href="/tasks/tasks.html?q=${encodeURIComponent(it.title)}" class="mention">Related tasks →</a>
        </div>
      `;

      card.addEventListener('click', (e)=>{
        const act = e.target.getAttribute('data-act');
        if(!act) return;
        if(act==='edit') openEditor(it);
        if(act==='del') remove(it.id);
        e.stopPropagation();
      });

      card.addEventListener('click', (e)=>{
        const a = e.target.closest('a.mention[data-id]');
        if(a){ Linker.setJump(a.dataset.id); }
      });

      list.appendChild(card);
    });

    Linker.jumpIfNeeded(wrap);
    const id = new URLSearchParams(location.search).get('id');
    if(id){ const el = wrap.querySelector(`[data-id="${id}"]`); if(el) el.classList.add('highlight'); }
  }

  render();
})();