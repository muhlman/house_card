/**
 * Fork_U-House_Card v12.0 (AI Storyteller Edition) - release 1.666.4
 * * BATTERY: 60 FPS by default; battery_saver: true caps touch screens at 20/30 FPS. The canvas stops off screen,
 *   on a hidden page and when nothing is drawn; badges rebuilt only when a card entity (rooms, overlays, events) changes.
 * * FIX: Current rain rate from precipitation_entity (weather entities have no precipitation attribute); 0 stays 0.
 * * FEATURE: Long, descriptive, "AI-like" status messages with context & reasoning.
 * * FEATURE: Pollen support restored & integrated into advice logic.
 * * FEATURE: Wind Chill logic (Wind + Cold temp = specific advice).
 * * VISUALS: Prism Classic (Stars, Fog, No-Glow Rain) + Gaming Ambient Mode.
 */

// Frame clock: the same algorithm as src/utils/frame-clock.js of fork_u-weather_aware_2. Loops that use it
// with the same fps draw on the same display refresh (a grid in wall-clock time), so the house card and
// the full-screen weather effect draw on the same refreshes instead of separate ones.
const TAU = Math.PI * 2;

class FrameClock {
  constructor() {
    this.vsync = 1000 / 60; // refresh interval, measured from rAF times
    this.blockMin = Infinity;
    this.blockN = 0;
    this.prevTs = 0;
    this.cx = 0; // running circular mean of the refresh phase
    this.cy = 0;
    this.nextK = -Infinity;
  }

  /** True when the refresh at rAF time `ts` is on the grid for `fps`. Call once per rAF. */
  due(ts, fps) {
    if (this.prevTs) {
      const d = ts - this.prevTs;
      if (d > 3 && d < this.blockMin) this.blockMin = d;
      if (++this.blockN >= 60) {
        if (this.blockMin >= 4 && this.blockMin <= 50) this.vsync = this.blockMin;
        this.blockMin = Infinity;
        this.blockN = 0;
      }
    }
    this.prevTs = ts;
    const vs = this.vsync;
    const abs = ((typeof performance !== 'undefined' && performance.timeOrigin) || 0) + ts;
    const a = ((abs % vs) / vs) * TAU;
    this.cx = this.cx * 0.9 + Math.cos(a);
    this.cy = this.cy * 0.9 + Math.sin(a);
    const phase = (((Math.atan2(this.cy, this.cx) / TAU) + 1) % 1) * vs;
    const k = Math.round((abs - phase) / vs); // index of this refresh, the same in every loop
    const m = Math.max(1, Math.round(1000 / fps / vs)); // draw on every m-th refresh
    if (k < this.nextK && this.nextK - k <= m) return false;
    this.nextK = (Math.floor(k / m) + 1) * m;
    return true;
  }
}

const TRANSLATIONS = {
    en: {
        loading: "Analyzing environmental data...",
        home_median: "Home",
        
        // Conditions
        clear_night: "Clear Night", cloudy: "Cloudy", fog: "Fog", hail: "Hail",
        lightning: "Thunderstorm", lightning_rainy: "Thunderstorm & Rain",
        partlycloudy: "Partly Cloudy", pouring: "Pouring Rain", rainy: "Rainy",
        snowy: "Snowy", sunny: "Sunny", windy: "Windy",
        
        // --- AI NARRATIVES ---
        
        // 1. DANGER / STORM
        alert_storm: "⚠️ CRITICAL ALERT: A storm with lightning is active nearby. Strong winds and heavy rain are expected. Please secure loose objects outside and stay indoors for safety.",
        
        // 2. HEALTH (AQI / POLLEN)
        alert_aqi_bad: "😷 SMOG ALERT: Air quality is critical (PM2.5: {val}). Prolonged exposure is dangerous. Keep windows closed and run your air purifier.",
        alert_aqi_mod: "😶 AIR QUALITY WARNING: PM2.5 levels are elevated ({val}). Sensitive groups should limit outdoor exertion today.",
        alert_pollen: "🤧 ALLERGY ALERT: High pollen concentration detected. If you suffer from allergies, keep windows shut and have your medication ready.",
        
        // 3. FORECAST (FUTURE RAIN/SNOW)
        advice_rain_soon: "☂️ PLAN AHEAD: Rain is approaching and expected around {time} (approx. {val} mm). Don't leave without an umbrella.",
        advice_snow_soon: "❄️ WINTER ALERT: Snowfall is expected around {time}. Road conditions may deteriorate rapidly. Drive with caution.",
        
        // 4. CURRENT WEATHER
        advice_rain_now: "🌧️ CURRENTLY RAINING: Intensity is {val} mm/h. Wet surfaces and reduced visibility. Drive safely and wear waterproof gear.",
        advice_snow_now: "🌨️ SNOWING: Snow is falling right now. Enjoy the view, but dress warmly if you head out.",
        
        // 5. UV / SUN
        alert_uv_high: "☀️ HIGH UV RADIATION: The UV Index is {val}. Unprotected skin can burn quickly. Use sunscreen and wear sunglasses if you go out.",
        
        // 6. TEMPERATURE + WIND (Wind Chill)
        advice_cold_wind: "🥶 WIND CHILL WARNING: It's {val}{unit}, but the strong wind makes it feel much colder. Wear windproof layers and a hat.",
        advice_cold: "🧣 COLD WEATHER: Outside temperature is {val}{unit}. It's chilly—make sure to zip up your jacket and keep warm.",
        
        advice_hot: "🔥 HEAT ADVISORY: Temperatures have reached {val}{unit}. Avoid strenuous activity in direct sunlight and drink plenty of water.",
        advice_nice: "😎 COMFORTABLE CONDITIONS: Weather is stable at {val}{unit} with moderate wind. Great time for a walk or airing out the house.",
        
        advice_gaming: "🎮 GAMING MODE: Immersive lighting active. Notifications silenced.",
    },
    pl: {
        loading: "Analizuję dane środowiskowe...",
        home_median: "Dom",
        
        // Warunki
        clear_night: "Bezchmurnie", cloudy: "Pochmurno", fog: "Mgła", hail: "Grad",
        lightning: "Burza", lightning_rainy: "Burza z deszczem",
        partlycloudy: "Częściowe zachm.", pouring: "Ulewa", rainy: "Deszcz",
        snowy: "Śnieg", sunny: "Słonecznie", windy: "Wietrznie",
        
        // --- AI NARRACJA ---
        
        // 1. ZAGROŻENIE
        alert_storm: "<span class='value-pill pill-1'>⚠️ <b>OSTRZEŻENIE KRYTYCZNE</b></span>  W pobliżu wykryto burzę. Spodziewaj się wyładowań i silnego wiatru. Zabezpiecz ogród i pozostań w domu.",
        
        // 2. ZDROWIE (SMOG / PYŁKI)
        alert_aqi_bad: "<span class='value-pill pill-1'>😷 <b>ALARM SMOGOWY</b></span>  Jakość powietrza jest fatalna <span class='value-pill'>PM2.5: <b>{val}</b></span>. Wyjście na zewnątrz grozi problemami oddechowymi. Zamknij okna i włącz oczyszczacz.",
        alert_aqi_mod: "<span class='value-pill pill-1'>😶 <b>OSTRZEŻENIE</b></span>  Podwyższone stężenie pyłów <span class='value-pill'>PM2.5: <b>{val}</b></span>. Jakość powietrza jest przeciętna. Osoby wrażliwe powinny unikać wysiłku na zewnątrz.",
        alert_pollen: "<span class='value-pill pill-1'>🤧 <b>ALARM DLA ALERGIKÓW</b></span>  Wykryto bardzo wysokie stężenie pyłków. Przygotuj leki przeciwhistaminowe i unikaj wietrzenia sypialni.",
        
        // 3. PROGNOZA (NADCHODZĄCE)
        advice_rain_soon: "<span class='value-pill pill-1'>☂️ <b>WEŹ PARASOL</b></span>  Nadciągają opady deszczu. Spodziewaj się ich ok. godziny <span class='value-pill'><b>{time}</b></span>. Prognozowane <span class='value-pill'><b>{val}</b> mm</span>",
        advice_snow_soon: "<span class='value-pill pill-1'>❄️ <b>ZACHOWAJ OSTROŻNOŚĆ</b></span>  Ok. godziny <span class='value-pill'><b>{time}</b></span> zacznie padać śnieg. Warunki drogowe mogą się gwałtownie pogorszyć.",
        
        // 4. AKTUALNA POGODA
        advice_rain_now: "<span class='value-pill pill-1'>🌧️ <b>DESZCZ</b></span>  Aktualny opad to <span class='value-pill'><b>{val}</b> mm/h</span>. Jest mokro i ślisko. Jeśli musisz wyjść, koniecznie weź kurtkę przeciwdeszczową.",
        advice_snow_now: "<span class='value-pill pill-1'>🌨️ <b>ŚNIEG</b></span>  Na zewnątrz sypie śnieg. Jest <span class='value-pill'><b>malowniczo</b></span>, ale pamiętaj o ciepłym ubraniu i czapce.",
        
        // 5. UV
        alert_uv_high: "<span class='value-pill pill-1'>☀️ <b>PROMIENIOWANIE</b></span>  Indeks UV wynosi <span class='value-pill'><b>{val}</b></span>. Skóra może ulec poparzeniu. Koniecznie użyj kremu z filtrem i okularów przeciwsłonecznych.",
        
        // 6. TEMPERATURA + WIATR
        advice_cold_wind: "<span class='value-pill pill-1'>🥶 <b>WIATR</b></span>  Jest <span class='value-pill'><b>{val}</b> {unit}</span>, ale silny wiatr sprawia, że temperatura odczuwalna jest znacznie niższa. Ubierz się „na cebulkę” i chroń uszy.",
        advice_cold: "<span class='value-pill pill-1'>🧣 <b>ZIMNO</b></span>  Temperatura wynosi <span class='value-pill'><b>{val}</b> {unit}</span>. Ubierz ciepłą kurtkę przed wyjściem. Warto sprawdzić szczelność okien.",
        
        advice_hot: "<span class='value-pill pill-1'>🔥 <b>GORĄC</b></span>  Temperatura osiągnęła <span class='value-pill'><b>{val}</b> {unit}</span>. Unikaj słońca w godzinach szczytu, pij dużo wody i zasłoń rolety.",
        advice_nice: "😎 Pogoda jest stabilna, temperatura przyjemna <span class='value-pill'><b>{val}</b> {unit}</span>. To <span class='value-pill'>idealny</span> moment na spacer lub przewietrzenie mieszkania.",
        
        advice_gaming: "<span class='value-pill pill-1'>🎮 <b>TRYB IMERSYJNY</b></span>  Tryb kina lub gry aktywny. Sterowanie <span class='value-pill'><b>AmbiLight</b></span> włączone.",
    }
};

class ForkUHouseCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._hass = null;
      this._config = {};
      this._animationFrame = null;
      this._canvas = null;
      this._ctx = null;
      this._resizeObserver = null;
      
      // Visuals
      this._particles = []; 
      this._clouds = [];
      this._stars = [];
      this._fogParticles = [];
      
      // Lightning
      this._lightningTimer = 0;
      this._flashOpacity = 0;
      this._lightningBolt = null;

      // Battery: frame cap, visibility, change detection
      this._lastFrameTs = 0;
      this._frameClock = new FrameClock();
      this._k = 1;
      this._onScreen = true;
      this._io = null;
      this._sig = '';
      this._onVis = () => this._kick();
    }
  
    static getStubConfig() {
      return {
        language: "pl",
        image_path: "/local/house_card/images/",
        
        // Entities
        weather_entity: "weather.forecast_home",
        season_entity: "sensor.season",
        sun_entity: "sun.sun",
        cloud_coverage_entity: "sensor.openweathermap_cloud_coverage",
        party_mode_entity: "input_boolean.gaming_mode",  // enables gaming ambient
        
        // AI Sensors
        aqi_entity: "sensor.waqi_pm2_5", 
        pollen_entity: "sensor.pollen_level", // Returns: 'High', 'Moderate', or number
        uv_entity: "sensor.uv_index",
        wind_speed_entity: "sensor.wind_speed",
        wind_direction_entity: "sensor.wind_bearing",

        rooms: [{ name: "Salon", entity: "sensor.salon_temp", x: 50, y: 50, weight: 1 }]
      };
    }
  
    setConfig(config) {
      if (!config.rooms || !Array.isArray(config.rooms)) throw new Error("Missing 'rooms' list.");
      this._config = config;
      this._lang = config.language || 'en';
      this._sig = '';
      this._render();
    }
  
    set hass(hass) {
      this._hass = hass;
      this._updateData();
    }

    _t(key, repl = {}) {
        repl = { unit: this._tempUnit(), ...repl };
        let txt = TRANSLATIONS[this._lang]?.[key] || TRANSLATIONS['en'][key] || key;
        Object.keys(repl).forEach(k => { txt = txt.replace(`{${k}}`, repl[k]); });
        return txt;
    }
  
    // Unit handling: thresholds in this card are Celsius / km/h; HA may be imperial.
    _tempUnit() {
        return this._config.temperature_unit || this._hass?.config?.unit_system?.temperature || '°C';
    }
    _isFahrenheit() { return this._tempUnit() === '°F'; }
    _toC(v) { return this._isFahrenheit() ? (v - 32) * 5 / 9 : v; }
    // Unit order: wind_speed_unit in the config, then the unit the source reports
    // (a sensor's unit_of_measurement, a weather entity's wind_speed_unit), then HA's unit system.
    _toKmh(v, sourceUnit) {
        const u = String(this._config.wind_speed_unit || sourceUnit || this._hass?.config?.unit_system?.wind_speed || 'km/h').toLowerCase();
        if (u === 'mph') return v * 1.609344;
        if (u === 'm/s') return v * 3.6;
        if (u === 'kn' || u === 'kt') return v * 1.852;
        if (u === 'ft/s') return v * 1.09728;
        return v;
    }

    connectedCallback() {
      const card = this.shadowRoot ? this.shadowRoot.querySelector('.card') : null;
      if (card && card !== this._observedCard) {
          // _render() made a new card: observe the new one
          if (this._resizeObserver) { this._resizeObserver.disconnect(); this._resizeObserver = null; }
          if (this._io) { this._io.disconnect(); this._io = null; }
          this._observedCard = card;
      }
      if (card && !this._resizeObserver) {
          this._resizeObserver = new ResizeObserver(() => this._resizeCanvas());
          this._resizeObserver.observe(card);
      }
      if (card && !this._io && 'IntersectionObserver' in window) {
          this._io = new IntersectionObserver(entries => {
              this._onScreen = entries.some(e => e.isIntersecting);
              this._kick();
          });
          this._io.observe(card);
      }
      document.removeEventListener('visibilitychange', this._onVis);
      document.addEventListener('visibilitychange', this._onVis);
      this._kick();
    }
  
    disconnectedCallback() {
      if (this._resizeObserver) { this._resizeObserver.disconnect(); this._resizeObserver = null; }
      if (this._io) { this._io.disconnect(); this._io = null; }
      this._observedCard = null;
      document.removeEventListener('visibilitychange', this._onVis);
      this._stopLoop();
    }

    // --- Battery: run the canvas loop only when it is seen and has something to draw ---
    _canRun() {
      return this.isConnected && this._onScreen && document.visibilityState !== 'hidden';
    }

    _needsAnimation() {
      if (!this._hass || !this._config || !this._ctx) return false;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      if (this._flashOpacity > 0) return true;
      const wEnt = this._config.weather_entity;
      const wState = this._config.test_weather_state || (wEnt ? this._hass.states[wEnt]?.state : "");
      const isNight = this._hass.states[this._config.sun_entity || 'sun.sun']?.state === 'below_horizon';
      const coverage = this._getCloudCoverage();
      if (isNight && coverage < 80) return true;
      if (wState === 'fog' || (isNight && ['rainy','cloudy'].includes(wState))) return true;
      if ((wState && !['clear-night','sunny'].includes(wState)) || coverage > 20) return true;
      return ['rainy','pouring','lightning','lightning-rainy','snowy','snowy-rainy'].includes(wState);
    }

    _stopLoop() {
      if (this._animationFrame) cancelAnimationFrame(this._animationFrame);
      this._animationFrame = null;
    }

    _kick() {
      if (this._canRun() && this._needsAnimation()) {
        if (!this._animationFrame) {
          if (!this._starsReady) { this._initStars(); this._starsReady = true; }
          this._lastFrameTs = 0;
          this._animationFrame = requestAnimationFrame(t => this._animate(t));
        }
      } else {
        this._stopLoop();
        if (this._ctx && this._canRun()) this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
      }
    }

    // 60 fps everywhere by default. battery_saver: true restores upstream's touch-screen cap: 30 fps while
    // rain, snow or lightning falls; 20 fps for stars, clouds and fog, which move less than a pixel per frame
    // at 20 fps up to about 16 km/h of wind (30 fps above).
    _fpsCap(wState, moveSpeed) {
      if (this._config.battery_saver !== true) return 60;
      if (!(('ontouchstart' in window) || navigator.maxTouchPoints > 0)) return 60;
      const fast = ['rainy', 'pouring', 'lightning', 'lightning-rainy', 'snowy', 'snowy-rainy'].includes(wState) ||
        this._flashOpacity > 0 || (this._lightningBolt && this._lightningBolt.life > 0) || moveSpeed > 1.1;
      return fast ? 30 : 20;
    }

    _stateSig() {
      const c = this._config, st = this._hass.states;
      const ids = [c.weather_entity, c.sun_entity || 'sun.sun', c.season_entity, c.cloud_coverage_entity, c.aqi_entity, c.pollen_entity,
        c.uv_entity, c.wind_speed_entity, c.wind_direction_entity, c.precipitation_entity, c.party_mode_entity, ...(c.rooms || []).map(r => r.entity),
        ...(Array.isArray(c.overlays) ? c.overlays : []).map(o => o && o.entity),
        ...(Array.isArray(c.events) ? c.events : []).map(e => e && e.entity)];
      return new Date().toDateString() + '|' + (c.test_weather_state || '') + '|' + ids.map(id => (id && st[id]) ? st[id].last_updated : '-').join('|');
    }

     // --- NOWA LOGIKA WYBORU OBRAZKA ---
    _timeOfDay() {
        const sunState = this._hass.states[this._config.sun_entity || 'sun.sun']?.state || 'above_horizon';
        return sunState === 'below_horizon' ? 'night' : 'day';
    }

    _season() {
        let season = this._hass.states[this._config.season_entity]?.state || 'summer';
        const seasonMap = { 'wiosna': 'spring', 'lato': 'summer', 'jesień': 'autumn', 'zima': 'winter' };
        if (seasonMap[season]) season = seasonMap[season];
        return season.toLowerCase();
    }

    // HA weather state -> filename suffix; null for sunny / clear-night (base image).
    // cloudy and partlycloudy map to "overcast", which falls back to the base image when
    // no overcast file exists.
    _weatherSuffix() {
        const wStateRaw = this._hass.states[this._config.weather_entity]?.state;
        if (!wStateRaw) return null;
        const s = wStateRaw.toLowerCase();
        if (['lightning', 'lightning-rainy'].includes(s)) return 'lightning';
        if (['rainy', 'pouring'].includes(s)) return 'rainy';
        if (['snowy', 'snowy-rainy'].includes(s)) return 'snowy';
        if (s === 'hail') return 'hail';
        if (s === 'fog') return 'fog';
        if (['cloudy', 'partlycloudy'].includes(s)) return 'overcast';
        return null;
    }

    // Default is OUTSIDE the HACS-managed folder (config/www/community/...), which HACS wipes on every update.
    _imagePath() {
        return this._config.image_path || "/local/house_card/images/";
    }

    // Overlay image candidates, most specific first. Tokens: {time} day|night, {season},
    // {weather} (rainy|snowy|fog|lightning|hail, same mapping as the house image).
    // Each fallback drops a token together with its joining underscore, e.g.
    // car_{season}_{weather}_{time}.png -> car_winter_snowy_night.png, car_winter_night.png,
    // car_snowy_night.png, car_night.png. Missing files are skipped at load time.
    _overlayCandidates(name) {
        const time = this._timeOfDay(), season = this._season(), weather = this._weatherSuffix();
        const strip = (str, tok) => str.replace(new RegExp(`_?\\{${tok}\\}_?`, 'g'), m =>
            (m.startsWith('_') && m.endsWith('_')) ? '_' : '');
        let variants = [String(name)];
        const expand = (tok, val) => {
            const out = [];
            variants.forEach(v => {
                if (!v.includes(`{${tok}}`)) { out.push(v); return; }
                if (val) out.push(v.split(`{${tok}}`).join(val));
                out.push(strip(v, tok));
            });
            variants = out;
        };
        expand('weather', weather);
        expand('season', season);
        variants = variants.map(v => v.split('{time}').join(time));
        const seen = new Set();
        return variants.filter(v => !seen.has(v) && seen.add(v))
            .map(f => /^(\/|https?:)/.test(f) ? f : `${this._imagePath()}${f}`);
    }

    // Load the first candidate that exists; remembers misses so they are not re-probed.
    _loadFirstAvailable(candidates, onDone) {
        if (!this._missingImages) this._missingImages = new Set();
        const next = (i) => {
            if (i >= candidates.length) { onDone(null); return; }
            const url = candidates[i];
            if (this._missingImages.has(url)) { next(i + 1); return; }
            const img = new Image();
            img.onload = () => onDone(url);
            img.onerror = () => { this._missingImages.add(url); next(i + 1); };
            img.src = url;
        };
        next(0);
    }

    // Date window test on MM-DD strings; a window may wrap the year end (12-14 .. 01-14).
    _inDateWindow(from, to) {
        const parse = (v) => { const m = String(v || '').match(/^(\d{1,2})-(\d{1,2})$/); return m ? parseInt(m[1], 10) * 100 + parseInt(m[2], 10) : null; };
        const now = new Date();
        const today = parse(this._config.test_date) ?? ((now.getMonth() + 1) * 100 + now.getDate());
        const a = parse(from), b = parse(to ?? from);
        if (a === null || b === null) return false;
        return a <= b ? (today >= a && today <= b) : (today >= a || today <= b);
    }

    // Shared trigger for events and overlays: entity in one of its states, or today inside
    // the from/to window. With neither configured, `always` decides (overlays: on, events: off).
    // Default state is "home" for person / device_tracker entities and "on" for anything else.
    // Entity state with an optional test override: test_states: { person.mike: not_home }
    _stateOf(entityId) {
        const t = this._config.test_states;
        if (t && Object.prototype.hasOwnProperty.call(t, entityId)) return String(t[entityId]);
        return this._hass.states[entityId]?.state;
    }

    _isActive(cfg, always) {
        if (cfg.entity) {
            const isPresence = /^(person|device_tracker)\./.test(cfg.entity);
            const want = cfg.states || cfg.state || (isPresence ? 'home' : 'on');
            const wanted = Array.isArray(want) ? want : [want];
            if (wanted.includes(this._stateOf(cfg.entity))) return true;
        }
        if (cfg.from && this._inDateWindow(cfg.from, cfg.to)) return true;
        return !cfg.entity && !cfg.from ? always : false;
    }

    // First event whose entity is in one of its states, or whose date window contains today.
    _activeEvent() {
        const events = Array.isArray(this._config.events) ? this._config.events : [];
        return events.find(ev => this._isActive(ev, false)) || null;
    }

    // Returns house image candidates, most specific first; the first that exists is shown.
    _calculateImage() {
        const path = this._imagePath();
        
        // 1. Pora Dnia
        const timeOfDay = this._timeOfDay();

        // 2. Events (config `events:`) take priority: an entity state or a date window
        //    swaps the whole house image, e.g. 4th of July or a birthday.
        const event = this._activeEvent();
        if (event && event.image) {
            const candidates = this._overlayCandidates(event.image);
            return [...candidates, `${path}${this._season()}_${timeOfDay}.png`];
        }

        // 3. Christmas (built in; `xmas: false` disables it)
        if (this._config.xmas !== false && this._inDateWindow('12-14', '01-14')) {
            return [`${path}winter_xmas_${timeOfDay}.png`];
        }

        // 3. Sezon
        const season = this._season();

        // 4. Ścisłe Mapowanie Pogody (Strict Mapping)
        const weatherSuffix = this._weatherSuffix();

        // 5. Weather image: used when the file exists, unless disabled for this combination.
        //    img_{season}_{time}_{weather}: false (either key order) turns one image off;
        //    auto_weather_images: false restores opt-in behaviour (only explicit true is used).
        const base = `${path}${season}_${timeOfDay}.png`;
        if (!weatherSuffix) return [base];
        const flag = this._config[`img_${season}_${timeOfDay}_${weatherSuffix}`]
                  ?? this._config[`img_${season}_${weatherSuffix}_${timeOfDay}`];
        if (flag === false) return [base];
        if (flag !== true && this._config.auto_weather_images === false) return [base];
        return [`${path}${season}_${weatherSuffix}_${timeOfDay}.png`, base];
    }

    // --- DATA LOGIC ---
    _updateData() {
      if (!this._hass || !this.shadowRoot.querySelector('.card')) return;
      const sig = this._stateSig();
      if (sig === this._sig) { this._kick(); return; }
      this._sig = sig;

      // --- AKTUALIZACJA TŁA (DYNAMICZNA) ---
      const candidates = this._calculateImage();
      const key = candidates.join('|');
      // Only re-resolve when the wanted set changes, so the image does not flicker
      if (this._currentImageKey !== key) {
          this._currentImageKey = key;
          const bgEl = this.shadowRoot.querySelector('.bg-image');
          if (bgEl) {
              this._loadFirstAvailable(candidates, (url) => {
                  if (this._currentImageKey !== key || !url) return;
                  this._currentImageUrl = url;
                  bgEl.style.backgroundImage = `url('${url}')`;
              });
          }
      }

      this._updateOverlays();

      // Rooms & Median
      const roomsData = this._config.rooms.map(r => {
        const s = this._hass.states[r.entity];
        const v = s ? parseFloat(s.state) : null;
        return { ...r, value: v, valid: !isNaN(v) };
      });
      
      const weighted = roomsData.filter(r => r.valid && (r.weight === undefined || r.weight > 0)).map(r => r.value).sort((a,b)=>a-b);
      let median = 0;
      if (weighted.length > 0) {
        const mid = Math.floor(weighted.length/2);
        median = weighted.length % 2 !== 0 ? weighted[mid] : (weighted[mid-1]+weighted[mid])/2;
      }
  
      // Updates
      this._updateBadges(roomsData);
      this._handleGamingMode();
      this._handleDayNight();
      this._generateAIStatus(median);
  
      // Animation Loop
      if (this._canvas) this._kick();
    }
  
    // Optional overlays (a car per person, holiday decorations): shown while the entity is in
    // one of the configured states (default "home" for person / device_tracker, else "on") or
    // while today is inside from/to.
    // Images are full-frame transparent PNGs sized like the house.
    _updateOverlays() {
      const layer = this.shadowRoot.querySelector('.overlay-layer');
      if (!layer) return;
      const overlays = Array.isArray(this._config.overlays) ? this._config.overlays : [];
      if (!this._overlayEls) this._overlayEls = [];
      overlays.forEach((ov, i) => {
          // Positioned sprite (x/y given) or full-frame image (default)
          const positioned = ov.x !== undefined && ov.y !== undefined;
          let el = this._overlayEls[i];
          if (el && el.dataset.mode !== (positioned ? 'sprite' : 'frame')) { el.remove(); el = null; }
          if (!el) {
              el = document.createElement(positioned ? 'img' : 'div');
              el.className = positioned ? 'overlay-sprite' : 'overlay-image';
              el.dataset.mode = positioned ? 'sprite' : 'frame';
              layer.appendChild(el);
              this._overlayEls[i] = el;
          }
          if (positioned) {
              const x = parseFloat(ov.x), y = parseFloat(ov.y);
              el.style.left = `${x}%`; el.style.top = `${y}%`;
              el.style.width = `${parseFloat(ov.width ?? 20)}%`;
          }
          // Stacking: explicit z, else objects lower on screen draw in front (isometric), else list order
          el.style.zIndex = String(ov.z !== undefined ? parseInt(ov.z, 10) : (positioned ? Math.round(parseFloat(ov.y)) : i));
          const visible = this._isActive(ov, true);
          const candidates = ov.image ? this._overlayCandidates(ov.image) : [];
          const key = candidates.join('|');
          if (candidates.length && el.dataset.key !== key) {
              el.dataset.key = key;
              this._loadFirstAvailable(candidates, (url) => {
                  if (el.dataset.key !== key) return;   // superseded by a newer state
                  el.dataset.src = url || '';
                  if (el.dataset.mode === 'sprite') el.src = url || '';
                  else el.style.backgroundImage = url ? `url('${url}')` : 'none';
                  el.style.opacity = (el.dataset.visible === '1' && url) ? '1' : '0';
              });
          }
          el.dataset.visible = visible ? '1' : '0';
          el.style.opacity = (visible && el.dataset.src) ? '1' : '0';
      });
      // Drop elements for overlays removed from config
      for (let i = overlays.length; i < this._overlayEls.length; i++) this._overlayEls[i].remove();
      this._overlayEls.length = overlays.length;
    }

    _updateBadges(rooms) {
      const container = this.shadowRoot.querySelector('.badges-layer');
      if (!container) return;
      container.innerHTML = rooms.map(room => {
        if (!room.valid) return '';
        const top = room.y ?? 50; const left = room.x ?? 50;
        const colorClass = this._getTempColorClass(room.value);
        return `
          <div class="badge ${colorClass}" style="top: ${top}%; left: ${left}%;">
            <div class="badge-dot"></div>
            <div class="badge-content">
              <span class="badge-name">${room.name}</span>
              <span class="badge-val">${room.value.toFixed(1)}°</span>
            </div>
          </div>`;
      }).join('');
    }
    
    _getTempColorClass(t) {
      t = this._toC(t);
      if (t < 19) return 'is-cold'; if (t < 23) return 'is-optimal'; if (t < 25) return 'is-warm'; return 'is-hot';
    }

    _handleGamingMode() {
        const partyEntity = this._config.party_mode_entity;
        const isGaming = partyEntity && this._hass.states[partyEntity]?.state === 'on';
        const card = this.shadowRoot.querySelector('.card');
        if (card) {
            isGaming ? card.classList.add('gaming-active') : card.classList.remove('gaming-active');
        }
        return isGaming;
    }

    _handleDayNight() {
        const sunEnt = this._config.sun_entity || 'sun.sun';
        const isNight = this._hass.states[sunEnt]?.state === 'below_horizon';
        const dimLayer = this.shadowRoot.querySelector('.dim-layer');
        if (dimLayer) dimLayer.style.opacity = isNight ? '0.1' : '0';
        return isNight;
    }

    // --- AI STATUS LOGIC (Detailed & Explained) ---
    _generateAIStatus(median) {
        const wObj = this._hass.states[this._config.weather_entity];
        if (!wObj) return;

        const condition = this._config.test_weather_state || wObj.state;
        const temp = wObj.attributes.temperature;
        const tempC = this._toC(temp);
        const forecast = wObj.attributes.forecast || [];
        
        // Sensory
        const aqiVal = this._getStateVal(this._config.aqi_entity);
        const uvVal = this._getStateVal(this._config.uv_entity);
        const { speed: windSpeed } = this._getWindData();
        
        // Pollen Logic
        let isHighPollen = false;
        if (this._config.pollen_entity) {
            const pState = this._hass.states[this._config.pollen_entity]?.state;
            if (pState) {
                // Obsługa tekstowa (high) lub liczbowa (>50)
                if (['high', 'very_high', 'extreme', 'red'].includes(pState.toLowerCase())) isHighPollen = true;
                if (!isNaN(parseFloat(pState)) && parseFloat(pState) > 50) isHighPollen = true;
            }
        }

        let msg = "";
        let level = "normal";

        // Check for Gaming Mode
        const isGaming = this._handleGamingMode();

        // --- HIERARCHIA WAŻNOŚCI ---
        
        // 1. ZAGROŻENIE ŻYCIA (Burze)
        if (['lightning', 'lightning-rainy', 'hail'].includes(condition)) {
            msg = this._t('alert_storm'); 
            level = "danger";
        }
        // 2. ZDROWIE: SMOG
        else if (aqiVal !== null && aqiVal > 50) {
             if (aqiVal > 100) {
                 msg = this._t('alert_aqi_bad', {val: aqiVal});
                 level = "danger";
             } else {
                 msg = this._t('alert_aqi_mod', {val: aqiVal});
                 level = "warn";
             }
        }
        // 3. ZDROWIE: PYŁKI
        else if (isHighPollen) {
            msg = this._t('alert_pollen');
            level = "warn";
        }
        // 4. PLANOWANIE: NADCHODZĄCY DESZCZ/ŚNIEG
        else {
            const nextRain = forecast.slice(0, 3).find(f => ['rainy', 'pouring', 'snowy'].includes(f.condition) || (f.precipitation > 0));
            
            // Jeśli ma padać w ciągu 3h
            if (nextRain) {
                const time = new Date(nextRain.datetime).getHours() + ":00";
                const p = (typeof nextRain.precipitation === 'number') ? nextRain.precipitation : "~";
                msg = nextRain.condition === 'snowy' 
                    ? this._t('advice_snow_soon', {time}) 
                    : this._t('advice_rain_soon', {time, val: p});
                level = "warn";
            }
            // 5. BIEŻĄCE WARUNKI
            else if (['rainy', 'pouring'].includes(condition)) {
                const rate = this._getRainRate(wObj);
                msg = this._t('advice_rain_now', {val: rate !== null ? rate : "~"}); 
                level = "warn";
            }
            else if (['snowy', 'snowy-rainy'].includes(condition)) {
                msg = this._t('advice_snow_now'); 
                level = "warn";
            }
            // 6. UV (LATO)
            else if (uvVal !== null && uvVal > 6) {
                msg = this._t('alert_uv_high', {val: uvVal}); 
                level = "warn";
            }
            // 7. TEMPERATURA + WIATR (ZIMA)
            else if (tempC < 10 && windSpeed > 20) {
                // Jest zimno i wieje - Wind Chill
                msg = this._t('advice_cold_wind', {val: temp});
            }
            else if (tempC < 5) {
                msg = this._t('advice_cold', {val: temp});
            } else if (tempC > 28) {
                msg = this._t('advice_hot', {val: temp}); 
                level = "warn";
            } 
            // 8. STABILNIE
            else {
                msg = this._t('advice_nice', {val: temp});
            }
        }
        
        // Append Gaming status
        if (isGaming && level === 'normal') {
            msg = this._t('advice_gaming');
        }

        const medianEl = this.shadowRoot.querySelector('.median-pill');
        const statusEl = this.shadowRoot.querySelector('.footer-content');
        const footer = this.shadowRoot.querySelector('.footer');

        if (medianEl) medianEl.innerHTML = `${this._t('home_median')}: <b>${median.toFixed(1)}${this._tempUnit()}</b>`;
        if (statusEl) statusEl.innerHTML = msg;
        if (footer) footer.setAttribute('data-status', level);
    }

    _getRainRate(wObj) {
        // Current rain rate (mm/h): precipitation_entity first, then the weather entity's attribute if it has one.
        const fromEntity = this._getStateVal(this._config.precipitation_entity);
        if (fromEntity !== null) return fromEntity;
        const attr = parseFloat(wObj?.attributes?.precipitation);
        return isNaN(attr) ? null : attr;
    }

    _getStateVal(id) {
        if (!id || !this._hass.states[id]) return null;
        const v = parseFloat(this._hass.states[id].state);
        return isNaN(v) ? null : v;
    }

    _getWindData() {
        let speed = 10, bearing = 270, speedUnit = null;
        const windEnt = this._config.wind_speed_entity && this._hass.states[this._config.wind_speed_entity];
        const wAttrs = this._hass.states[this._config.weather_entity]?.attributes;
        if (windEnt) {
            speed = parseFloat(windEnt.state);
            speedUnit = windEnt.attributes?.unit_of_measurement;
        } else if (wAttrs?.wind_speed) {
            speed = parseFloat(wAttrs.wind_speed);
            speedUnit = wAttrs.wind_speed_unit;
        }

        if(this._config.wind_direction_entity && this._hass.states[this._config.wind_direction_entity]) 
            bearing = parseFloat(this._hass.states[this._config.wind_direction_entity].state);
        else if(this._hass.states[this._config.weather_entity]?.attributes?.wind_bearing) 
            bearing = parseFloat(this._hass.states[this._config.weather_entity].attributes.wind_bearing);
            
        speed = isNaN(speed) ? 5 : this._toKmh(speed, speedUnit);
        return { speed, bearing: isNaN(bearing)?270:bearing };
    }

    _getCloudCoverage() {
        const cloudEnt = this._config.cloud_coverage_entity;
        if (cloudEnt && this._hass.states[cloudEnt]) {
            const val = parseFloat(this._hass.states[cloudEnt].state);
            return isNaN(val) ? 0 : val;
        }
        return 0;
    }

    // --- RENDER (Prism Classic + Gaming Ambient) ---
    // Sizing: default follows the image's aspect ratio (no cropping).
    // `height: 350` in the card config restores the original fixed-height behaviour.
    _sizeCss() {
        const h = parseInt(this._config.height, 10);
        if (!isNaN(h) && h > 0) return `height: ${h}px;`;  // image area height; the footer adds to it unless footer: overlay
        const ratio = String(this._config.aspect_ratio || '4:3').replace(':', ' / ');
        return `height: auto; aspect-ratio: ${ratio};`;
    }

    _render() {
      const sizeCss = this._sizeCss();
      const imageFit = this._config.image_fit === 'contain' ? 'contain' : 'cover';
      // footer: "below" (default) keeps the whole image visible; "overlay" is the original look
      const footerOverlay = this._config.footer === 'overlay';
      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; --fork-u-bg: #1e2024; --color-cold: #60A5FA; --color-opt: #34D399; --color-warm: #FBBF24; --color-hot: #F87171; }
          .card {
              position: relative; display: flex; flex-direction: column; width: 100%;
              overflow: hidden;
              text-shadow: rgba(0,0,0,0.4) 0 1px 0px;
              box-shadow: 0 4px 2px rgba(0,0,0,0.3);
              /* Please style borders and box shadow manually */
              /*
              background: var(--fork-u-bg);
              border-radius: 20px;
              font-family: 'Roboto', sans-serif;
              border: 1px solid rgba(255,255,255,0.1);
              */
              background: var(--card-background-color,var(--fork-u-bg));
              border-radius: var(--ha-card-border-radius,var(--ha-border-radius-lg,20px));
          }
          .overlay-layer, .overlay-image {
              position: absolute; top: 0; left: 0; width: 100%; height: 100%;
              background-size: ${imageFit}; background-position: center; background-repeat: no-repeat;
              z-index: 0; pointer-events: none;
          }
          .overlay-image { opacity: 0; transition: opacity 1s ease; }
          .overlay-sprite {
              position: absolute; height: auto; transform: translate(-50%, -50%);
              opacity: 0; transition: opacity 1s ease; pointer-events: none;
          }
          .gradient-layer {
              background: linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, transparent 40px);
              position: absolute; top: 0; left: 0; width: 100%; height: 100%;
              background-size: cover; background-position: center;
              z-index: 0; transition: all 0.5s ease;
          }
          .bg-image {
              position: absolute; top: 0; left: 0; width: 100%; height: 100%;
              background-size: ${imageFit}; background-position: center;
              z-index: 0; transition: all 0.5s ease;
          }
          .dim-layer {
              position: absolute; top: 0; left: 0; width: 100%; height: 100%;
              background: #000; opacity: 0; z-index: 1; pointer-events: none; transition: opacity 2s ease;
          }
          
          /* GAMING AMBIENT LAYER */
          .ambient-layer {
              position: absolute; top: 0; left: 0; width: 100%; height: 100%;
              z-index: 2; pointer-events: none; opacity: 0; transition: opacity 1.5s ease;
          }
          .card.gaming-active .ambient-layer { opacity: 1; }
          /* Battery: the blobs only move while gaming mode shows them */
          .ambient-layer { visibility: hidden; transition: opacity 1.5s ease, visibility 0s linear 1.5s; }
          .card.gaming-active .ambient-layer { visibility: visible; transition: opacity 1.5s ease, visibility 0s; }
          .card:not(.gaming-active) .ambient-light { animation-play-state: paused; }
          @media (prefers-reduced-motion: reduce) { .ambient-light { animation: none; } }
          
          .ambient-light {
             position: absolute; border-radius: 50%; filter: blur(70px);
             mix-blend-mode: color-dodge; animation-iteration-count: infinite; animation-timing-function: ease-in-out;
          }
          .blob-1 { top: 20%; left: 10%; width: 300px; height: 300px; background: radial-gradient(circle, rgba(120,50,255,0.8) 0%, rgba(0,0,0,0) 70%); animation: float-1 6s infinite alternate; }
          .blob-2 { bottom: 10%; right: 10%; width: 350px; height: 350px; background: radial-gradient(circle, rgba(255,0,150,0.7) 0%, rgba(0,0,0,0) 70%); animation: float-2 7s infinite alternate; }
          .blob-3 { top: 40%; left: 40%; width: 250px; height: 250px; background: radial-gradient(circle, rgba(0,255,255,0.5) 0%, rgba(0,0,0,0) 70%); animation: pulse-3 5s infinite; mix-blend-mode: overlay; }

          @keyframes float-1 { 0% { transform: translate(0,0) scale(1); opacity: 0.7; } 100% { transform: translate(20px, 30px) scale(1.1); opacity: 0.9; } }
          @keyframes float-2 { 0% { transform: translate(0,0) scale(1); opacity: 0.6; } 100% { transform: translate(-30px, -20px) scale(1.15); opacity: 0.8; } }
          @keyframes pulse-3 { 0% { transform: scale(0.9); opacity: 0.4; } 50% { transform: scale(1.2); opacity: 0.7; } 100% { transform: scale(0.9); opacity: 0.4; } }

          canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
          
          .badges-layer { position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 5; pointer-events: none; }
          .badge {
              position: absolute; transform: translate(-50%, -50%);
              padding: 6px 12px;
              border-radius: 16px;
              background: rgba(20, 20, 25, 0.75); 
              backdrop-filter: blur(8px);
              border: 1px solid rgba(255,255,255,0.15);
              box-shadow: 0 4px 8px rgba(0,0,0,0.4);
              display: flex; align-items: center; gap: 8px; pointer-events: auto;
          }
          .badge-dot { width: 8px; height: 8px; border-radius: 50%; }
          .is-cold .badge-dot { background: var(--color-cold); box-shadow: 0 0 5px var(--color-cold); }
          .is-optimal .badge-dot { background: var(--color-opt); box-shadow: 0 0 5px var(--color-opt); }
          .is-warm .badge-dot { background: var(--color-warm); box-shadow: 0 0 5px var(--color-warm); }
          .is-hot .badge-dot { background: var(--color-hot); box-shadow: 0 0 5px var(--color-hot); }
          .badge-content { display: flex; flex-direction: column; line-height: 1; }
          .badge-name { font-size: 0.55rem; color: #aaa; text-transform: uppercase; margin-bottom: 2px; }
          .badge-val { font-size: 0.80rem; font-weight: 700; color: #fff; }
          
          .stage { position: relative; width: 100%; ${sizeCss} }
          .footer {
              position: ${footerOverlay ? 'absolute' : 'relative'}; bottom: 0; left: 0; width: 100%; z-index: 5;
              background: rgba(10, 10, 15, 0.25); backdrop-filter: blur(15px);
              border-top: 1px solid rgba(255,255,255,0.05); padding: 12px 16px;
              display: flex; align-items: center; gap: 12px; box-sizing: border-box; transition: background 0.3s;
              min-height: 60px; /* Space for multi-line text */
          }
          .footer[data-status="warn"] { background: rgba(80, 50, 10, 0.65); border-top-color: var(--color-warm); }
          .footer[data-status="danger"] { background: rgba(80, 20, 20, 0.65); border-top-color: var(--color-hot); }

          .value-pill { 
              background: rgba(20, 20, 25, 0.75); 
              backdrop-filter: blur(8px);
              border: 1px solid rgba(255,255,255,0.15);
              box-shadow: 0 4px 8px rgba(0,0,0,0.4);
              padding: 2px 8px; 
              border-radius: 20px; 
              color: rgba(255, 255, 255, 0.6);
              white-space: nowrap;
              transition: all 0.2s ease;
          }
          pill-1 { 
              margin-left: -5px;
              margin-right: 5px;
          }
          .value-pill b { color: #fff; }
          .median-pill {
              display: none; /* Disabled mediana pill */
              /* Disabled mediana pill */
              background: rgba(20, 20, 25, 0.75); 
              backdrop-filter: blur(8px);
              border: 1px solid rgba(255,255,255,0.15);
              box-shadow: 0 4px 8px rgba(0,0,0,0.4);
              padding: 4px 8px; 
              border-radius: 20px; 
              font-size: 0.8rem; 
              color: rgba(255, 255, 255, 0.6);
              white-space: nowrap; 
              flex-shrink: 0; 
              align-self: flex-start; 
              margin-top: 2px;
              transition: all 0.2s ease;
          }
          .median-pill b { color: #fff; }
          
          /* Allow multi-line text for verbose AI messages */
          .footer-content { 
              font-size: 0.85rem; color: #ccc; 
              white-space: normal; line-height: 1.8; 
              display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; 
              /*
              overflow: hidden;
              */
          }
        </style>
        <div class="card">
          <div class="stage">
            <div class="bg-image"></div>
            <div class="overlay-layer"></div>
            <div class="gradient-layer"></div>
            <div class="dim-layer"></div>
            <div class="ambient-layer">
                <div class="ambient-light blob-1"></div>
                <div class="ambient-light blob-2"></div>
                <div class="ambient-light blob-3"></div>
            </div>
            <canvas id="weatherCanvas"></canvas>
            <div class="badges-layer"></div>
          </div>
          <div class="footer" data-status="normal">
              <div class="median-pill">Dom: --</div>
              <div class="footer-content">${this._t('loading')}</div>
          </div>
        </div>
      `;
      this._overlayEls = [];
      this._canvas = this.shadowRoot.getElementById('weatherCanvas');
      this._ctx = this._canvas.getContext('2d');
      setTimeout(() => this._resizeCanvas(), 100);
      this.connectedCallback();
    }
  
    _resizeCanvas() {
      if (!this._canvas) return;
      const stage = this.shadowRoot.querySelector('.stage') || this.shadowRoot.querySelector('.card');
      if (stage) { this._canvas.width = stage.clientWidth; this._canvas.height = stage.clientHeight; }
    }

    // --- ANIMATIONS ---
    _initStars() {
        this._stars = [];
        for (let i = 0; i < 60; i++) {
            this._stars.push({
                x: Math.random() * (this._canvas ? this._canvas.width : 300),
                y: Math.random() * (this._canvas ? this._canvas.height : 200),
                size: Math.random() * 1.5, opacity: Math.random(), speed: 0.01 + Math.random() * 0.02
            });
        }
    }

    _animate(ts) {
      this._animationFrame = null;
      if (!this._ctx || !this._canRun() || !this._needsAnimation()) { this._kick(); return; }
      const wEnt = this._config.weather_entity;
      let wState = this._config.test_weather_state || (wEnt ? this._hass.states[wEnt]?.state : "");
      const { speed, bearing } = this._getWindData();
      const windDirX = (bearing > 180 || bearing < 0) ? -1 : 1;
      let moveSpeed = speed / 15; if (moveSpeed < 0.2) moveSpeed = 0.2; if (moveSpeed > 6) moveSpeed = 6;

      if (!this._frameClock.due(ts, this._fpsCap(wState, moveSpeed))) {
        this._animationFrame = requestAnimationFrame(t => this._animate(t));
        return;
      }
      // k = frames of 60 fps that passed; motion below is scaled by it, so speeds match the old 60 fps look
      this._k = this._lastFrameTs ? Math.min((ts - this._lastFrameTs) / (1000 / 60), 4) : 1;
      this._lastFrameTs = ts;
      
      const sunEnt = this._config.sun_entity || 'sun.sun';
      const isNight = this._hass.states[sunEnt]?.state === 'below_horizon';
      const coverage = this._getCloudCoverage();

      this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

      if (isNight) this._drawStars(coverage);
      if (wState === 'fog' || (isNight && ['rainy','cloudy'].includes(wState))) this._drawFog(moveSpeed);

      if ((wState && !['clear-night','sunny'].includes(wState)) || coverage > 20) {
         let density = 1; if(coverage>50) density=1.5; if(coverage>80) density=2;
         this._drawClouds(windDirX, moveSpeed, density);
      }
      if (['rainy','pouring','lightning','lightning-rainy'].includes(wState)) {
          this._drawRain(wState === 'pouring' ? 2 : 1, windDirX, moveSpeed);
      } else if (['snowy','snowy-rainy'].includes(wState)) {
          this._drawSnow(windDirX, moveSpeed);
      } 
      if (['lightning','lightning-rainy'].includes(wState) || wState === 'lightning') this._handleLightning();
      
      if (this._flashOpacity > 0) {
          this._ctx.fillStyle = `rgba(255, 255, 255, ${this._flashOpacity})`;
          this._ctx.fillRect(0,0, this._canvas.width, this._canvas.height);
          this._flashOpacity -= 0.05 * this._k;
      }

      this._animationFrame = requestAnimationFrame(t => this._animate(t));
    }

    _drawStars(coverage) {
        const visibility = Math.max(0, 1 - (coverage / 80)); 
        if (visibility <= 0) return;
        this._ctx.fillStyle = "#FFF";
        this._stars.forEach(star => {
            this._ctx.globalAlpha = Math.abs(Math.sin(Date.now() * 0.001 * star.speed + star.x)) * star.opacity * visibility;
            this._ctx.beginPath();
            this._ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this._ctx.fill();
        });
        this._ctx.globalAlpha = 1.0;
    }

    _drawFog(speed) {
        // FIXED: Organic Fog (Puffs) instead of Rectangular Bar
        if (this._fogParticles.length < 10) {
            this._fogParticles.push({
                x: Math.random() * this._canvas.width,
                y: this._canvas.height - (Math.random() * 50),
                radius: 50 + Math.random() * 50,
                speed: (Math.random() * 0.2) + 0.05
            });
        }
        
        this._fogParticles.forEach(f => {
            f.x += f.speed * (speed * 0.5) * this._k;
            if (f.x > this._canvas.width + 100) f.x = -100;
            
            const g = this._ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
            g.addColorStop(0, 'rgba(200, 200, 210, 0.15)');
            g.addColorStop(1, 'rgba(200, 200, 210, 0)');
            
            this._ctx.fillStyle = g;
            this._ctx.beginPath();
            this._ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            this._ctx.fill();
        });
    }

    _drawClouds(dirX, baseSpeed, density) {
        const target = Math.floor(5 * density);
        if (this._clouds.length < target) {
             const newCloud = this._createCloud(false); newCloud.x = dirX > 0 ? -200 : this._canvas.width + 200;
             this._clouds.push(newCloud);
        }
        if (this._clouds.length > target) this._clouds.pop();
        this._clouds.forEach((cloud, index) => {
            cloud.x += baseSpeed * 0.3 * dirX * this._k; 
            if ((dirX > 0 && cloud.x > this._canvas.width + 200) || (dirX < 0 && cloud.x < -200)) { this._clouds.splice(index, 1); return; }
            this._ctx.save(); this._ctx.translate(cloud.x, cloud.y); this._ctx.scale(cloud.scale, cloud.scale);
            cloud.puffs.forEach(puff => {
                const gradient = this._ctx.createRadialGradient(puff.xOffset, puff.yOffset, 0, puff.xOffset, puff.yOffset, puff.radius);
                gradient.addColorStop(0, `rgba(255, 255, 255, ${puff.opacity * 0.8})`); gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
                this._ctx.fillStyle = gradient; this._ctx.beginPath(); this._ctx.arc(puff.xOffset, puff.yOffset, puff.radius, 0, Math.PI * 2); this._ctx.fill();
            });
            this._ctx.restore();
        });
    }
    _createCloud(randomX) {
        const puffs = []; const numPuffs = 4 + Math.floor(Math.random() * 4); const cloudWidth = 100 + Math.random() * 80;
        for (let j = 0; j < numPuffs; j++) puffs.push({ xOffset: (Math.random() * cloudWidth) - (cloudWidth/2), yOffset: (Math.random() * 30) - 15, radius: 25 + Math.random() * 20, opacity: 0.1 + Math.random() * 0.2 });
        return { x: randomX ? Math.random() * (this._canvas ? this._canvas.width : 300) : -150, y: Math.random() * 100, scale: 0.8 + Math.random() * 0.4, puffs: puffs };
    }

    _drawRain(intensity, windDirX, windSpeed) {
      for (let n = Math.max(1, Math.round(this._k)); n > 0 && this._particles.length < 150 * intensity; n--) this._particles.push({ x: Math.random() * this._canvas.width, y: -20, speed: 15 + windSpeed, length: 15 + Math.random() * 10 });
      this._ctx.strokeStyle = 'rgba(174, 194, 224, 0.6)'; this._ctx.lineWidth = 1; this._ctx.beginPath();
      const angleX = windDirX * (windSpeed * 1.5);
      for (let i = 0; i < this._particles.length; i++) {
          const p = this._particles[i];
          this._ctx.moveTo(p.x, p.y); this._ctx.lineTo(p.x + angleX, p.y + p.length);
          p.y += p.speed * this._k; p.x += angleX * this._k;
          if (p.y > this._canvas.height || p.x > this._canvas.width + 50 || p.x < -50) { this._particles.splice(i, 1); i--; }
      }
      this._ctx.stroke();
    }

    _drawSnow(windDirX, windSpeed) {
      for (let n = Math.max(1, Math.round(this._k)); n > 0 && this._particles.length < 100; n--) this._particles.push({ x: Math.random() * this._canvas.width, y: -10, speed: 1 + Math.random(), radius: 1.5 + Math.random() });
      this._ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'; this._ctx.beginPath();
      for (let i = 0; i < this._particles.length; i++) {
          const p = this._particles[i];
          this._ctx.moveTo(p.x, p.y); this._ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          p.y += p.speed * this._k; p.x += ((Math.sin(p.y * 0.03) * 0.5) + (windDirX * windSpeed * 0.5)) * this._k;
          if (p.y > this._canvas.height || p.x > this._canvas.width + 50 || p.x < -50) { this._particles.splice(i, 1); i--; }
      }
      this._ctx.fill();
    }
    
    _handleLightning() {
        this._lightningTimer += this._k;
        if (this._lightningTimer > 200 && Math.random() > 1 - 0.02 * this._k) { this._triggerLightning(); this._lightningTimer = 0; }
        if (this._lightningBolt && this._lightningBolt.life > 0) { this._drawBolt(this._lightningBolt); this._lightningBolt.life -= this._k; }
    }
    _triggerLightning() {
        const startX = Math.random() * this._canvas.width; const path = [{x: startX, y: 0}]; let currX = startX, currY = 0;
        while(currY < this._canvas.height * 0.8) { currY += Math.random() * 40 + 20; currX += (Math.random() * 60) - 30; path.push({x: currX, y: currY}); }
        this._lightningBolt = { path, life: 10 }; this._flashOpacity = 0.5;
    }
    _drawBolt(bolt) {
        this._ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'; this._ctx.lineWidth = 2; this._ctx.beginPath();
        this._ctx.moveTo(bolt.path[0].x, bolt.path[0].y); for(let p of bolt.path) this._ctx.lineTo(p.x, p.y); this._ctx.stroke();
    }
  }
  
  customElements.define('fork-u-house-card', ForkUHouseCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "fork-u-house-card", name: "Fork U-House Card V11.0", description: "AI Storyteller Edition" });
