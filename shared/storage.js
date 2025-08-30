// notes and tasks storage for better code organization
// Unified storage for tasks & notes. Migrates old keys if found. Exposes a simple API on window.AppStorage.
// /shared/storage.js
(function(){
  const NS = "pd:v2"; // unified namespace
  const TYPES = { TASK: "task", NOTE: "note" };

  // --- migration from old keys ---
  function migrateV1(){
    const v1Tasks = JSON.parse(localStorage.getItem("tasks")||"null");
    const v1Notes = JSON.parse(localStorage.getItem("notes")||"null");
    if(!v1Tasks && !v1Notes) return;
    const data = loadAll();
    if (Array.isArray(v1Tasks)) {
      v1Tasks.forEach(t=> upsert({
        type: TYPES.TASK,
        title: t.title || t.text || "Untitled task",
        content: t.notes || "",
        status: t.completed ? "done" : "open",
        tags: t.tags || [],
        due: t.due || null,
      }, data));
    }
    if (Array.isArray(v1Notes)) {
      v1Notes.forEach(n=> upsert({
        type: TYPES.NOTE,
        title: n.title || "Untitled note",
        content: n.content || n.text || "",
        tags: n.tags || [],
      }, data));
    }
    saveAll(data);
    localStorage.removeItem("tasks");
    localStorage.removeItem("notes");
  }

  function uid(){ return "id-"+Math.random().toString(36).slice(2,10)+Date.now().toString(36); }

  function loadAll(){ return JSON.parse(localStorage.getItem(NS)||"[]"); }
  function saveAll(arr){ localStorage.setItem(NS, JSON.stringify(arr)); }

  function upsert(item, current){
    const now = new Date().toISOString();
    const data = current || loadAll();
    if(!item.id){ item.id = uid(); item.createdAt = now; }
    item.updatedAt = now;
    const i = data.findIndex(x=>x.id===item.id);
    if(i>=0) data[i] = { ...data[i], ...item };
    else data.push(item);
    if(!current) saveAll(data);
    return item;
  }

  function remove(id){ const data = loadAll().filter(x=>x.id!==id); saveAll(data); }

  function list(type){ return loadAll().filter(x=>!type || x.type===type); }

  function get(id){ return loadAll().find(x=>x.id===id) || null; }

  function search(query){
    const q = (query||"").trim().toLowerCase();
    if(!q) return loadAll();
    return loadAll().filter(x=>
      (x.title||"").toLowerCase().includes(q) ||
      (x.content||"").toLowerCase().includes(q) ||
      (Array.isArray(x.tags) && x.tags.some(t=> (t||"").toLowerCase().includes(q)))
    );
  }

  function byTag(tag){ const t=(tag||"").toLowerCase(); return loadAll().filter(x=> (x.tags||[]).map(s=>s.toLowerCase()).includes(t)); }

  // Initialize
  migrateV1();

  window.AppStorage = { TYPES, loadAll, saveAll, upsert, remove, list, get, search, byTag };
})();