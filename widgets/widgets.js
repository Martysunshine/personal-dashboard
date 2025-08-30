// Widgets lab — tiny, self-contained widgets using localStorage and simple DOM.
// Reuses AppStorage for reading tasks (calendar). Uses OpenWeather key for sun times.

// ---- helpers ----
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
const LS = {
  water: 'wdg:water',            // {count, goal, date}
  journal: 'wdg:journal:',       // + yyyy-mm-dd -> text
  streaks: 'wdg:streaks',        // [{id,name,days:SetString}]
  workout: 'wdg:workout',        // {counts:{push,pull,legs,other}, week:{isoWeek, days:[bool x7]}}
  plant: 'wdg:plant',            // {every, last: ISO}
  sun: 'wdg:sun-city',           // saved city string
  timer: 'wdg:timer'             // {mins}
};

// pad and dates
const pad2 = n => (n<10?'0':'')+n;
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
};
const isoWeek = (d=new Date())=>{
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(),0,1));
  const weekNo = Math.ceil((((t - yearStart) / 86400000) + 1)/7);
  return `${t.getUTCFullYear()}-W${pad2(weekNo)}`;
};

// ---------------- 1) WATER ----------------
(function water(){
  const state = JSON.parse(localStorage.getItem(LS.water)||'null') || {count:0, goal:8, date: todayKey()};
  const goalEl = $('#water-goal'), statusEl = $('#water-status'), fillEl = $('#water-fill');

  function resetIfNewDay(){
    const tk = todayKey();
    if(state.date !== tk){ state.count = 0; state.date = tk; save(); }
  }
  function save(){ localStorage.setItem(LS.water, JSON.stringify(state)); }
  function render(){
    resetIfNewDay();
    goalEl.value = state.goal;
    const pct = Math.max(0, Math.min(100, Math.round((state.count/Math.max(1,state.goal))*100)));
    fillEl.style.height = pct + '%';
    statusEl.textContent = `${state.count} / ${state.goal}`;
  }

  $('#water-add').addEventListener('click', ()=>{ state.count++; save(); render(); });
  $('#water-reset').addEventListener('click', ()=>{ state.count = 0; save(); render(); });
  goalEl.addEventListener('change', ()=>{ state.goal = Math.max(1, parseInt(goalEl.value||'8',10)); save(); render(); });

  render();
})();

// ---------------- 2) JOURNAL ----------------
(function journal(){
  const key = LS.journal + todayKey();
  const txt = $('#journal-text');
  txt.value = localStorage.getItem(key) || '';
  function setStatus(msg){ $('#journal-status').textContent = msg; }
  $('#journal-save').addEventListener('click', ()=>{
    localStorage.setItem(key, txt.value.trim());
    setStatus('Saved ✓');
    setTimeout(()=>setStatus(''), 1200);
  });
  $('#journal-clear').addEventListener('click', ()=>{
    txt.value = ''; localStorage.removeItem(key); setStatus('Cleared');
    setTimeout(()=>setStatus(''), 1200);
  });
})();

