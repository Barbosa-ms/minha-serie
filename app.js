'use strict';
/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const fmt = (n, d = 0) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d });
const plural = (n, um, varios) => `${fmt(n)} ${n === 1 ? um : varios}`;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const RESTS = [[30, '30 s'], [60, '1 min'], [90, '1 min 30']];
const LETTERS = ['A', 'B', 'C', 'D'];
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  treino: svg('<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>'),
  lib: svg('<path d="M4 5h16M4 12h16M4 19h10"/>'),
  hist: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
  perfil: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'),
  timer: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'),
  more: svg('<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  play: svg('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'),
  pause: svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
  reset: svg('<path d="M4 4v6h6M4.5 15a8 8 0 1 0 1-8.5L4 10"/>')
};

/* ---------- Estado ---------- */
const KEY = 'minha-serie-v1';
const makeItem = (ex, sets = 3, reps = '10-12', rest = 60, kg = '') => ({ uid: uid(), ex, sets, reps, rest, kg });
const fromTemplate = id => {
  const t = TEMPLATES.find(t => t.id === id);
  return { nome: t.nome, itens: t.itens.map(i => makeItem(...i)) };
};
function freshState() {
  const programs = {};
  for (const n of [2, 3, 4]) {
    programs[n] = {};
    DEFAULT_SPLITS[n].forEach((t, i) => programs[n][LETTERS[i]] = fromTemplate(t));
  }
  return { split: 3, day: 'A', programs, rest: 60, autoRest: true, sound: true, profile: { peso: '', altura: '', idade: '', sexo: '' }, history: [], session: null, timer: null, custom: [] };
}
let state;
try { state = { ...freshState(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { state = freshState(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('Não foi possível salvar: a memória do navegador está cheia.'); }
}
const ui = { tab: 'treino', group: 'todos', q: '' };
const allEx = () => [...EXERCISES, ...state.custom];
const exById = id => allEx().find(e => e.id === id) || { id, nome: 'Exercício removido', grupo: 'peito', aux: [], equip: '', met: 3.5, passos: [], cuidado: '' };
const dayObj = () => state.programs[state.split][state.day];
const letters = () => LETTERS.slice(0, state.split);

/* ---------- Fotos (IndexedDB) ---------- */
const photoUrl = {}; // "exId:slot" -> object URL
let dbp;
const db = () => dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('minha-serie-fotos', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('fotos');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const dbOp = async (mode, fn) => {
  const store = (await db()).transaction('fotos', mode).objectStore('fotos');
  return new Promise((ok, no) => { const r = fn(store); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
};
async function putPhoto(key, blob) {
  // ArrayBuffer em vez de Blob: evita falhas antigas do Safari com Blob no IndexedDB
  const buf = await blob.arrayBuffer();
  await dbOp('readwrite', s => s.put({ type: blob.type, buf }, key));
  if (photoUrl[key]) URL.revokeObjectURL(photoUrl[key]);
  photoUrl[key] = URL.createObjectURL(blob);
}
async function removePhoto(key) {
  await dbOp('readwrite', s => s.delete(key));
  if (photoUrl[key]) URL.revokeObjectURL(photoUrl[key]);
  delete photoUrl[key];
}
async function loadPhotos() {
  const keys = await dbOp('readonly', s => s.getAllKeys());
  for (const k of keys) {
    const v = await dbOp('readonly', s => s.get(k));
    if (v) photoUrl[k] = URL.createObjectURL(new Blob([v.buf], { type: v.type }));
  }
}
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagem')), 'image/jpeg', .82));
  } finally { URL.revokeObjectURL(url); }
}
const demoUrl = (e, k) => `${IMG_BASE}${e.foto}/${k}.jpg`;
function thumb(e) {
  const src = photoUrl[e.id + ':exercicio'] || photoUrl[e.id + ':aparelho'] || (e.foto && demoUrl(e, 1));
  return src ? `<img class="thumb" src="${esc(src)}" alt="" loading="lazy" crossorigin="anonymous">` : `<span class="thumb none">${esc(e.nome[0])}</span>`;
}
document.addEventListener('error', ev => {
  const i = ev.target;
  if (i.classList?.contains('thumb')) { const s = document.createElement('span'); s.className = 'thumb none'; s.textContent = '–'; i.replaceWith(s); }
  else if (i.closest?.('.demo')) i.remove();
}, true);

/* ---------- Calorias ----------
   kcal = MET x 3,5 x peso / 200 x minutos (valores do Compêndio de Atividades Físicas 2024).
   Os METs de musculação já incluem o descanso normal entre séries. Intervalos acima de 5 min não contam. */
const MAX_GAP = 5 * 60e3;
function calcSession(s, end, effort = 'moderado') {
  const peso = num(state.profile.peso);
  let metSum = 0, sets = 0, volume = 0, cardioMin = 0, cardioKcal = 0, ms = 0;
  const marks = [];
  for (const it of s.itens) {
    const e = exById(it.ex);
    for (const st of it.sets) {
      if (!st.ok) continue;
      if (e.grupo === 'cardio') {
        const min = num(st.reps); cardioMin += min; cardioKcal += e.met * 3.5 * peso / 200 * min;
        marks.push([st.at, true]);
      } else {
        sets++; metSum += effort === 'intenso' ? Math.max(6, e.met) : e.met;
        volume += num(st.kg) * num(st.reps); marks.push([st.at, false]);
      }
    }
  }
  marks.sort((a, b) => a[0] - b[0]);
  let prev = s.start;
  for (const [at, cardio] of marks) { if (!cardio) ms += Math.min(MAX_GAP, Math.max(0, at - prev)); prev = Math.max(prev, at); }
  const strengthMin = ms / 60e3;
  const kcal = (sets ? metSum / sets : 0) * 3.5 * peso / 200 * strengthMin + cardioKcal;
  return { kcal, sets, volume, min: strengthMin + cardioMin, cardioMin, total: Math.max(0, end - s.start) / 60e3 };
}
// Estimativa antes do treino: cerca de 40 s por série mais o descanso
function estimate(day) {
  const peso = num(state.profile.peso); let min = 0, kcal = 0;
  for (const it of day.itens) {
    const e = exById(it.ex), m = e.grupo === 'cardio' ? num(it.reps) * it.sets : it.sets * (40 + it.rest) / 60;
    min += m; kcal += e.met * 3.5 * peso / 200 * m;
  }
  return { min, kcal };
}

/* ---------- Histórico ---------- */
function lastSets(exId) {
  for (const h of state.history) { const it = h.itens.find(i => i.ex === exId && i.sets.length); if (it) return it.sets; }
  return null;
}
const bestKg = (exId, hist = state.history) => Math.max(0, ...hist.flatMap(h => h.itens.filter(i => i.ex === exId).flatMap(i => i.sets.map(s => num(s.kg)))));
function nextDay() {
  const last = state.history.find(h => h.split === state.split);
  if (!last) return 'A';
  return letters()[(LETTERS.indexOf(last.day) + 1) % state.split];
}

/* ---------- Timer de descanso ---------- */
let audio;
function unlockAudio() {
  if (!state.sound) return;
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { /* sem áudio */ }
}
function beep() {
  navigator.vibrate?.([250, 120, 250, 120, 400]);
  if (!state.sound || !audio) return;
  [0, .28, .56].forEach((t, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t;
    o.frequency.value = i === 2 ? 1175 : 880; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.5, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .24);
    o.start(at); o.stop(at + .26);
  });
}
// timer: { total, end (ms, quando rodando), left (ms, quando pausado), status: parado | rodando | pausado | fim }
function startTimer(sec) { unlockAudio(); state.timer = { total: sec, end: Date.now() + sec * 1000, status: 'rodando' }; save(); drawTimer(); }
function toggleTimer() {
  const t = state.timer; unlockAudio();
  if (t.status === 'rodando') { t.left = Math.max(0, t.end - Date.now()); t.status = 'pausado'; }
  else if (t.status === 'pausado') { t.end = Date.now() + t.left; t.status = 'rodando'; }
  else return startTimer(t.total);
  save(); drawTimer();
}
const resetTimer = (sec = state.timer?.total || state.rest) => { state.timer = { total: sec, status: 'parado' }; save(); drawTimer(); };
const leftMs = t => t.status === 'rodando' ? Math.max(0, t.end - Date.now()) : t.status === 'pausado' ? t.left : t.status === 'fim' ? 0 : t.total * 1000;
function drawTimer() {
  const el = $('#timer'), t = state.timer;
  document.body.classList.toggle('timer-on', !!t);
  el.hidden = !t; if (!t) return;
  const run = t.status === 'rodando';
  const label = { parado: 'Descanso', rodando: 'Descansando', pausado: 'Pausado', fim: 'Descanso concluído' }[t.status];
  el.dataset.day = state.session?.day || state.day;
  el.classList.toggle('end', t.status === 'fim');
  el.innerHTML = `<div class="bar"></div><div class="in">
    <div class="row"><div class="grow"><div class="time" role="timer"></div><span class="muted">${label}</span></div>
      <button class="icon play" data-act="timer-toggle" aria-label="${run ? 'Pausar' : t.status === 'pausado' ? 'Continuar' : 'Iniciar descanso'}">${run ? ICON.pause : ICON.play}</button>
      <button class="icon" data-act="timer-reset" aria-label="Zerar timer">${ICON.reset}</button>
      <button class="icon" data-act="timer-close" aria-label="Fechar timer">${ICON.x}</button></div>
    <div class="seg">${RESTS.map(([s, l]) => `<button data-act="timer-set" data-v="${s}" aria-pressed="${t.total === s}">${l}</button>`).join('')}</div></div>`;
  tickTimer();
}
function tickTimer() {
  const t = state.timer; if (!t) return;
  if (t.status === 'rodando' && Date.now() >= t.end) { t.status = 'fim'; save(); beep(); drawTimer(); return; }
  const ms = leftMs(t), time = $('#timer .time'), bar = $('#timer .bar');
  if (time) time.textContent = clock(Math.ceil(ms / 1000));
  if (bar) bar.style.transform = `scaleX(${ms / (t.total * 1000)})`;
}
let wake;
async function keepAwake() {
  if (state.session && document.visibilityState === 'visible' && !wake) {
    try { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => wake = null); } catch { wake = null; }
  } else if (!state.session && wake) { wake.release(); wake = null; }
}
document.addEventListener('visibilitychange', () => { keepAwake(); tickTimer(); });

/* ---------- Telas ---------- */
const TABS = [['treino', 'Treino'], ['lib', 'Exercícios'], ['hist', 'Evolução'], ['perfil', 'Perfil']];
function render(top) {
  document.body.dataset.day = state.session?.day || state.day;
  $('#tabs').innerHTML = TABS.map(([id, n]) => `<button data-act="tab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ICON[id]}${n}</button>`).join('');
  $('#view').innerHTML = ui.tab === 'treino' ? (state.session ? sessionView() : homeView()) : ui.tab === 'lib' ? libView() : ui.tab === 'hist' ? histView() : profileView();
  if (top) scrollTo(0, 0);
}
const prescText = it => exById(it.ex).grupo === 'cardio' ? `${it.sets > 1 ? it.sets + ' x ' : ''}${it.reps} min` : `${it.sets} x ${it.reps}${it.kg ? ` · ${it.kg} kg` : ''}`;
const restText = s => (RESTS.find(r => r[0] === s) || [0, s + ' s'])[1];

function homeView() {
  const d = dayObj(), est = estimate(d), nx = nextDay();
  return `
  <div class="row between"><h1>Minha série</h1><button class="icon" data-act="timer-open" aria-label="Abrir timer de descanso">${ICON.timer}</button></div>
  <div class="seg" role="group" aria-label="Divisão de treino">${[2, 3, 4].map(n => `<button data-act="split" data-v="${n}" aria-pressed="${state.split === n}">${LETTERS.slice(0, n).join('/')}</button>`).join('')}</div>
  <div class="plates" role="group" aria-label="Dia de treino">${letters().map(l => `<button class="plate" data-day="${l}" data-act="day" data-v="${l}" aria-label="Treino ${l}" aria-pressed="${state.day === l}">${l}</button>`).join('')}</div>
  <div class="row between"><div class="grow"><h2>${esc(d.nome)}</h2>
    <p class="muted">${plural(d.itens.length, 'exercício', 'exercícios')}, cerca de ${fmt(est.min)} min${est.kcal ? ` e ${fmt(est.kcal)} kcal` : ''}${nx === state.day ? '. Próximo da sequência.' : ''}</p></div>
    <button class="btn quiet" data-act="day-edit">Editar</button></div>
  ${!num(state.profile.peso) ? `<button class="panel row between" data-act="tab" data-v="perfil" style="text-align:left"><span class="grow"><h3>Informe seu peso</h3><span class="muted">É o que falta para calcular as calorias.</span></span><span class="presc">Preencher</span></button>` : ''}
  ${d.itens.length ? `<button class="btn main wide" data-act="start">Iniciar treino ${state.day}</button>
  <div class="list">${d.itens.map(it => { const e = exById(it.ex); return `<div class="item"><button class="item-open" data-act="detail" data-v="${esc(e.id)}">${thumb(e)}<span class="grow"><h3>${esc(e.nome)}</h3><span class="presc num">${esc(prescText(it))}</span> <span class="muted">${e.grupo === 'cardio' ? '' : 'descanso ' + restText(it.rest)}</span></span></button><button class="icon" data-act="item-edit" data-v="${it.uid}" aria-label="Ajustar ${esc(e.nome)}">${ICON.more}</button></div>`; }).join('')}</div>`
    : `<p class="muted">Este dia está vazio. Adicione exercícios ou comece por um treino pronto.</p>`}
  <div class="two"><button class="btn" data-act="add-open">Adicionar exercício</button><button class="btn" data-act="templates">Treinos prontos</button></div>`;
}

function sessionView() {
  const s = state.session, total = s.itens.reduce((n, i) => n + i.sets.length, 0), ok = s.itens.reduce((n, i) => n + i.sets.filter(x => x.ok).length, 0);
  return `<div class="live"><div class="row between"><div class="row"><span class="plate-sm" data-day="${s.day}">${s.day}</span><div><b class="num" id="live-time"></b><div class="muted num" id="live-kcal"></div></div></div>
    <button class="btn main" data-act="finish">Finalizar</button></div><div class="progress"><i style="width:${total ? ok / total * 100 : 0}%"></i></div></div>
  ${s.itens.map((it, i) => {
    const e = exById(it.ex), card = e.grupo === 'cardio', prev = lastSets(it.ex);
    return `<article class="ex-card ${it.sets.length && it.sets.every(x => x.ok) ? 'done' : ''}">
      <div class="row"><button class="item-open" style="padding:0" data-act="detail" data-v="${esc(e.id)}">${thumb(e)}<span class="grow"><h3>${esc(e.nome)}</h3><span class="muted">Meta: ${esc(prescText(it.meta))}</span></span></button></div>
      <table class="sets"><thead><tr><th>Série</th><th class="last-col">Anterior</th>${card ? '' : '<th>kg</th>'}<th>${card ? 'min' : 'reps'}</th><th>Feita</th></tr></thead><tbody>
      ${it.sets.map((st, j) => { const p = prev?.[j]; return `<tr class="${st.ok ? 'ok' : ''}"><td>${j + 1}</td><td class="last-col last num">${p ? (card ? `${esc(p.reps)} min` : `${esc(p.kg || 0)} x ${esc(p.reps)}`) : '–'}</td>
        ${card ? '' : `<td><input inputmode="decimal" type="text" data-set="${i},${j},kg" value="${esc(st.kg)}" aria-label="Carga em kg, série ${j + 1}, ${esc(e.nome)}"></td>`}
        <td><input inputmode="numeric" type="text" data-set="${i},${j},reps" value="${esc(st.reps)}" aria-label="${card ? 'Minutos' : 'Repetições'}, série ${j + 1}, ${esc(e.nome)}"></td>
        <td><button class="check" data-act="set-ok" data-v="${i},${j}" aria-pressed="${!!st.ok}" aria-label="Série ${j + 1} feita, ${esc(e.nome)}">${ICON.check}</button></td></tr>`; }).join('')}
      </tbody></table>
      <div class="row"><button class="btn quiet" data-act="set-add" data-v="${i}">Mais uma série</button>${it.sets.length > 1 ? `<button class="btn quiet" data-act="set-del" data-v="${i}">Tirar última</button>` : ''}</div></article>`;
  }).join('')}
  <button class="btn wide" data-act="add-open">Adicionar exercício</button>
  <button class="btn quiet danger wide" data-act="cancel">Descartar treino</button>`;
}
function tickSession() {
  const s = state.session, el = $('#live-time'); if (!s || !el) return;
  const now = Date.now(), c = calcSession(s, now);
  el.textContent = c.total >= 60 ? `${Math.floor(c.total / 60)}h ${String(Math.floor(c.total % 60)).padStart(2, '0')}min` : clock(c.total * 60);
  $('#live-kcal').textContent = num(state.profile.peso) ? `${fmt(c.kcal)} kcal até a última série` : 'Informe o peso no perfil';
}

function suggestions(day) {
  const have = new Set(day.itens.map(i => i.ex));
  const main = [...new Set(day.itens.map(i => exById(i.ex).grupo))];
  const rank = {};
  main.forEach(g => { rank[g] = (rank[g] || 0) + 2; (PAIRS[g] || []).forEach(p => rank[p] = (rank[p] || 0) + 1); });
  return allEx().filter(e => !have.has(e.id) && rank[e.grupo]).sort((a, b) => rank[b.grupo] - rank[a.grupo]);
}
const targetDay = () => state.session ? { itens: state.session.itens } : dayObj();
function libItems() {
  let list = ui.group === 'sugeridos' ? suggestions(targetDay()) : allEx();
  if (GROUPS[ui.group]) list = list.filter(e => e.grupo === ui.group);
  if (ui.q) { const q = norm(ui.q); list = list.filter(e => norm(`${e.nome} ${GROUPS[e.grupo]} ${e.equip}`).includes(q)); }
  const have = new Set(targetDay().itens.map(i => i.ex));
  return list.map(e => `<div class="item"><button class="item-open" data-act="detail" data-v="${esc(e.id)}">${thumb(e)}<span class="grow"><h3>${esc(e.nome)}</h3><span class="muted">${GROUPS[e.grupo]}${e.equip ? ' · ' + esc(e.equip) : ''}</span></span></button>
    <button class="icon" data-act="add" data-v="${esc(e.id)}" ${have.has(e.id) ? 'disabled' : ''} aria-label="${have.has(e.id) ? 'Já está no treino' : `Adicionar ${esc(e.nome)}`}" style="color:${have.has(e.id) ? 'var(--ok)' : 'var(--chalk)'}">${have.has(e.id) ? ICON.check : ICON.plus}</button></div>`).join('')
    || `<p class="muted">Nenhum exercício encontrado. Você pode criar um com o botão no fim da página.</p>`;
}
function libView() {
  const d = state.session?.day || state.day;
  return `<h1>Exercícios</h1>
  <div class="row"><span class="plate-sm" data-day="${d}">${d}</span><p class="grow muted">Toque em + para colocar no treino ${d}${state.session ? ' em andamento' : ''}.</p>${state.session ? '' : `<button class="btn quiet" data-act="pick-day">Trocar dia</button>`}</div>
  <input type="search" id="search" placeholder="Buscar por nome, músculo ou aparelho" aria-label="Buscar exercício" value="${esc(ui.q)}">
  <div class="chips">${[['sugeridos', 'Combinam com o dia'], ['todos', 'Todos'], ...Object.entries(GROUPS)].map(([id, n]) => `<button class="chip" data-act="group" data-v="${id}" aria-pressed="${ui.group === id}">${n}</button>`).join('')}</div>
  <div class="list" id="lib-list">${libItems()}</div>
  <button class="btn wide" data-act="custom">Criar exercício próprio</button>`;
}

function histView() {
  const now = new Date(), monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const week = state.history.filter(h => h.start >= +monday);
  const sum = k => week.reduce((n, h) => n + h[k], 0);
  const days = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((n, i) => {
    const a = new Date(monday); a.setDate(a.getDate() + i);
    const h = week.find(h => new Date(h.start).toDateString() === a.toDateString());
    return `<div class="${a.toDateString() === now.toDateString() ? 'today' : ''}">${n}<span class="dot ${h ? 'on' : ''}" ${h ? `data-day="${h.day}"` : ''}>${h ? h.day : a.getDate()}</span></div>`;
  }).join('');
  return `<h1>Evolução</h1><section class="panel stack"><h2>Esta semana</h2><div class="week">${days}</div>
    <div class="stats num"><div><b>${week.length}</b><span>${week.length === 1 ? 'treino' : 'treinos'}</span></div><div><b>${fmt(sum('min'))}</b><span>minutos</span></div><div><b>${fmt(sum('kcal'))}</b><span>kcal</span></div></div></section>
  ${state.history.length ? `<section><h2>Treinos feitos</h2><div class="list">${state.history.map(h => `<div class="item"><button class="item-open" data-act="hist" data-v="${h.id}"><span class="plate-sm" data-day="${h.day}">${h.day}</span><span class="grow"><h3>${esc(h.nome)}</h3><span class="muted num">${new Date(h.start).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmt(h.min)} min · ${fmt(h.kcal)} kcal</span></span></button></div>`).join('')}</div></section>`
    : '<p class="muted">Quando você finalizar o primeiro treino, ele aparece aqui com cargas, tempo e calorias.</p>'}`;
}

function profileView() {
  const p = state.profile, f = (k, l, ph) => `<label class="field">${l}<input type="text" inputmode="decimal" data-prof="${k}" value="${esc(p[k])}" placeholder="${ph}"></label>`;
  return `<h1>Perfil</h1>
  <section class="stack"><div class="two">${f('peso', 'Peso (kg)', '75')}${f('altura', 'Altura (cm)', '175')}${f('idade', 'Idade', '35')}
    <label class="field">Sexo<select data-prof="sexo"><option value="">Não informar</option><option value="m" ${p.sexo === 'm' ? 'selected' : ''}>Masculino</option><option value="f" ${p.sexo === 'f' ? 'selected' : ''}>Feminino</option></select></label></div><div id="bmr">${bmr()}</div></section>
  <section class="stack"><h2>Timer de descanso</h2>
    <p class="muted">Tempo usado em exercícios novos. Cada exercício pode ter o seu.</p>
    <div class="seg">${RESTS.map(([s, l]) => `<button data-act="rest-default" data-v="${s}" aria-pressed="${state.rest === s}">${l}</button>`).join('')}</div>
    <label class="row"><input type="checkbox" data-opt="autoRest" ${state.autoRest ? 'checked' : ''} style="width:24px;height:24px"> Iniciar o descanso ao marcar uma série</label>
    <label class="row"><input type="checkbox" data-opt="sound" ${state.sound ? 'checked' : ''} style="width:24px;height:24px"> Tocar som no fim do descanso</label></section>
  <section class="stack"><h2>Seus dados</h2><p class="muted">Tudo fica só neste aparelho. Salve uma cópia de vez em quando, principalmente antes de trocar de celular.</p>
    <div class="two"><button class="btn" data-act="export">Salvar cópia</button><button class="btn" data-act="import">Restaurar cópia</button></div>
    <button class="btn" data-act="offline">Baixar exemplos para usar sem internet (11 MB)</button></section>
  <section class="care muted"><p>As calorias são uma estimativa: peso, tempo ativo e valores do Compêndio de Atividades Físicas 2024, feito para adultos de 19 a 59 anos. O app não substitui a orientação de um profissional de educação física ou médico.</p></section>`;
}
function bmr() {
  const p = state.profile, w = num(p.peso), h = num(p.altura), a = num(p.idade);
  if (!w || !h || !a || !p.sexo) return '<p class="muted">Só o peso é necessário para as calorias do treino. Com os outros dados, o app mostra também seu gasto em repouso.</p>';
  return `<p class="muted">Gasto em repouso estimado: <b class="num" style="color:var(--chalk)">${fmt(10 * w + 6.25 * h - 5 * a + (p.sexo === 'm' ? 5 : -161))} kcal por dia</b> (Mifflin-St Jeor).</p>`;
}

/* ---------- Painéis ---------- */
let sheetFocus;
function sheet(title, body) {
  const el = $('#sheet'); if (el.hidden) sheetFocus = document.activeElement; delete el.dataset.day;
  el.innerHTML = `<div class="sheet-in" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h2>${esc(title)}</h2><button class="icon" data-act="close" aria-label="Fechar">${ICON.x}</button></div>${body}</div>`;
  el.hidden = false; document.body.style.overflow = 'hidden'; el.querySelector('[data-act="close"]').focus({ preventScroll: true });
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; document.body.style.overflow = ''; onConfirm = null; sheetFocus?.isConnected && sheetFocus.focus({ preventScroll: true }); }
let onConfirm = null;
function ask(title, text, yes, fn) { sheet(title, `<p>${esc(text)}</p><div class="two"><button class="btn" data-act="close">Voltar</button><button class="btn main" data-act="confirm">${esc(yes)}</button></div>`); onConfirm = fn; }
let toastT, undo;
function toast(msg, undoFn) {
  undo = undoFn; const el = $('#toast'); el.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button data-act="undo">Desfazer</button>' : ''}`; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, undoFn ? 6000 : 3000);
}

let detail = { id: null, slot: 'exemplo' };
function detailSheet(id, slot = 'exemplo') {
  detail = { id, slot }; const e = exById(id), mine = slot !== 'exemplo', url = photoUrl[`${id}:${slot}`];
  const slots = [['exemplo', 'Execução'], ['exercicio', 'Minha foto'], ['aparelho', 'Aparelho']];
  const hist = state.history.filter(h => h.itens.some(i => i.ex === id)).slice(0, 5), best = bestKg(id);
  const media = mine
    ? `<div class="demo photo">${url ? `<img src="${url}" alt="Sua foto de ${esc(e.nome)}">` : `<div class="fallback">Nenhuma foto ainda. Tire uma ${slot === 'aparelho' ? 'do aparelho da sua academia' : 'sua fazendo o exercício'} ou escolha da galeria.</div>`}</div>
       <div class="row wrap"><button class="btn grow" data-act="photo">${url ? 'Trocar foto' : 'Adicionar foto'}</button>${url ? '<button class="btn danger" data-act="photo-del">Remover</button>' : ''}</div>`
    : e.foto ? `<div class="demo" id="demo"><div class="fallback">O exemplo precisa de internet na primeira vez.</div><img src="${demoUrl(e, 0)}" crossorigin="anonymous" alt="${esc(e.nome)}, posição 1"><img class="b" src="${demoUrl(e, 1)}" crossorigin="anonymous" alt="${esc(e.nome)}, posição 2"><button class="demo-btn" data-act="demo-pause">Pausar</button></div>`
    : '<div class="demo photo"><div class="fallback">Exercício criado por você. Use as abas ao lado para adicionar fotos.</div></div>';
  sheet(e.nome, `<div class="seg">${slots.map(([s, n]) => `<button data-act="slot" data-v="${s}" aria-pressed="${s === slot}">${n}</button>`).join('')}</div>${media}
    <p><b>${GROUPS[e.grupo]}</b>${e.aux.length ? ` <span class="muted">com ajuda de ${e.aux.map(a => GROUPS[a].toLowerCase()).join(', ')}</span>` : ''}${e.equip ? `<br><span class="muted">${esc(e.equip)}</span>` : ''}</p>
    ${e.passos.length ? `<ol class="steps">${e.passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}${e.cuidado ? `<p class="care"><b>Atenção:</b> ${esc(e.cuidado)}</p>` : ''}
    ${hist.length ? `<div class="care stack"><h3>Últimas vezes${best ? `, melhor carga ${fmt(best, 2)} kg` : ''}</h3>${hist.map(h => `<p class="num"><span class="muted">${new Date(h.start).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</span> ${setsText(h.itens.find(i => i.ex === id))}</p>`).join('')}</div>` : ''}
    ${targetDay().itens.some(i => i.ex === id) ? '' : `<button class="btn main wide" data-act="add" data-v="${esc(id)}">Adicionar ao treino ${state.session?.day || state.day}</button>`}
    ${state.custom.some(c => c.id === id) ? `<button class="btn quiet danger" data-act="custom-del" data-v="${esc(id)}">Excluir este exercício</button>` : ''}`);
}
const setsText = it => it.sets.map(s => exById(it.ex).grupo === 'cardio' ? `${esc(s.reps)} min` : `${esc(s.kg || 0)} kg x ${esc(s.reps)}`).join(' · ');

function itemSheet(id) {
  const d = dayObj(), i = d.itens.findIndex(x => x.uid === id), it = d.itens[i]; if (!it) return closeSheet();
  const e = exById(it.ex), card = e.grupo === 'cardio';
  sheet(e.nome, `<div class="two"><div class="field muted">Séries<div class="stepper"><button data-act="sets-dec" data-v="${id}" aria-label="Menos uma série">−</button><b class="num">${it.sets}</b><button data-act="sets-inc" data-v="${id}" aria-label="Mais uma série">+</button></div></div>
    <label class="field">${card ? 'Minutos' : 'Repetições'}<input type="text" data-item="${id},reps" value="${esc(it.reps)}"></label></div>
    ${card ? '' : `<label class="field">Carga inicial (kg)<input type="text" inputmode="decimal" data-item="${id},kg" value="${esc(it.kg)}" placeholder="Opcional"></label>
    <div class="field muted">Descanso<div class="seg">${RESTS.map(([s, l]) => `<button data-act="item-rest" data-v="${id},${s}" aria-pressed="${it.rest === s}">${l}</button>`).join('')}</div></div>`}
    <div class="two"><button class="btn" data-act="up" data-v="${id}" ${i === 0 ? 'disabled' : ''}>Mover para cima</button><button class="btn" data-act="down" data-v="${id}" ${i === d.itens.length - 1 ? 'disabled' : ''}>Mover para baixo</button></div>
    <button class="btn danger" data-act="item-del" data-v="${id}">Tirar do treino ${state.day}</button><button class="btn main wide" data-act="close">Pronto</button>`);
}
function dayEditSheet() {
  sheet(`Editar treino ${state.day}`, `<label class="field">Nome do treino<input type="text" data-dayname value="${esc(dayObj().nome)}" maxlength="50"></label>
    <button class="btn" data-act="templates">Trocar por um treino pronto</button><button class="btn danger" data-act="day-clear">Esvaziar este dia</button><button class="btn main wide" data-act="close">Pronto</button>`);
}
function templatesSheet() {
  sheet('Treinos prontos', `<p class="muted">Combinações que funcionam bem no mesmo dia. A escolhida substitui os exercícios do treino ${state.day}, e você pode ajustar depois.</p>
    <div class="list">${TEMPLATES.map(t => `<div class="item"><button class="item-open" data-act="tpl" data-v="${t.id}"><span class="grow"><h3>${t.nome}</h3><span class="muted">${t.dica}</span><br><span class="muted">${t.itens.map(i => exById(i[0]).nome).join(', ')}</span></span><span class="presc">Usar</span></button></div>`).join('')}</div>`);
}
function customSheet() {
  sheet('Criar exercício', `<label class="field">Nome<input type="text" id="c-nome" maxlength="60"></label>
    <label class="field">Grupo muscular<select id="c-grupo">${Object.entries(GROUPS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    <label class="field">Aparelho<input type="text" id="c-equip" maxlength="60" placeholder="Opcional"></label>
    <button class="btn main wide" data-act="custom-save">Criar e adicionar foto</button>`);
}

/* ---------- Sessão ---------- */
const firstReps = r => String(r).match(/\d+/)?.[0] || '';
function toSession(it) {
  const prev = lastSets(it.ex);
  return { ex: it.ex, rest: it.rest, meta: { ex: it.ex, sets: it.sets, reps: it.reps, kg: it.kg },
    sets: Array.from({ length: it.sets }, (_, j) => { const p = prev?.[Math.min(j, prev.length - 1)]; return { kg: p?.kg || it.kg || '', reps: p?.reps || firstReps(it.reps), ok: false }; }) };
}
function startSession() {
  const d = dayObj(); unlockAudio();
  state.session = { day: state.day, split: state.split, nome: d.nome, start: Date.now(), itens: d.itens.map(toSession) };
  resetTimer(d.itens[0]?.rest || state.rest); save(); keepAwake(); render(true); tickSession();
}
function finishSheet() {
  const s = state.session, c = calcSession(s, Date.now());
  if (!c.sets && !c.cardioMin) return toast('Marque ao menos uma série antes de finalizar.');
  const falta = s.itens.flatMap(i => i.sets).filter(x => !x.ok).length;
  const k = f => num(state.profile.peso) ? `<span class="muted num">${fmt(calcSession(s, Date.now(), f).kcal)} kcal</span>` : '';
  sheet('Como foi o esforço?', `${falta ? `<p class="muted">${plural(falta, 'série não marcada fica', 'séries não marcadas ficam')} fora do registro.</p>` : ''}
    <button class="btn row between" data-act="finish-ok" data-v="moderado"><span style="text-align:left">Moderado<br><span class="muted">Sobravam 3 ou mais repetições</span></span>${k('moderado')}</button>
    <button class="btn row between" data-act="finish-ok" data-v="intenso"><span style="text-align:left">Intenso<br><span class="muted">Perto do limite na maioria das séries</span></span>${k('intenso')}</button>`);
}
function finish(effort) {
  const s = state.session, c = calcSession(s, Date.now(), effort);
  const itens = s.itens.map(i => ({ ex: i.ex, sets: i.sets.filter(x => x.ok).map(({ kg, reps }) => ({ kg, reps })) })).filter(i => i.sets.length);
  const prs = itens.filter(i => { const old = bestKg(i.ex); return old > 0 && Math.max(...i.sets.map(x => num(x.kg))) > old; }).map(i => i.ex);
  const h = { id: uid(), day: s.day, split: s.split, nome: s.nome, start: s.start, effort, min: c.min, kcal: c.kcal, volume: c.volume, sets: c.sets, itens, prs };
  state.history.unshift(h); state.session = null; state.timer = null;
  if (state.split === s.split) state.day = nextDay();
  save(); drawTimer(); keepAwake(); render(true); sharePrompt(h.id);
}
function histSheet(id, title) {
  const h = state.history.find(x => x.id === id); if (!h) return;
  sheet(title || h.nome, `<p class="muted">Treino ${h.day}, ${new Date(h.start).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}. Esforço ${h.effort}.</p>
    <div class="stats num panel"><div><b>${fmt(h.kcal)}</b><span>kcal</span></div><div><b>${fmt(h.min)}</b><span>min ativos</span></div><div><b>${fmt(h.volume)}</b><span>kg no total</span></div></div>
    ${!h.kcal ? '<p class="muted">Sem peso no perfil, as calorias ficaram em zero.</p>' : ''}
    ${h.prs?.length ? `<p><b>Nova melhor carga:</b> ${h.prs.map(x => esc(exById(x).nome)).join(', ')}.</p>` : ''}
    <div class="stack">${h.itens.map(i => `<div><h3>${esc(exById(i.ex).nome)}</h3><p class="muted num">${setsText(i)}</p></div>`).join('')}</div>
    <div class="two"><button class="btn" data-act="close">Fechar</button><button class="btn main" data-act="share" data-v="${h.id}">Compartilhar</button></div><button class="btn quiet danger" data-act="hist-del" data-v="${h.id}">Excluir registro</button>`);
}

/* ---------- Cópia de segurança ---------- */
async function exportData() {
  const fotos = {};
  for (const k of await dbOp('readonly', s => s.getAllKeys())) {
    const v = await dbOp('readonly', s => s.get(k));
    fotos[k] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(new Blob([v.buf], { type: v.type })); });
  }
  const file = new File([JSON.stringify({ app: 'minha-serie', v: 1, state: { ...state, session: null, timer: null }, fotos })], `minha-serie-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function validBackup(d) {
  const s = d?.state;
  return d?.app === 'minha-serie' && [2, 3, 4].includes(s?.split) && LETTERS.slice(0, s.split).includes(s.day) && Array.isArray(s.history) && Array.isArray(s.custom)
    && s.history.every(h => Array.isArray(h.itens) && LETTERS.includes(h.day)) && s.custom.every(c => GROUPS[c.grupo] && c.nome)
    && [2, 3, 4].every(n => LETTERS.slice(0, n).every(l => Array.isArray(s.programs?.[n]?.[l]?.itens)));
}
async function importData(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (!validBackup(d)) return toast('Este arquivo não é uma cópia do Minha Série.');
  ask('Restaurar cópia?', `Os dados atuais deste aparelho serão substituídos por ${plural(d.state.history.length, 'treino', 'treinos')} da cópia.`, 'Restaurar', async () => {
    state = { ...freshState(), ...d.state, session: null, timer: null };
    for (const k of await dbOp('readonly', s => s.getAllKeys())) await removePhoto(k);
    for (const [k, v] of Object.entries(d.fotos || {})) if (/^data:image\//.test(v)) await putPhoto(k, await (await fetch(v)).blob());
    save(); closeSheet(); drawTimer(); render(true); toast('Cópia restaurada.');
  });
}
async function downloadExamples(btn) {
  if (!('caches' in window)) return toast('Este navegador não permite guardar os exemplos.');
  btn.disabled = true;
  const c = await caches.open('exemplos-v1'), urls = EXERCISES.flatMap(e => [demoUrl(e, 0), demoUrl(e, 1)]); let ok = 0, fail = 0, i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < urls.length) { const u = urls[i++]; try { if (!await c.match(u)) { const r = await fetch(u); if (!r.ok) throw 0; await c.put(u, r); } ok++; } catch { fail++; } btn.textContent = `Baixando ${ok} de ${urls.length}`; }
  }));
  btn.disabled = false; btn.textContent = fail ? `Faltaram ${fail} imagens. Tentar de novo` : 'Exemplos disponíveis sem internet';
}

/* ---------- Ações ---------- */
function addExercise(id) {
  const e = exById(id), it = e.grupo === 'cardio' ? makeItem(id, 1, '20', 60) : e.grupo === 'abdomen' ? makeItem(id, 3, id === 'prancha' ? '30-60' : '12-15', 30) : makeItem(id, 3, '10-12', state.rest);
  if (targetDay().itens.some(i => i.ex === id)) return;
  if (state.session) state.session.itens.push(toSession(it)); else dayObj().itens.push(it);
  save(); toast(`${e.nome} no treino ${state.session?.day || state.day}.`);
  if (!$('#sheet').hidden) closeSheet();
  if (ui.tab === 'lib') $('#lib-list').innerHTML = libItems(); else render();
}
function replaceDay(day, msg) {
  const n = state.split, l = state.day, old = state.programs[n][l];
  state.programs[n][l] = day; save(); closeSheet(); render(true);
  toast(msg, () => { state.programs[n][l] = old; save(); render(); });
}
const findItem = id => dayObj().itens.find(x => x.uid === id);
const ACT = {
  tab: v => { ui.tab = v; render(true); tickSession(); },
  split: v => { state.split = +v; if (!letters().includes(state.day)) state.day = 'A'; save(); render(); },
  day: v => { state.day = v; save(); render(); },
  'day-edit': dayEditSheet, templates: templatesSheet,
  'day-clear': () => replaceDay({ nome: `Treino ${state.day}`, itens: [] }, `Treino ${state.day} esvaziado.`),
  tpl: v => replaceDay(fromTemplate(v), `Treino ${state.day} trocado.`),
  'pick-day': () => { const l = letters(); state.day = l[(l.indexOf(state.day) + 1) % l.length]; save(); render(); },
  'add-open': () => { ui.tab = 'lib'; ui.q = ''; ui.group = targetDay().itens.length ? 'sugeridos' : 'todos'; render(true); },
  group: v => { ui.group = v; document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); $('#lib-list').innerHTML = libItems(); },
  add: addExercise, detail: v => detailSheet(v), slot: v => detailSheet(detail.id, v),
  'demo-pause': (_, b) => { const p = $('#demo').classList.toggle('paused'); b.textContent = p ? 'Continuar' : 'Pausar'; },
  photo: () => $('#photo-input').click(),
  'photo-del': async () => { await removePhoto(`${detail.id}:${detail.slot}`); detailSheet(detail.id, detail.slot); render(); },
  'item-edit': itemSheet,
  'sets-inc': v => { const i = findItem(v); i.sets = Math.min(10, i.sets + 1); save(); render(); itemSheet(v); },
  'sets-dec': v => { const i = findItem(v); i.sets = Math.max(1, i.sets - 1); save(); render(); itemSheet(v); },
  'item-rest': v => { const [id, s] = v.split(','); findItem(id).rest = +s; save(); render(); itemSheet(id); },
  up: v => move(v, -1), down: v => move(v, 1),
  'item-del': v => { const d = dayObj(), i = d.itens.findIndex(x => x.uid === v), [it] = d.itens.splice(i, 1); save(); closeSheet(); render(); toast(`${exById(it.ex).nome} saiu do treino.`, () => { d.itens.splice(i, 0, it); save(); render(); }); },
  custom: customSheet,
  'custom-save': () => { const nome = $('#c-nome').value.trim(), g = $('#c-grupo').value; if (!nome) return $('#c-nome').focus();
    const e = { id: 'c-' + uid(), nome, grupo: g, aux: [], equip: $('#c-equip').value.trim(), met: g === 'cardio' ? 5 : 3.5, passos: [], cuidado: '' };
    state.custom.push(e); save(); render(); detailSheet(e.id, 'exercicio'); },
  'custom-del': v => ask('Excluir exercício?', 'Ele sai de todos os treinos, junto com as fotos. Os registros antigos continuam no histórico.', 'Excluir', async () => {
    for (const p of Object.values(state.programs)) for (const d of Object.values(p)) d.itens = d.itens.filter(i => i.ex !== v);
    if (state.session) state.session.itens = state.session.itens.filter(i => i.ex !== v);
    state.custom = state.custom.filter(c => c.id !== v); save(); closeSheet(); render(); await removePhoto(v + ':exercicio'); await removePhoto(v + ':aparelho'); }),
  start: startSession, finish: finishSheet, 'finish-ok': finish,
  cancel: () => ask('Descartar treino?', 'As séries marcadas hoje serão perdidas.', 'Descartar', () => { state.session = null; state.timer = null; save(); closeSheet(); drawTimer(); keepAwake(); render(true); }),
  'set-ok': v => { const [i, j] = v.split(',').map(Number), it = state.session.itens[i], st = it.sets[j]; st.ok = !st.ok;
    if (st.ok) { st.at = Date.now(); const nx = it.sets[j + 1]; if (nx && !nx.ok && !nx.kg) nx.kg = st.kg; if (state.autoRest && exById(it.ex).grupo !== 'cardio') startTimer(it.rest); }
    save(); render(); tickSession(); },
  'set-add': v => { const it = state.session.itens[v], l = it.sets.at(-1); it.sets.push({ kg: l?.kg || '', reps: l?.reps || '', ok: false }); save(); render(); tickSession(); },
  'set-del': v => { state.session.itens[v].sets.pop(); save(); render(); tickSession(); },
  hist: v => histSheet(v),
  'hist-del': v => ask('Excluir registro?', 'Este treino sai do histórico e não pode ser recuperado.', 'Excluir', () => { state.history = state.history.filter(h => h.id !== v); save(); closeSheet(); render(); }),
  'timer-open': () => state.timer ? ACT['timer-close']() : resetTimer(state.rest),
  'timer-toggle': toggleTimer, 'timer-reset': () => resetTimer(), 'timer-close': () => { state.timer = null; save(); drawTimer(); },
  'timer-set': v => ['rodando', 'fim'].includes(state.timer.status) ? startTimer(+v) : resetTimer(+v),
  'rest-default': v => { state.rest = +v; save(); render(); },
  export: () => exportData().catch(() => toast('Não foi possível salvar a cópia.')), import: () => $('#backup-input').click(), offline: (_, b) => downloadExamples(b),
  close: closeSheet, confirm: () => onConfirm?.(), undo: () => { undo?.(); $('#toast').hidden = true; }
};
function move(id, dir) { const a = dayObj().itens, i = a.findIndex(x => x.uid === id), j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); render(); itemSheet(id); }

document.addEventListener('click', ev => {
  if (ev.target.id === 'sheet') return closeSheet();
  const b = ev.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b.dataset.v, b);
});
document.addEventListener('keydown', ev => {
  if ($('#sheet').hidden) return;
  if (ev.key === 'Escape') closeSheet();
  if (ev.key === 'Tab') { const f = [...$('#sheet').querySelectorAll('button:not(:disabled),input,select')], a = f[0], z = f.at(-1);
    if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
});
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if (t.id === 'search') { ui.q = t.value; if (ui.q && ui.group === 'sugeridos') { ACT.group('todos'); } else $('#lib-list').innerHTML = libItems(); }
  else if (d.set) { const [i, j, k] = d.set.split(','); state.session.itens[i].sets[j][k] = t.value; save(); }
  else if (d.item) { const [id, k] = d.item.split(','); findItem(id)[k] = t.value; save(); render(); }
  else if (d.prof) { state.profile[d.prof] = t.value; save(); $('#bmr').innerHTML = bmr(); }
  else if ('dayname' in d) { dayObj().nome = t.value || `Treino ${state.day}`; save(); render(); }
  else if (d.opt) { state[d.opt] = t.checked; save(); }
});
document.addEventListener('focusin', ev => { if (ev.target.dataset?.set) ev.target.select(); });
$('#photo-input').addEventListener('change', async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  const { id, slot } = detail;
  try { await putPhoto(`${id}:${slot}`, await shrink(f)); render(); detailSheet(id, slot); navigator.storage?.persist?.(); } catch { toast('Não foi possível usar esta imagem. Tente outra.'); }
});
$('#backup-input').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importData(f); });

render(); drawTimer(); keepAwake(); tickSession();
setInterval(() => { tickTimer(); tickSession(); }, 250);
loadPhotos().then(() => Object.keys(photoUrl).length && render()).catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
