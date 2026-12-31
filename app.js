{
const $ = s => document.querySelector(s), view = $('#view'), sheet = $('#sheet'), restBox = $('#rest');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still_ = matchMedia('(prefers-reduced-motion:reduce)').matches;
const move = id => EX[id] || FLOW[id];
const dayName = k => k === 'M' ? 'Mobility session' : `${k}: ${DAYS[k].n}`;
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- storage: this device first, then the account's private database ----------
const KEY = 'homegym1';
const fresh = () => ({ uid: null, settings: { goal: 4, weights: [...OWNED], easy: false }, active: null, activeAt: 0, sessions: [], pend: { put: [], del: [], settings: false, active: false } });
let D = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j?.sessions) D = { ...fresh(), ...j }; } catch {}
let db = null, uid = null, sync = 'Saved on this phone', busy = false, loaded = false;
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); return true; } catch { return false; } };
const setSync = t => { sync = t; const e = $('#sync'); if (e) e.textContent = t; };
const path = p => `data/users/${uid}/${p}`;
let timer;
function save(what, id) {
  if (what === 'active') D.activeAt = Date.now();
  setSync(local() ? 'Saved on this phone' : 'Could not save. Check that Private Browsing is off.'); return;
  const p = D.pend;
  if (what === 'put') { if (!p.put.includes(id)) p.put.push(id); p.del = p.del.filter(x => x !== id); }
  else if (what === 'del') { p.del.push(id); p.put = p.put.filter(x => x !== id); }
  else { p[what] = true; if (what === 'active') D.activeAt = Date.now(); }
  local(); clearTimeout(timer); timer = setTimeout(flush, 700);
}
async function flush() {
  if (!db || !loaded || busy) return;
  busy = true; const p = D.pend;
  try {
    while (p.put.length || p.del.length || p.settings || p.active) {
      setSync('Saving…');
      if (p.put.length) {
        const id = p.put[0], s = D.sessions.find(x => x.id === id), sent = JSON.stringify(s);
        if (s) await db.doc(path(`lists/sessions/${id}`)).set(JSON.parse(sent));
        if (JSON.stringify(D.sessions.find(x => x.id === id)) === sent) p.put = p.put.filter(x => x !== id);
      } else if (p.del.length) { const id = p.del[0]; await db.doc(path(`lists/sessions/${id}`)).delete(); p.del = p.del.filter(x => x !== id); }
      else if (p.settings) { p.settings = false; try { await db.doc(path('settings')).set(JSON.parse(JSON.stringify(D.settings))); } catch (e) { p.settings = true; throw e; } }
      else { p.active = false; try { await db.doc(path('active')).set({ at: D.activeAt, s: D.active ? JSON.parse(JSON.stringify(D.active)) : null }); } catch (e) { p.active = true; throw e; } }
      local();
    }
    setSync('All workouts saved to your account');
  } catch { setSync('Saved on this device. Will sync when the connection is back.'); clearTimeout(timer); timer = setTimeout(flush, 20000); }
  busy = false;
}
async function connect() {
  try {
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
    uid = d && u ? await u.id() : null;
    if (!uid) { setSync('Saving on this device only'); return; }
    db = d;
    if (D.uid && D.uid !== uid) D = fresh();
    D.uid = uid;
    await pull();
  } catch { setSync('Saving on this device only'); }
}
async function pull() {
  try {
    const [set, act, list] = await Promise.all([db.doc(path('settings')).get(), db.doc(path('active')).get(), db.collection(path('lists/sessions')).get()]);
    if ([set, act, list].some(x => x.metadata?.fromCache)) throw 0;
    const p = D.pend, before = JSON.stringify([D.sessions, D.settings, D.active]);
    if (set.exists && !p.settings) D.settings = { ...D.settings, ...JSON.parse(JSON.stringify(set.data())) };
    if (act.exists && !p.active && act.data().at > D.activeAt) { D.active = act.data().s ? JSON.parse(JSON.stringify(act.data().s)) : null; D.activeAt = act.data().at; }
    const mine = D.sessions.filter(s => p.put.includes(s.id)), skip = new Set([...p.put, ...p.del]);
    D.sessions = [...mine, ...list.docs.filter(x => !skip.has(x.id)).map(x => ({ ...JSON.parse(JSON.stringify(x.data())), id: x.id }))];
    loaded = true; local(); setSync('All workouts saved to your account');
    if (before !== JSON.stringify([D.sessions, D.settings, D.active]) && !sheet.open) render();
    flush();
  } catch { setSync('Saved on this device. Will sync when the connection is back.'); setTimeout(pull, 20000); }
}
addEventListener('online', () => loaded ? flush() : db && pull());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db && !busy && !Object.values(D.pend).some(x => x === true || x.length)) pull(); });

