/* ==========================================================================
   Mi Plan Personalizado — Adaptive Coaching App (v3)
   6-Step Personalized Intake -> Tailored Nutrition, Workouts & Shopping
   Private Local Photo Comparison (IndexedDB) + Interactive Charts + Coach Mode
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'mi_plan_personalized_v3';
  const ENGINE = window.PLAN_ENGINE;
  const PHOTOS = window.PHOTO_STORE;

  /* ---------------- Utilities ---------------- */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const addDaysISO = (iso, delta) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  const shortDate = (iso) => {
    if (!iso) return '';
    const [, m, d] = iso.split('-').map(Number);
    return `${d} ${['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][(m || 1) - 1] || ''}`;
  };

  const friendlyDate = (iso) => {
    const t = todayISO();
    if (iso === t) return `Hoy, ${shortDate(iso)}`;
    if (iso === addDaysISO(t, -1)) return `Ayer, ${shortDate(iso)}`;
    if (iso === addDaysISO(t, 1)) return `Mañana, ${shortDate(iso)}`;
    return shortDate(iso);
  };

  const todayDayId = () => ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'][new Date().getDay()] || 'lun';

  const currentWeekDates = () => {
    const now = new Date();
    const diff = now.getDay() === 0 ? -6 : 1 - now.getDay();
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
    const tIso = todayISO();
    return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, i) => {
      const dt = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      return { label, dayId: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'][i], iso, isToday: iso === tIso };
    });
  };

  const fmtMoney = (n) => `$${(Number.isFinite(Number(n)) ? Number(n) : 0).toFixed(2)}`;
  const fmtTimer = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const hhmm = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const initials = (name) => {
    const p = (name || 'MP').trim().split(/\s+/).filter(Boolean);
    return ((p[0]?.[0] || '') + (p[1]?.[0] || p[0]?.[1] || '')).toUpperCase() || 'MP';
  };

  function playChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(), osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.36);
    } catch (_) {}
  }

  /* ---------------- Default Intake & State ---------------- */
  function createDefaultIntake() {
    return {
      name: '',
      sex: 'male',
      age: 30,
      weight: 76,
      heightCm: 173,
      activityLevel: 'sedentary',
      goals: ['recomp'],
      targetWeight: 72,
      focusAreas: ['full_body'],
      goalArchetype: 'athletic',
      medical: [],
      medicalOther: '',
      injuries: [],
      injuryPain: 0,
      measurements: { waist: '', hip: '', chest: '', arm: '', thigh: '' },
      experience: 'zero',
      location: 'gym',
      daysPerWeek: 4,
      sessionMinutes: 45,
      workoutTime: 'morning_fasted',
      mealsPerDay: 4,
      exclusions: [],
      exclusionsOther: '',
      monthlyBudget: 90,
      market: 'vzla'
    };
  }

  function createEmptyState() {
    return {
      onboarded: false,
      wizardStep: 1, // 1..6 + 7 (diagnosis reveal)
      intake: createDefaultIntake(),
      activeTab: 'inicio',
      comidasSubTab: 'diario',
      activeDay: 'lun',
      activeWeek: 1,
      activeDate: todayISO(),
      workoutViewMode: 'list',
      guidedIndex: 0,
      progressMetric: 'weight',
      selectedChartIndex: null,
      openMealSwaps: {},
      openAccordions: { pain: true },
      warmupCollapsed: {},
      monthlyBudget: 100,
      profile: {},
      workoutDays: [],
      meals: [],
      mealsByDay: null,
      workouts: {},
      warmupsDone: {},
      dayStatus: {},
      workoutHistory: [],
      nutrition: {},
      shopping: [],
      checkins: [],
      editingCheckinDate: null,
      lastSavedAt: hhmm()
    };
  }

  const dayIdFromISO = (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return todayDayId();
    const [y, m, d] = iso.split('-').map(Number);
    return ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'][new Date(y, m - 1, d).getDay()] || 'lun';
  };

  function getMealsForDate(iso) {
    const dId = dayIdFromISO(iso);
    if (state.mealsByDay && Array.isArray(state.mealsByDay[dId]) && state.mealsByDay[dId].length) {
      return state.mealsByDay[dId];
    }
    return state.meals || [];
  }

  function loadState() {
    const base = createEmptyState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      const merged = Object.assign(base, parsed, {
        intake: Object.assign(createDefaultIntake(), parsed.intake || {}),
        dayStatus: parsed.dayStatus || {}
      });
      // Seamless upgrade for existing users: generate 7-day personalized meals if missing
      if (merged.onboarded && (!merged.mealsByDay || !merged.profile?.nutritionStrategy) && ENGINE?.generateWeeklyMeals) {
        const t = ENGINE.calculateTargets(merged.intake);
        const wm = ENGINE.generateWeeklyMeals(merged.intake, t);
        merged.mealsByDay = wm.mealsByDay;
        merged.meals = wm.meals;
        merged.profile = Object.assign({}, merged.profile, {
          kcal: t.kcal,
          proteinG: t.proteinG,
          carbsG: t.carbsG,
          fatG: t.fatG,
          nutritionStrategy: wm.nutritionStrategy,
          mealDayThemes: wm.dayThemes
        });
      }
      return merged;
    } catch (_) {
      return base;
    }
  }

  let state = loadState();
  let photoCache = {}; // { currentPhoto, goalPhoto, latestProgressPhoto }
  let sessionTimer = { seconds: 45 * 60, running: false, intervalId: null };
  let restTimer = { seconds: 0, running: false, intervalId: null };
  let cardioTimers = {};

  function saveState() {
    state.lastSavedAt = hhmm();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    const b = document.getElementById('save-badge-text');
    if (b) b.textContent = state.lastSavedAt;
  }

  async function hydratePhotos() {
    if (!PHOTOS) return;
    photoCache = await PHOTOS.getAllPhotos();
    renderApp();
  }

  /* ---------------- Toast & Modals ---------------- */
  let toastT = null;
  function showToast(msg) {
    const c = document.getElementById('toast-container');
    if (!c) return;
    c.innerHTML = `<div class="toast">${esc(msg)}</div>`;
    clearTimeout(toastT);
    toastT = setTimeout(() => { c.innerHTML = ''; }, 2600);
  }

  function openModal(html) {
    const bg = document.getElementById('modal-backdrop');
    const sh = document.getElementById('modal-sheet');
    if (!bg || !sh) return;
    sh.innerHTML = html;
    bg.classList.remove('hidden');
    bg.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const bg = document.getElementById('modal-backdrop');
    const sh = document.getElementById('modal-sheet');
    if (!bg) return;
    bg.classList.add('hidden');
    bg.setAttribute('aria-hidden', 'true');
    if (sh) sh.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openConfirm(title, message, okLabel, onOk) {
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${esc(title)}</h2>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Cerrar">✕</button>
      </div>
      <p class="small-note" style="margin:0;font-size:14px">${esc(message)}</p>
      <div class="form-row-2" style="margin-top:6px">
        <button type="button" class="btn btn-secondary" data-action="close-modal">Cancelar</button>
        <button type="button" class="btn btn-primary" id="cfm-ok">${esc(okLabel)}</button>
      </div>
    `);
    document.getElementById('cfm-ok')?.addEventListener('click', () => { closeModal(); onOk(); });
  }

  /* ---------------- Helpers ---------------- */
  const getDay = (id) => {
    if (id === 'home_express' && ENGINE.buildHomeExpressDay) return ENGINE.buildHomeExpressDay();
    return state.workoutDays.find((d) => d.id === id) || state.workoutDays[0];
  };
  const findExerciseById = (exId) => {
    const allDays = ENGINE.buildHomeExpressDay ? [...state.workoutDays, ENGINE.buildHomeExpressDay()] : state.workoutDays;
    for (const d of allDays) {
      const f = d.exercises.find((e) => e.id === exId);
      if (f) return f;
    }
    return null;
  };
  const getVariant = (ex) => (state.workouts[ex.id]?.mode === 'B' && ex.planB) ? ex.planB : ex.planA;

  function ensureExLog(ex) {
    const mode = state.workouts[ex.id]?.mode === 'B' ? 'B' : 'A';
    const v = mode === 'B' && ex.planB ? ex.planB : ex.planA;
    const needed = Math.max(1, Number(v.sets) || 1);
    if (!state.workouts[ex.id]) {
      state.workouts[ex.id] = { mode, sets: Array.from({ length: needed }, () => ({ kg: '', reps: '', rir: '2', done: false })) };
    }
    const arr = state.workouts[ex.id].sets || [];
    while (arr.length < needed) arr.push({ kg: '', reps: '', rir: '2', done: false });
    if (arr.length > needed) arr.length = needed;
    state.workouts[ex.id].sets = arr;
    return state.workouts[ex.id];
  }

  function ensureWarmup(day) {
    if (!Array.isArray(state.warmupsDone[day.id]) || state.warmupsDone[day.id].length !== day.warmup.length) {
      state.warmupsDone[day.id] = day.warmup.map((_, i) => Boolean(state.warmupsDone[day.id]?.[i]));
    }
    return state.warmupsDone[day.id];
  }

  function ensureNut(iso) {
    if (!state.nutrition[iso]) state.nutrition[iso] = { meals: {}, water: 0, sleep: '', notes: '' };
    if (!state.nutrition[iso].meals) state.nutrition[iso].meals = {};
    return state.nutrition[iso];
  }

  function getDayStats(day) {
    let totalSets = 0, doneSets = 0, completedExercises = 0;
    day.exercises.forEach((ex) => {
      const log = ensureExLog(ex);
      const d = log.sets.filter((s) => s.done).length;
      totalSets += log.sets.length; doneSets += d;
      if (d >= log.sets.length) completedExercises += 1;
    });
    return { totalSets, doneSets, completedExercises, totalExercises: day.exercises.length, pct: totalSets ? Math.round((doneSets / totalSets) * 100) : 0 };
  }

  function renderRing(pct, size = 104, sub = 'Hoy') {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const r = (size - 10) / 2, circ = 2 * Math.PI * r, off = circ - (p / 100) * circ;
    return `<div class="ring-wrap" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="10"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#FACC15" stroke-width="10" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" style="transition:stroke-dashoffset 400ms ease"/>
      </svg>
      <div class="ring-center"><span class="ring-percent tabular">${p}%</span><span class="ring-sub">${esc(sub)}</span></div>
    </div>`;
  }

  /* ---------------- Timers ---------------- */
  function startRest(sec) {
    clearInterval(restTimer.intervalId);
    restTimer.seconds = sec; restTimer.running = true;
    renderRestTimer();
    restTimer.intervalId = setInterval(() => {
      restTimer.seconds -= 1;
      if (restTimer.seconds <= 0) {
        clearInterval(restTimer.intervalId);
        restTimer.running = false; restTimer.seconds = 0;
        playChime(); showToast('¡Descanso listo! Vamos con la siguiente serie 💪');
      }
      renderRestTimer();
    }, 1000);
  }

  function renderRestTimer() {
    const bar = document.getElementById('rest-timer-bar');
    const shell = document.getElementById('app-shell');
    if (!bar || !shell) return;
    if (!state.onboarded || !restTimer.running || restTimer.seconds <= 0) {
      bar.classList.add('hidden'); shell.classList.remove('has-rest-timer'); return;
    }
    bar.classList.remove('hidden'); shell.classList.add('has-rest-timer');
    bar.innerHTML = `
      <div class="rest-left"><span class="badge badge-accent">Descanso</span><span class="rest-time tabular">${fmtTimer(restTimer.seconds)}</span></div>
      <div class="rest-controls">
        <button type="button" class="btn btn-secondary btn-sm" data-action="rest-adjust" data-delta="-15">-15s</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="rest-adjust" data-delta="15">+15s</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="rest-stop">Omitir</button>
      </div>`;
  }

  /* ========================================================================
     6-STEP PERSONALIZED ONBOARDING WIZARD + DIAGNOSIS REVEAL
     ======================================================================== */
  function renderWizard() {
    const step = state.wizardStep;
    const ik = state.intake;
    const pct = step <= 6 ? Math.round((step / 6) * 100) : 100;

    let body = '';

    if (step === 1) {
      body = `
        <div>
          <span class="badge badge-accent" style="margin-bottom:8px">Paso 1 de 6 · Tus datos base</span>
          <h2 class="wizard-title">Cuéntame sobre ti</h2>
          <p class="wizard-sub">Usamos estos datos para calcular tus calorías, proteína y vasos de agua exactos.</p>
        </div>
        <div class="form-stack">
          <div class="field-group">
            <label class="field-label" for="wz-name">¿Cómo te llamas?</label>
            <input id="wz-name" type="text" class="field-input" placeholder="Ej. Carlos, María..." value="${esc(ik.name)}" data-wz="name" />
          </div>
          <div class="field-group">
            <label class="field-label">Sexo biológico (para fórmula metabólica)</label>
            <div class="choice-grid">
              <button type="button" class="choice-card row ${ik.sex === 'male' ? 'selected' : ''}" data-action="wz-set" data-k="sex" data-v="male">
                <span class="choice-emoji">👨</span><span class="choice-title">Masculino</span>
              </button>
              <button type="button" class="choice-card row ${ik.sex === 'female' ? 'selected' : ''}" data-action="wz-set" data-k="sex" data-v="female">
                <span class="choice-emoji">👩</span><span class="choice-title">Femenino</span>
              </button>
            </div>
          </div>
          <div class="kpi-grid-3">
            <div class="field-group">
              <label class="field-label" for="wz-age">Edad</label>
              <input id="wz-age" type="number" min="15" max="85" class="field-input tabular" value="${esc(ik.age)}" data-wz="age" />
            </div>
            <div class="field-group">
              <label class="field-label" for="wz-w">Peso (kg)</label>
              <input id="wz-w" type="number" step="0.1" min="35" max="220" class="field-input tabular" value="${esc(ik.weight)}" data-wz="weight" />
            </div>
            <div class="field-group">
              <label class="field-label" for="wz-h">Estatura (cm)</label>
              <input id="wz-h" type="number" min="130" max="220" class="field-input tabular" value="${esc(ik.heightCm)}" data-wz="heightCm" />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">¿Cómo es tu día a día fuera del ejercicio?</label>
            <div class="choice-grid">
              ${[
                ['sedentary', '💻', 'Sedentario', 'Oficina / sentado'],
                ['light', '🚶', 'Ligero', 'Camino un poco'],
                ['active', '🏃', 'Activo', 'De pie casi todo el día'],
                ['very_active', '⚒️', 'Muy físico', 'Trabajo pesado']
              ].map(([v, em, t, d]) => `
                <button type="button" class="choice-card ${ik.activityLevel === v ? 'selected' : ''}" data-action="wz-set" data-k="activityLevel" data-v="${v}">
                  <span class="choice-emoji">${em}</span><span class="choice-title">${t}</span><span class="choice-desc">${d}</span>
                </button>`).join('')}
            </div>
          </div>
        </div>`;
    } else if (step === 2) {
      const goals = ik.goals || ['recomp'];
      body = `
        <div>
          <span class="badge badge-accent" style="margin-bottom:8px">Paso 2 de 6 · Tus objetivos</span>
          <h2 class="wizard-title">¿Qué metas quieres lograr?</h2>
          <p class="wizard-sub">Puedes seleccionar <strong>una o varias opciones</strong> para combinarlas en tu plan.</p>
        </div>
        <div class="choice-grid-1">
          ${[
            ['fat_loss', '🔥', 'Perder grasa y definir', 'Déficit cómodo para bajar medidas conservando músculo'],
            ['recomp', '⚡', 'Recomposición corporal', 'Bajar grasa mientras tonificas y ganas fuerza'],
            ['muscle', '💪', 'Ganar masa muscular', 'Subir fuerza y volumen de forma limpia'],
            ['health', '🌿', 'Salud, postura y energía', 'Moverte mejor, quitar dolores y crear hábito']
          ].map(([v, em, t, d]) => `
            <button type="button" class="choice-card row ${goals.includes(v) ? 'selected' : ''}" data-action="wz-toggle-arr" data-k="goals" data-v="${v}">
              <span class="choice-emoji">${em}</span>
              <div><div class="choice-title">${t}</div><div class="choice-desc">${d}</div></div>
            </button>`).join('')}
        </div>
        <div class="field-group">
          <label class="field-label" for="wz-tw">Peso meta aproximado (kg) — opcional</label>
          <input id="wz-tw" type="number" step="0.1" class="field-input tabular" placeholder="Ej. 70" value="${esc(ik.targetWeight)}" data-wz="targetWeight" />
        </div>
        <div class="field-group">
          <label class="field-label">¿Alguna zona que quieras priorizar?</label>
          <div class="chip-wrap">
            ${[
              ['full_body', 'Cuerpo completo'], ['glutes_legs', 'Glúteos y piernas'],
              ['back_posture', 'Espalda y postura'], ['core', 'Abdomen y cintura'], ['arms_shoulders', 'Brazos y hombros']
            ].map(([v, l]) => `
              <button type="button" class="toggle-chip ${(ik.focusAreas || []).includes(v) ? 'selected' : ''}"
                data-action="wz-toggle-arr" data-k="focusAreas" data-v="${v}">${l}</button>`).join('')}
          </div>
        </div>`;
    } else if (step === 3) {
      const hasInj = (ik.injuries || []).length > 0;
      body = `
        <div>
          <span class="badge badge-warning" style="margin-bottom:8px">Paso 3 de 6 · Salud y seguridad</span>
          <h2 class="wizard-title">¿Tienes alguna condición o lesión?</h2>
          <p class="wizard-sub">Adaptaremos tu rutina para proteger tus articulaciones y cuidar tu salud.</p>
        </div>
        <div class="field-group">
          <label class="field-label">Condiciones generales (toca las que apliquen)</label>
          <div class="chip-wrap">
            ${[
              ['respiratory', '🫁 Condición respiratoria'], ['hypertension', '❤️ Presión arterial'],
              ['insulin', '🩸 Glucosa / Diabetes'], ['thyroid', '🦋 Tiroides / Hormonal'],
              ['gastritis', '🍵 Digestiva / Reflujo'], ['pregnancy', '🤰 Embarazo / Postparto']
            ].map(([v, l]) => `
              <button type="button" class="toggle-chip ${(ik.medical || []).includes(v) ? 'selected' : ''}"
                data-action="wz-toggle-arr" data-k="medical" data-v="${v}">${l}</button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="wz-med-other">Otra condición o detalle puntual (opcional)</label>
          <input id="wz-med-other" type="text" class="field-input" placeholder="Ej. asma, rinitis, anemia, cirugía reciente..." value="${esc(ik.medicalOther || '')}" data-wz="medicalOther" />
        </div>
        <div class="field-group">
          <label class="field-label">Lesiones o molestias articulares actuales</label>
          <div class="chip-wrap">
            ${[
              ['knee', '🦵 Rodillas'], ['back', '🦴 Espalda baja (Lumbar)'],
              ['shoulder', '💪 Hombros'], ['elbow', '🦾 Codos / Muñecas'],
              ['neck', '🦒 Cuello / Cervical'], ['ankle', '🦶 Tobillos']
            ].map(([v, l]) => `
              <button type="button" class="toggle-chip ${(ik.injuries || []).includes(v) ? 'selected-danger' : ''}"
                data-action="wz-toggle-arr" data-k="injuries" data-v="${v}">${l}</button>`).join('')}
          </div>
        </div>
        ${hasInj ? `
          <div class="field-group" style="background:var(--bg-input);padding:12px;border-radius:14px">
            <div class="pillar-head">
              <label class="field-label" for="wz-pain">Nivel de molestia actual (0 = leve, 10 = agudo)</label>
              <span id="wz-pain-b" class="badge ${ik.injuryPain <= 2 ? 'badge-success' : ik.injuryPain <= 4 ? 'badge-warning' : 'badge-danger'} tabular">${ik.injuryPain}/10</span>
            </div>
            <input id="wz-pain" type="range" min="0" max="10" value="${ik.injuryPain}" class="range-input" data-wz="injuryPain" />
          </div>
        ` : `<p class="small-note" style="margin:0">Si no tienes condiciones ni lesiones, simplemente pulsa <strong>Siguiente</strong>.</p>`}`;
    } else if (step === 4) {
      const m = ik.measurements || {};
      const curPhoto = photoCache.currentPhoto;
      const goalPhoto = photoCache.goalPhoto;
      body = `
        <div>
          <span class="badge badge-accent" style="margin-bottom:8px">Paso 4 de 6 · Totalmente opcional</span>
          <h2 class="wizard-title">Medidas y fotos de referencia</h2>
          <p class="wizard-sub">🔒 <strong>100% privadas y opcionales:</strong> se guardan solo en tu teléfono. Si prefieres, salta este paso con <strong>Siguiente</strong>.</p>
        </div>

        <div class="photo-grid">
          <div class="photo-slot ${curPhoto ? 'has-img' : ''}">
            <input type="file" accept="image/*" class="photo-file-input" data-photo-upload="currentPhoto" aria-label="Subir foto actual" />
            ${curPhoto
              ? `<img src="${curPhoto}" alt="Foto actual" /><span class="photo-slot-caption">📸 Foto actual</span>
                 <button type="button" class="photo-del-btn" data-action="del-photo" data-key="currentPhoto" aria-label="Quitar foto">✕</button>`
              : `<span style="font-size:28px">📸</span><strong style="font-size:13px">Foto actual</strong><span class="small-note">Opcional · Toca aquí</span>`}
          </div>
          <div class="photo-slot ${goalPhoto ? 'has-img' : ''}">
            <input type="file" accept="image/*" class="photo-file-input" data-photo-upload="goalPhoto" aria-label="Subir foto de referencia" />
            ${goalPhoto
              ? `<img src="${goalPhoto}" alt="Foto meta" /><span class="photo-slot-caption">🎯 Cómo quiero verme</span>
                 <button type="button" class="photo-del-btn" data-action="del-photo" data-key="goalPhoto" aria-label="Quitar foto">✕</button>`
              : `<span style="font-size:28px">🎯</span><strong style="font-size:13px">Foto de referencia</strong><span class="small-note">Opcional · Toca aquí</span>`}
          </div>
        </div>

        <div class="field-group">
          <label class="field-label">¿No deseas subir fotos? Elige tu estilo objetivo:</label>
          <div class="chip-wrap">
            ${[
              ['slim', '🏃 Esbelto / Ligero'], ['toned', '✨ Tonificado'],
              ['athletic', '⚡ Atlético / Definido'], ['strong', '🏋️ Fuerte / Musculoso']
            ].map(([v, l]) => `
              <button type="button" class="toggle-chip ${ik.goalArchetype === v ? 'selected' : ''}"
                data-action="wz-set" data-k="goalArchetype" data-v="${v}">${l}</button>`).join('')}
          </div>
        </div>

        <div class="field-group">
          <label class="field-label">Medidas con cinta en cm (opcionales)</label>
          <div class="form-row-2">
            <input type="number" step="0.1" class="field-input tabular" placeholder="Cintura (ombligo)" value="${esc(m.waist)}" data-wz-m="waist" />
            <input type="number" step="0.1" class="field-input tabular" placeholder="Cadera / Glúteo" value="${esc(m.hip)}" data-wz-m="hip" />
          </div>
          <div class="kpi-grid-3" style="margin-top:6px">
            <input type="number" step="0.1" class="field-input tabular" placeholder="Pecho" value="${esc(m.chest)}" data-wz-m="chest" />
            <input type="number" step="0.1" class="field-input tabular" placeholder="Brazo" value="${esc(m.arm)}" data-wz-m="arm" />
            <input type="number" step="0.1" class="field-input tabular" placeholder="Muslo" value="${esc(m.thigh)}" data-wz-m="thigh" />
          </div>
        </div>`;
    } else if (step === 5) {
      body = `
        <div>
          <span class="badge badge-accent" style="margin-bottom:8px">Paso 5 de 6 · Tu entrenamiento</span>
          <h2 class="wizard-title">¿Cómo y cuándo vas a entrenar?</h2>
          <p class="wizard-sub">El mejor plan es el que de verdad encaja con tu tiempo y experiencia.</p>
        </div>
        <div class="field-group">
          <label class="field-label">Tu experiencia entrenando</label>
          <div class="kpi-grid-3">
            ${[
              ['zero', '🌱', 'Desde cero'],
              ['beginner', '👍', 'Básico'],
              ['intermediate', '🔥', 'Intermedio']
            ].map(([v, em, t]) => `
              <button type="button" class="choice-card ${ik.experience === v ? 'selected' : ''}" style="align-items:center;text-align:center"
                data-action="wz-set" data-k="experience" data-v="${v}">
                <span class="choice-emoji">${em}</span><span class="choice-title">${t}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">¿Dónde entrenas?</label>
          <div class="choice-grid">
            <button type="button" class="choice-card ${ik.location === 'gym' ? 'selected' : ''}" data-action="wz-set" data-k="location" data-v="gym">
              <span class="choice-emoji">🏋️</span><span class="choice-title">Gimnasio</span><span class="choice-desc">Máquinas, poleas y mancuernas</span>
            </button>
            <button type="button" class="choice-card ${ik.location === 'home' ? 'selected' : ''}" data-action="wz-set" data-k="location" data-v="home">
              <span class="choice-emoji">🏠</span><span class="choice-title">En Casa</span><span class="choice-desc">Sin máquinas (peso corporal/mancuernas)</span>
            </button>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">¿Cuántos días a la semana puedes entrenar? (1 a 7)</label>
          <div class="chip-wrap">
            ${[1, 2, 3, 4, 5, 6, 7].map((d) => `
              <button type="button" class="toggle-chip ${Number(ik.daysPerWeek) === d ? 'selected' : ''}"
                data-action="wz-set" data-k="daysPerWeek" data-v="${d}">${d} ${d === 1 ? 'día' : 'días'}</button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Tiempo disponible por sesión</label>
          <div class="metric-grid-4" style="margin-bottom:0">
            ${[15, 30, 45, 60].map((m) => `
              <button type="button" class="day-pill ${Number(ik.sessionMinutes) === m ? 'active' : ''}"
                data-action="wz-set" data-k="sessionMinutes" data-v="${m}">${m} min</button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Horario habitual de entreno</label>
          <select class="field-select" data-wz="workoutTime">
            <option value="morning_fasted" ${ik.workoutTime === 'morning_fasted' ? 'selected' : ''}>Mañana temprano</option>
            <option value="morning_fed" ${ik.workoutTime === 'morning_fed' ? 'selected' : ''}>Media mañana</option>
            <option value="midday" ${ik.workoutTime === 'midday' ? 'selected' : ''}>Mediodía</option>
            <option value="afternoon" ${ik.workoutTime === 'afternoon' ? 'selected' : ''}>Tarde</option>
            <option value="evening" ${ik.workoutTime === 'evening' ? 'selected' : ''}>Noche</option>
          </select>
        </div>`;
    } else if (step === 6) {
      body = `
        <div>
          <span class="badge badge-accent" style="margin-bottom:8px">Paso 6 de 6 · Alimentación individual</span>
          <h2 class="wizard-title">Tu comida real y presupuesto</h2>
          <p class="wizard-sub">Diseñaremos tu menú personal y tu lista de compras individual dentro de tu presupuesto.</p>
        </div>
        <div class="field-group">
          <label class="field-label">¿Cuántas comidas prefieres hacer al día?</label>
          <div class="kpi-grid-3">
            ${[3, 4, 5].map((n) => `
              <button type="button" class="choice-card ${Number(ik.mealsPerDay) === n ? 'selected' : ''}" style="align-items:center;text-align:center"
                data-action="wz-set" data-k="mealsPerDay" data-v="${n}">
                <span class="choice-title">${n} comidas</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Restricciones generales (toca las que apliquen)</label>
          <div class="chip-wrap">
            ${[
              ['no_dairy', '🧀 Sin lácteos'], ['no_gluten', '🌾 Sin gluten'],
              ['no_fish', '🐟 Sin pescado / mariscos'], ['no_eggs', '🥚 Sin huevo'],
              ['no_red_meat', '🥩 Sin carnes rojas'], ['vegetarian', '🥦 Vegetariano']
            ].map(([v, l]) => `
              <button type="button" class="toggle-chip ${(ik.exclusions || []).includes(v) ? 'selected' : ''}"
                data-action="wz-toggle-arr" data-k="exclusions" data-v="${v}">${l}</button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="wz-ex-other">Alimentos específicos que NO comes o prefieres evitar (opcional)</label>
          <input id="wz-ex-other" type="text" class="field-input" placeholder="Ej. café, hígado, brócoli, maní..." value="${esc(ik.exclusionsOther || '')}" data-wz="exclusionsOther" />
        </div>
        <div class="field-group">
          <label class="field-label" for="wz-bud">Tu presupuesto mensual de comida ($ USD)</label>
          <input id="wz-bud" type="number" min="25" max="2000" class="field-input tabular" value="${esc(ik.monthlyBudget)}" data-wz="monthlyBudget" />
        </div>
        <div class="field-group">
          <label class="field-label">Tipo de mercado y alimentos</label>
          <div class="choice-grid">
            <button type="button" class="choice-card ${ik.market !== 'intl' ? 'selected' : ''}" data-action="wz-set" data-k="market" data-v="vzla">
              <span class="choice-emoji">🇻🇪</span><span class="choice-title">Venezuela</span><span class="choice-desc">Arepa, cambur, plátano, precios USD</span>
            </button>
            <button type="button" class="choice-card ${ik.market === 'intl' ? 'selected' : ''}" data-action="wz-set" data-k="market" data-v="intl">
              <span class="choice-emoji">🌎</span><span class="choice-title">Internacional</span><span class="choice-desc">Menú neutro adaptable</span>
            </button>
          </div>
        </div>`;
    } else {
      // Step 7: Personalized Diagnosis Reveal!
      const p = state.profile;
      body = `
        <div style="text-align:center">
          <span class="badge badge-success" style="margin-bottom:8px">✓ Plan 100% personalizado listo</span>
          <h2 class="wizard-title">¡Hola, ${esc(p.name)}! Este es tu plan</h2>
          <p class="wizard-sub">Diseñado a la medida de tu cuerpo, tu meta y tu día a día.</p>
        </div>

        <div class="kpi-grid-2">
          <div class="profile-stat-box">
            <div class="profile-stat-label">Meta diaria</div>
            <div class="profile-stat-val tabular" style="color:var(--accent)">${p.kcal} kcal</div>
          </div>
          <div class="profile-stat-box">
            <div class="profile-stat-label">Proteína diaria</div>
            <div class="profile-stat-val tabular">${p.proteinG}g / día</div>
          </div>
          <div class="profile-stat-box">
            <div class="profile-stat-label">Meta semanal</div>
            <div class="profile-stat-val tabular">${p.daysPerWeek || 5} ${Number(p.daysPerWeek) === 1 ? 'día' : 'días'} · ${p.sessionMinutes}m</div>
          </div>
          <div class="profile-stat-box">
            <div class="profile-stat-label">Hidratación</div>
            <div class="profile-stat-val tabular" style="color:var(--water)">${p.waterGoal} vasos</div>
          </div>
        </div>

        <div class="diag-list">
          ${(p.diagnosis || []).map((line) => `<div class="diag-item">${esc(line)}</div>`).join('')}
        </div>`;
    }

    return `
      <div class="wizard-overlay">
        <div class="wizard-top">
          <div class="wizard-step-row">
            <strong style="font-size:15px;color:var(--accent)">✦ Mi Plan Personal</strong>
            <span class="badge tabular">${step <= 6 ? `${step} / 6` : 'Listo ✓'}</span>
          </div>
          <div class="progress-track"><div class="progress-fill ${step > 6 ? 'success' : ''}" style="width:${pct}%"></div></div>
        </div>

        <section class="wizard-card">${body}</section>

        <div class="wizard-footer">
          ${step > 1 && step <= 6 ? `<button type="button" class="btn btn-secondary" data-action="wz-prev">← Atrás</button>` : ''}
          ${step < 6
            ? `<button type="button" class="btn btn-primary" style="flex:1" data-action="wz-next">Siguiente →</button>`
            : step === 6
              ? `<button type="button" class="btn btn-primary" style="flex:1" data-action="wz-generate">✨ Crear mi plan personalizado</button>`
              : `<button type="button" class="btn btn-primary btn-block" data-action="wz-enter">Entrar a mi plan →</button>`}
        </div>
      </div>`;
  }

  /* ========================================================================
     MAIN APP TABS (Top Bar + 5 Tabs)
     ======================================================================== */
  function renderTopBar() {
    const header = document.getElementById('top-bar');
    if (!header) return;
    const p = state.profile;
    const ph = ENGINE.PHASES.find((x) => x.num === Number(p.phase)) || ENGINE.PHASES[0];
    let title = p.name ? `Hola, ${p.name}` : 'Mi Plan';
    let sub = `${state.workoutHistory.length} ${state.workoutHistory.length === 1 ? 'entreno' : 'entrenos'} · ${ph.label}`;

    if (state.activeTab === 'entreno') { title = 'Entreno'; sub = `${p.gym} · ${p.sessionMinutes} min`; }
    else if (state.activeTab === 'comidas') {
      title = state.comidasSubTab === 'compras' ? 'Compras' : 'Comidas';
      sub = state.comidasSubTab === 'compras' ? p.shoppingSubtitle : `${p.kcalTarget} · ${p.proteinTarget}`;
    } else if (state.activeTab === 'progreso') { title = 'Progreso'; sub = 'Estadísticas y fotos privadas'; }
    else if (state.activeTab === 'perfil') { title = 'Mi Perfil'; sub = p.program; }

    header.innerHTML = `
      <div class="top-user">
        <button type="button" class="avatar-circle" data-action="go-tab" data-tab="perfil" aria-label="Perfil">${esc(initials(p.name))}</button>
        <div class="top-titles"><h1>${esc(title)}</h1><p class="top-subtitle">${esc(sub)}</p></div>
      </div>
      <div class="top-actions">
        <span class="save-badge"><span>✓</span><span id="save-badge-text">${esc(state.lastSavedAt)}</span></span>
        <button type="button" class="icon-btn" data-action="open-pain-modal" title="Semáforo de dolor" aria-label="Semáforo de dolor">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
        </button>
      </div>`;
  }

  function renderInicio() {
    const tIso = todayISO(), tDay = todayDayId();
    const todayW = state.workoutDays.find((d) => d.id === tDay) || state.workoutDays[0];
    const todayStatus = state.dayStatus?.[tIso] || '';
    const nut = ensureNut(tIso);
    const todayMeals = getMealsForDate(tIso);
    const mDone = todayMeals.filter((m) => nut.meals[m.id]).length, mTot = todayMeals.length || 1;
    const mPct = Math.round((mDone / mTot) * 100);
    const wGoal = state.profile.waterGoal || 10, wVal = nut.water || 0;
    const wPct = Math.min(100, Math.round((wVal / wGoal) * 100));
    const st = todayW ? getDayStats(todayW) : { completedExercises: 0, totalExercises: 0, pct: 0 };

    const savedGymToday = state.workoutHistory.some((h) => h.date === tIso && h.dayId !== 'home_express');
    const savedHomeToday = state.workoutHistory.some((h) => h.date === tIso && h.dayId === 'home_express');
    const savedAnyToday = savedGymToday || savedHomeToday;
    const isMarkedRest = todayStatus === 'rest' && !savedAnyToday;
    const isMarkedMissed = todayStatus === 'missed' && !savedAnyToday;

    const wOutPct = savedAnyToday ? 100 : (isMarkedRest ? 100 : isMarkedMissed ? 0 : st.pct);
    const dayPct = (isMarkedRest || isMarkedMissed)
      ? Math.round(mPct * 0.65 + wPct * 0.35)
      : Math.round(wOutPct * 0.4 + mPct * 0.4 + wPct * 0.2);

    const week = currentWeekDates();
    const totalTargetDays = Math.max(1, Math.min(7, Number(state.profile.daysPerWeek) || 5));
    const wkDone = week.filter((d) => state.workoutHistory.some((h) => h.date === d.iso)).length;
    const ph = ENGINE.PHASES.find((x) => x.num === Number(state.profile.phase)) || ENGINE.PHASES[0];

    const entrenoPillarText = savedHomeToday
      ? 'Express Casa 🏠'
      : savedGymToday
        ? 'Completado ✓'
        : isMarkedRest
          ? 'Descanso ☕'
          : isMarkedMissed
            ? 'Falta · Dieta/Agua OK'
            : `${st.completedExercises}/${st.totalExercises} ej.`;

    return `
      <section class="card card-compact">
        <div class="section-header" style="margin-bottom:8px">
          <h2 class="section-title">Tu semana (Lun–Dom)</h2>
          <span class="badge badge-accent tabular">${wkDone} / ${totalTargetDays} entrenos</span>
        </div>
        <div class="week-strip">
          ${week.map((wd) => {
            const hist = state.workoutHistory.find((h) => h.date === wd.iso);
            const stCode = state.dayStatus?.[wd.iso] || '';
            let cls = '', icon = wd.iso.slice(-2);
            if (hist && hist.dayId === 'home_express') { cls = 'home-express'; icon = '🏠'; }
            else if (hist) { cls = 'done'; icon = '✓'; }
            else if (stCode === 'rest') { cls = 'rest'; icon = '☕'; }
            else if (stCode === 'missed') { cls = 'missed'; icon = '✕'; }
            return `<button type="button" class="week-dot-btn ${wd.isToday ? 'is-today' : ''}"
              data-action="open-day" data-day="${wd.dayId}">
              <span class="week-dot-label">${wd.label}</span>
              <span class="week-dot-circle ${cls}">${icon}</span>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="card card-hero">
        <div class="section-header"><h2 class="section-title">Progreso de hoy</h2><span class="small-note">${esc(friendlyDate(tIso))}</span></div>
        <div class="daily-hero-row">
          ${renderRing(dayPct, 106, 'Del día')}
          <div class="daily-pillars">
            <div class="pillar-row">
              <div class="pillar-head"><span class="pillar-name">Entreno</span><span class="pillar-val tabular">${entrenoPillarText}</span></div>
              <div class="progress-track"><div class="progress-fill ${wOutPct >= 100 ? 'success' : ''}" style="width:${wOutPct}%"></div></div>
            </div>
            <div class="pillar-row">
              <div class="pillar-head"><span class="pillar-name">Comidas</span><span class="pillar-val tabular">${mDone} / ${mTot}</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${mPct}%"></div></div>
            </div>
            <div class="pillar-row">
              <div class="pillar-head"><span class="pillar-name">Agua</span><span class="pillar-val tabular">${wVal} / ${wGoal} vasos</span></div>
              <div class="progress-track"><div class="progress-fill water" style="width:${wPct}%"></div></div>
            </div>
          </div>
        </div>
      </section>

      <section class="card-hero-photo">
        ${isMarkedRest ? `
          <span class="badge badge-accent" style="margin-bottom:8px">☕ Día de descanso marcado</span>
          <h2 style="margin:0 0 6px;font-size:19px;font-weight:800">Descansa hoy y recarga energía</h2>
          <p class="small-note" style="margin:0 0 14px;max-width:320px">Puedes elegir tus días de descanso libremente cada semana. Mantén tus comidas y agua al día para seguir sumando progreso.</p>
          <div class="day-status-strip">
            <button type="button" class="btn btn-primary btn-sm" data-action="go-tab" data-tab="comidas">🍽️ Ver comidas</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="set-day-status" data-date="${tIso}" data-status="">↩ Entrenar hoy</button>
          </div>
        ` : isMarkedMissed ? `
          <span class="badge badge-danger" style="margin-bottom:8px">⚠️ Falta registrada hoy</span>
          <h2 style="margin:0 0 6px;font-size:19px;font-weight:800">¡No pasa nada! Mantén el hábito</h2>
          <p class="small-note" style="margin:0 0 14px;max-width:320px">Tu dieta y agua siguen activas al 100%. ¿Hacemos una rutina rápida de 15 min en casa sin equipo para salvar el día?</p>
          <button type="button" class="btn btn-primary btn-block" data-action="open-day" data-day="home_express">🏠 Hacer Rutina Express en Casa (15 min) →</button>
          <div class="day-status-strip" style="margin-top:8px">
            <button type="button" class="btn btn-secondary btn-sm" data-action="go-tab" data-tab="comidas">🍽️ Seguir dieta</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="set-day-status" data-date="${tIso}" data-status="">↩ Quitar falta</button>
          </div>
        ` : savedHomeToday ? `
          <span class="badge badge-water" style="margin-bottom:8px">🏠 Express en Casa completada</span>
          <h2 style="margin:0 0 6px;font-size:19px;font-weight:800">¡Salvaste el día desde casa!</h2>
          <p class="small-note" style="margin:0 0 14px;max-width:320px">Excelente constancia. Completa tus comidas y vasos de agua para cerrar el día al 100%.</p>
          <div class="day-status-strip">
            <button type="button" class="btn btn-primary btn-sm" data-action="open-day" data-day="home_express">Ver rutina hecha</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="open-day" data-day="${todayW.id}">Ver rutina del día</button>
          </div>
        ` : `
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
            <span class="badge badge-accent">Te toca hoy</span>
            <span class="badge">${todayW.duration} min · ${todayW.exercises.length} ejercicios</span>
            ${todayW.kneeProtocol ? '<span class="badge badge-warning">Rodilla Segura</span>' : ''}
          </div>
          <h2 style="margin:0 0 4px;font-size:19px;font-weight:800">${esc(todayW.title)}</h2>
          <p class="small-note" style="margin:0 0 14px;max-width:300px">${esc(todayW.subtitle)}</p>
          <button type="button" class="btn btn-primary btn-block" data-action="open-day" data-day="${todayW.id}">
            ${savedGymToday ? '✓ Entreno de hoy completado (Ver)' : st.pct > 0 ? `Continuar entreno (${st.pct}%) →` : 'Empezar entreno de hoy →'}
          </button>
          ${!savedAnyToday ? `
            <div class="day-status-strip" style="margin-top:9px">
              <button type="button" class="btn btn-secondary btn-sm" data-action="set-day-status" data-date="${tIso}" data-status="rest">☕ Hoy descanso</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="set-day-status" data-date="${tIso}" data-status="missed">⚠️ Marcar falta</button>
            </div>` : ''}`}
      </section>

      <section class="kpi-grid-2">
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>💧 Agua hoy</span><span class="badge badge-water tabular">${(wVal * 0.25).toFixed(1)}L</span></div>
          <div class="kpi-value tabular">${wVal} <span class="kpi-unit">/ ${wGoal}</span></div>
          <div class="progress-track"><div class="progress-fill water" style="width:${wPct}%"></div></div>
          <div class="water-controls">
            <button type="button" class="stepper-btn" data-action="water-delta" data-date="${tIso}" data-delta="-1">−</button>
            <button type="button" class="stepper-btn primary" style="flex:1;border-radius:999px;font-size:13px;width:auto" data-action="water-delta" data-date="${tIso}" data-delta="1">+1 vaso</button>
          </div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>😴 Sueño</span><span class="badge">${esc(state.profile.sleepGoal)}</span></div>
          <div class="kpi-value tabular">${nut.sleep || '—'} <span class="kpi-unit">hrs</span></div>
          <span class="small-note">Horas dormidas</span>
          <input type="number" step="0.5" min="0" max="16" class="set-input" style="height:34px;font-size:13px" placeholder="Ej. 7.5" value="${esc(nut.sleep)}" data-input="sleep-day" data-date="${tIso}" />
        </div>
      </section>

      <section class="card card-compact">
        <div class="section-header" style="margin-bottom:6px">
          <h2 class="section-title">Tu fase y objetivo</h2>
          <button type="button" class="section-link" data-action="go-tab" data-tab="perfil">Ver diagnóstico</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;gap:8px">
          <strong style="font-size:13.5px">${esc(ph.label)} · ${esc(ph.title)}</strong>
          <span class="badge badge-accent">${esc(ph.period)}</span>
        </div>
        <div class="progress-track" style="margin-bottom:7px"><div class="progress-fill" style="width:${Math.round((ph.num / 3) * 100)}%"></div></div>
        <p class="small-note" style="margin:0">${esc(ph.summary)}</p>
      </section>`;
  }

  function renderEntreno() {
    const day = getDay(state.activeDay);
    if (!day) return '';
    const stats = getDayStats(day), warms = ensureWarmup(day);
    const wDone = warms.filter(Boolean).length, col = Boolean(state.warmupCollapsed[day.id]);
    const wk = currentWeekDates();
    const tIso = todayISO();
    const todayStatus = state.dayStatus?.[tIso] || '';
    if (state.guidedIndex >= day.exercises.length) state.guidedIndex = 0;

    const list = state.workoutViewMode === 'guided'
      ? [{ ex: day.exercises[state.guidedIndex], idx: state.guidedIndex }]
      : day.exercises.map((ex, idx) => ({ ex, idx }));

    const homeDoneThisWeek = wk.some((wd) => state.workoutHistory.some((h) => h.date === wd.iso && h.dayId === 'home_express'));

    return `
      <div class="pill-scroll" role="tablist">
        ${state.workoutDays.map((d) => {
          const done = wk.some((wd) => state.workoutHistory.some((h) => h.date === wd.iso && h.dayId === d.id));
          return `<button type="button" role="tab" class="day-pill ${d.id === day.id ? 'active' : ''}" data-action="select-day" data-day="${d.id}">
            <span>${esc(d.tabLabel)}</span>${done ? '<span class="dot-done"></span>' : ''}</button>`;
        }).join('')}
        <button type="button" role="tab" class="day-pill ${day.id === 'home_express' ? 'active' : ''}" data-action="select-day" data-day="home_express">
          <span>🏠 Express Casa</span>${homeDoneThisWeek ? '<span class="dot-done"></span>' : ''}
        </button>
      </div>

      <section class="card card-compact">
        <div class="section-header" style="margin-bottom:8px">
          <span class="small-note" style="font-weight:700">Estado rápido de hoy (${esc(friendlyDate(tIso))})</span>
          ${todayStatus === 'rest' ? '<span class="badge badge-accent">☕ Descanso</span>'
            : todayStatus === 'missed' ? '<span class="badge badge-danger">⚠️ Falta</span>'
            : todayStatus === 'home_express' ? '<span class="badge badge-water">🏠 Express Casa</span>'
            : '<span class="badge">Activo</span>'}
        </div>
        <div class="day-status-strip">
          <button type="button" class="btn ${todayStatus === 'rest' ? 'btn-primary' : 'btn-secondary'} btn-sm"
            data-action="set-day-status" data-date="${tIso}" data-status="${todayStatus === 'rest' ? '' : 'rest'}">
            ${todayStatus === 'rest' ? '✓ Descanso hoy' : '☕ Descanso hoy'}
          </button>
          <button type="button" class="btn ${todayStatus === 'missed' ? 'btn-danger-soft' : 'btn-secondary'} btn-sm"
            data-action="set-day-status" data-date="${tIso}" data-status="${todayStatus === 'missed' ? '' : 'missed'}">
            ${todayStatus === 'missed' ? '✓ Falta hoy' : '⚠️ Marcar falta'}
          </button>
          <button type="button" class="btn ${day.id === 'home_express' ? 'btn-primary' : 'btn-secondary'} btn-sm"
            data-action="select-day" data-day="home_express">
            🏠 Express 15m
          </button>
        </div>
      </section>

      <section class="card session-bar">
        <div class="session-top-row">
          <div><h2 class="session-title">${esc(day.title)}</h2><p class="session-sub">${esc(day.subtitle)}</p></div>
          <span class="badge badge-accent">${day.duration} min</span>
        </div>
        <div>
          <div class="pillar-head" style="margin-bottom:5px"><span class="pillar-name">Progreso de hoy</span><span class="pillar-val tabular">${stats.completedExercises}/${stats.totalExercises} ejercicios · ${stats.pct}%</span></div>
          <div class="progress-track"><div class="progress-fill ${stats.pct >= 100 ? 'success' : ''}" style="width:${stats.pct}%"></div></div>
        </div>
        <div class="timer-strip">
          <div class="timer-readout"><span class="timer-label">Cronómetro de sesión</span><span id="session-clock" class="timer-clock tabular">${fmtTimer(sessionTimer.seconds)}</span></div>
          <div class="timer-btns">
            <button type="button" class="btn ${sessionTimer.running ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="session-timer-toggle">${sessionTimer.running ? 'Pausar' : 'Iniciar'}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="session-timer-reset">Reiniciar</button>
          </div>
        </div>
        <div class="mode-switch-row">
          <span class="small-note" style="font-weight:700">Vista de ejercicios:</span>
          <div class="segmented" style="width:210px;padding:3px">
            <button type="button" class="segmented-btn ${state.workoutViewMode === 'list' ? 'active' : ''}" style="min-height:32px;font-size:12px" data-action="set-workout-mode" data-mode="list">Lista</button>
            <button type="button" class="segmented-btn ${state.workoutViewMode === 'guided' ? 'active' : ''}" style="min-height:32px;font-size:12px" data-action="set-workout-mode" data-mode="guided">Uno por uno</button>
          </div>
        </div>
      </section>

      ${day.kneeProtocol ? `
        <div class="safety-banner" role="note">
          <div><strong>🛡️ Protección de Rodilla activa:</strong> Haz primero el calentamiento isométrico (2×30s) y detente si sientes dolor ≥ 5/10.</div>
          <button type="button" class="btn btn-secondary btn-sm" data-action="open-pain-modal" style="flex-shrink:0">Semáforo</button>
        </div>` : ''}

      <section class="card card-compact">
        <button type="button" class="section-header" style="width:100%;margin-bottom:0" data-action="toggle-warmup-collapse" data-day="${day.id}">
          <span style="display:flex;align-items:center;gap:8px"><span class="section-title">🔥 Calentamiento (5 min)</span><span class="badge ${wDone === warms.length ? 'badge-success' : 'badge-accent'} tabular">${wDone}/${warms.length}</span></span>
          <span class="small-note">${col ? 'Mostrar ▾' : 'Ocultar ▴'}</span>
        </button>
        ${!col ? `<div class="warmup-list">${day.warmup.map((item, idx) => `
          <button type="button" class="check-row ${warms[idx] ? 'done' : ''}" data-action="toggle-warmup" data-day="${day.id}" data-idx="${idx}">
            <span class="check-box">${warms[idx] ? '✓' : ''}</span><span class="check-text">${esc(item)}</span>
          </button>`).join('')}</div>` : ''}
      </section>

      ${state.workoutViewMode === 'guided' ? `
        <div class="guided-pager">
          <button type="button" class="btn btn-secondary btn-sm" data-action="guided-step" data-delta="-1" ${state.guidedIndex === 0 ? 'disabled style="opacity:0.45"' : ''}>← Anterior</button>
          <span class="badge badge-accent tabular">Ejercicio ${state.guidedIndex + 1} de ${day.exercises.length}</span>
          <button type="button" class="btn btn-primary btn-sm" data-action="guided-step" data-delta="1" ${state.guidedIndex >= day.exercises.length - 1 ? 'disabled style="opacity:0.45"' : ''}>Siguiente →</button>
        </div>` : ''}

      ${list.map(({ ex, idx }) => {
        const log = ensureExLog(ex), isB = log.mode === 'B', v = getVariant(ex);
        const doneSets = log.sets.filter((s) => s.done).length, complete = doneSets >= log.sets.length;
        const rir = log.sets[0]?.rir || '2';
        const svg = ENGINE.EXERCISE_SVGS[ex.svgKey] || ENGINE.EXERCISE_SVGS.incline_press;
        const ct = cardioTimers[ex.id] || { seconds: (ex.cardioMinutes || 20) * 60, running: false };
        return `
          <article class="card exercise-card ${complete ? 'is-complete' : ''}">
            <div class="exercise-head">
              <button type="button" class="exercise-thumb" data-action="open-exercise-guide" data-ex="${ex.id}">${svg}</button>
              <div class="exercise-meta">
                <div class="exercise-step-tag">Ejercicio ${idx + 1} de ${day.exercises.length} ${complete ? '· ✓ Listo' : ''}</div>
                <h3 class="exercise-name">${esc(v.name)}</h3>
                <div class="exercise-badges">
                  ${ex.isCardio ? `<span class="badge badge-accent">⏱ ${esc(v.reps)}</span><span class="badge">Sin impacto</span>` : `<span class="badge badge-accent">${v.sets} series × ${esc(v.reps)}</span><span class="badge">Descanso ${v.restSec}s</span>`}
                  ${isB ? '<span class="badge badge-warning">Plan B activo</span>' : ''}
                </div>
              </div>
            </div>
            <p class="exercise-cue">${esc(v.cue)}</p>
            <div class="exercise-actions-row">
              <button type="button" class="ex-action-btn" data-action="open-exercise-guide" data-ex="${ex.id}">🎥 ¿Cómo hacerlo?</button>
              ${ex.planB ? `<button type="button" class="ex-action-btn ${isB ? 'plan-b-active' : ''}" data-action="toggle-plan-b" data-ex="${ex.id}">${isB ? '↩ Volver a Plan A' : '⇄ Máquina ocupada'}</button>` : ''}
            </div>
            ${ex.isCardio ? `
              <div class="cardio-box">
                <div class="cardio-timer-row">
                  <div><span class="timer-label">Temporizador Cardio Zona 2</span><div id="cardio-clock-${ex.id}" class="cardio-clock tabular">${fmtTimer(ct.seconds)}</div></div>
                  <div class="timer-btns">
                    <button type="button" class="btn ${ct.running ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="cardio-toggle" data-ex="${ex.id}" data-min="${ex.cardioMinutes || 20}">${ct.running ? 'Pausar' : 'Iniciar'}</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-action="cardio-reset" data-ex="${ex.id}" data-min="${ex.cardioMinutes || 20}">Reiniciar</button>
                  </div>
                </div>
                <div class="small-note">👃 <strong>Regla fácil:</strong> Debes poder hablar frases cortas respirando por la nariz.</div>
                <button type="button" class="btn ${log.sets[0]?.done ? 'btn-secondary' : 'btn-primary'} btn-block" data-action="toggle-set-done" data-ex="${ex.id}" data-set="0" data-rest="0">
                  ${log.sets[0]?.done ? '✓ Cardio completado' : `✓ Marcar ${esc(v.reps)} completados`}
                </button>
              </div>
            ` : `
              <div class="sets-list">
                <div class="sets-header"><span style="text-align:center">Serie</span><span style="text-align:center">Peso (kg)</span><span style="text-align:center">Reps</span><span style="text-align:center">Listo</span></div>
                ${log.sets.map((s, si) => `<div class="set-row ${s.done ? 'done' : ''}">
                  <span class="set-num tabular">S${si + 1}</span>
                  <input type="text" inputmode="decimal" class="set-input tabular" placeholder="Ej. 20" value="${esc(s.kg)}" data-input="set-kg" data-ex="${ex.id}" data-set="${si}" />
                  <input type="text" class="set-input tabular" placeholder="${esc(v.reps)}" value="${esc(s.reps)}" data-input="set-reps" data-ex="${ex.id}" data-set="${si}" />
                  <button type="button" class="set-check-btn ${s.done ? 'done' : ''}" data-action="toggle-set-done" data-ex="${ex.id}" data-set="${si}" data-rest="${v.restSec || 60}">✓</button>
                </div>`).join('')}
              </div>
              <div class="effort-box">
                <div class="effort-head"><span>¿Qué tan pesado se sintió?</span><button type="button" class="help-chip" data-action="open-rir-help">¿Qué significa?</button></div>
                <div class="effort-chips">
                  <button type="button" class="effort-chip ${rir === '3+' ? 'active' : ''}" data-action="set-effort" data-ex="${ex.id}" data-rir="3+">😊 Fácil<small>Sobraron 3+</small></button>
                  <button type="button" class="effort-chip ${rir === '2' ? 'active' : ''}" data-action="set-effort" data-ex="${ex.id}" data-rir="2">💪 Justo ✓<small>Meta ideal</small></button>
                  <button type="button" class="effort-chip ${rir === '1' || rir === '0' ? 'active' : ''}" data-action="set-effort" data-ex="${ex.id}" data-rir="1">🔥 Al límite<small>Muy pesado</small></button>
                </div>
              </div>`}
          </article>`;
      }).join('')}

      <section class="card">
        <button type="button" class="btn btn-primary btn-block" data-action="save-session" data-day="${day.id}">✓ Guardar entreno de hoy en mi historial</button>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:11px;gap:8px;flex-wrap:wrap">
          <span class="small-note">Tus pesos se autoguardan al escribir.</span>
          <button type="button" class="btn btn-ghost btn-sm" data-action="clear-day-checks" data-day="${day.id}">Limpiar checks</button>
        </div>
      </section>`;
  }

  function renderComidas() {
    const seg = `<div class="segmented" role="tablist">
      <button type="button" class="segmented-btn ${state.comidasSubTab === 'diario' ? 'active' : ''}" data-action="set-comidas-subtab" data-sub="diario">🍽️ Plan Diario</button>
      <button type="button" class="segmented-btn ${state.comidasSubTab === 'compras' ? 'active' : ''}" data-action="set-comidas-subtab" data-sub="compras">🛒 Lista de Compras</button>
    </div>`;

    if (state.comidasSubTab === 'compras') {
      const budget = Math.max(1, Number(state.monthlyBudget) || 100);
      const spent = state.shopping.reduce((a, x) => a + (x.bought ? Number(x.price) || 0 : 0), 0);
      const rem = budget - spent, pct = Math.min(100, Math.round((spent / budget) * 100));
      const wkItems = state.shopping.filter((x) => Number(x.week) === Number(state.activeWeek));
      const wPlan = wkItems.reduce((a, x) => a + (Number(x.price) || 0), 0);
      const wSpent = wkItems.reduce((a, x) => a + (x.bought ? Number(x.price) || 0 : 0), 0);

      return seg + `
        <section class="card">
          <div class="section-header">
            <div><h2 class="section-title">${esc(state.profile.shoppingTitle)}</h2><p class="small-note" style="margin:2px 0 0">${esc(state.profile.shoppingSubtitle)}</p></div>
            <div class="price-wrap"><span>Tope $</span><input type="number" class="price-input tabular" value="${esc(state.monthlyBudget)}" data-input="monthly-budget" /></div>
          </div>
          <div class="kpi-grid-3" style="margin:12px 0">
            <div class="profile-stat-box"><div class="profile-stat-label">Gastado mes</div><div class="profile-stat-val tabular" style="color:var(--accent)">${fmtMoney(spent)}</div></div>
            <div class="profile-stat-box"><div class="profile-stat-label">Queda mes</div><div class="profile-stat-val tabular" style="color:${rem < 0 ? 'var(--danger)' : 'var(--success)'}">${fmtMoney(rem)}</div></div>
            <div class="profile-stat-box"><div class="profile-stat-label">Sem ${state.activeWeek}</div><div class="profile-stat-val tabular" style="font-size:13px">${fmtMoney(wSpent)} / ${fmtMoney(wPlan)}</div></div>
          </div>
          <div class="progress-track"><div class="progress-fill ${spent > budget ? 'danger' : pct >= 85 ? 'warning' : ''}" style="width:${pct}%"></div></div>
        </section>
        <div class="pill-scroll">${[1, 2, 3, 4].map((w) => {
          const pend = state.shopping.filter((x) => Number(x.week) === w && !x.bought).length;
          return `<button type="button" class="day-pill ${Number(state.activeWeek) === w ? 'active' : ''}" data-action="select-week" data-week="${w}">Sem ${w} · ${pend} pend.</button>`;
        }).join('')}</div>
        <section class="card card-compact">
          <h3 class="section-title" style="font-size:14.5px;margin-bottom:10px">+ Agregar producto extra o sustitución</h3>
          <form id="add-shopping-form" class="form-stack">
            <input id="shop-name" type="text" class="field-input" placeholder="Producto (ej. Yuca, Atún, Caraotas)" required />
            <div class="form-row-2">
              <input id="shop-qty" type="text" class="field-input" placeholder="Cantidad (ej. 1 kg)" />
              <input id="shop-price" type="number" step="0.01" min="0" class="field-input tabular" placeholder="Precio USD" />
            </div>
            <button type="submit" class="btn btn-primary btn-block btn-sm">+ Agregar a Semana ${state.activeWeek}</button>
          </form>
        </section>
        <section class="form-stack">
          <div class="section-header" style="margin-bottom:0"><h3 class="section-title">Semana ${state.activeWeek} (${wkItems.length} productos)</h3><span class="small-note tabular">Total: ${fmtMoney(wPlan)}</span></div>
          ${wkItems.map((it) => `
            <article class="shopping-item ${it.bought ? 'bought' : ''}">
              <div class="shopping-item-top">
                <button type="button" class="check-box ${it.bought ? 'checked' : ''}" data-action="toggle-shop-bought" data-id="${esc(it.id)}">${it.bought ? '✓' : ''}</button>
                <div class="shopping-item-info">
                  <div class="shopping-item-name">${esc(it.name)}</div>
                  <div style="margin-top:4px"><span class="badge ${it.cat === 'Libre' ? 'badge-accent' : ''}">${esc(it.cat)}</span></div>
                  ${it.sub ? `<div class="shopping-item-sub">${esc(it.sub)}</div>` : ''}
                </div>
              </div>
              <div class="shopping-item-controls">
                <div class="price-wrap"><span>$</span><input type="number" step="0.01" min="0" class="price-input tabular" value="${(Number(it.price) || 0).toFixed(2)}" data-input="shop-price" data-id="${esc(it.id)}" /></div>
                <div style="display:flex;gap:6px;align-items:center">
                  <select class="week-mini-select" data-input="shop-week" data-id="${esc(it.id)}">${[1, 2, 3, 4].map((w) => `<option value="${w}" ${Number(it.week) === w ? 'selected' : ''}>Sem ${w}</option>`).join('')}</select>
                  ${it.cat === 'Libre' ? `<button type="button" class="icon-btn" style="width:34px;height:34px;color:var(--danger)" data-action="delete-shop-item" data-id="${esc(it.id)}">✕</button>` : ''}
                </div>
              </div>
            </article>`).join('')}
        </section>`;
    }

    const iso = state.activeDate || todayISO(), nut = ensureNut(iso);
    const dayId = dayIdFromISO(iso);
    const dayMeals = getMealsForDate(iso);
    const done = dayMeals.filter((m) => nut.meals[m.id]).length, tot = dayMeals.length || 1;
    const pct = Math.round((done / tot) * 100);
    const wGoal = state.profile.waterGoal || 10, wVal = nut.water || 0, wPct = Math.min(100, Math.round((wVal / wGoal) * 100));
    const weekDates = currentWeekDates();
    const dayLabels = { lun: 'Lunes', mar: 'Martes', mie: 'Miércoles', jue: 'Jueves', vie: 'Viernes', sab: 'Sábado', dom: 'Domingo' };
    const dayShort = { lun: 'Lun', mar: 'Mar', mie: 'Mié', jue: 'Jue', vie: 'Vie', sab: 'Sáb', dom: 'Dom' };
    const strat = state.profile.nutritionStrategy || {
      badge: '⚡ Plan Personalizado',
      title: 'Menú adaptado a tu meta diaria',
      desc: 'Proteína y porciones calculadas según tus objetivos.',
      restDayTip: 'En día de descanso mantén tu proteína y tu hidratación al día.'
    };
    const dayTheme = state.profile.mealDayThemes?.[dayId] || 'Menú del día';
    const isMarkedRest = state.dayStatus?.[iso] === 'rest';

    return seg + `
      <div class="pill-scroll" role="tablist" aria-label="Días de la semana">
        ${weekDates.map((wd) => {
          const isSel = wd.iso === iso || (dayId === wd.dayId && !weekDates.some((x) => x.iso === iso));
          const nDay = state.nutrition[wd.iso];
          const dm = getMealsForDate(wd.iso);
          const allDone = nDay && dm.length && dm.every((m) => nDay.meals?.[m.id]);
          return `<button type="button" role="tab" class="day-pill ${isSel ? 'active' : ''}" data-action="select-meal-date" data-date="${wd.iso}">
            <span>${dayShort[wd.dayId]}${wd.isToday ? ' · Hoy' : ''}</span>${allDone ? '<span class="dot-done"></span>' : ''}
          </button>`;
        }).join('')}
      </div>

      <section class="card card-compact">
        <div class="date-nav" style="margin-bottom:11px">
          <button type="button" class="icon-btn" data-action="shift-date" data-delta="-1">←</button>
          <input type="date" class="date-pill-input" value="${esc(iso)}" data-input="active-date" />
          <button type="button" class="icon-btn" data-action="shift-date" data-delta="1">→</button>
        </div>
        <div class="pillar-head" style="margin-bottom:5px">
          <span class="pillar-name">${esc(dayLabels[dayId] || 'Hoy')} · ${esc(dayTheme)}</span>
          <span class="pillar-val tabular">${done}/${tot} comidas (${pct}%)</span>
        </div>
        <div class="progress-track" style="margin-bottom:10px"><div class="progress-fill ${pct >= 100 ? 'success' : ''}" style="width:${pct}%"></div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <span class="badge badge-accent">${esc(strat.badge)}</span>
          ${state.profile.kcal ? `<span class="badge tabular">${state.profile.kcal} kcal</span>` : ''}
          ${state.profile.proteinG ? `<span class="badge tabular">${state.profile.proteinG}g prot</span>` : ''}
          ${state.profile.carbsG ? `<span class="badge tabular">${state.profile.carbsG}g carb</span>` : ''}
          ${state.profile.fatG ? `<span class="badge tabular">${state.profile.fatG}g grasa</span>` : ''}
        </div>
        <p class="small-note" style="margin:0">${esc(strat.desc)}</p>
        <div class="small-note" style="margin-top:5px">Regla: <strong>${esc(state.profile.dietRule)}</strong></div>
        ${isMarkedRest ? `<div class="safety-banner" style="margin-top:10px;background:rgba(250,204,21,0.1);border-color:rgba(250,204,21,0.3);color:var(--text-primary)"><div><strong>☕ Día de descanso:</strong> ${esc(strat.restDayTip)}</div></div>` : ''}
      </section>

      <section class="kpi-grid-2">
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>💧 Agua</span><span class="badge badge-water tabular">${(wVal * 0.25).toFixed(1)}L</span></div>
          <div class="kpi-value tabular">${wVal} <span class="kpi-unit">/ ${wGoal}</span></div>
          <div class="progress-track"><div class="progress-fill water" style="width:${wPct}%"></div></div>
          <div class="water-controls">
            <button type="button" class="stepper-btn" data-action="water-delta" data-date="${iso}" data-delta="-1">−</button>
            <button type="button" class="stepper-btn primary" style="flex:1;border-radius:999px;font-size:13px;width:auto" data-action="water-delta" data-date="${iso}" data-delta="1">+1 vaso</button>
          </div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>😴 Sueño</span><span class="badge">${esc(state.profile.sleepGoal)}</span></div>
          <input type="number" step="0.5" min="0" max="16" class="set-input tabular" placeholder="Ej. 7.5" value="${esc(nut.sleep)}" data-input="sleep-day" data-date="${iso}" />
          <span class="small-note">Horas dormidas anoche</span>
        </div>
      </section>

      ${dayMeals.map((m) => {
        const isD = Boolean(nut.meals[m.id]), open = Boolean(state.openMealSwaps[`${dayId}_${m.id}`]);
        return `<article class="card meal-card ${isD ? 'done' : ''}">
          <div class="meal-top">
            <div class="meal-emoji-tile">${esc(m.emoji || '🍽️')}</div>
            <div class="meal-info">
              <div class="meal-time-row"><span class="meal-time">${esc(m.time)}</span>${m.proteinNote ? `<span class="badge badge-accent">${esc(m.proteinNote)}</span>` : ''}</div>
              <h3 class="meal-title">${esc(m.title)}</h3>
              <p class="meal-desc">${esc(m.description)}</p>
              ${m.handPortion ? `<span class="meal-hand-tag">${esc(m.handPortion)}</span>` : ''}
            </div>
            <button type="button" class="meal-check-btn ${isD ? 'done' : ''}" data-action="toggle-meal" data-date="${iso}" data-meal="${m.id}">✓</button>
          </div>
          ${m.swaps ? `<div><button type="button" class="btn btn-ghost btn-sm" data-action="toggle-meal-swap" data-meal="${dayId}_${m.id}">${open ? '▴ Ocultar opciones' : '⇄ ¿No tienes esto? Ver opciones'}</button>${open ? `<div class="swap-drawer" style="margin-top:8px">${esc(m.swaps)}</div>` : ''}</div>` : ''}
        </article>`;
      }).join('')}
      <section class="card card-compact"><label class="field-label">📝 Notas del día</label><textarea class="field-textarea" style="margin-top:6px" placeholder="Cambios, antojos, energía..." data-input="nutrition-notes" data-date="${iso}">${esc(nut.notes)}</textarea></section>`;
  }

  function renderChart(sorted, key) {
    const meta = { weight: { u: 'kg', l: 'Peso', c: '#FACC15' }, waist: { u: 'cm', l: 'Cintura', c: '#38BDF8' }, knee: { u: '/10', l: 'Molestia', c: '#34D399' }, energy: { u: '/5', l: 'Energía', c: '#FBBF24' } }[key];
    const pts = sorted.filter((c) => c[key] != null).map((c) => ({ date: c.date, val: Number(c[key]) }));
    if (pts.length < 2) {
      return `<div class="chart-container" style="text-align:center;padding:22px 14px"><div style="font-size:26px">📈</div><strong style="font-size:13.5px">Registra 2 check-ins para graficar ${meta.l}</strong><p class="small-note" style="margin:5px 0 0">Guarda tu peso y medidas cada semana abajo.</p></div>`;
    }
    const W = 380, H = 185, pL = 42, pR = 16, pT = 18, pB = 30, iW = W - pL - pR, iH = H - pT - pB;
    let mn = Math.min(...pts.map((p) => p.val)), mx = Math.max(...pts.map((p) => p.val));
    if (mn === mx) { mn -= 1; mx += 1; } else { const sp = mx - mn; mn = Math.max(0, mn - sp * 0.18); mx += sp * 0.18; }
    const cs = pts.map((p, i) => ({ ...p, x: pL + (i / (pts.length - 1)) * iW, y: pT + iH - ((p.val - mn) / (mx - mn)) * iH }));
    const lp = cs.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const ap = `${lp} L ${cs[cs.length - 1].x.toFixed(1)} ${(pT + iH).toFixed(1)} L ${cs[0].x.toFixed(1)} ${(pT + iH).toFixed(1)} Z`;
    const sel = (state.selectedChartIndex != null && state.selectedChartIndex < cs.length) ? state.selectedChartIndex : cs.length - 1;
    const act = cs[sel];
    return `<div class="chart-tooltip-bar"><span>${meta.l} · ${shortDate(act.date)}</span><span class="tabular">${act.val} ${meta.u}</span></div>
      <div class="chart-container"><svg class="chart-svg" viewBox="0 0 ${W} ${H}">
        <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${meta.c}" stop-opacity="0.32"/><stop offset="100%" stop-color="${meta.c}" stop-opacity="0"/></linearGradient></defs>
        ${[0, 0.5, 1].map((t) => { const v = mn + t * (mx - mn), y = pT + iH - t * iH; return `<line x1="${pL}" y1="${y.toFixed(1)}" x2="${W - pR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="4 4"/><text x="${pL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#707789" font-size="11" font-weight="600">${v.toFixed(1)}</text>`; }).join('')}
        <path d="${ap}" fill="url(#cg)"/><path d="${lp}" fill="none" stroke="${meta.c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        ${cs.map((c, i) => `<g style="cursor:pointer" data-action="select-chart-point" data-idx="${i}"><circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${i === sel ? 7 : 4.5}" fill="${i === sel ? '#14161B' : meta.c}" stroke="${meta.c}" stroke-width="3"/>${(i === 0 || i === cs.length - 1 || i === sel) ? `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${i === sel ? '#F8FAFC' : '#707789'}" font-size="10.5" font-weight="700">${shortDate(c.date)}</text>` : ''}</g>`).join('')}
      </svg></div>`;
  }

  function renderProgreso() {
    const sorted = [...state.checkins].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sorted[sorted.length - 1], first = sorted[0];
    const curW = latest?.weight != null ? latest.weight : state.profile.startWeight;
    const sw = state.profile.startWeight, tw = state.profile.targetWeight;
    const gPct = (sw !== tw && curW != null) ? Math.max(0, Math.min(100, Math.round(((sw - curW) / (sw - tw)) * 100))) : 0;
    const wDelta = (latest?.waist != null && first?.waist != null && sorted.length > 1) ? (latest.waist - first.waist).toFixed(1) : null;

    const tIso = todayISO();
    let streak = 0, w7 = 0, wSum = 0, wCnt = 0, adhSum = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDaysISO(tIso, -i), n = state.nutrition[d];
      const dm = getMealsForDate(d);
      const mD = n ? dm.filter((m) => n.meals?.[m.id]).length : 0;
      const mS = dm.length ? (mD / dm.length) * 100 : 0;
      const wS = n ? Math.min(100, ((n.water || 0) / (state.profile.waterGoal || 10)) * 100) : 0;
      const hasW = state.workoutHistory.some((h) => h.date === d);
      if (hasW) w7++; if (n?.water) { wSum += n.water; wCnt++; }
      adhSum += mS * 0.6 + wS * 0.4;
      if (i === streak && (hasW || mD >= 2 || (n?.water || 0) >= 6)) streak++;
    }
    const adh = Math.round((adhSum / 7) * 0.6 + Math.min(100, (w7 / Math.max(1, Number(state.profile.daysPerWeek) || 5)) * 100) * 0.4);
    const ed = state.editingCheckinDate ? state.checkins.find((c) => c.date === state.editingCheckinDate) : null;
    const shortEx = (n) => {
      const w = String(n || '').replace(/\s*\([^)]*\)/g, '').trim().split(/\s+/).slice(0, 3);
      while (w.length > 1 && /^(en|de|del|al|a|con|la|el|y|o)$/i.test(w[w.length - 1])) w.pop();
      return w.join(' ');
    };

    const archLabels = { slim: '🏃 Esbelto', toned: '✨ Tonificado', athletic: '⚡ Atlético', strong: '🏋️ Fuerte' };

    return `
      <section class="card card-hero">
        <div class="daily-hero-row">
          ${renderRing(adh, 106, 'Semana')}
          <div class="daily-pillars">
            <div class="pillar-head"><span class="pillar-name">🔥 Racha activa</span><strong class="tabular" style="color:var(--accent);font-size:15px">${streak} ${streak === 1 ? 'día' : 'días'}</strong></div>
            <div class="pillar-head"><span class="pillar-name">🏋️ Entrenos totales</span><strong class="tabular" style="font-size:15px">${state.workoutHistory.length}</strong></div>
            <div class="pillar-head"><span class="pillar-name">💧 Agua prom (7d)</span><strong class="tabular">${wCnt ? (wSum / wCnt).toFixed(1) : '0'} vasos</strong></div>
          </div>
        </div>
      </section>

      <!-- Private Visual Comparison (Before vs Today vs Goal) -->
      <section class="card">
        <div class="section-header">
          <div><h2 class="section-title">📸 Comparativa Visual Privada</h2><span class="small-note">Guardada solo en tu celular</span></div>
        </div>
        <div class="compare-grid">
          <div class="compare-card">
            <input type="file" accept="image/*" class="photo-file-input" data-photo-upload="currentPhoto" aria-label="Subir foto inicial" />
            ${photoCache.currentPhoto ? `<img src="${photoCache.currentPhoto}" alt="Antes" />` : `<div class="compare-placeholder"><span style="font-size:22px">📸</span><span>Subir inicio</span></div>`}
            <div class="compare-label">Antes (Inicio)</div>
          </div>
          <div class="compare-card">
            <input type="file" accept="image/*" class="photo-file-input" data-photo-upload="latestProgressPhoto" aria-label="Subir foto de hoy" />
            ${photoCache.latestProgressPhoto ? `<img src="${photoCache.latestProgressPhoto}" alt="Hoy" />` : `<div class="compare-placeholder"><span style="font-size:22px">➕</span><span>Foto de hoy</span></div>`}
            <div class="compare-label" style="color:var(--accent)">Hoy (Avance)</div>
          </div>
          <div class="compare-card">
            <input type="file" accept="image/*" class="photo-file-input" data-photo-upload="goalPhoto" aria-label="Subir foto meta" />
            ${photoCache.goalPhoto ? `<img src="${photoCache.goalPhoto}" alt="Meta" />` : `<div class="compare-placeholder"><span style="font-size:20px">🎯</span><span>${archLabels[state.profile.goalArchetype] || 'Subir meta'}</span></div>`}
            <div class="compare-label">Mi Meta</div>
          </div>
        </div>
      </section>

      <section class="kpi-grid-2">
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>⚖️ Peso</span><span class="badge badge-accent tabular">Meta ${tw}kg</span></div>
          <div class="kpi-value tabular">${curW ?? '—'} <span class="kpi-unit">kg</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${gPct}%"></div></div>
          <span class="small-note">Avance a meta: ${gPct}%</span>
        </div>
        <div class="kpi-tile">
          <div class="kpi-tile-header"><span>📏 Cintura</span>${wDelta != null ? `<span class="badge ${Number(wDelta) <= 0 ? 'badge-success' : 'badge-warning'} tabular">${Number(wDelta) > 0 ? '+' : ''}${wDelta} cm</span>` : '<span class="badge">Sin cambio</span>'}</div>
          <div class="kpi-value tabular">${latest?.waist ?? '—'} <span class="kpi-unit">cm</span></div>
          <span class="small-note">${latest ? `Último: ${shortDate(latest.date)}` : 'Registra tu check-in'}</span>
        </div>
      </section>

      <section class="card">
        <div class="section-header"><h2 class="section-title">Gráfica de evolución</h2><span class="small-note">${sorted.length} registros</span></div>
        <div class="metric-grid-4">
          ${[['weight', 'Peso'], ['waist', 'Cintura'], ['knee', 'Molestia'], ['energy', 'Energía']].map(([k, l]) => `<button type="button" class="day-pill ${state.progressMetric === k ? 'active' : ''}" data-action="set-progress-metric" data-metric="${k}">${l}</button>`).join('')}
        </div>
        ${renderChart(sorted, state.progressMetric)}
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:6px">📤 Resumen para ${esc(state.profile.coachName)}</h2>
        <p class="small-note" style="margin:0 0 11px">Copia tu resumen de 7 días para WhatsApp o descárgalo en Markdown.</p>
        <div class="form-row-2">
          <button type="button" class="btn btn-primary btn-sm" data-action="copy-wa">📋 Copiar WhatsApp</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="dl-md">⬇ Reporte (.md)</button>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <div><h2 class="section-title">${ed ? 'Editar Check-in' : 'Check-in Semanal'}</h2><span class="small-note">Peso y medidas (ideal en ayunas)</span></div>
          ${ed ? '<button type="button" class="btn btn-ghost btn-sm" data-action="cancel-edit-ci">Cancelar</button>' : ''}
        </div>
        <form id="checkin-form" class="form-stack">
          <input id="ci-date" type="date" class="field-input" value="${esc(ed ? ed.date : tIso)}" required />
          <div class="form-row-2">
            <div class="field-group"><label class="field-label">Peso (kg)</label><input id="ci-weight" type="number" step="0.1" class="field-input tabular" placeholder="Ej. 75.0" value="${esc(ed?.weight ?? '')}" /></div>
            <div class="field-group"><label class="field-label">Cintura (cm)</label><input id="ci-waist" type="number" step="0.1" class="field-input tabular" placeholder="Ej. 86.5" value="${esc(ed?.waist ?? '')}" /></div>
          </div>
          <div class="kpi-grid-3">
            <input id="ci-hip" type="number" step="0.1" class="field-input tabular" placeholder="Cadera" value="${esc(ed?.hip ?? '')}" />
            <input id="ci-chest" type="number" step="0.1" class="field-input tabular" placeholder="Pecho" value="${esc(ed?.chest ?? '')}" />
            <input id="ci-arm" type="number" step="0.1" class="field-input tabular" placeholder="Brazo" value="${esc(ed?.arm ?? '')}" />
          </div>
          <div class="field-group"><div class="pillar-head"><label class="field-label">Molestia articular (0–10)</label><span id="ci-knee-b" class="badge badge-success tabular">${ed?.knee ?? 0}/10</span></div><input id="ci-knee" type="range" min="0" max="10" value="${ed?.knee ?? 0}" class="range-input" /></div>
          <div class="field-group"><div class="pillar-head"><label class="field-label">Nivel de energía (1–5)</label><span id="ci-energy-b" class="badge badge-accent tabular">${ed?.energy ?? 4}/5</span></div><input id="ci-energy" type="range" min="1" max="5" value="${ed?.energy ?? 4}" class="range-input" /></div>
          <input id="ci-notes" type="text" class="field-input" placeholder="Sensaciones de la semana..." value="${esc(ed?.notes || '')}" />
          <button type="submit" class="btn btn-primary btn-block">${ed ? 'Guardar cambios' : 'Guardar Check-in Semanal'}</button>
        </form>
        ${sorted.length ? `<div class="form-stack" style="margin-top:14px">${[...sorted].reverse().map((c) => `
          <div class="history-item">
            <div class="history-head">
              <strong>${shortDate(c.date)}</strong>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn btn-ghost btn-sm" style="min-height:28px;padding:3px 9px" data-action="edit-ci" data-date="${c.date}">Editar</button>
                <button type="button" class="btn btn-danger-soft btn-sm" style="min-height:28px;padding:3px 9px" data-action="del-ci" data-date="${c.date}">✕</button>
              </div>
            </div>
            <div class="history-ex-list">
              ${c.weight != null ? `<span class="badge badge-accent tabular">⚖️ ${c.weight}kg</span>` : ''}
              ${c.waist != null ? `<span class="badge tabular">📏 Cint ${c.waist}cm</span>` : ''}
              ${c.hip != null ? `<span class="badge tabular">Cad ${c.hip}cm</span>` : ''}
              ${c.knee != null ? `<span class="badge ${c.knee <= 2 ? 'badge-success' : c.knee <= 4 ? 'badge-warning' : 'badge-danger'} tabular">Dolor ${c.knee}/10</span>` : ''}
            </div>
            ${c.notes ? `<span class="small-note">${esc(c.notes)}</span>` : ''}
          </div>`).join('')}</div>` : ''}
      </section>

      <section class="card">
        <div class="section-header"><h2 class="section-title">🏋️ Historial de Entrenos</h2><span class="badge tabular">${state.workoutHistory.length} ${state.workoutHistory.length === 1 ? 'sesión' : 'sesiones'}</span></div>
        ${!state.workoutHistory.length ? '<p class="small-note" style="margin:0">Cuando guardes una sesión en Entreno, aparecerá aquí con tus pesos máximos.</p>' : `
          <div class="form-stack">${[...state.workoutHistory].reverse().slice(0, 12).map((h, ri) => {
            const idx = state.workoutHistory.length - 1 - ri;
            return `<div class="history-item">
              <div class="history-head">
                <div><strong style="font-size:14px">${esc(h.dayTitle)}</strong><div class="small-note">${shortDate(h.date)} · ${h.totalSets} ${h.totalSets === 1 ? 'serie completada' : 'series completadas'}</div></div>
                <button type="button" class="btn btn-danger-soft btn-sm" style="min-height:28px;padding:3px 9px" data-action="del-hist" data-idx="${idx}">✕</button>
              </div>
              <div class="history-ex-list">${(h.summary || []).map((s) => `<span class="badge tabular">${esc(shortEx(s.name))}: ${s.done}/${s.total}${s.maxKg ? ` · ${s.maxKg}kg` : ''}</span>`).join('')}</div>
            </div>`;
          }).join('')}</div>`}
      </section>`;
  }

  function renderPerfil() {
    const p = state.profile;
    const ph = ENGINE.PHASES.find((x) => x.num === Number(p.phase)) || ENGINE.PHASES[0];
    const lastW = [...state.checkins].sort((a, b) => a.date.localeCompare(b.date)).reverse().find((c) => c.weight != null)?.weight ?? p.startWeight;
    const acc = (k, t, b) => `<div class="accordion-item ${state.openAccordions[k] ? 'open' : ''}">
      <button type="button" class="accordion-trigger" data-action="toggle-acc" data-key="${k}"><span>${t}</span><span class="accordion-chevron">▾</span></button>
      ${state.openAccordions[k] ? `<div class="accordion-body">${b}</div>` : ''}
    </div>`;

    return `
      <section class="profile-banner">
        <div class="profile-avatar-lg">${esc(initials(p.name))}</div>
        <h2 style="margin:0;font-size:20px;font-weight:800">${esc(p.name)}</h2>
        <p class="small-note" style="margin:3px 0 14px">${esc(p.program)} · ${esc(p.gym)}</p>
        <div class="kpi-grid-3" style="margin-bottom:14px">
          <div class="profile-stat-box"><div class="profile-stat-label">Estatura</div><div class="profile-stat-val tabular">${p.heightCm} cm</div></div>
          <div class="profile-stat-box"><div class="profile-stat-label">Peso / Meta</div><div class="profile-stat-val tabular">${lastW}/${p.targetWeight}kg</div></div>
          <div class="profile-stat-box"><div class="profile-stat-label">Meta diaria</div><div class="profile-stat-val tabular" style="color:var(--accent)">${p.kcal} kcal</div></div>
        </div>
        <div class="form-row-2">
          <button type="button" class="btn btn-primary btn-sm" data-action="restart-wizard">🔄 Re-evaluar mi plan</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="open-coach-modal">⚙️ Modo Coach</button>
        </div>
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:8px">🧠 Tu Diagnóstico Personalizado</h2>
        <div class="diag-list">${(p.diagnosis || []).map((d) => `<div class="diag-item">${esc(d)}</div>`).join('')}</div>
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:6px">📅 Periodización y Anti-Rebote</h2>
        <div class="phase-pills">${ENGINE.PHASES.map((x) => `<button type="button" class="phase-pill ${Number(p.phase) === x.num ? 'active' : ''}" data-action="set-phase" data-phase="${x.num}">${x.label}<br/><span style="font-size:10px;font-weight:500">${x.period}</span></button>`).join('')}</div>
        <div class="progress-track" style="margin-bottom:8px"><div class="progress-fill" style="width:${Math.round((ph.num / 3) * 100)}%"></div></div>
        <strong style="font-size:14px">${esc(ph.title)}</strong>
        <p class="small-note" style="margin:4px 0 0">${esc(ph.summary)}</p>
      </section>

      <section class="form-stack">
        <h2 class="section-title">📚 Guías Prácticas</h2>
        ${acc('pain', '🚦 Semáforo de Dolor (Articulaciones)', `
          <div class="traffic-row"><span class="badge badge-success">0–2 VERDE</span><span>Molestia nula o cede al calentar → Entrena normal.</span></div>
          <div class="traffic-row"><span class="badge badge-warning">3–4 AMARILLO</span><span>Puntada leve → Acorta rango, baja 15% el peso y haz bajada en 3s.</span></div>
          <div class="traffic-row"><span class="badge badge-danger">5+ ROJO</span><span>Dolor agudo → Detén el ejercicio y cambia a Plan B o isométrico.</span></div>`)}
        ${acc('hands', '✋ Guía Visual de Porciones (Tu Mano)', `
          <div class="hand-grid">
            <div class="hand-card"><div style="font-size:26px">✋✋</div><strong>2 Palmas</strong><span>Proteína ~40g</span></div>
            <div class="hand-card"><div style="font-size:26px">✊</div><strong>1–1.5 Puños</strong><span>Carbohidratos</span></div>
            <div class="hand-card"><div style="font-size:26px">👍</div><strong>1 Pulgar</strong><span>Grasa sana</span></div>
          </div>`)}
        ${acc('glossary', '📖 Diccionario Rápido de Gimnasio', `<div class="form-stack">${ENGINE.GLOSSARY.map((g) => `<div style="background:var(--bg-input);padding:10px 12px;border-radius:12px"><strong style="color:var(--accent);display:block;margin-bottom:2px">${esc(g.term)}</strong><span style="font-size:12.5px">${esc(g.desc)}</span></div>`).join('')}</div>`)}
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:6px">💾 Respaldo y Plantillas (.json)</h2>
        <p class="small-note" style="margin:0 0 11px">Guarda una copia completa de tu plan y avances, o importa una plantilla.</p>
        <div class="form-row-2">
          <button type="button" class="btn btn-secondary btn-sm" data-action="export-json">⬇ Exportar .json</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="import-json">⬆ Importar .json</button>
        </div>
      </section>`;
  }

  /* ---------------- Modals ---------------- */
  function openExGuideModal(exId) {
    const found = findExerciseById(exId);
    if (!found) return;
    const isB = state.workouts[found.id]?.mode === 'B', v = getVariant(found), alt = isB ? found.planA : found.planB;
    const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(v.youtubeQuery || v.name + ' tecnica correcta')}`;
    openModal(`
      <div class="modal-header">
        <div><span class="badge ${isB ? 'badge-warning' : 'badge-accent'}" style="margin-bottom:5px">${isB ? 'Plan B (Alternativa)' : 'Plan A (Principal)'}</span><h2 class="modal-title">${esc(v.name)}</h2></div>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>
      <div style="display:flex;gap:12px;align-items:center;background:var(--bg-input);padding:12px;border-radius:14px">
        <div style="width:68px;height:68px;flex-shrink:0">${ENGINE.EXERCISE_SVGS[found.svgKey] || ENGINE.EXERCISE_SVGS.incline_press}</div>
        <div><span class="badge badge-accent">${v.sets} × ${esc(v.reps)}</span><p class="small-note" style="margin:5px 0 0;color:var(--text-primary)">${esc(v.cue)}</p></div>
      </div>
      <div><h3 class="section-title" style="font-size:14px;margin-bottom:8px">Paso a paso simple</h3>
        <ol class="step-list">${(v.steps || []).map((s, i) => `<li class="step-item"><span class="step-num">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>
      </div>
      ${v.avoid ? `<div class="safety-banner" style="background:var(--danger-soft);border-color:rgba(248,113,113,0.3);color:#fecaca"><div><strong style="color:var(--danger)">⚠️ Evita:</strong> ${esc(v.avoid)}</div></div>` : ''}
      <a href="${yt}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-block">▶ Ver video corto en YouTube ↗</a>
      ${alt ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-input);padding:11px;border-radius:12px"><div><span class="small-note" style="display:block">${isB ? 'Plan A:' : '¿Máquina ocupada? Alternativa:'}</span><strong style="font-size:13px">${esc(alt.name)}</strong></div><button type="button" class="btn btn-secondary btn-sm" data-action="toggle-plan-b-modal" data-ex="${found.id}">Cambiar</button></div>` : ''}
    `);
  }

  function openCoachModal(dayId) {
    const day = getDay(dayId || state.workoutDays[0]?.id);
    const p = state.profile;
    openModal(`
      <div class="modal-header">
        <div><span class="badge badge-accent" style="margin-bottom:4px">Ajuste fino</span><h2 class="modal-title">⚙️ Modo Coach</h2></div>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>
      <form id="coach-meta-form" class="form-stack" style="background:var(--bg-input);padding:12px;border-radius:14px">
        <strong style="font-size:13.5px">Metas de Alimentación</strong>
        <div class="form-row-2"><input id="cm-kcal" class="field-input" value="${esc(p.kcalTarget)}" /><input id="cm-prot" class="field-input" value="${esc(p.proteinTarget)}" /></div>
        <input id="cm-rule" class="field-input" value="${esc(p.dietRule)}" />
        <button type="submit" class="btn btn-secondary btn-sm">Actualizar metas</button>
      </form>
      <div class="form-stack" style="background:var(--bg-input);padding:12px;border-radius:14px">
        <div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:13.5px">Ejercicios del día</strong>
          <select id="coach-day-sel" class="week-mini-select">${state.workoutDays.map((d) => `<option value="${d.id}" ${d.id === day.id ? 'selected' : ''}>${esc(d.tabLabel)}</option>`).join('')}</select>
        </div>
        ${day.exercises.map((ex) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;background:var(--bg-card);padding:8px 10px;border-radius:10px"><span style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ex.planA.name)}</span><button type="button" class="btn btn-danger-soft btn-sm" style="min-height:28px;padding:2px 8px" data-action="coach-del-ex" data-day="${day.id}" data-ex="${ex.id}">✕</button></div>`).join('')}
        <form id="coach-add-ex" data-day="${day.id}" class="form-stack" style="padding-top:8px;border-top:1px solid var(--border-subtle)">
          <input id="cex-name" class="field-input" placeholder="Nuevo ejercicio (Plan A)" required />
          <input id="cex-b" class="field-input" placeholder="Alternativa Plan B (opcional)" />
          <div class="form-row-2"><input id="cex-sets" type="number" class="field-input" value="3" /><input id="cex-reps" class="field-input" value="10-12" /></div>
          <button type="submit" class="btn btn-primary btn-sm">+ Añadir ejercicio</button>
        </form>
      </div>
    `);
    document.getElementById('coach-day-sel')?.addEventListener('change', (e) => openCoachModal(e.target.value));
  }

  function downloadFile(filename, content, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = filename; a.click();
  }

  /* ---------------- Main Render ---------------- */
  function renderApp() {
    const topBar = document.getElementById('top-bar');
    const main = document.getElementById('main-content');
    const nav = document.getElementById('bottom-nav');

    if (!state.onboarded) {
      topBar.classList.add('hidden');
      nav.classList.add('hidden');
      main.style.padding = '0';
      main.innerHTML = renderWizard();
      renderRestTimer();
      return;
    }

    topBar.classList.remove('hidden');
    nav.classList.remove('hidden');
    main.style.padding = '';

    renderTopBar();
    renderRestTimer();
    document.querySelectorAll('.nav-item').forEach((b) => {
      const act = b.dataset.tab === state.activeTab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-current', act ? 'page' : 'false');
    });

    if (state.activeTab === 'inicio') main.innerHTML = renderInicio();
    else if (state.activeTab === 'entreno') main.innerHTML = renderEntreno();
    else if (state.activeTab === 'comidas') main.innerHTML = renderComidas();
    else if (state.activeTab === 'progreso') main.innerHTML = renderProgreso();
    else main.innerHTML = renderPerfil();
  }

  /* ---------------- Event Delegation ---------------- */
  document.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') { closeModal(); return; }
    const navBtn = e.target.closest('.nav-item');
    if (navBtn && navBtn.dataset.tab) {
      state.activeTab = navBtn.dataset.tab;
      saveState(); renderApp(); window.scrollTo(0, 0); return;
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;

    // Wizard actions
    if (act === 'wz-set') {
      const k = el.dataset.k, v = el.dataset.v;
      state.intake[k] = /^\d+$/.test(v) ? Number(v) : v;
      renderApp(); return;
    }
    if (act === 'wz-toggle-arr') {
      const k = el.dataset.k, v = el.dataset.v;
      const arr = Array.isArray(state.intake[k]) ? [...state.intake[k]] : [];
      const i = arr.indexOf(v);
      if (i >= 0) {
        if (k === 'goals' && arr.length <= 1) {
          showToast('Mantén al menos 1 meta seleccionada');
          return;
        }
        arr.splice(i, 1);
      } else {
        arr.push(v);
      }
      state.intake[k] = arr;
      renderApp(); return;
    }
    if (act === 'wz-prev') {
      state.wizardStep = Math.max(1, state.wizardStep - 1);
      renderApp(); window.scrollTo(0, 0); return;
    }
    if (act === 'wz-next') {
      if (state.wizardStep === 1 && !String(state.intake.name || '').trim()) {
        showToast('Escribe tu nombre para personalizar tu plan');
        document.getElementById('wz-name')?.focus();
        return;
      }
      state.wizardStep = Math.min(6, state.wizardStep + 1);
      renderApp(); window.scrollTo(0, 0); return;
    }
    if (act === 'wz-generate') {
      const generated = ENGINE.generateCompletePlan(state.intake);
      state.profile = generated.profile;
      state.workoutDays = generated.workoutDays;
      state.meals = generated.meals;
      state.mealsByDay = generated.mealsByDay;
      state.shopping = generated.shopping;
      state.monthlyBudget = generated.monthlyBudget;
      state.activeDay = generated.workoutDays[0]?.id || 'lun';
      sessionTimer.seconds = (state.profile.sessionMinutes || 45) * 60;

      // Save initial check-in if weight or measurements were provided
      const m = generated.initialMeasurements || {};
      const tIso = todayISO();
      if (!state.checkins.some((c) => c.date === tIso)) {
        state.checkins.push({
          date: tIso,
          weight: state.profile.startWeight,
          waist: m.waist ? parseFloat(m.waist) : null,
          hip: m.hip ? parseFloat(m.hip) : null,
          chest: m.chest ? parseFloat(m.chest) : null,
          arm: m.arm ? parseFloat(m.arm) : null,
          thigh: m.thigh ? parseFloat(m.thigh) : null,
          knee: state.profile.injuryPain || 0,
          energy: 4,
          notes: 'Evaluación inicial'
        });
      }
      state.wizardStep = 7;
      saveState(); renderApp(); window.scrollTo(0, 0); return;
    }
    if (act === 'wz-enter') {
      state.onboarded = true;
      state.activeTab = 'inicio';
      saveState(); renderApp(); window.scrollTo(0, 0);
      showToast(`¡Bienvenido, ${state.profile.name}! Tu plan está listo 💪`);
      return;
    }
    if (act === 'restart-wizard') {
      state.onboarded = false;
      state.wizardStep = 1;
      renderApp(); window.scrollTo(0, 0); return;
    }
    if (act === 'del-photo') {
      e.preventDefault(); e.stopPropagation();
      const k = el.dataset.key;
      delete photoCache[k];
      PHOTOS?.deletePhoto(k);
      renderApp(); return;
    }

    // Core app actions
    switch (act) {
      case 'close-modal': closeModal(); break;
      case 'go-tab': state.activeTab = el.dataset.tab; saveState(); renderApp(); window.scrollTo(0, 0); break;
      case 'open-day': state.activeDay = el.dataset.day; state.activeTab = 'entreno'; state.guidedIndex = 0; saveState(); renderApp(); window.scrollTo(0, 0); break;
      case 'select-day': state.activeDay = el.dataset.day; state.guidedIndex = 0; saveState(); renderApp(); break;
      case 'set-workout-mode': state.workoutViewMode = el.dataset.mode; saveState(); renderApp(); break;
      case 'guided-step': {
        const d = getDay(state.activeDay);
        state.guidedIndex = Math.max(0, Math.min(d.exercises.length - 1, state.guidedIndex + Number(el.dataset.delta)));
        renderApp(); break;
      }
      case 'session-timer-toggle':
        if (sessionTimer.running) { clearInterval(sessionTimer.intervalId); sessionTimer.running = false; }
        else {
          sessionTimer.running = true;
          sessionTimer.intervalId = setInterval(() => {
            if (sessionTimer.seconds > 0) {
              sessionTimer.seconds -= 1;
              const c = document.getElementById('session-clock'); if (c) c.textContent = fmtTimer(sessionTimer.seconds);
            } else { clearInterval(sessionTimer.intervalId); sessionTimer.running = false; playChime(); showToast('¡Tiempo cumplido! 🎉'); renderApp(); }
          }, 1000);
        }
        renderApp(); break;
      case 'session-timer-reset':
        clearInterval(sessionTimer.intervalId); sessionTimer.running = false;
        sessionTimer.seconds = (state.profile.sessionMinutes || 45) * 60; renderApp(); break;
      case 'cardio-toggle': {
        const id = el.dataset.ex, m = Number(el.dataset.min) || 20;
        if (!cardioTimers[id]) cardioTimers[id] = { seconds: m * 60, running: false, intervalId: null };
        const ct = cardioTimers[id];
        if (ct.running) { clearInterval(ct.intervalId); ct.running = false; }
        else {
          ct.running = true;
          ct.intervalId = setInterval(() => {
            if (ct.seconds > 0) { ct.seconds -= 1; const c = document.getElementById(`cardio-clock-${id}`); if (c) c.textContent = fmtTimer(ct.seconds); }
            else { clearInterval(ct.intervalId); ct.running = false; playChime(); showToast('¡Cardio completado! 🔥'); renderApp(); }
          }, 1000);
        }
        renderApp(); break;
      }
      case 'cardio-reset': {
        const id = el.dataset.ex, m = Number(el.dataset.min) || 20;
        if (cardioTimers[id]) clearInterval(cardioTimers[id].intervalId);
        cardioTimers[id] = { seconds: m * 60, running: false, intervalId: null }; renderApp(); break;
      }
      case 'rest-adjust': restTimer.seconds = Math.max(5, restTimer.seconds + Number(el.dataset.delta)); renderRestTimer(); break;
      case 'rest-stop': clearInterval(restTimer.intervalId); restTimer.running = false; restTimer.seconds = 0; renderRestTimer(); break;
      case 'toggle-warmup-collapse': state.warmupCollapsed[el.dataset.day] = !state.warmupCollapsed[el.dataset.day]; renderApp(); break;
      case 'toggle-warmup': {
        const w = ensureWarmup(getDay(el.dataset.day)); w[Number(el.dataset.idx)] = !w[Number(el.dataset.idx)];
        saveState(); renderApp(); break;
      }
      case 'set-day-status': {
        const dt = el.dataset.date || todayISO();
        const st = el.dataset.status || '';
        if (!state.dayStatus) state.dayStatus = {};
        if (!st) {
          delete state.dayStatus[dt];
          showToast('Estado del día restablecido · ¡A entrenar! 💪');
        } else {
          state.dayStatus[dt] = st;
          if (st === 'rest') showToast('Día de descanso marcado ☕ · Mantén comidas y agua');
          else if (st === 'missed') showToast('Falta registrada · Prueba Express en Casa (15 min) 🏠');
        }
        saveState(); renderApp(); break;
      }
      case 'toggle-plan-b':
      case 'toggle-plan-b-modal': {
        const ex = findExerciseById(el.dataset.ex);
        if (ex) {
          const l = ensureExLog(ex); l.mode = l.mode === 'B' ? 'A' : 'B'; ensureExLog(ex);
          saveState(); showToast(l.mode === 'B' ? 'Cambiado a Plan B' : 'Volviste a Plan A');
          renderApp(); if (act === 'toggle-plan-b-modal') openExGuideModal(ex.id);
        }
        break;
      }
      case 'toggle-set-done': {
        const ex = findExerciseById(el.dataset.ex);
        if (ex) {
          const l = ensureExLog(ex), v = getVariant(ex), r = l.sets[Number(el.dataset.set)];
          r.done = !r.done; if (r.done && !r.reps) r.reps = String(v.reps);
          if (r.done && Number(el.dataset.rest) > 0 && !ex.isCardio) startRest(Number(el.dataset.rest));
          saveState(); renderApp();
        }
        break;
      }
      case 'set-effort': state.workouts[el.dataset.ex]?.sets.forEach((s) => { s.rir = el.dataset.rir; }); saveState(); renderApp(); break;
      case 'save-session': {
        const day = getDay(el.dataset.day); let tot = 0; const sum = [];
        day.exercises.forEach((ex) => {
          const l = ensureExLog(ex), v = getVariant(ex), d = l.sets.filter((s) => s.done).length; tot += d;
          const kgs = l.sets.map((s) => parseFloat(String(s.kg).replace(',', '.'))).filter(Number.isFinite);
          sum.push({ name: v.name, done: d, total: l.sets.length, maxKg: kgs.length ? Math.max(...kgs) : 0 });
        });
        if (!tot) { showToast('Marca al menos 1 serie antes de guardar'); break; }
        const tIso = todayISO(), idx = state.workoutHistory.findIndex((h) => h.date === tIso && h.dayId === day.id);
        const entry = { date: tIso, dayId: day.id, dayTitle: day.title, totalSets: tot, summary: sum };
        if (idx >= 0) state.workoutHistory[idx] = entry; else state.workoutHistory.push(entry);
        if (!state.dayStatus) state.dayStatus = {};
        if (day.id === 'home_express') state.dayStatus[tIso] = 'home_express';
        else delete state.dayStatus[tIso];
        saveState(); showToast(day.id === 'home_express' ? '¡Rutina Express en Casa guardada! 🏠🎉' : '¡Entreno guardado en tu historial! 🎉'); renderApp(); break;
      }
      case 'clear-day-checks': {
        const d = getDay(el.dataset.day);
        d.exercises.forEach((ex) => ensureExLog(ex).sets.forEach((s) => { s.done = false; }));
        state.warmupsDone[d.id] = d.warmup.map(() => false);
        saveState(); showToast('Checks reiniciados (pesos conservados)'); renderApp(); break;
      }
      case 'open-exercise-guide': openExGuideModal(el.dataset.ex); break;
      case 'open-pain-modal':
        openModal(`<div class="modal-header"><h2 class="modal-title">🚦 Semáforo de Dolor</h2><button type="button" class="icon-btn" data-action="close-modal">✕</button></div>
          <div class="traffic-row"><span class="badge badge-success">0–2 VERDE</span><span>Sin molestia o cede al calentar → Entrena normal.</span></div>
          <div class="traffic-row"><span class="badge badge-warning">3–4 AMARILLO</span><span>Puntada leve → Acorta rango, baja 15% peso y baja lento en 3s.</span></div>
          <div class="traffic-row"><span class="badge badge-danger">5+ ROJO</span><span>Dolor agudo → Detén y cambia a Plan B o isométrico.</span></div>
          <button type="button" class="btn btn-primary btn-block" data-action="close-modal">Entendido</button>`);
        break;
      case 'open-rir-help':
        openModal(`<div class="modal-header"><h2 class="modal-title">¿Cómo elegir tu peso?</h2><button type="button" class="icon-btn" data-action="close-modal">✕</button></div>
          <div class="traffic-row"><span class="badge">😊 Fácil</span><span>Sobraron 3+ reps → sube un poquito el peso la próxima vez.</span></div>
          <div class="traffic-row"><span class="badge badge-accent">💪 Justo ✓</span><span><strong>¡Meta ideal!</strong> Te quedaron ~2 repeticiones en reserva.</span></div>
          <div class="traffic-row"><span class="badge badge-danger">🔥 Al límite</span><span>Casi al fallo → mantén o baja un poco para cuidar articulaciones.</span></div>
          <button type="button" class="btn btn-primary btn-block" data-action="close-modal">¡Clarísimo!</button>`);
        break;
      case 'set-comidas-subtab': state.comidasSubTab = el.dataset.sub; saveState(); renderApp(); window.scrollTo(0, 0); break;
      case 'select-meal-date': state.activeDate = el.dataset.date || todayISO(); renderApp(); break;
      case 'shift-date': state.activeDate = addDaysISO(state.activeDate, Number(el.dataset.delta)); renderApp(); break;
      case 'water-delta': { const n = ensureNut(el.dataset.date); n.water = Math.max(0, Math.min(30, (n.water || 0) + Number(el.dataset.delta))); saveState(); renderApp(); break; }
      case 'toggle-meal': { const n = ensureNut(el.dataset.date); n.meals[el.dataset.meal] = !n.meals[el.dataset.meal]; saveState(); renderApp(); break; }
      case 'toggle-meal-swap': state.openMealSwaps[el.dataset.meal] = !state.openMealSwaps[el.dataset.meal]; renderApp(); break;
      case 'select-week': state.activeWeek = Number(el.dataset.week); saveState(); renderApp(); break;
      case 'toggle-shop-bought': { const it = state.shopping.find((x) => x.id === el.dataset.id); if (it) { it.bought = !it.bought; saveState(); renderApp(); } break; }
      case 'delete-shop-item': state.shopping = state.shopping.filter((x) => x.id !== el.dataset.id); saveState(); renderApp(); break;
      case 'set-progress-metric': state.progressMetric = el.dataset.metric; state.selectedChartIndex = null; renderApp(); break;
      case 'select-chart-point': state.selectedChartIndex = Number(el.dataset.idx); renderApp(); break;
      case 'edit-ci': state.editingCheckinDate = el.dataset.date; renderApp(); break;
      case 'cancel-edit-ci': state.editingCheckinDate = null; renderApp(); break;
      case 'del-ci': openConfirm('Eliminar Check-in', '¿Seguro que deseas borrar este registro?', 'Eliminar', () => { state.checkins = state.checkins.filter((c) => c.date !== el.dataset.date); saveState(); renderApp(); }); break;
      case 'del-hist': openConfirm('Eliminar sesión', '¿Quitar esta sesión del historial?', 'Eliminar', () => { state.workoutHistory.splice(Number(el.dataset.idx), 1); saveState(); renderApp(); }); break;
      case 'copy-wa':
      case 'dl-md': {
        const last = state.checkins[state.checkins.length - 1];
        const wk = currentWeekDates();
        const wkW = wk.filter((d) => state.workoutHistory.some((h) => h.date === d.iso && h.dayId !== 'home_express')).length;
        const wkHome = wk.filter((d) => state.workoutHistory.some((h) => h.date === d.iso && h.dayId === 'home_express')).length;
        const wkRest = wk.filter((d) => state.dayStatus?.[d.iso] === 'rest').length;
        const wkMiss = wk.filter((d) => state.dayStatus?.[d.iso] === 'missed').length;
        const txt = `📊 *Resumen Semanal — ${state.profile.name}*\nMeta: ${state.profile.program} (${state.profile.kcalTarget})\n🏋️ Esta semana: ${wkW} entrenos · ${wkHome} Express en casa · ${wkRest} descansos · ${wkMiss} faltas\n📅 Total historial: ${state.workoutHistory.length} sesiones\n⚖️ Último peso: ${last?.weight ?? state.profile.startWeight} kg · Cintura: ${last?.waist ?? '—'} cm`;
        if (act === 'copy-wa' && navigator.clipboard) navigator.clipboard.writeText(txt).then(() => showToast('¡Resumen copiado para WhatsApp! 📲')).catch(() => showToast('Resumen generado'));
        else { downloadFile(`reporte-${todayISO()}.md`, txt, 'text/markdown'); showToast('Reporte descargado ✓'); }
        break;
      }
      case 'toggle-acc': state.openAccordions[el.dataset.key] = !state.openAccordions[el.dataset.key]; renderApp(); break;
      case 'set-phase': state.profile.phase = Number(el.dataset.phase); saveState(); showToast(`Fase ${state.profile.phase} activa`); renderApp(); break;
      case 'open-coach-modal': openCoachModal(); break;
      case 'coach-del-ex': { const d = getDay(el.dataset.day); if (d.exercises.length > 1) { d.exercises = d.exercises.filter((x) => x.id !== el.dataset.ex); saveState(); renderApp(); openCoachModal(d.id); } break; }
      case 'export-json': downloadFile(`respaldo-${(state.profile.name || 'plan').toLowerCase().replace(/\s+/g, '-')}-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json'); showToast('Respaldo .json descargado ✓'); break;
      case 'import-json': document.getElementById('json-import-input')?.click(); break;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.wz) {
      const k = el.dataset.wz;
      state.intake[k] = el.type === 'number' || el.type === 'range' ? (el.value === '' ? '' : Number(el.value)) : el.value;
      if (k === 'injuryPain') {
        const b = document.getElementById('wz-pain-b');
        if (b) { const v = Number(el.value); b.textContent = `${v}/10`; b.className = `badge tabular ${v <= 2 ? 'badge-success' : v <= 4 ? 'badge-warning' : 'badge-danger'}`; }
      }
      return;
    }
    if (el.dataset.wzM) {
      state.intake.measurements[el.dataset.wzM] = el.value;
      return;
    }
    if (el.id === 'ci-knee') {
      const v = Number(el.value), b = document.getElementById('ci-knee-b');
      if (b) { b.textContent = `${v}/10`; b.className = `badge tabular ${v <= 2 ? 'badge-success' : v <= 4 ? 'badge-warning' : 'badge-danger'}`; }
      return;
    }
    if (el.id === 'ci-energy') {
      const b = document.getElementById('ci-energy-b'); if (b) b.textContent = `${el.value}/5`; return;
    }
    const t = el.dataset.input; if (!t) return;
    if (t === 'set-kg' || t === 'set-reps') { state.workouts[el.dataset.ex].sets[Number(el.dataset.set)][t === 'set-kg' ? 'kg' : 'reps'] = el.value; saveState(); }
    else if (t === 'sleep-day') { ensureNut(el.dataset.date).sleep = el.value; saveState(); }
    else if (t === 'nutrition-notes') { ensureNut(el.dataset.date).notes = el.value; saveState(); }
    else if (t === 'monthly-budget') { const v = parseFloat(el.value); if (v > 0) { state.monthlyBudget = v; saveState(); } }
    else if (t === 'shop-price') { const it = state.shopping.find((x) => x.id === el.dataset.id); const v = parseFloat(el.value); if (it && v >= 0) { it.price = v; saveState(); } }
  });

  document.addEventListener('change', async (e) => {
    const el = e.target;

    // Private local photo uploads (Onboarding & Progress)
    if (el.dataset.photoUpload && el.files?.[0]) {
      const key = el.dataset.photoUpload;
      try {
        showToast('Optimizando foto en tu dispositivo...');
        const dataUrl = await PHOTOS.compressImageFile(el.files[0]);
        await PHOTOS.savePhoto(key, dataUrl);
        photoCache[key] = dataUrl;
        showToast('Foto guardada de forma privada ✓');
        renderApp();
      } catch (_) {
        showToast('No se pudo cargar la imagen');
      }
      el.value = '';
      return;
    }

    if (el.dataset.wz) {
      const k = el.dataset.wz;
      state.intake[k] = /^\d+$/.test(el.value) ? Number(el.value) : el.value;
      return;
    }

    if (el.id === 'json-import-input' && el.files?.[0]) {
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const parsed = JSON.parse(rd.result);
          state = Object.assign(createEmptyState(), state, parsed);
          state.onboarded = true;
          saveState(); showToast('¡Plan importado! ✓'); renderApp();
        } catch (_) { showToast('Archivo .json inválido'); }
      };
      rd.readAsText(el.files[0]); el.value = ''; return;
    }

    const t = el.dataset.input;
    if (t === 'active-date' && el.value) { state.activeDate = el.value; renderApp(); }
    else if (t === 'shop-week') { const it = state.shopping.find((x) => x.id === el.dataset.id); if (it) { it.week = Number(el.value); saveState(); showToast(`Movido a Semana ${it.week}`); renderApp(); } }
    else if (t === 'monthly-budget' || t === 'shop-price' || t === 'sleep-day') renderApp();
  });

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.id === 'add-shopping-form') {
      e.preventDefault();
      const n = document.getElementById('shop-name').value.trim(), q = document.getElementById('shop-qty').value.trim(), p = parseFloat(document.getElementById('shop-price').value) || 0;
      if (!n) return;
      state.shopping.unshift({ id: `free_${Date.now()}`, week: Number(state.activeWeek), cat: 'Libre', name: q ? `${n} (${q})` : n, price: p, bought: false, sub: 'Agregado manualmente' });
      saveState(); showToast(`Agregado a Semana ${state.activeWeek} ✓`); renderApp();
    } else if (f.id === 'checkin-form') {
      e.preventDefault();
      const date = document.getElementById('ci-date').value || todayISO();
      const numOrNull = (id) => { const v = document.getElementById(id)?.value.trim(); return v ? parseFloat(v) : null; };
      const entry = {
        date, weight: numOrNull('ci-weight'), waist: numOrNull('ci-waist'),
        hip: numOrNull('ci-hip'), chest: numOrNull('ci-chest'), arm: numOrNull('ci-arm'),
        knee: Number(document.getElementById('ci-knee').value),
        energy: Number(document.getElementById('ci-energy').value),
        notes: document.getElementById('ci-notes').value.trim()
      };
      if (entry.weight == null && entry.waist == null && !entry.notes) { showToast('Ingresa al menos peso o cintura'); return; }
      const idx = state.checkins.findIndex((c) => c.date === date);
      if (idx >= 0) state.checkins[idx] = entry; else state.checkins.push(entry);
      state.editingCheckinDate = null; saveState(); showToast('Check-in guardado ✓'); renderApp();
    } else if (f.id === 'coach-meta-form') {
      e.preventDefault();
      state.profile.kcalTarget = document.getElementById('cm-kcal').value.trim() || state.profile.kcalTarget;
      state.profile.proteinTarget = document.getElementById('cm-prot').value.trim() || state.profile.proteinTarget;
      state.profile.dietRule = document.getElementById('cm-rule').value.trim();
      saveState(); showToast('Metas actualizadas ✓'); renderApp();
    } else if (f.id === 'coach-add-ex') {
      e.preventDefault();
      const d = getDay(f.dataset.day), nm = document.getElementById('cex-name').value.trim(), nb = document.getElementById('cex-b').value.trim();
      if (!nm) return;
      const sets = Math.max(1, Number(document.getElementById('cex-sets').value) || 3);
      const reps = document.getElementById('cex-reps').value.trim() || '10-12';
      d.exercises.push({
        id: `c_${Date.now()}`, svgKey: 'incline_press', isCardio: false,
        planA: { name: nm, sets, reps, restSec: 90, cue: 'Controla la bajada en 3s y mantén buena postura.', steps: ['Ajusta el equipo cómodo.', 'Ejecuta con control.', 'Respira fluido.'], avoid: 'No uses peso excesivo.', youtubeQuery: `${nm} tecnica correcta gimnasio` },
        planB: nb ? { name: nb, sets, reps, restSec: 90, cue: 'Alternativa controlada.', steps: ['Usa esta opción si el equipo principal está ocupado.'], avoid: 'Evita rebotes.', youtubeQuery: `${nb} tecnica correcta gimnasio` } : null
      });
      saveState(); showToast('Ejercicio añadido ✓'); renderApp(); openCoachModal(d.id);
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }

  renderApp();
  hydratePhotos();
})();