// ---------------- 3) STREAKS ----------------
// ---------------- 3) STREAKS ----------------
(function streaks(){
  let data = JSON.parse(localStorage.getItem(LS.streaks)||'null') || []; // [{id,name,days:[ISO...]}]
  const list  = $('#streak-list');
  const input = $('#streak-name');
  let tick = null;

  const save = ()=> localStorage.setItem(LS.streaks, JSON.stringify(data));
  const today = ()=> todayKey();
  const hasToday = s => s.days.includes(today());
  const msToMidnight = ()=>{
    const now = new Date();
    const next = new Date(now); next.setHours(24,0,0,0);
    return next - now;
  };
  const fmt = (ms)=>{
    let s = Math.max(0, Math.floor(ms/1000));
    const h = String(Math.floor(s/3600)).padStart(2,'0'); s%=3600;
    const m = String(Math.floor(s/60)).padStart(2,'0');   s%=60;
    const ss= String(s).padStart(2,'0');
    return `${h}:${m}:${ss}`;
  };

  function add(name){
    if(!name.trim()) return;
    data.push({ id: 's_'+Math.random().toString(36).slice(2,8), name: name.trim(), days: [] });
    save(); render();
  }

  function toggleToday(id){
    const iso = today();
    const s = data.find(x=>x.id===id); if(!s) return;
    const i = s.days.indexOf(iso);
    if(i>=0) s.days.splice(i,1); else s.days.push(iso);
    save(); render();
  }

  function longestConsecutive(daysArr){
    if(!daysArr.length) return 0;
    const set = new Set(daysArr);
    let cur = 0; const d = new Date();
    for(let i=0;i<10000;i++){
      const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      if(set.has(iso)){ cur++; d.setDate(d.getDate()-1); } else break;
    }
    return cur;
  }

  function render(){
    list.innerHTML = '';
    data.forEach(s=>{
      const cur = longestConsecutive(s.days);
      const done = hasToday(s);

      const li = document.createElement('li');
      li.dataset.id = s.id;
      li.innerHTML = `
        <span>${s.name} — <b>${cur}</b> day streak</span>
        <span>
          <span class="timer ${done?'wait':'ready'}" data-id="${s.id}">
            ${done ? fmt(msToMidnight()) : 'Ready now'}
          </span>
          <button class="btn btn-secondary" data-act="mark" data-id="${s.id}">
            ${done ? 'Undo' : 'Did it'}
          </button>
          <button class="btn btn-secondary" data-act="del"  data-id="${s.id}">✕</button>
        </span>`;

      list.appendChild(li);
    });

    if(!tick){
      tick = setInterval(updateTimers, 1000);
    }
    updateTimers();
  }

  function updateTimers(){
    const remain = msToMidnight();
    $$('#streak-list .timer').forEach(el=>{
      const s = data.find(x=> x.id === el.dataset.id);
      if(!s) return;
      const done = hasToday(s);
      const btn = el.parentElement.querySelector('button[data-act="mark"]');

  //     if(done){
  //       el.textContent = fmt(remain);
  //       el.classList.add('wait'); el.classList.remove('ready');
  //       if(btn) btn.disabled = true;
  //     }else{
  //       el.textContent = 'Ready now';
  //       el.classList.add('ready'); el.classList.remove('wait');
  //       if(btn) btn.disabled = false;
  //     }
  //   });
  // }

      if (done) {
  el.textContent = fmt(remain);
  el.classList.add('wait'); el.classList.remove('ready');
  if (btn) btn.textContent = 'Undo';
} else {
  el.textContent = 'Ready now';
  el.classList.add('ready'); el.classList.remove('wait');
  if (btn) btn.textContent = 'Did it';
}
    });
  }

  list.addEventListener('click', (e)=>{
    const id = e.target.dataset.id;
    if(e.target.dataset.act==='mark') toggleToday(id);
    if(e.target.dataset.act==='del') { data = data.filter(x=>x.id!==id); save(); render(); }
  });

  $('#streak-add').addEventListener('click', ()=>{
    add(input.value); input.value=''; input.focus();
  });

  render();
})();

// ---------------- 4) WORKOUT ----------------
// (function workout(){
//   const init = ()=>({
//     counts:{push:0,pull:0,legs:0,other:0,total:0},
//     week:{ isoWeek: isoWeek(), days: Array(7).fill(false) }
//   });
//   let state = JSON.parse(localStorage.getItem(LS.workout)||'null') || init();
//   const stats = $('#workout-stats'), weekEl = $('#workout-week');

