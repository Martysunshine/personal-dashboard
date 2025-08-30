// highlight current nav
(function highlightActive(){
  const here = 'home';
  document.querySelectorAll('.site-nav a').forEach(a=>{
    if (a.dataset.nav === here) a.classList.add('active');
  });
})();

// greeting + live clock + year (based on user's local time)
(function homeHeader(){
  const greetingEl = document.getElementById('greeting');
  const yearEl = document.getElementById('year');
  console.log('homeHeader', {greetingEl, yearEl});
 // Set year once
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Creating a clock container (clock design defined in home.css)
  function ensureClockEl() {
    let clockEl = document.getElementById('clock');
    if (!clockEl) {
      clockEl = document.createElement('div');
      clockEl.id = 'clock';
      // placement under the greeting
      if (greetingEl && greetingEl.parentNode) {
        greetingEl.parentNode.insertBefore(clockEl, greetingEl.nextSibling);
      } else {
        document.body.appendChild(clockEl);
      }
    }
    return clockEl;
  }

  function pad2(n){ return n < 10 ? '0' + n : '' + n; }

  function computeGreeting(h){
  // Simple time-based greeting
  // 4-12 morning, 12-17 afternoon, 17-22 evening, 22-4 night
    if (h >= 4 && h < 12) return 'Good morning ☀️';
    if (h >= 12 && h < 17) return 'Good afternoon 🌤️';
    if (h >= 17 && h < 22) return 'Good evening 🌙';
    return 'Good night 😴';
  }

  function tick(){
    const now = new Date();
    const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();


   // Update greeting (changes automatically as hours pass)
    if (greetingEl) greetingEl.textContent = computeGreeting(h);


    // Update live clock
    const clockEl = ensureClockEl();
    clockEl.textContent = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

// timer Kick off immediately, then every second
  tick();
  setInterval(tick, 1000);
})();


// TOASTER TOAST BABY 🍞
// one-time welcome toast

// (function welcomeToast(){
//   const key = "welcomeShown";
//   if (localStorage.getItem(key)) return; // already shown once

// showing welcome toast - (per page load)
(function welcomeToast(){
  // remove any existing toast (prevents duplicates on HMR/reloads)
  const existing = document.getElementById("welcome-toast");
  if (existing) existing.remove();

  // create toast container
  const toast = document.createElement("div");
  toast.id = "welcome-toast";

  // message
  const msg = document.createElement("span");
  msg.textContent = "👋 Welcome to your dashboard!";

  // close button
  const closeBtn = document.createElement("span");
  closeBtn.id = "toast-close";
  closeBtn.textContent = "×";
  closeBtn.setAttribute("aria-label", "Close");

  closeBtn.addEventListener("click", () => {
    toast.remove();
    // localStorage.setItem(key, "true");    // mark as shown (uncomment to enable one-time only)
  });

  toast.appendChild(msg);
  toast.appendChild(closeBtn);
  document.body.appendChild(toast);
})();
