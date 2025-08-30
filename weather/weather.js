/* Weather page logic — vanilla JS, no libs.
   Uses OpenWeather: Geo (direct/reverse), Current, and 5‑day forecast (3‑hour steps).
*/

(function () {
  // ---- Constants & helpers ----
  const API_KEY = window.OPENWEATHER_API_KEY || "";
  const GEO_DIRECT = "https://api.openweathermap.org/geo/1.0/direct";
  const GEO_REVERSE = "https://api.openweathermap.org/geo/1.0/reverse";
  const CURRENT = "https://api.openweathermap.org/data/2.5/weather";
  const FORECAST = "https://api.openweathermap.org/data/2.5/forecast";

  const $ = (sel) => document.querySelector(sel);
  const statusEl = $("#status");
  const resultsEl = $("#results");
  const placeEl = $("#place");
  const updatedEl = $("#updated");
  const tempEl = $("#temp");
  const feelsEl = $("#feels");
  const descEl = $("#desc");
  const iconEl = $("#current-icon");
  const humidityEl = $("#humidity");
  const windEl = $("#wind");
 // const pressureEl = $("#pressure");
 // const visibilityEl = $("#visibility");
  const sunriseEl = $("#sunrise");
  const sunsetEl = $("#sunset");
  const cloudsEl = $("#clouds");
  const forecastGrid = $("#forecast-grid");

  const cityInput = $("#city");
  const form = $("#weather-form");
  const searchBtn = $("#search-btn");
  const locBtn = $("#loc-btn");
  const unitsToggle = $("#units-toggle");
  const rememberChk = $("#remember-city");

  const LS_KEYS = {
    city: "weather:lastCity",
    units: "weather:units", // "metric" | "imperial"
    remember: "weather:rememberCity"
  };

  const fmt = (n, unit = "") => `${Math.round(n)}${unit}`;
  const mpsToKmh = (v) => v * 3.6;

  function getUnits() {
    return unitsToggle.checked ? "imperial" : "metric";
  }
  function setUnitsFromLS() {
    const saved = localStorage.getItem(LS_KEYS.units);
    if (saved === "imperial") unitsToggle.checked = true;
  }
  function persistUnits() {
    localStorage.setItem(LS_KEYS.units, getUnits());
  }
  function setRememberFromLS() {
    rememberChk.checked = localStorage.getItem(LS_KEYS.remember) === "true";
  }
  function persistRemember() {
    localStorage.setItem(LS_KEYS.remember, String(rememberChk.checked));
  }

  function showStatus(msg, isError = false) {
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("error", !!isError);
  }
  function setLoading(loading) {
    searchBtn.disabled = loading;
    locBtn.disabled = loading;
    form.classList.toggle("is-loading", loading);
    showStatus(loading ? "Loading…" : "");
  }
  function ensureKey() {
    if (!API_KEY || API_KEY === "PASTE_YOUR_KEY_HERE") {
      showStatus("Add your OpenWeather API key in weather/config.js.", true);
      return false;
    }
    return true;
  }

  // ---- API calls ----
  async function geocodeCity(q) {
    const url = new URL(GEO_DIRECT);
    url.search = new URLSearchParams({ q, limit: "1", appid: API_KEY });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geo search failed (${res.status})`);
    const data = await res.json();
    if (!data || !data.length) throw new Error("City not found.");
    const { lat, lon, name, country, state } = data[0];
    return { lat, lon, label: [name, state, country].filter(Boolean).join(", ") };
  }

  async function reverseGeocode(lat, lon) {
    const url = new URL(GEO_REVERSE);
    url.search = new URLSearchParams({ lat, lon, limit: "1", appid: API_KEY });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Reverse geo failed (${res.status})`);
    const data = await res.json();
    const { name, country, state } = data?.[0] || {};
    const label = [name, state, country].filter(Boolean).join(", ") || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    return label;
  }

  async function fetchCurrent(lat, lon, units) {
    const url = new URL(CURRENT);
    url.search = new URLSearchParams({ lat, lon, units, appid: API_KEY });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Current weather failed (${res.status})`);
    return res.json();
  }

  async function fetchForecast(lat, lon, units) {
    const url = new URL(FORECAST);
    url.search = new URLSearchParams({ lat, lon, units, appid: API_KEY });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Forecast failed (${res.status})`);
    return res.json();
  }

  // ---- Render ----
  function setIcon(imgEl, iconId, description) {
    // Using official OpenWeather icon set
    imgEl.src = `https://openweathermap.org/img/wn/${iconId}@2x.png`;
    imgEl.alt = description || "";
  }

  function renderCurrent(label, units, data) {
    const uTemp = units === "metric" ? "°C" : "°F";
    const windUnit = units === "metric" ? "km/h" : "mph";
    const windSpeed = units === "metric" ? mpsToKmh(data.wind.speed) : data.wind.speed * 2.237; // m/s → mph

    placeEl.textContent = label || `${data.name}, ${data.sys?.country ?? ""}`;
    updatedEl.textContent = `Updated ${new Date(data.dt * 1000).toLocaleString()}`;

    const { description, icon } = data.weather?.[0] || {};
    setIcon(iconEl, icon, description);
    tempEl.textContent = fmt(data.main.temp, uTemp);
    feelsEl.textContent = fmt(data.main.feels_like, uTemp);
    descEl.textContent = description || "—";

    humidityEl.textContent = `${data.main.humidity}%`;
    windEl.textContent = `${Math.round(windSpeed)} ${windUnit}`;




    // pressureEl.textContent = `${data.main.pressure} hPa`;
    // visibilityEl.textContent = data.visibility ? `${Math.round(data.visibility / 1000)} km` : "—";






    // Use city's local timezone (seconds offset from UTC) for sunrise/sunset
// const tz = data.timezone || 0;
// const toLocalHM = (unixSec) =>
//   new Date((unixSec + tz) * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// sunriseEl.textContent = toLocalHM(data.sys.sunrise);
// sunsetEl.textContent  = toLocalHM(data.sys.sunset);


// Show sunrise/sunset in the USER'S local timezone (e.g., CEST on your device)
const toUserLocalHM = (unixSec) =>
  new Date(unixSec * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

sunriseEl.textContent = toUserLocalHM(data.sys.sunrise);
sunsetEl.textContent  = toUserLocalHM(data.sys.sunset);






    cloudsEl.textContent = `${data.clouds?.all ?? 0}%`;
  }

  function summarizeDaily(list) {
    // Group 3‑hour entries by date and compute min/max around midday for icon/desc
    const byDate = {};
    for (const item of list) {
      const local = new Date(item.dt * 1000);
      const key = local.toISOString().slice(0, 10); // YYYY‑MM‑DD
      byDate[key] ||= [];
      byDate[key].push(item);
    }
    const days = Object.entries(byDate)
      .slice(0, 5)
      .map(([date, items]) => {
        let min = Infinity, max = -Infinity, pick = items[Math.floor(items.length / 2)];
        for (const it of items) {
          if (it.main.temp_min < min) min = it.main.temp_min;
          if (it.main.temp_max > max) max = it.main.temp_max;
          // prefer around 12:00–15:00
          const h = new Date(it.dt * 1000).getHours();
          if (Math.abs(h - 13) < Math.abs(new Date(pick.dt * 1000).getHours() - 13)) pick = it;
        }
        const { description, icon } = pick.weather?.[0] || {};
        return { date, min, max, description, icon };
      });
    return days.slice(0, 5);
  }

  function renderForecast(units, data) {
    const uTemp = units === "metric" ? "°C" : "°F";
    forecastGrid.innerHTML = "";
    const days = summarizeDaily(data.list || []);
    for (const d of days) {
      const el = document.createElement("div");
      el.className = "day";
      const weekday = new Date(d.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
      el.innerHTML = `
        <div class="muted">${weekday}</div>
        <img src="https://openweathermap.org/img/wn/${d.icon}@2x.png" alt="${d.description ?? ""}" width="64" height="64" />
        <div class="hi-lo">${Math.round(d.max)}${uTemp} / ${Math.round(d.min)}${uTemp}</div>
        <div class="muted" style="text-transform:capitalize">${d.description ?? ""}</div>
      `;
      forecastGrid.appendChild(el);
    }
  }

  function showResults(show) {
    resultsEl.classList.toggle("hidden", !show);
  }

  // ---- Orchestration ----
  async function getWeatherByCoords(lat, lon, labelOverride = "") {
    if (!ensureKey()) return;
    const units = getUnits();
    try {
      setLoading(true);
      showResults(false);

      const [current, forecast, label] = await Promise.all([
        fetchCurrent(lat, lon, units),
        fetchForecast(lat, lon, units),
        labelOverride ? Promise.resolve(labelOverride) : reverseGeocode(lat, lon)
      ]);

      renderCurrent(label, units, current);
      renderForecast(units, forecast);

      showResults(true);
      showStatus("");

      // remember city if checkbox checked
      if (rememberChk.checked) {
        localStorage.setItem(LS_KEYS.city, label);
      }
    } catch (err) {
      console.error(err);
      showResults(false);
      showStatus(err.message || "Something went wrong.", true);
    } finally {
      setLoading(false);
    }
  }

  async function getWeatherByCity(city) {
    if (!ensureKey()) return;
    try {
      setLoading(true);
      const { lat, lon, label } = await geocodeCity(city);
      await getWeatherByCoords(lat, lon, label);
    } catch (err) {
      console.error(err);
      showResults(false);
      showStatus(err.message || "Could not find that city.", true);
    } finally {
      setLoading(false);
    }
  }

  // ---- Events ----
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = cityInput.value.trim();
    if (!q) return showStatus("Type a city first.");
    getWeatherByCity(q);
  });

  locBtn.addEventListener("click", () => {
    if (!ensureKey()) return;
    if (!navigator.geolocation) {
      return showStatus("Geolocation not supported by your browser.", true);
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      await getWeatherByCoords(latitude, longitude);
    }, (err) => {
      console.error(err);
      setLoading(false);
      showStatus("Location permission denied or unavailable.", true);
    }, { enableHighAccuracy: true, timeout: 10000 });
  });

  unitsToggle.addEventListener("change", () => {
    persistUnits();
    // If we have a shown result, re-run with same coordinates by parsing current header via reverse geocode
    // Simpler: if a remembered city exists or input has value, fetch again.
    const label = placeEl.textContent.trim();
    if (label) {
      // try to use last city text
      getWeatherByCity(label);
    } else if (cityInput.value.trim()) {
      getWeatherByCity(cityInput.value.trim());
    }
  });

  rememberChk.addEventListener("change", persistRemember);

  // ---- Init ----
  (function init() {
    // Footer year from your shared script already, but in case:
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();

    setUnitsFromLS();
    setRememberFromLS();

    // Pre-fill city from LS if user wants it
    const remembered = localStorage.getItem(LS_KEYS.city);
    if (rememberChk.checked && remembered) {
      cityInput.value = remembered;
      // Auto-fetch on load for remembered city
      getWeatherByCity(remembered);
    } else {
      // Otherwise, try geolocation silently (won't fetch if permission previously blocked)
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => getWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
          () => {} // ignore errors silently on first load
        );
      }
    }
  })();
})();