// ---------- helpers ----------
const weights = () => D.settings.weights;
const rx = id => nextFor(id, D.sessions, weights());
const load = (id, w) => EX[id].c ? `${w} lb${EX[id].c === 2 ? ' each' : ''}` : 'Bodyweight';
const unit = id => `${EX[id].u || 'reps'}${EX[id].uni ? ' each side' : ''}`;
const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const weekCount = (from, to = Infinity) => D.sessions.filter(s => s.ended && DAYS[s.day] && s.started >= from && s.started < to).length;
const poses = (id, tag = 'button') => `<${tag} class="poses" ${tag === 'button' ? `data-how="${id}" aria-label="How to do ${move(id).n}"` : ''}><figure><figcaption>Start</figcaption>${still(id, 0, 'Start position')}</figure><figure><figcaption>${FLOW[id]?.g === 'Stretch' || EX[id]?.u && id !== 'march' ? 'Hold' : 'Finish'}</figcaption>${still(id, 1, 'Finish position')}</figure></${tag}>`;

// animated figures: any svg with data-anim is redrawn while on screen
let frame;
function animate() {
  cancelAnimationFrame(frame);
  const tick = now => {
    const all = [...document.querySelectorAll('svg[data-anim]')].filter(e => !sheet.open || sheet.contains(e));
    if (!all.length) return;
    for (const e of all) {
      const hold = FLOW[e.dataset.anim]?.g === 'Stretch', T = hold ? 7000 : 4400, p = (now % T) / T;
      const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
      e.innerHTML = figure(MOVES[e.dataset.anim], hold ? ease((p - .05) / .22) - ease((p - .78) / .18) : ease((p - .05) / .4) - ease((p - .57) / .36));
    }
    frame = requestAnimationFrame(tick);
  };
  if (!still_) frame = requestAnimationFrame(tick);
}
const moving = id => `<svg class="fig" data-anim="${id}" viewBox="${viewOf(MOVES[id])}" role="img" aria-label="${move(id).n}, animated">${figure(MOVES[id], 1)}</svg>`;

let audio;
const wakeAudio = () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };
function beep(f = 880) { try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .35); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .36); } catch {} try { navigator.vibrate?.(150); } catch {} }
let lock; const awake = async () => { try { lock ??= await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } catch {} };

// ---------- views ----------
const ICON = { today: 'M4 12h16M7 7v10M17 7v10M3 10v4M21 10v4', program: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', exercises: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2' };
const NAMES = { today: 'Today', program: 'Program', exercises: 'Exercises', progress: 'Progress' };
let tab = NAMES[location.hash.slice(1)] ? location.hash.slice(1) : 'today', inSession = !!D.active, pick = null, filter = 'All', chartId = 'bench', confirmEnd = false;

const planList = day => `<ul class="list">${DAYS[day].pairs.map(([a, b, n]) => [a, b].map(id => { const r = rx(id); return `<li><button class="name" data-how="${id}">${EX[id].n}<span>${EX[id].m}</span></button><div class="rx"><b>${D.settings.easy ? 2 : n} × ${EX[id].lo}–${EX[id].hi}</b><span>${load(id, r.w)}${r.s ? ` · ${EX[id].st[r.s].n}` : ''}</span></div></li>`; }).join('')).join('')}</ul>`;

