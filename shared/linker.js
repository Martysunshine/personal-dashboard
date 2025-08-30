// [[links]] + #tags parsing + cross-page navigation helpers
// used in notes, tasks pages

// Parse Notion-like mentions [[Title]] and hashtags #tag. 
// Renders linkified HTML and sets cross‑page navigation via localStorage.jumpTo.

// /shared/linker.js
// [[links]] + #tags parsing + cross-page navigation helpers with optional color:
// [[Title|yellow]] -> <a class="mention color-yellow">[[Title]]</a>

(function () {
  const TYPE_TO_PAGE = { task: "/tasks/tasks.html", note: "/notes/notes.html" };
  const ALLOWED_COLORS = new Set(["yellow", "pink", "blue", "green"]);

  function extract(text) {
    const tags = new Set();
    const mentions = []; // { raw, title, color? }
    const tagRe = /(^|\s)#([\w-]+)/g;
    const mentionRe = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

    let m; const src = String(text || "");
    while ((m = tagRe.exec(src))) tags.add(m[2]);
    while ((m = mentionRe.exec(src))) {
      const title = m[1].trim();
      const colorRaw = (m[2] || "").trim().toLowerCase();
      const color = ALLOWED_COLORS.has(colorRaw) ? colorRaw : null;
      mentions.push({ raw: m[0], title, color });
    }
    return { tags: Array.from(tags), mentions };
  }

  function resolveMentions(mentions) {
    const all = AppStorage.loadAll();
    return mentions.map(m => {
      const hit = all.find(x => x.title.trim().toLowerCase() === m.title.toLowerCase());
      return { ...m, id: hit?.id || null, type: hit?.type || null };
    });
  }

  function linkify(htmlInput) {
    const src = String(htmlInput || "");
    // [[Title|color]]
    return src


    //   .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, titleRaw, colorRaw) => {
    //     const title = String(titleRaw).trim();
    //     const color = (colorRaw || "").trim().toLowerCase();
    //     const colorClass = ALLOWED_COLORS.has(color) ? ` color-${color}` : "";

    //     const all = AppStorage.loadAll();
    //     const hit = all.find(x => x.title.trim().toLowerCase() === title.toLowerCase());
    //     if (hit) {
    //       const href = TYPE_TO_PAGE[hit.type] + `?id=${encodeURIComponent(hit.id)}`;
    //       // --- prototype --- // return `<a class="mention${colorClass}" data-id="${hit.id}" href="${href}">[[${escapeHtml(title)}]]</a>`;
    //       return `<a class="mention${colorClass}" data-id="${hit.id}" href="${href}">${escapeHtml(title)}</a>`;

    //     }

    // // --- COMMENT --- /// unresolved → default to Notes search

    //   // --- prototype --- // return `<a class="mention${colorClass}" href="/notes/notes.html?q=${encodeURIComponent(title)}">[[${escapeHtml(title)}]]</a>`;
    //     return `<a class="mention${colorClass}" href="/notes/notes.html?q=${encodeURIComponent(title)}">${escapeHtml(title)}</a>`;
    //   })

.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, titleRaw, colorRaw) => {
  const title = String(titleRaw).trim();
  const color = (colorRaw || "").trim().toLowerCase();
  const colorClass = ALLOWED_COLORS.has(color) ? ` color-${color}` : "";

  const all = AppStorage.loadAll();
  const hit = all.find(x => x.title.trim().toLowerCase() === title.toLowerCase());
  if (hit) {
    const href = ({ task: "/tasks/tasks.html", note: "/notes/notes.html" }[hit.type]) + `?id=${encodeURIComponent(hit.id)}`;
    return `<a class="mention${colorClass}" data-id="${hit.id}" href="${href}">${title}</a>`;
  }
  return `<a class="mention${colorClass}" href="/notes/notes.html?q=${encodeURIComponent(title)}">${title}</a>`;
})




      .replace(/(^|\s)#([\w-]+)/g, (full, pre, tag) => {
        return `${pre}<a class="mention" href="/notes/notes.html?tag=${encodeURIComponent(tag)}">#${tag}</a>`;
      });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
  }

  function jumpIfNeeded(container) {
    const id = localStorage.getItem("jumpTo");
    if (!id) return;
    const el = container.querySelector(`[data-id="${id}"]`);
    if (el) { el.classList.add("highlight"); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    localStorage.removeItem("jumpTo");
  }

  function setJump(id) { localStorage.setItem("jumpTo", id); }

  window.Linker = { extract, resolveMentions, linkify, jumpIfNeeded, setJump };
})();