//   function save(){ localStorage.setItem(LS.workout, JSON.stringify(state)); }
//   function rolloverIfNewWeek(){
//     const now = isoWeek();
//     if(state.week.isoWeek !== now) state.week = { isoWeek: now, days: Array(7).fill(false) };
//   }
//   function renderWeek(){
//     weekEl.innerHTML = '';
//     const labels = ['M','T','W','T','F','S','S'];
//     state.week.days.forEach((done,i)=>{
//       const d = document.createElement('div');
//       d.className = 'day' + (done?' done':'');
//       d.textContent = labels[i];
//       weekEl.appendChild(d);
//     });
//   }
//   function render(){
//     rolloverIfNewWeek();
//     stats.textContent = `Total: ${state.counts.total} • Push ${state.counts.push} • Pull ${state.counts.pull} • Legs ${state.counts.legs} • Other ${state.counts.other}`;
//     renderWeek();
//   }
//   function log(type){
//     state.counts[type]++; state.counts.total++;
//     // mark today in week (Mon=0 … Sun=6)
//     const jsDay = new Date().getDay(); // 0=Sun
//     const idx = (jsDay+6)%7;
//     state.week.days[idx] = true;
//     save(); render();
//   }

//   $$('#w-workout button[data-type]').forEach(b=>{
//     b.addEventListener('click', ()=> log(b.dataset.type));
//   });

//   render();
// })();










// ---------------- 4) WORKOUT ----------------
(function workout(){
  const init = ()=>({
    counts:{push:0,pull:0,legs:0,other:0,total:0},
    week:{ isoWeek: isoWeek(), days: Array(7).fill(false) },
    history: [] // NEW: ISO dates when any workout was logged
  });
  let state = JSON.parse(localStorage.getItem(LS.workout)||'null') || init();
  // NEW: migrate old state without history
  if(!state.history) state.history = [];

  const stats = $('#workout-stats'), weekEl = $('#workout-week');
  const save = ()=> localStorage.setItem(LS.workout, JSON.stringify(state));

  function rolloverIfNewWeek(){
    const now = isoWeek();
    if(state.week.isoWeek !== now) state.week = { isoWeek: now, days: Array(7).fill(false) };
  }
  function renderWeek(){
    weekEl.innerHTML = '';
    const labels = ['M','T','W','T','F','S','S'];
    state.week.days.forEach((done,i)=>{
      const d = document.createElement('div');
      d.className = 'day' + (done?' done':'');
      d.textContent = labels[i];
      weekEl.appendChild(d);
    });
  }
  function render(){
    rolloverIfNewWeek();
    // NEW: pill stats for easier orientation
    stats.className = 'stats';
    stats.innerHTML = `
      <span class="stat stat-total">Total ${state.counts.total}</span>
      <span class="stat stat-push">Push ${state.counts.push}</span>
      <span class="stat stat-pull">Pull ${state.counts.pull}</span>
      <span class="stat stat-legs">Legs ${state.counts.legs}</span>
      <span class="stat stat-other">Other ${state.counts.other}</span>
    `;
    renderWeek();
  }

  function log(type){
    state.counts[type]++; state.counts.total++;

    // mark today in week (Mon=0 … Sun=6)
    const jsDay = new Date().getDay(); // 0=Sun
    const idx = (jsDay+6)%7;
    state.week.days[idx] = true;

    // NEW: add today to persistent history for calendar tint
    const iso = todayKey();
    if(!state.history.includes(iso)) state.history.push(iso);

    save(); render();

    // NEW: nudge calendar to repaint
    window.dispatchEvent(new CustomEvent('widgets:workout-logged'));
  }

  $$('#w-workout button[data-type]').forEach(b=>{
    b.addEventListener('click', ()=> log(b.dataset.type));
  });

  render();
})();













