// =====================
//  Config
// =====================
const API_KEY = 'bd5e378503939ddaee76f12ad7a97608'; // OpenWeatherMap free key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const HISTORY_KEY = 'skye_weather_history';
const MAX_HISTORY = 8;

// =====================
//  DOM References
// =====================
const cityInput     = document.getElementById('cityInput');
const searchBtn     = document.getElementById('searchBtn');
const themeToggle   = document.getElementById('themeToggle');
const toggleThumb   = document.getElementById('toggleThumb');
const toggleLabel   = document.getElementById('toggleLabel');
const historyChips  = document.getElementById('historyChips');
const historySection = document.getElementById('historySection');
const errorBox      = document.getElementById('errorBox');
const loadingBox    = document.getElementById('loadingBox');
const weatherResult = document.getElementById('weatherResult');
const emptyState    = document.getElementById('emptyState');

// Hero elements
const heroLocation  = document.getElementById('heroLocation');
const heroDate      = document.getElementById('heroDate');
const heroTemp      = document.getElementById('heroTemp');
const heroFeels     = document.getElementById('heroFeels');
const heroIcon      = document.getElementById('heroIcon');
const heroDesc      = document.getElementById('heroDesc');

// Stat elements
const statHumidity  = document.getElementById('statHumidity');
const statWind      = document.getElementById('statWind');
const statPressure  = document.getElementById('statPressure');
const statVis       = document.getElementById('statVis');
const statSunrise   = document.getElementById('statSunrise');
const statSunset    = document.getElementById('statSunset');

// Forecast
const forecastRow   = document.getElementById('forecastRow');

// =====================
//  Theme Toggle
// =====================
let isDark = false;

themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  toggleThumb.textContent = isDark ? '☀️' : '🌙';
  toggleLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
});

// =====================
//  Search History
// =====================
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (e) {
    // localStorage may not be available in all envs
  }
}

function addToHistory(cityName) {
  let history = getHistory();
  // Remove duplicate (case-insensitive)
  history = history.filter(c => c.toLowerCase() !== cityName.toLowerCase());
  // Add to front
  history.unshift(cityName);
  // Trim
  history = history.slice(0, MAX_HISTORY);
  saveHistory(history);
  renderHistory();
}

function removeFromHistory(index) {
  let history = getHistory();
  history.splice(index, 1);
  saveHistory(history);
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  historyChips.innerHTML = '';

  if (history.length === 0) {
    historySection.style.display = 'none';
    return;
  }

  historySection.style.display = 'flex';

  history.forEach((city, i) => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.innerHTML = `📍 ${city} <span class="chip-del">✕</span>`;

    // Click chip to search
    chip.addEventListener('click', (e) => {
      if (e.target.classList.contains('chip-del')) {
        e.stopPropagation();
        removeFromHistory(i);
      } else {
        cityInput.value = city;
        fetchWeather(city);
      }
    });

    historyChips.appendChild(chip);
  });
}

// =====================
//  Utility Functions
// =====================
function getWeatherEmoji(code) {
  if (code >= 200 && code < 300) return '⛈️';
  if (code >= 300 && code < 400) return '🌦️';
  if (code >= 500 && code < 600) return '🌧️';
  if (code >= 600 && code < 700) return '❄️';
  if (code >= 700 && code < 800) return '🌫️';
  if (code === 800)               return '☀️';
  if (code === 801)               return '🌤️';
  if (code === 802)               return '⛅';
  if (code >= 803)                return '☁️';
  return '🌡️';
}

function getWindDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatTime(unixTimestamp, offsetSeconds) {
  // Convert to local time of the city
  const utcMs = (unixTimestamp + offsetSeconds) * 1000;
  const d = new Date(utcMs);
  const h = String(d.getUTCHours()).padStart(2, '0');
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function formatDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

function getDayName(unixTimestamp) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date(unixTimestamp * 1000).getDay()];
}

// =====================
//  UI State Helpers
// =====================
function showLoading() {
  emptyState.style.display    = 'none';
  weatherResult.style.display = 'none';
  errorBox.style.display      = 'none';
  loadingBox.style.display    = 'block';
}

function showError(message) {
  loadingBox.style.display    = 'none';
  weatherResult.style.display = 'none';
  emptyState.style.display    = 'none';
  errorBox.textContent        = `❌ ${message}`;
  errorBox.style.display      = 'block';
}

