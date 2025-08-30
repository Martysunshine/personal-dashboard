// Build a consistent header + footer on every page and highlight the active section.
// used in home, weather, tasks, notes pages

(function renderChrome(){
  // figure out project "base" path regardless of which subfolder we're in
  const path = window.location.pathname;
  // strip "/home/home.html" -> "/" (project root)
  const base = path.replace(/\/(home|tasks|notes|weather)\/[^/]*$/,'/');

  const links = [
    { href: `${base}home/home.html`,   key:'home',   label:'Home'   },
    { href: `${base}weather/weather.html`, key:'weather',label:'Weather'},
    { href: `${base}tasks/tasks.html`, key:'tasks',  label:'Tasks'  },
    { href: `${base}notes/notes.html`, key:'notes',  label:'Notes'  },
  ];

  const current = (path.match(/\/(home|tasks|notes|weather)\//) || [,''])[1];

  const headerHTML = `
    <header class="site-header">
      <div class="brand">My Dashboard</div>
      <nav class="site-nav">
        ${links.map(l => `<a href="${l.href}" data-nav="${l.key}" class="${l.key===current?'active':''}">${l.label}</a>`).join('')}
      </nav>
    </header>
  `;

  const footerHTML = `
    <footer class="site-footer">© <span id="year"></span> Personal Dashboard</footer>
  `;

  // If page provides placeholders, use them; otherwise inject at top/bottom.
  const headerHost = document.getElementById('site-header');
  const footerHost = document.getElementById('site-footer');

  if (headerHost) headerHost.innerHTML = headerHTML; else document.body.insertAdjacentHTML('afterbegin', headerHTML);
  if (footerHost) footerHost.innerHTML = footerHTML; else document.body.insertAdjacentHTML('beforeend', footerHTML);

  // year
  const y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();