// ---------------- 5) CRYPTO (CoinGecko simple fetch + sparkline) ----------------
(function crypto(){
  const coinSel = $('#crypto-coin');
  const priceEl = $('#crypto-price');
  const changeEl = $('#crypto-change');
  const canvas = $('#crypto-chart');
  const ctx = canvas.getContext('2d');

  async function fetchData(id){
    // Simple public endpoints; no API key required.
    const mkt = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(id)}&sparkline=true`).then(r=>r.json());
    return mkt?.[0] || null;
  }
  function drawSparkline(arr){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!arr || !arr.length) return;
    const w = canvas.width, h = canvas.height;
    const min = Math.min(...arr), max = Math.max(...arr);
    const xStep = w/(arr.length-1);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    arr.forEach((v,i)=>{
      const x = i*xStep;
      const y = h - ((v - min)/(max-min || 1))*h;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke(); // default color (theme-safe)
  }
  async function refresh(){
    priceEl.textContent = '…';
    changeEl.textContent = '';
    const id = coinSel.value;
    try{
      const d = await fetchData(id);
      if(!d){ priceEl.textContent = '—'; return; }
      priceEl.textContent = `$${d.current_price.toLocaleString()}`;
      const ch = d.price_change_percentage_24h || 0;
      changeEl.textContent = `${ch>=0? '▲':'▼'} ${Math.abs(ch).toFixed(2)}%`;
      drawSparkline(d.sparkline_in_7d.price.slice(-96)); // ~24h at 15m steps
    }catch(err){
      priceEl.textContent='Error';
    }
  }
  $('#crypto-refresh').addEventListener('click', refresh);
  coinSel.addEventListener('change', refresh);
  refresh();
})();

// ---------------- 6) TIMER ----------------
(function timer(){
  let mins = parseInt($('#timer-mins').value,10) || 25;
  let secsLeft = mins*60, t = null;
  const disp = $('#timer-display');

  function setRunning(on){ disp.classList.toggle('running', !!on); }

  function fmt(n){ return n<10?'0'+n:n; }

  function render(){ disp.textContent = `${fmt(Math.floor(secsLeft/60))}:${fmt(secsLeft%60)}`; }

  function tick(){
    if(secsLeft>0){ secsLeft--; render(); }
    else { clearInterval(t); t=null; setRunning(false); }
  }

  $('#timer-start').addEventListener('click', ()=>{
    if(t) return;
    if(secsLeft<=0){ mins=parseInt($('#timer-mins').value,10)||25; secsLeft=mins*60; }
    t = setInterval(tick, 1000);
    setRunning(true);
  });

  $('#timer-pause').addEventListener('click', ()=>{ if(t){ clearInterval(t); t=null;} setRunning(false); });

  $('#timer-reset').addEventListener('click', ()=>{ clearInterval(t); t=null; mins=parseInt($('#timer-mins').value,10)||25; secsLeft=mins*60; render(); setRunning(false); });

  $('#timer-mins').addEventListener('change', ()=>{ mins=parseInt($('#timer-mins').value,10)||25; secsLeft=mins*60; render(); setRunning(false); localStorage.setItem(LS.timer, JSON.stringify({mins})); });

  // init from LS
  try{ const s = JSON.parse(localStorage.getItem(LS.timer)||'null');
    if(s?.mins){ $('#timer-mins').value = s.mins; mins=s.mins; secsLeft=mins*60; }
   }catch{}

  render();
})();

// ---------------- 7) CALENDAR (reads tasks from AppStorage) ----------------
// (function calendar(){
//   const title = $('#cal-title'), grid = $('#cal-grid');
//   let view = new Date(); view.setDate(1); // first of month

//   function monthTitle(d){
//     return d.toLocaleString(undefined, { month:'long', year:'numeric' });
//   }
//   function firstDow(d){ return (new Date(d.getFullYear(), d.getMonth(), 1).getDay()+6)%7; } // Mon=0
//   function daysInMonth(d){ return new Date(d.getFullYear(), d.getMonth()+1, 0).getDate(); }
//   function countsByDate(){
//     const map = {};
//     (AppStorage.list('task')||[]).forEach(t=>{
//       if(t.due){ map[t.due] = (map[t.due]||0)+1; }
//     });
//     return map;
//   }
//   function render(){
//     const counts = countsByDate();
//     title.textContent = monthTitle(view);
//     grid.innerHTML = '';
//     // headers
//     ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(d=>{
//       const h = document.createElement('div');
//       h.className='cell head'; h.textContent=d; grid.appendChild(h);
//     });
//     const blanks = firstDow(view);
//     for(let i=0;i<blanks;i++){ grid.appendChild(Object.assign(document.createElement('div'),{className:'cell'})); }
//     const days = daysInMonth(view);
//     for(let day=1; day<=days; day++){
//       const cell = document.createElement('div'); cell.className='cell';
//       const iso = `${view.getFullYear()}-${pad2(view.getMonth()+1)}-${pad2(day)}`;
//       const cnt = counts[iso]||0;
//       cell.innerHTML = `<div>${day}</div>${cnt? `<div title="${cnt} task(s) due" class="dot"></div>`:''}`;
//       grid.appendChild(cell);
//     }
//   }
//   $('#cal-prev').addEventListener('click', ()=>{ view.setMonth(view.getMonth()-1); render(); });
//   $('#cal-next').addEventListener('click', ()=>{ view.setMonth(view.getMonth()+1); render(); });

//   render();
// })();









// ---------------- 7) CALENDAR (reads tasks from AppStorage) ----------------
(function calendar(){
  const title = $('#cal-title'), grid = $('#cal-grid');
  let view = new Date(); view.setDate(1); // first of month

  function monthTitle(d){ return d.toLocaleString(undefined, { month:'long', year:'numeric' }); }
  function firstDow(d){ return (new Date(d.getFullYear(), d.getMonth(), 1).getDay()+6)%7; } // Mon=0
  function daysInMonth(d){ return new Date(d.getFullYear(), d.getMonth()+1, 0).getDate(); }

  function countsByDate(){
    const map = {};
    (AppStorage.list('task')||[]).forEach(t=>{
      if(t.due){ map[t.due] = (map[t.due]||0)+1; }
    });
    return map;
  }

  // NEW: read workout history and expose as a Set of ISO dates
  function workoutSet(){
    try{
      const s = JSON.parse(localStorage.getItem(LS.workout)||'null');
      return new Set(s?.history || []);
    }catch{ return new Set(); }
  }

  function render(){
    const counts = countsByDate();
    const worked = workoutSet();

    title.textContent = monthTitle(view);
    grid.innerHTML = '';
    // headers
    ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(d=>{
      const h = document.createElement('div');
      h.className='cell head'; h.textContent=d; grid.appendChild(h);
    });

    const blanks = firstDow(view);
    for(let i=0;i<blanks;i++){ grid.appendChild(Object.assign(document.createElement('div'),{className:'cell'})); }

    const days = daysInMonth(view);
    for(let day=1; day<=days; day++){
      const cell = document.createElement('div'); cell.className='cell';
      const iso = `${view.getFullYear()}-${pad2(view.getMonth()+1)}-${pad2(day)}`;
      const cnt = counts[iso]||0;

      if(worked.has(iso)) cell.classList.add('workout'); // NEW: lightly green tint

      cell.innerHTML = `<div>${day}</div>${cnt? `<div title="${cnt} task(s) due" class="dot"></div>`:''}`;
      grid.appendChild(cell);
    }
  }

  $('#cal-prev').addEventListener('click', ()=>{ view.setMonth(view.getMonth()-1); render(); });
  $('#cal-next').addEventListener('click', ()=>{ view.setMonth(view.getMonth()+1); render(); });

  // NEW: refresh calendar when workouts are logged
  window.addEventListener('widgets:workout-logged', render);

  render();
})();














// ---------------- 8) PLANT ----------------
(function plant(){
  let state = JSON.parse(localStorage.getItem(LS.plant)||'null') || { every:3, last: null };
const everyEl = $('#plant-every'), nextEl = $('#plant-next'), viz = $('#plant-viz');

  function save(){ localStorage.setItem(LS.plant, JSON.stringify(state)); }
  function nextDue(){
    if(!state.last) return 'Not set yet';
    const last = new Date(state.last);
    const next = new Date(last); next.setDate(last.getDate()+Math.max(1, state.every));
    const diff = Math.ceil((next - new Date())/86400000);
    const when = next.toLocaleDateString();
    return diff>0 ? `Next: ${when} (in ${diff} day${diff===1?'':'s'})` :
           diff===0 ? `Due today (${when})` : `Overdue since ${when}`;
  }
  function render(){
    everyEl.value = state.every;
    nextEl.textContent = nextDue();
  }

  // spawn a single 💧 at X% across the plant stage
function spawnDrop(xPct = 50){
  const stage = document.getElementById('plant-viz');
  if(!stage) return;
  const drop = document.createElement('span');
  drop.className = 'drop';
  drop.textContent = '💧';
  drop.style.left = `calc(${xPct}% - 10px)`; // center emoji approx
  stage.appendChild(drop);
  drop.addEventListener('animationend', ()=> drop.remove(), { once:true });
}

// simple drizzle: 3 droplets with tiny delays
function drizzle(){
  const xs = [30, 55, 75].map(v => v + (Math.random()*8 - 4)); // slight randomness
  xs.forEach((x, i) => setTimeout(()=> spawnDrop(x), i*120));
}

$('#plant-watered').addEventListener('click', ()=>{
  state.last = new Date().toISOString();
  viz.classList.add('happy');
  drizzle();                             // 💧💧💧
  setTimeout(()=> viz.classList.remove('happy'), 700);
  save(); render();
});

  $('#plant-reset').addEventListener('click', ()=>{ state.last = null; save(); render(); });
  everyEl.addEventListener('change', ()=>{ state.every = Math.max(1, parseInt(everyEl.value||'3',10)); save(); render(); });

  render();
})();






// ---------------- 9) SUNRISE / SUNSET (OpenWeather) ----------------
(function sun(){
  const API_KEY = window.OPENWEATHER_API_KEY || '';
  const cityEl = $('#sun-city'), timesEl = $('#sun-times'), orb = $('#sun-orb');
  const sky = $('.sky');        // container
  const horizonEl = $('.horizon');

  // state for 1-min updates
  // let loopId = null;

  let fetchId = null, animId = null;



  let last = { lat: null, lon: null, sunrise: 0, sunset: 0 }; // unix seconds

  async function geocodeCity(q){
    const url = new URL('https://api.openweathermap.org/geo/1.0/direct');
    url.search = new URLSearchParams({ q, limit:'1', appid: API_KEY });
    const res = await fetch(url); if(!res.ok) throw new Error('Geo failed');
    const d = await res.json(); if(!d?.length) throw new Error('City not found');
    return { lat: d[0].lat, lon: d[0].lon, label: [d[0].name,d[0].state,d[0].country].filter(Boolean).join(', ') };
  }
  async function current(lat,lon){
    const url = new URL('https://api.openweathermap.org/data/2.5/weather');
    url.search = new URLSearchParams({ lat, lon, appid: API_KEY });
    const res = await fetch(url); if(!res.ok) throw new Error('Weather failed');
    return res.json();
  }

  // map current time to an angle on a full circle:
  // sunrise -> π*0 (left), noon -> π/2 (top), sunset -> π (right),
  // night continues π..2π back to next sunrise.
  function angleFor(nowMs, sunriseMs, sunsetMs){
    const day = 86400000;
    const sr = sunriseMs, ss = sunsetMs;
    if (nowMs >= sr && nowMs <= ss) {
      const f = (nowMs - sr) / Math.max(1, ss - sr);
      return Math.PI * f;                 // 0..π (above horizon)
    }
    if (nowMs > ss) {
      const nextSr = sr + day;
      const f = (nowMs - ss) / Math.max(1, nextSr - ss);
      return Math.PI + Math.PI * Math.min(1, Math.max(0, f)); // π..2π
    }
    // nowMs < sr → night segment from previous sunset to sunrise
    const prevSs = ss - day;
    const f = (nowMs - prevSs) / Math.max(1, sr - prevSs);
    return Math.PI + Math.PI * Math.min(1, Math.max(0, f));   // π..2π
  }

// positioning of the sun on a circle; glow at horizon, dim below
function placeSun(sunrise, sunset, nowMs = Date.now()){
  const rect = sky.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;                 // horizon stays centered
  const rX = Math.max(10, rect.width  / 2 - 14);  // horizontal radius (fits width)
  const rY = Math.max(10, rect.height / 2 - 14);  // vertical radius (uses extra height)

  const a = angleFor(nowMs, sunrise*1000, sunset*1000);
  const x = cx + rX * Math.cos(a);
  const y = cy - rY * Math.sin(a);            // NOTE: minus → noon above horizon

  // center the 20x20 orb
  orb.style.left = (x - 10) + 'px';
  orb.style.top  = (y - 10) + 'px';

  const horizonY = cy;
  const delta = y - horizonY;

  // glow at horizon, dim when below
  orb.classList.toggle('glow', Math.abs(delta) <= 4);
  orb.classList.toggle('dim',  delta > 0);
}




  // format in USER'S local timezone (CE(S)T, EST/EDT, etc.)
  const fmtLocal = s =>
    new Date(s * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' /*, hour12:false*/ });

  async function refreshWX(){
    if (!last.lat || !last.lon) return;
    try{
      const wx = await current(last.lat, last.lon);
      last.sunrise = wx.sys.sunrise;
      last.sunset  = wx.sys.sunset;
      // keep the last city text; we don’t overwrite the label here to avoid extra geocoding
      timesEl.textContent =
        `sunrise ${fmtLocal(last.sunrise)}, sunset ${fmtLocal(last.sunset)}`;
      placeSun(last.sunrise, last.sunset, Date.now());
    }catch(e){
      // keep previous readings if fetch fails
    }
  }



// loop function-----------------------------

  function startLoop(){
  if (fetchId) clearInterval(fetchId);
  if (animId) clearInterval(animId);

  // move the sun every second without extra API calls
  animId = setInterval(() => {
    if (last.sunrise && last.sunset) {
      placeSun(last.sunrise, last.sunset, Date.now());
    }
  }, 1000);

  // refresh sunrise/sunset from API every 60s
  fetchId = setInterval(refreshWX, 60000);
}
  // initial call to set position right away

  async function fetchAndRender(q){
    if(!API_KEY){ timesEl.textContent = 'Add API key in /weather/config.js'; return; }
    try{
      const {lat,lon,label} = await geocodeCity(q);
      last.lat = lat; last.lon = lon;
      const wx = await current(lat,lon);
      last.sunrise = wx.sys.sunrise;
      last.sunset  = wx.sys.sunset;

      timesEl.textContent = `${label}: sunrise ${fmtLocal(last.sunrise)}, sunset ${fmtLocal(last.sunset)}`;
      localStorage.setItem(LS.sun, q);

      // position now & start 1-minute refresh
      placeSun(last.sunrise, last.sunset, Date.now());
      startLoop();
    }catch(e){
      timesEl.textContent = 'Failed to fetch sun times';
    }
  }

  // resize -> re-place orb on the circle
  window.addEventListener('resize', ()=>{
    if (last.sunrise && last.sunset) placeSun(last.sunrise, last.sunset, Date.now());
  });

  $('#sun-fetch').addEventListener('click', ()=>{
    const q = cityEl.value.trim(); if(q) fetchAndRender(q);
  });

  const saved = localStorage.getItem(LS.sun);
  if(saved){ cityEl.value = saved; fetchAndRender(saved); }
})();