function showResult() {
  loadingBox.style.display    = 'none';
  errorBox.style.display      = 'none';
  emptyState.style.display    = 'none';
  weatherResult.style.display = 'block';
}

// =====================
//  Render Weather Data
// =====================
function renderCurrentWeather(data) {
  const temp     = Math.round(data.main.temp);
  const feels    = Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const pressure = data.main.pressure;
  const windKph  = Math.round(data.wind.speed * 3.6);
  const windDir  = getWindDirection(data.wind.deg || 0);
  const visKm    = data.visibility ? (data.visibility / 1000).toFixed(1) : '--';
  const sunrise  = formatTime(data.sys.sunrise, data.timezone);
  const sunset   = formatTime(data.sys.sunset, data.timezone);
  const icon     = getWeatherEmoji(data.weather[0].id);
  const desc     = data.weather[0].description;
  const country  = data.sys.country ? `, ${data.sys.country}` : '';

  // Hero
  heroLocation.textContent = `📍 ${data.name}${country}`;
  heroDate.textContent     = formatDate();
  heroTemp.textContent     = `${temp}°C`;
  heroFeels.textContent    = `Feels like ${feels}°C`;
  heroIcon.textContent     = icon;
  heroDesc.textContent     = desc;

  // Stats
  statHumidity.textContent = `${humidity}%`;
  statWind.textContent     = `${windKph} km/h ${windDir}`;
  statPressure.textContent = `${pressure} hPa`;
  statVis.textContent      = `${visKm} km`;
  statSunrise.textContent  = sunrise;
  statSunset.textContent   = sunset;
}

function renderForecast(foreData) {
  // Group forecast list by day, pick one entry per day (the one at noon or first available)
  const dailyMap = {};

  foreData.list.forEach(item => {
    const day = getDayName(item.dt);
    const hour = new Date(item.dt * 1000).getUTCHours();

    if (!dailyMap[day]) {
      dailyMap[day] = {
        hi: item.main.temp_max,
        lo: item.main.temp_min,
        icon: getWeatherEmoji(item.weather[0].id),
        dt: item.dt,
        score: Math.abs(hour - 12) // prefer entries closer to noon
      };
    } else {
      // Update hi/lo
      dailyMap[day].hi = Math.max(dailyMap[day].hi, item.main.temp_max);
      dailyMap[day].lo = Math.min(dailyMap[day].lo, item.main.temp_min);
      // Prefer noon entry for icon
      const newScore = Math.abs(hour - 12);
      if (newScore < dailyMap[day].score) {
        dailyMap[day].icon = getWeatherEmoji(item.weather[0].id);
        dailyMap[day].score = newScore;
      }
    }
  });

  const days = Object.entries(dailyMap).slice(0, 6);
  forecastRow.innerHTML = '';

  days.forEach(([day, d]) => {
    const card = document.createElement('div');
    card.className = 'fc-card';
    card.innerHTML = `
      <div class="fc-day">${day}</div>
      <div class="fc-icon">${d.icon}</div>
      <div class="fc-hi">${Math.round(d.hi)}°</div>
      <div class="fc-lo">${Math.round(d.lo)}°</div>
    `;
    forecastRow.appendChild(card);
  });
}

// =====================
//  Async Fetch Weather
// =====================
async function fetchWeather(cityName) {
  const city = cityName || cityInput.value.trim();
  if (!city) return;

  showLoading();

  try {
    // Fetch current weather and forecast concurrently
    const [currentRes, forecastRes] = await Promise.all([
      fetch(`${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetch(`${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`)
    ]);

    const currentData  = await currentRes.json();
    const forecastData = await forecastRes.json();

    // Check for API errors
    if (currentData.cod !== 200) {
      throw new Error(currentData.message || 'City not found');
    }
    if (forecastData.cod !== '200') {
      throw new Error(forecastData.message || 'Forecast unavailable');
    }

    // Render
    renderCurrentWeather(currentData);
    renderForecast(forecastData);
    addToHistory(`${currentData.name}${currentData.sys.country ? ', ' + currentData.sys.country : ''}`);
    showResult();

  } catch (error) {
    let msg = error.message;
    if (msg === 'city not found') msg = 'City not found. Please check the spelling and try again.';
    else if (msg === 'Failed to fetch') msg = 'Network error. Please check your connection.';
    showError(msg);
  }
}

// =====================
//  Event Listeners
// =====================
searchBtn.addEventListener('click', () => fetchWeather());

cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') fetchWeather();
});

// =====================
//  Init
// =====================
renderHistory();