const V = {
  today() {
    const day = pick || nextDay(D.sessions), n = weekCount(monday(Date.now())), goal = D.settings.goal, star = DAYS[day].pairs[0][0];
    return `<section class="hero stack"><div class="row tight"><h1>${DAYS[day].n}</h1><div><div class="dots" aria-hidden="true">${Array.from({ length: Math.max(goal, n) }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><p class="small">${n} of ${goal} this week</p></div></div>
      ${moving(star)}
      <div class="row"><p>About ${minutes(day, D.sessions, weights(), D.settings.easy)} minutes, plus setup. Warm-up and stretching included.${D.settings.easy ? ' Lighter week is on.' : ''}</p></div>
      ${D.active ? `<button class="go big" data-act="resume">Resume ${esc(dayName(D.active.day))}</button>` : `<button class="go big" data-act="start" data-day="${day}">Start workout</button>`}</section>
      <section class="stack"><div class="chips" role="group" aria-label="Choose a workout">${ORDER.map(k => `<button class="${k === day ? 'on' : ''}" data-act="pick" data-day="${k}">${k}: ${DAYS[k].n}</button>`).join('')}</div>${planList(day)}</section>
      <section class="stack"><h2>Rest day?</h2><p>An ${Math.round(flowSecs(MOBILITY) / 60)}-minute guided stretch covers hips, hamstrings, back and shoulders.</p><button data-act="start" data-day="M">Start mobility session</button></section>`;
  },
  program() {
    const own = weights();
    return `<section class="stack"><h1>Your program</h1><p>Four full-body workouts in rotation. Do the next one whenever you train, 3 or 4 days a week. Exercises are paired, so one muscle group rests while the other works.</p>
      <label class="row" for="goal"><b>Workouts per week</b><select id="goal">${[2, 3, 4, 5].map(n => `<option ${n === D.settings.goal ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="row tight"><div><b>Lighter week</b><p class="soft small">Two sets of everything. Use it every 6 to 8 weeks, or when you feel run down. Results do not affect your targets.</p></div><button data-act="easy" aria-pressed="${D.settings.easy}" class="${D.settings.easy ? 'go' : ''}">${D.settings.easy ? 'On' : 'Off'}</button></div></section>
      ${ORDER.map(k => `<section class="stack"><h2>${dayName(k)}</h2>${planList(k)}<p class="soft small">Then stretch: ${DAYS[k].cool.map(i => FLOW[i].n.toLowerCase()).join(', ')}.</p></section>`).join('')}
      <section class="stack"><h2>How you keep progressing at 30 lb</h2><p>Finish most sets with 1 to 3 good reps left. When every set reaches the top of the range, the app raises the weight. At your heaviest dumbbell, it raises the level instead:</p><ol>${EX.bench.st.map(s => `<li><b>${s.n}.</b> ${s.d}</li>`).join('')}</ol><p>If most sets fall short, it steps back once.</p></section>
      <section class="stack"><h2>Your dumbbells</h2><p>Tap to add a pair. New weights go into your targets right away.</p><div class="toggles">${[...OWNED, ...EXTRA].map(w => `<button data-act="weight" data-w="${w}" aria-pressed="${own.includes(w)}">${w} lb</button>`).join('')}</div></section>
      <section class="stack"><h2>Worth adding, in order</h2><ul class="list"><li><div><b>Adjustable dumbbells, 50 lb or more each</b><span>The biggest upgrade, in the space of one pair. Heavier squats, presses, rows and hinges.</span></div></li><li><div><b>Doorway pull-up bar</b><span>Adds a vertical pull, the one main movement your gym lacks. With a low ceiling, first check for head room above the bar.</span></div></li><li><div><b>Long loop resistance bands</b><span>Add tension to squats and push-ups, and fit in a drawer.</span></div></li><li><div><b>Magnetic 1.25 lb add-on weights</b><span>Make the jump from 10 to 15 lb manageable for raises.</span></div></li></ul></section>
      <section><p class="soft small">General fitness guidance, not medical advice. Stop any movement that causes sharp or joint pain, and check with a clinician if it persists.</p></section>`;
  },
  exercises() {
    const all = { ...EX, ...FLOW }, groups = ['All', 'Legs', 'Push', 'Pull', 'Core', 'Warm-up', 'Stretch'];
    return `<section class="stack"><h1>Exercises</h1><div class="chips" role="group" aria-label="Filter">${groups.map(g => `<button class="${g === filter ? 'on' : ''}" data-act="filter" data-g="${g}">${g}</button>`).join('')}</div><div class="grid">${Object.keys(all).filter(i => !all[i].old && (filter === 'All' || all[i].g === filter)).map(i => `<button data-how="${i}"><span class="mat">${still(i, 1, '')}</span><strong>${all[i].n}</strong><small>${all[i].m}</small></button>`).join('')}</div></section>`;
  },
  progress() {
    const done = D.sessions.filter(s => s.ended).sort((a, b) => b.started - a.started), m = new Date(monday(Date.now()));
    const at = i => new Date(m.getFullYear(), m.getMonth(), m.getDate() - 7 * i).getTime();
    const weeks = [7, 6, 5, 4, 3, 2, 1, 0].map(i => ({ t: at(i), n: weekCount(at(i), at(i - 1)) })), max = Math.max(D.settings.goal, ...weeks.map(w => w.n));
    const rows = done.filter(s => s.ex?.[chartId]?.reps.some(r => r)).slice(0, 12), tot = s => s.ex[chartId].reps.reduce((a, b) => a + b, 0), top = Math.max(1, ...rows.map(tot));
    return `<section class="stack"><h1>Progress</h1>${done.length ? '' : `<p>Finish your first workout and it will show up here, with each exercise’s weight, level and reps.</p><button class="go" data-tab="today">Go to today’s workout</button>`}
      <h2>Workouts per week</h2><div class="bars">${weeks.map(w => `<div><b>${w.n || ''}</b><i style="height:${w.n / max * 70}%"></i>${new Date(w.t).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}</div>`).join('')}</div></section>
      <section class="stack"><h2>Exercise history</h2><select id="chart" aria-label="Exercise">${Object.keys(EX).filter(i => !EX[i].old || done.some(s => s.ex?.[i])).map(i => `<option value="${i}" ${i === chartId ? 'selected' : ''}>${EX[i].n}</option>`).join('')}</select>
      <p ${EX[chartId].old ? 'hidden' : ''}><b>Next time:</b> ${load(chartId, rx(chartId).w)}, ${EX[chartId].st[rx(chartId).s].n.toLowerCase()}, aim for ${rx(chartId).goal} ${unit(chartId)}.</p>
      ${rows.length ? `<div class="hist">${rows.map(s => { const e = s.ex[chartId]; return `<div><div class="row tight small"><b>${fmtDate(s.started)}</b><span>${load(chartId, esc(e.w))} · ${EX[chartId].st[e.s]?.n || ''} · ${esc(e.reps.filter(r => r).join(', '))}</span></div><div class="bar" style="width:${tot(s) / top * 100}%"></div></div>`; }).join('')}</div><p class="soft small">Bars show total ${EX[chartId].u === 'sec' ? 'seconds' : 'reps'}. They drop when the weight or level goes up.</p>` : '<p class="soft">Nothing logged for this exercise yet.</p>'}</section>
      ${done.length ? `<section class="stack"><div class="row"><h2>All workouts</h2><button class="plain" data-act="copy">Copy as CSV</button></div><ul class="list">${done.map(s => `<li><button class="name" data-act="open" data-id="${esc(s.id)}">${esc(dayName(s.day))}<span>${fmtDate(s.started)} · ${Math.max(1, Math.round((s.ended - s.started) / 60000))} min${s.easy ? ' · lighter week' : ''}</span></button></li>`).join('')}</ul></section>` : ''}
      <section class="stack"><h2>Backup</h2><p>Your log lives only on this phone. Save a backup file every couple of weeks, somewhere like iCloud Drive.</p><p class="soft small">${D.backupAt ? `Last backup: ${fmtDate(D.backupAt)}.` : 'No backup yet.'}</p><button class="go" data-act="backup">Save a backup file</button><label for="restore"><b>Restore from a backup</b></label><input id="restore" type="file" accept=".json,application/json"><p class="small" id="rmsg" role="status"></p></section>`;
  }
};

// ---------- live session ----------
const stepNames = s => s.day === 'M' ? ['Stretch'] : ['Warm-up', 'Pair 1', 'Pair 2', 'Pair 3', 'Stretch'];
const stepDone = (s, i) => s.day === 'M' || i === 0 || i === 4 ? s.flow?.[i] : DAYS[s.day].pairs[i - 1].slice(0, 2).every(id => s.ex[id].done.every(Boolean));
function startSession(day) {
  const s = { id: 's' + Date.now().toString(36), day, started: Date.now(), ended: null, easy: !!D.settings.easy, step: 0, flow: {}, ex: {}, note: '' };
  if (day !== 'M') for (const [a, b, n] of DAYS[day].pairs) for (const id of [a, b]) { const r = rx(id), k = s.easy ? 2 : n; s.ex[id] = { w: r.w, s: r.s, goal: r.goal, why: r.why, reps: Array(k).fill(r.goal), done: Array(k).fill(false) }; }
  D.active = s; save('active'); inSession = true; render(); scrollTo(0, 0);
}
const stepper = (key, val, label) => `<span class="num"><button data-step="${key}" data-d="-1" aria-label="${label} down">−</button><output>${val}</output><button data-step="${key}" data-d="1" aria-label="${label} up">+</button></span>`;
function exCard(id, s) {
  const e = EX[id], x = s.ex[id], lv = e.st[x.s];
  return `<div class="ex" id="ex-${id}"><div class="row tight"><div><h2>${e.n}</h2><p class="soft">${x.reps.length} sets of ${e.lo}–${e.hi} ${unit(id)}. Aim for ${x.goal}.</p></div></div>${poses(id)}
    <p class="small">${esc(x.why)}</p>
    <div class="ctl">${e.c ? stepper(`w:${id}`, `${x.w} lb`, 'Weight') : ''}<select id="lv-${id}" data-level="${id}" aria-label="Level">${e.st.map((t, i) => `<option value="${i}" ${i === x.s ? 'selected' : ''}>${t.n}</option>`).join('')}</select></div><p class="small soft">${lv.d}${e.c === 2 ? ' Weight is per dumbbell.' : ''}</p>
    ${x.reps.map((r, i) => `<div class="set ${x.done[i] ? 'done' : ''}"><b>Set ${i + 1}</b>${stepper(`r:${id}:${i}`, r, `Set ${i + 1} ${e.u || 'reps'}`)}<button class="ok" data-set="${id}:${i}" aria-pressed="${x.done[i]}">${x.done[i] ? 'Done ✓' : 'Log set'}</button></div>`).join('')}
    ${e.u ? `<button data-time="${id}">Time a set (${x.goal} sec${e.uni ? ' each side' : ''})</button>` : ''}</div>`;
}
const flowList = (ids, i, s) => `<section class="stack"><div><h2>${i ? 'Stretch' : s.day === 'M' ? 'Mobility session' : 'Warm-up'}</h2><p class="soft">About ${Math.round(flowSecs(ids) / 60)} minutes. The timer moves you through each one.</p></div><button class="go big" data-flow="${i}">${s.flow?.[i] ? 'Do it again' : 'Start timer'}</button><div class="grid">${ids.map(id => `<button data-how="${id}"><span class="mat">${still(id, 1, '')}</span><strong>${FLOW[id].n}</strong><small>${FLOW[id].sec} sec${FLOW[id].uni ? ' each side' : ''}</small></button>`).join('')}</div></section>`;
const flowIds = (s, i) => s.day === 'M' ? MOBILITY : i ? DAYS[s.day].cool : WARM;
// A workout already under way when the program changes gets the new exercise too
function fillIn(s) {
  if (DAYS[s.day]) for (const [a, b, n] of DAYS[s.day].pairs) for (const id of [a, b]) if (!s.ex[id]) { const r = rx(id), k = s.easy ? 2 : n; s.ex[id] = { w: r.w, s: r.s, goal: r.goal, why: r.why, reps: Array(k).fill(r.goal), done: Array(k).fill(false) }; }
}
function sessionView() {
  fillIn(D.active);
  const s = D.active, names = stepNames(s), i = Math.min(s.step, names.length - 1), flow = names.length === 1 || i === 0 || i === 4;
  const last = i === names.length - 1;
  return `<section class="hero row tight" style="padding-bottom:14px"><div><h3>${esc(dayName(s.day))}</h3><p id="elapsed">${clock((Date.now() - s.started) / 1000)} elapsed</p></div><button class="plain" data-act="leave">Leave</button></section>
    ${names.length > 1 ? `<div class="steps" role="group" aria-label="Workout parts">${names.map((n, k) => `<button data-go="${k}" class="${k === i ? 'on' : ''} ${stepDone(s, k) ? 'done' : ''}">${n}${stepDone(s, k) ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
    ${flow ? flowList(flowIds(s, i), i, s) : `<section><p style="margin-bottom:14px">Alternate: one set of the first, short breather, one set of the second, then rest a minute.</p>${DAYS[s.day].pairs[i - 1].slice(0, 2).map(id => exCard(id, s)).join('')}</section>`}
    <section class="stack">${last ? `<label for="note"><b>Notes</b></label><textarea id="note" rows="2" placeholder="How did it feel?">${esc(s.note)}</textarea><button class="go big" data-act="finish">Finish workout</button>` : `<button class="go big" data-go="${i + 1}">Next: ${names[i + 1]}</button><button data-act="finish">Finish early</button>`}
    ${confirmEnd ? `<p>Discard this workout? Nothing from it will be saved.</p><div class="row"><button class="danger" data-act="discard">Discard workout</button><button data-act="keep">Keep it</button></div>` : `<button class="danger" data-act="askdiscard">Discard workout</button>`}</section>`;
}
function finish() {
  const s = D.active;
  for (const id in s.ex) { const x = s.ex[id]; s.ex[id] = { w: x.w, s: x.s, reps: x.reps.filter((_, i) => x.done[i]) }; if (!s.ex[id].reps.length) delete s.ex[id]; }
  if (s.day !== 'M' && !Object.keys(s.ex).length) { D.active = null; save('active'); inSession = false; stopRest(); toast('No sets were logged, so nothing was saved.'); return; }
  s.ended = Date.now(); delete s.step; D.sessions.push(s); D.active = null; pick = null;
  save('put', s.id); save('active'); inSession = false; stopRest(); go('today'); openSummary(s);
}
const toast = t => { openSheet('Workout closed', `<section><p>${t}</p></section>`); render(); };

// ---------- rest timer ----------
let R = null;
function startRest(sec, label) { R = { end: Date.now() + sec * 1000, total: sec, label }; drawRest(); }
function stopRest() { R = null; drawRest(); }
function drawRest() {
  document.body.classList.toggle('resting', !!R); restBox.hidden = !R;
  if (R) restBox.innerHTML = `<div class="fillbar"></div><div class="row tight"><div><b id="rleft"></b> <span>${R.label}</span></div><div class="row tight"><button data-rest="15">+15 s</button><button data-rest="0">Skip</button></div></div>`;
}
setInterval(() => {
  if (R) { const left = (R.end - Date.now()) / 1000; if (left <= 0) { beep(); const then = R.then; stopRest(); then?.(); } else { $('#rleft').textContent = clock(Math.ceil(left)); restBox.querySelector('.fillbar').style.transform = `scaleX(${Math.min(1, left / R.total)})`; } }
  const e = $('#elapsed'); if (e && D.active) e.textContent = clock((Date.now() - D.active.started) / 1000) + ' elapsed';
  if (F && !F.paused) tickFlow();
}, 200);

// ---------- guided timer ----------
let F = null;
function openFlow(ids, onDone) {
  const q = []; for (const id of ids) for (const side of (move(id).uni ? ['First side', 'Second side'] : [''])) q.push({ id, side, sec: ids.sec || FLOW[id].sec });
  // 10 seconds to change exercises, 5 to switch sides or start a timed set
  q.forEach((c, i) => c.prep = ids.sec || c.id === q[i - 1]?.id ? 5 : 10);
  F = { q, i: 0, paused: false, ready: true, end: Date.now() + q[0].prep * 1000, onDone }; drawFlow(); if (!sheet.open) sheet.showModal(); awake();
}
function drawFlow() {
  const c = F.q[F.i], nx = F.q[F.i + 1];
  sheet.innerHTML = `<div class="top row tight"><b>${F.i + 1} of ${F.q.length}</b><button data-act="close">Close</button></div><div class="mat flow" style="padding:10px 16px">${moving(c.id)}</div>
    <section class="flow stack"><div><h2>${move(c.id).n}</h2><p>${c.side || '&nbsp;'}</p></div><div class="clock" id="fclock"></div><p id="fstate" class="soft"></p><div class="row" style="justify-content:center"><button data-fl="-1">Back</button><button class="go" data-fl="p">${F.paused ? 'Resume' : 'Pause'}</button><button data-fl="1">Skip</button></div><p class="soft">${nx ? `Next: ${move(nx.id).n}${nx.side ? `, ${nx.side.toLowerCase()}` : ''}` : 'Last one'}</p></section><section><ol>${move(c.id).how.map(h => `<li>${h}</li>`).join('')}</ol></section>`;
  tickFlow(true); animate(); sheet.scrollTop = 0;
}
function tickFlow(force) {
  const left = F.paused ? F.left : (F.end - Date.now()) / 1000;
  if (left <= 0) {
    if (F.ready) { F.ready = false; F.end = Date.now() + F.q[F.i].sec * 1000; beep(); }
    else { beep(660); stepFlow(1); }
    return;
  }
  const a = $('#fclock'); if (a) { a.textContent = Math.ceil(left); $('#fstate').textContent = F.ready ? 'Get into position' : 'Go'; }
}
function stepFlow(d) {
  if (F.i + d >= F.q.length) { const f = F.onDone; F = null; sheet.close(); f?.(); return; }
  F.i = Math.max(0, F.i + d); F.ready = true; F.left = F.q[F.i].prep; F.end = Date.now() + F.left * 1000; drawFlow();
}

// ---------- sheets ----------
function openSheet(title, body) { sheet.innerHTML = `<div class="top row tight"><h2>${title}</h2><button data-act="close">Close</button></div>${body}`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; animate(); }
function openHow(id) {
  const e = move(id);
  openSheet(e.n, `<div class="mat" style="padding:10px 16px"><div style="max-width:460px;margin:auto">${moving(id)}</div></div><section class="stack"><p><b>Works:</b> ${e.m}. Shown in coral.</p>${poses(id, 'div')}<h3>How to do it</h3><ol>${e.how.map(h => `<li>${h}</li>`).join('')}</ol><h3>Watch for</h3><p>${e.watch}</p>${e.easy ? `<h3>To make it easier</h3><p>${e.easy}</p><h3>Levels</h3><ol>${e.st.map(s => `<li><b>${s.n}.</b> ${s.d}</li>`).join('')}</ol>` : ''}</section>`);
}
function openSummary(s) {
  const sets = Object.values(s.ex).reduce((t, x) => t + x.reps.length, 0), ups = Object.keys(s.ex).filter(id => !s.easy && !EX[id].old && rx(id).up);
  openSheet('Workout saved', `<section class="stack"><p>${sets ? `${sets} sets in ` : ''}${Math.max(1, Math.round((s.ended - s.started) / 60000))} min. ${s.day === 'M' ? '' : `${weekCount(monday(Date.now()))} of ${D.settings.goal} workouts this week.`}</p>${ups.length ? `<h3>Moving up next time</h3><ul class="list">${ups.map(id => `<li><b>${EX[id].n}</b><div class="rx">${load(id, rx(id).w)}<span>${EX[id].st[rx(id).s].n}</span></div></li>`).join('')}</ul>` : ''}<button data-act="open" data-id="${s.id}">Review or correct it</button></section>`);
}
const toLocal = t => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
let askDel = false;
function openSession(id) {
  const s = D.sessions.find(x => x.id === id); if (!s) return; const y = sheet.scrollTop;
  openSheet(esc(dayName(s.day)), `<section class="stack"><label for="when"><b>Date and time</b></label><input id="when" type="datetime-local" value="${toLocal(s.started)}" data-when="${esc(id)}">
    ${Object.keys(s.ex || {}).filter(k => EX[k]).map(k => { const x = s.ex[k]; return `<div class="ex"><div class="row"><h3>${EX[k].n}</h3>${EX[k].c ? stepper(`W:${id}:${k}`, `${esc(x.w)} lb`, 'Weight') : ''}</div><p class="soft small">${EX[k].st[x.s]?.n || ''} · ${unit(k)}</p><div class="ctl">${x.reps.map((r, i) => stepper(`R:${id}:${k}:${i}`, esc(r), `Set ${i + 1}`)).join('')}</div></div>`; }).join('')}
    <label for="enote"><b>Notes</b></label><textarea id="enote" rows="2" data-enote="${esc(id)}">${esc(s.note)}</textarea>
    ${askDel ? `<p>Delete this workout permanently?</p><div class="row"><button class="danger" data-act="delete" data-id="${esc(id)}">Delete workout</button><button data-act="nodel" data-id="${esc(id)}">Keep it</button></div>` : `<button class="danger" data-act="askdel" data-id="${esc(id)}">Delete workout</button>`}</section>`);
  sheet.scrollTop = y;
}
sheet.addEventListener('close', () => { F = null; askDel = false; sheet.innerHTML = ''; render(); });
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

// ---------- render and events ----------
function render() {
  if (!D.active) inSession = false;
  document.body.classList.toggle('insession', inSession);
  view.innerHTML = (inSession ? sessionView() : V[tab]()) + `<p id="sync" role="status">${sync}</p>`;
  $('#tabs').innerHTML = Object.keys(NAMES).map(k => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${NAMES[k]}</button>`).join('');
  animate();
}
function go(t) { tab = t; confirmEnd = false; try { history.replaceState(null, '', '#' + t); } catch {} render(); scrollTo(0, 0); }
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (NAMES[h] && h !== tab) { tab = h; render(); } });
const shift = (cur, list, d) => { const i = list.indexOf(cur); if (i < 0) return d > 0 ? list.find(x => x > cur) ?? cur : [...list].reverse().find(x => x < cur) ?? cur; return list[Math.max(0, Math.min(list.length - 1, i + d))]; };
const wList = () => [0, ...weights()].sort((a, b) => a - b);

function act(b) {
  const s = D.active, x = b.dataset;
  if (x.tab) return go(x.tab);
  if (x.how) return openHow(x.how);
  if (x.go) { s.step = +x.go; confirmEnd = false; save('active'); render(); return scrollTo(0, 0); }
  if (x.flow) return openFlow(flowIds(s, +x.flow), () => { s.flow[x.flow] = true; save('active'); render(); });
  if (x.time) { const ids = [x.time]; ids.sec = s.ex[x.time].goal; return openFlow(ids, () => { const e = s.ex[x.time], i = e.done.indexOf(false); if (i >= 0) { e.reps[i] = e.goal; logSet(x.time, i); } }); }
  if (x.fl) { if (x.fl === 'p') { if (F.paused) F.end = Date.now() + F.left * 1000; else F.left = (F.end - Date.now()) / 1000; F.paused = !F.paused; b.textContent = F.paused ? 'Resume' : 'Pause'; } else { stepFlow(+x.fl); if (F?.paused) tickFlow(); } return; }
  if (x.rest) { if (+x.rest) { R.end += 15000; R.total += 15; } else stopRest(); return; }
  if (x.set) { const [id, i] = x.set.split(':'); return logSet(id, +i); }
  if (x.step) {
    const [k, a, c, i] = x.step.split(':'), d = +x.d;
    const rep = (id, r) => Math.max(0, r + d * (EX[id].u ? 5 : 1));
    if (k === 'w') { s.ex[a].w = shift(s.ex[a].w, wList(), d); save('active'); b.parentNode.querySelector('output').textContent = s.ex[a].w + ' lb'; }
    if (k === 'r') { s.ex[a].reps[c] = rep(a, s.ex[a].reps[c]); save('active'); b.parentNode.querySelector('output').textContent = s.ex[a].reps[c]; }
    if (k === 'W' || k === 'R') { const t = D.sessions.find(q => q.id === a).ex[c]; if (k === 'W') t.w = shift(t.w, wList(), d); else t.reps[i] = rep(c, t.reps[i]); save('put', a); b.parentNode.querySelector('output').textContent = k === 'W' ? t.w + ' lb' : t.reps[i]; }
    return;
  }
  const A = {
    start: () => startSession(x.day), resume: () => { inSession = true; render(); scrollTo(0, 0); }, leave: () => { inSession = false; confirmEnd = false; go('today'); },
    pick: () => { pick = x.day; render(); }, finish, close: () => sheet.close(),
    askdiscard: () => { confirmEnd = true; render(); }, keep: () => { confirmEnd = false; render(); }, discard: () => { D.active = null; save('active'); confirmEnd = false; stopRest(); go('today'); },
    easy: () => { D.settings.easy = !D.settings.easy; save('settings'); render(); }, filter: () => { filter = x.g; render(); },
    weight: () => { const w = +x.w, l = weights(); D.settings.weights = (l.includes(w) && l.length > 1 ? l.filter(v => v !== w) : [...new Set([...l, w])]).sort((p, q) => p - q); save('settings'); render(); },
    open: () => { askDel = false; openSession(x.id); }, askdel: () => { askDel = true; openSession(x.id); }, nodel: () => { askDel = false; openSession(x.id); },
    delete: () => { D.sessions = D.sessions.filter(q => q.id !== x.id); save('del', x.id); sheet.close(); },
    backup: async () => {
      const name = `home-gym-backup-${toLocal(Date.now()).slice(0, 10)}.json`, file = new File([JSON.stringify({ app: 'homegym', settings: D.settings, sessions: D.sessions })], name, { type: 'application/json' });
      const touch = matchMedia('(pointer:coarse)').matches;
      try {
        if (touch && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
        D.backupAt = Date.now(); local(); render();
      } catch { $('#rmsg').textContent = 'No backup was saved.'; }
    },
    copy: async () => { const rows = [['Date', 'Workout', 'Exercise', 'Weight (lb)', 'Level', 'Sets']]; for (const q of [...D.sessions].sort((m, n) => m.started - n.started)) for (const id in q.ex) if (EX[id]) rows.push([toLocal(q.started), dayName(q.day), EX[id].n, q.ex[id].w, EX[id].st[q.ex[id].s]?.n, q.ex[id].reps.join(' ')]); try { await navigator.clipboard.writeText(rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')); b.textContent = 'Copied'; } catch { b.textContent = 'Could not copy'; } }
  };
  A[x.act]?.();
}
// Adds workouts from a backup without removing any already here
function restore(j) {
  if (j?.app !== 'homegym' || !Array.isArray(j.sessions)) throw 0;
  const have = new Set(D.sessions.map(q => q.id)), num = v => Math.max(0, Number(v) || 0); let n = 0;
  for (const q of j.sessions) {
    if (!(DAYS[q.day] || q.day === 'M') || !num(q.started) || !num(q.ended) || have.has(String(q.id))) continue;
    const ex = {};
    for (const id in q.ex || {}) if (EX[id] && Array.isArray(q.ex[id].reps)) ex[id] = { w: num(q.ex[id].w), s: Math.min(EX[id].st.length - 1, Math.floor(num(q.ex[id].s))), reps: q.ex[id].reps.map(num) };
    D.sessions.push({ id: String(q.id), day: q.day, started: num(q.started), ended: num(q.ended), easy: !!q.easy, flow: {}, ex, note: String(q.note || '') }); have.add(String(q.id)); n++;
  }
  const g = num(j.settings?.goal), w = (j.settings?.weights || []).map(num).filter(Boolean).sort((a, b) => a - b);
  if (g >= 2 && g <= 5) D.settings.goal = g; if (w.length) D.settings.weights = w;
  if (!local()) throw 0; return n;
}
function logSet(id, i) {
  const s = D.active, e = s.ex[id]; e.done[i] = !e.done[i]; save('active');
  if (e.done[i]) { const p = DAYS[s.day].pairs.find(q => q.includes(id)), first = p[0] === id; awake(); startRest(first ? 15 : 60, first ? `then ${EX[p[1]].n.toLowerCase()}` : 'rest'); } else stopRest();
  render();
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { wakeAudio(); act(b); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'restore' && t.files[0]) t.files[0].text().then(txt => { const n = restore(JSON.parse(txt)); render(); $('#rmsg').textContent = `Restored. ${n} workout${n === 1 ? '' : 's'} added.`; }).catch(() => { $('#rmsg').textContent = 'That file is not a backup from this app.'; });
  if (t.id === 'goal') { D.settings.goal = +t.value; save('settings'); }
  if (t.id === 'chart') { chartId = t.value; render(); }
  if (t.dataset.level) { D.active.ex[t.dataset.level].s = +t.value; save('active'); render(); }
  if (t.dataset.when && t.value) { const s = D.sessions.find(q => q.id === t.dataset.when), v = new Date(t.value).getTime(); if (v) { s.ended = v + (s.ended - s.started); s.started = v; save('put', s.id); } }
});
document.addEventListener('input', e => {
  if (e.target.id === 'note') { D.active.note = e.target.value; save('active'); }
  if (e.target.dataset.enote) { const s = D.sessions.find(q => q.id === e.target.dataset.enote); s.note = e.target.value; save('put', s.id); }
});
render();
try { navigator.storage?.persist?.(); } catch {}
}
