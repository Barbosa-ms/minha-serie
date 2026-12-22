'use strict';
/* ---------- Compartilhar treino ----------
   Monta uma imagem com os dados do treino sobre um dos 6 temas (desenhados aqui, funcionam sem internet)
   ou sobre uma foto da galeria, nos formatos 1:1, 4:5 e 9:16. */
const SHARE_FORMATS = [['1:1', 1080, 1080, 'Feed quadrado'], ['4:5', 1080, 1350, 'Feed vertical'], ['9:16', 1080, 1920, 'Stories e Reels']];
const DAY_COLOR = { A: ['#d6303a', '#fff'], B: ['#2468c8', '#fff'], C: ['#f0bd2c', '#1b1e22'], D: ['#1f8a52', '#fff'] };
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/* Ferramentas de desenho. u = 1 equivale a 1 px numa imagem de 1080 px de largura. */
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
let BG_OFF = 0; // quanto a ilustração foi deslocada para baixo; o fundo cobre também essa faixa
function backdrop(c, w, h, top, bottom, glow) {
  const o = BG_OFF, g = c.createLinearGradient(0, -o, 0, h - o); g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, -o, w, h);
  const r = c.createRadialGradient(w * .7, h * .22 - o, 0, w * .7, h * .22 - o, Math.max(w, h) * .75);
  r.addColorStop(0, glow); r.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = r; c.fillRect(0, -o, w, h);
}
function dots(c, w, h, u, color) {
  c.fillStyle = color;
  for (let y = 30 * u - BG_OFF; y < h; y += 54 * u) for (let x = (Math.round(y / (54 * u)) % 2 ? 27 * u : 0); x < w; x += 54 * u) { c.beginPath(); c.arc(x, y, 2.6 * u, 0, 7); c.fill(); }
}
function steel(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#5d646c'); g.addColorStop(.35, '#e4e7ea'); g.addColorStop(.6, '#9aa1a8'); g.addColorStop(1, '#4a5057');
  return g;
}
function shade(c, x0, y0, x1, y1, color) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, color); g.addColorStop(.45, color); g.addColorStop(1, 'rgba(0,0,0,.45)');
  return g;
}
// Anilha vista de lado (retângulo arredondado), centrada em x, y
function sidePlate(c, x, y, t, hgt, color, u) {
  rr(c, x - t / 2, y - hgt / 2, t, hgt, 10 * u); c.fillStyle = color; c.fill();
  rr(c, x - t / 2, y - hgt / 2, t, hgt, 10 * u); c.fillStyle = shade(c, x - t / 2, 0, x + t / 2, 0, 'rgba(255,255,255,.18)'); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + t / 2 - 6 * u, y - hgt / 2 + 10 * u, 6 * u, hgt - 20 * u);
}
// Barra com anilhas dos dois lados, desenhada na horizontal a partir do centro
function barbell(c, len, u, plates) {
  c.fillStyle = steel(c, 0, -14 * u, 0, 14 * u); c.fillRect(-len / 2, -11 * u, len, 22 * u);
  for (const s of [-1, 1]) {
    let x = s * len * .3;
    c.fillStyle = steel(c, 0, -26 * u, 0, 26 * u); c.fillRect(x - (s > 0 ? 0 : 34 * u), -26 * u, 34 * u, 52 * u); // trava
    x += s * 34 * u;
    for (const [t, hh, col] of plates) { sidePlate(c, x + s * t / 2, 0, t, hh, col, u); x += s * (t + 6 * u); }
    c.fillStyle = steel(c, 0, -18 * u, 0, 18 * u); c.fillRect(s > 0 ? x : x - 30 * u, -18 * u, 30 * u, 36 * u); // ponta
  }
}
// Anilha vista de frente
function frontPlate(c, x, y, r, color, label, u) {
  c.save(); c.translate(x, y);
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 18 * u;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = color; c.fill(); c.shadowColor = 'transparent';
  const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill();
  c.lineWidth = r * .045; c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(0, 0, r * .9, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(0, 0, r * .52, 0, 7); c.stroke();
  // Pegadores
  c.lineCap = 'round'; c.lineWidth = r * .1; c.strokeStyle = 'rgba(10,10,12,.75)';
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3 + .55; c.beginPath(); c.arc(0, 0, r * .71, a, a + .55); c.stroke(); }
  // Miolo de aço
  c.beginPath(); c.arc(0, 0, r * .2, 0, 7); c.fillStyle = steel(c, -r * .2, -r * .2, r * .2, r * .2); c.fill();
  c.beginPath(); c.arc(0, 0, r * .1, 0, 7); c.fillStyle = '#101113'; c.fill();
  if (label) {
    c.fillStyle = 'rgba(255,255,255,.88)'; c.font = `900 ${r * .17}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, 0, -r * .36); c.font = `800 ${r * .085}px ${FONT}`; c.fillText('KG', 0, r * .37);
  }
  c.restore();
}
function dumbbell(c, len, u, color) {
  c.fillStyle = steel(c, 0, -16 * u, 0, 16 * u); c.fillRect(-len / 2, -16 * u, len, 32 * u);
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = -len * .3; x < len * .3; x += 14 * u) c.fillRect(x, -16 * u, 5 * u, 32 * u); // recartilhado
  for (const s of [-1, 1]) {
    const x = s * len * .36;
    for (const [dx, t, hh] of [[0, 56, 250], [62, 50, 220], [116, 30, 120]]) sidePlate(c, x + s * (dx + t / 2) * u, 0, t * u, hh * u, color, u);
  }
}
function kettlebell(c, r, color) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = r * .25; c.shadowOffsetY = r * .1;
  c.lineWidth = r * .26; c.strokeStyle = color; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-r * .55, -r * .55); c.bezierCurveTo(-r * .62, -r * 1.55, r * .62, -r * 1.55, r * .55, -r * .55); c.stroke();
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = color; c.fill(); c.restore();
  const g = c.createRadialGradient(-r * .4, -r * .4, r * .1, 0, 0, r * 1.05); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, -r * .62, r * .78, r * 1.24, r * .24, r * .08); c.fill();
}

// a = altura livre acima dos dados; k = escala das peças para caber nesse espaço
const unit = (u, a) => u * Math.min(1.4, Math.max(.55, a / (700 * u)));
const THEMES = [
  { nome: 'Barra', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#2a1214', '#0e0f11', 'rgba(214,48,58,.35)'); dots(c, w, h, u, 'rgba(255,255,255,.05)');
    c.save(); c.translate(w * .5, a * .5); c.rotate(-.2);
    barbell(c, 1020 * u, k, [[64 * k, 470 * k, '#d6303a'], [60 * k, 470 * k, '#d6303a'], [52 * k, 400 * k, '#2468c8'], [40 * k, 290 * k, '#f0bd2c']]);
    c.restore();
  } },
  { nome: 'Halteres', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#10192a', '#0c0e12', 'rgba(36,104,200,.4)'); dots(c, w, h, u, 'rgba(255,255,255,.05)');
    c.save(); c.translate(w * .38, a * .36); c.rotate(.42); dumbbell(c, 720 * k, k, '#2a2f36'); c.restore();
    c.save(); c.translate(w * .62, a * .62); c.rotate(-.3); dumbbell(c, 720 * k, k, '#2468c8'); c.restore();
  } },
  { nome: 'Anilhas', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#251f0e', '#0e0f11', 'rgba(240,189,44,.3)'); dots(c, w, h, u, 'rgba(255,255,255,.05)');
    frontPlate(c, w * .2, a * .24, 300 * k, '#2a2f36', '10', k);
    frontPlate(c, w * .8, a * .5, 430 * k, '#e0a91f', '20', k);
    frontPlate(c, w * .3, a * .84, 210 * k, '#d6303a', '25', k);
  } },
  { nome: 'Kettlebell', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#0f2218', '#0c0e10', 'rgba(31,138,82,.4)'); dots(c, w, h, u, 'rgba(255,255,255,.05)');
    c.save(); c.translate(w * .27, a * .7); kettlebell(c, 150 * k, '#2a2f36'); c.restore();
    c.save(); c.translate(w * .63, a * .6); kettlebell(c, 230 * k, '#1f8a52'); c.restore();
  } },
  { nome: 'Rack', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#1d2026', '#0c0d10', 'rgba(200,210,220,.18)'); dots(c, w, h, u, 'rgba(255,255,255,.04)');
    const top = a * .08, foot = a * .97, barY = top + (foot - top) * .42;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, foot, w, 14 * k);
    for (const x of [w * .27, w * .73]) {
      c.fillStyle = steel(c, x - 26 * k, 0, x + 26 * k, 0); c.fillRect(x - 26 * k, top, 52 * k, foot - top);
      c.fillStyle = '#0d0e10'; for (let y = top + 40 * k; y < foot - 30 * k; y += 46 * k) { c.beginPath(); c.arc(x, y, 7 * k, 0, 7); c.fill(); }
      c.fillStyle = '#3a4048'; c.fillRect(x - 60 * k, foot - 18 * k, 120 * k, 18 * k);
      c.fillStyle = '#d6303a'; rr(c, x - 40 * k, barY + 8 * k, 80 * k, 26 * k, 6 * k); c.fill(); // apoio da barra
    }
    c.fillStyle = steel(c, 0, top, 0, top + 40 * k); c.fillRect(w * .27 - 26 * k, top, w * .46 + 52 * k, 36 * k);
    c.save(); c.translate(w * .5, barY); barbell(c, 1120 * u, k, [[60 * k, 420 * k, '#d6303a'], [56 * k, 420 * k, '#d6303a'], [44 * k, 300 * k, '#f0bd2c']]); c.restore();
  } },
  { nome: 'Aparelho', draw(c, w, h, u, a) {
    const k = unit(u, a);
    backdrop(c, w, h, '#24160d', '#0d0e10', 'rgba(232,120,52,.35)'); dots(c, w, h, u, 'rgba(255,255,255,.05)');
    const cx = w * .5, top = a * .06, bottom = a * .97, pw = 380 * k;
    // Torre, roldana e cabo
    c.fillStyle = '#2a2f36'; c.fillRect(cx - pw / 2 - 70 * k, top, 30 * k, bottom - top); c.fillRect(cx + pw / 2 + 40 * k, top, 30 * k, bottom - top);
    c.fillRect(cx - pw / 2 - 70 * k, top, pw + 140 * k, 32 * k);
    c.beginPath(); c.arc(cx, top + 90 * k, 52 * k, 0, 7); c.fillStyle = steel(c, cx - 52 * k, 0, cx + 52 * k, 0); c.fill();
    c.beginPath(); c.arc(cx, top + 90 * k, 14 * k, 0, 7); c.fillStyle = '#101113'; c.fill();
    const stackTop = top + (bottom - top) * .4;
    c.strokeStyle = '#c9ced3'; c.lineWidth = 6 * k; c.beginPath(); c.moveTo(cx, top + 142 * k); c.lineTo(cx, stackTop); c.stroke();
    c.beginPath(); c.moveTo(cx + 52 * k, top + 90 * k); c.lineTo(w + 20 * k, top + 300 * k); c.stroke();
    // Guias e pilha de placas
    c.fillStyle = steel(c, 0, 0, 12 * k, 0);
    for (const x of [cx - pw * .32, cx + pw * .32]) c.fillRect(x - 6 * k, top + 150 * k, 12 * k, bottom - top - 150 * k);
    const n = 9, ph = (bottom - stackTop - 10 * k) / n;
    for (let i = 0; i < n; i++) {
      const y = stackTop + i * ph;
      rr(c, cx - pw / 2, y, pw, ph - 6 * k, 6 * k); c.fillStyle = i < 4 ? '#e87834' : '#3a4048'; c.fill();
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(cx - pw / 2, y + ph - 14 * k, pw, 8 * k);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = `800 ${ph * .45}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(String((i + 1) * 5), cx - pw / 2 + 20 * k, y + (ph - 6 * k) / 2);
    }
    c.textBaseline = 'alphabetic';
    c.beginPath(); c.arc(cx + pw * .18, stackTop + ph * 3.5, 16 * k, 0, 7); c.fillStyle = steel(c, 0, 0, 30 * k, 30 * k); c.fill(); // pino
    c.fillStyle = '#c9ced3'; c.fillRect(cx + pw * .18, stackTop + ph * 3.5 - 5 * k, 80 * k, 10 * k);
  } }
];

/* Dados do treino que vão na imagem */
function shareData(h) {
  const groups = [];
  for (const i of h.itens) { const g = GROUPS[exById(i.ex).grupo]; if (g && !groups.includes(g)) groups.push(g); }
  const sets = h.itens.reduce((n, i) => n + i.sets.length, 0);
  const stats = [[fmt(h.min), h.min >= 1.5 ? 'minutos' : 'minuto'], [fmt(h.itens.length), h.itens.length === 1 ? 'atividade' : 'atividades'], [fmt(sets), sets === 1 ? 'série' : 'séries']];
  if (h.kcal >= 1) stats.unshift([fmt(h.kcal), 'kcal']);
  const date = new Date(h.start).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return { groups, stats, date: date[0].toUpperCase() + date.slice(1) };
}
function fitFont(c, text, weight, size, max) {
  c.font = `${weight} ${size}px ${FONT}`;
  const k = Math.min(1, max / c.measureText(text).width);
  return (c.font = `${weight} ${Math.floor(size * k)}px ${FONT}`), Math.floor(size * k);
}
// Escreve o bloco de dados de baixo para cima e devolve onde ele começa. Com paint = false só mede.
function dataBlock(c, w, hh, u, t, h, d, paint) {
  const pad = 80 * u, story = hh > w * 1.5, [dayBg, dayFg] = DAY_COLOR[h.day] || DAY_COLOR.A, z = u * t;
  const P = f => paint && f();
  let y = hh - pad - (story ? 170 * u : 0); // nos Stories, deixa livre a área da caixa de resposta
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  // Grupos musculares
  c.font = `650 ${36 * z}px ${FONT}`;
  const lines = []; let line = '';
  for (const g of d.groups) { const s = line ? `${line}  ·  ${g}` : g; if (c.measureText(s).width > w - pad * 2 && line) { lines.push(line); line = g; } else line = s; }
  if (line) lines.push(line);
  for (const l of lines.slice(0, 2).reverse()) { P(() => { c.font = `650 ${36 * z}px ${FONT}`; c.fillStyle = 'rgba(241,242,240,.92)'; c.fillText(l, pad, y); }); y -= 52 * z; }
  P(() => { c.fillStyle = '#aab1b9'; c.font = `800 ${24 * z}px ${FONT}`; if ('letterSpacing' in c) c.letterSpacing = `${3 * z}px`; c.fillText('GRUPOS MUSCULARES', pad, y); if ('letterSpacing' in c) c.letterSpacing = '0px'; });
  y -= 60 * z;
  P(() => { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(pad, y, w - pad * 2, 2 * u); }); y -= 54 * z;
  // Números
  const colW = (w - pad * 2) / d.stats.length;
  P(() => d.stats.forEach(([v, l], i) => {
    const x = pad + i * colW;
    c.fillStyle = '#aab1b9'; c.font = `650 ${30 * z}px ${FONT}`; c.fillText(l, x, y);
    c.fillStyle = '#fff'; fitFont(c, v, 850, 92 * z, colW - 24 * u); c.fillText(v, x, y - 44 * z);
  }));
  y -= (44 + 92 + 34) * z;
  P(() => { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(pad, y, w - pad * 2, 2 * u); }); y -= 56 * z;
  // Data
  P(() => { c.fillStyle = '#aab1b9'; fitFont(c, d.date, 600, 34 * z, w - pad * 2); c.fillText(d.date, pad, y); }); y -= 66 * z;
  // Letra e nome do treino
  const badge = 96 * z;
  P(() => {
    const fs = fitFont(c, h.nome, 850, 76 * z, w - pad * 2 - badge - 28 * z);
    c.fillStyle = '#fff'; c.fillText(h.nome, pad + badge + 28 * z, y - badge / 2 + fs * .36);
    c.beginPath(); c.arc(pad + badge / 2, y - badge / 2, badge / 2, 0, 7); c.fillStyle = dayBg; c.fill();
    c.lineWidth = 6 * z; c.strokeStyle = 'rgba(255,255,255,.22)'; c.stroke();
    c.fillStyle = dayFg; c.font = `900 ${50 * z}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(h.day, pad + badge / 2, y - badge / 2 + 3 * z); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  });
  y -= badge;
  if (h.prs?.length) {
    y -= 34 * z;
    P(() => {
      const s = h.prs.length === 1 ? 'NOVO RECORDE DE CARGA' : `${h.prs.length} NOVOS RECORDES DE CARGA`;
      c.font = `850 ${26 * z}px ${FONT}`; const tw = c.measureText(s).width + 44 * z;
      rr(c, pad, y - 56 * z, tw, 56 * z, 28 * z); c.fillStyle = '#58c98b'; c.fill();
      c.fillStyle = '#0d1f15'; c.fillText(s, pad + 22 * z, y - 19 * z);
    });
    y -= 56 * z;
  }
  return y;
}
function drawShare(cv, h, bg, photo) {
  const [, w, hh] = SHARE_FORMATS.find(f => f[0] === share.fmt);
  cv.width = w; cv.height = hh;
  const c = cv.getContext('2d'), u = w / 1080, d = shareData(h), t = hh <= w ? .76 : hh < w * 1.5 ? .9 : 1;
  const textTop = dataBlock(c, w, hh, u, t, h, d, false), story = hh > w * 1.5;
  const brandY = 80 * u + 30 * u + (story ? 90 * u : 0); // Stories: o nome do perfil fica por cima do topo
  const art = Math.max(260 * u, textTop - brandY + 120 * u); // a ilustração continua um pouco por trás do escurecido
  if (bg === 'foto' && photo) {
    const k = Math.max(w / photo.width, hh / photo.height), pw = photo.width * k, ph = photo.height * k;
    c.drawImage(photo, (w - pw) / 2, (hh - ph) / 2, pw, ph);
  } else {
    BG_OFF = brandY + 20 * u; c.save(); c.translate(0, BG_OFF); THEMES[bg].draw(c, w, hh, u, art); c.restore(); BG_OFF = 0;
  }
  // Escurece atrás do texto para ler bem em qualquer fundo
  const g0 = textTop - 200 * u, g = c.createLinearGradient(0, g0, 0, hh);
  g.addColorStop(0, 'rgba(10,11,13,0)'); g.addColorStop(Math.min(.9, 230 * u / (hh - g0)), 'rgba(10,11,13,.86)'); g.addColorStop(1, 'rgba(10,11,13,.96)');
  c.fillStyle = g; c.fillRect(0, g0, w, hh - g0);
  const tg = c.createLinearGradient(0, 0, 0, brandY + 120 * u); tg.addColorStop(0, 'rgba(10,11,13,.6)'); tg.addColorStop(1, 'rgba(10,11,13,0)');
  c.fillStyle = tg; c.fillRect(0, 0, w, brandY + 120 * u);
  // Marca
  c.fillStyle = '#fff'; c.font = `850 ${34 * u}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = `${4 * u}px`;
  c.fillText('MINHA SÉRIE', 80 * u, brandY);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  dataBlock(c, w, hh, u, t, h, d, true);
}

/* Painel de compartilhamento */
const share = { id: null, fmt: '4:5', bg: 0, photo: null, blob: null, n: 0 };
function sharePrompt(id) {
  const h = state.history.find(x => x.id === id); if (!h) return;
  const d = shareData(h);
  sheet('Treino concluído', `<div class="stats num panel">${d.stats.slice(0, 3).map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    ${h.prs?.length ? `<p><b>Nova melhor carga:</b> ${h.prs.map(x => esc(exById(x).nome)).join(', ')}.</p>` : ''}
    <div class="stack" style="gap:6px"><h2>Quer compartilhar esse treino?</h2><p class="muted">Crie uma imagem com data, calorias, duração, atividades e grupos musculares para postar nas redes sociais.</p></div>
    <div class="two"><button class="btn" data-act="hist" data-v="${h.id}">Agora não</button><button class="btn main" data-act="share" data-v="${h.id}">Sim, compartilhar</button></div>`);
  $('#sheet').dataset.day = h.day;
}
function shareSheet(id) {
  const h = state.history.find(x => x.id === id); if (!h) return;
  if (share.id !== id) Object.assign(share, { id, bg: share.bg === 'foto' ? 0 : share.bg, photo: null });
  sheet('Compartilhar treino', `<div class="share-preview" data-fmt="${share.fmt}"><canvas id="share-canvas" role="img" aria-label="Prévia da imagem do treino"></canvas></div>
    <div class="field muted">Formato<div class="seg" id="share-fmt">${SHARE_FORMATS.map(([k, , , n]) => `<button data-act="share-fmt" data-v="${k}" aria-pressed="${share.fmt === k}"><b>${k}</b><br><span class="muted" style="font-size:12px">${n}</span></button>`).join('')}</div></div>
    <div class="field muted">Fundo<div class="share-bgs" id="share-bgs">${THEMES.map((t, i) => `<button class="share-bg" data-act="share-bg" data-v="${i}" aria-pressed="${share.bg === i}" aria-label="Tema ${t.nome}"><canvas width="108" height="135" data-thumb="${i}"></canvas><span>${t.nome}</span></button>`).join('')}
      <button class="share-bg" data-act="share-photo" aria-pressed="${share.bg === 'foto'}" aria-label="Escolher foto da galeria"><span class="share-gal" id="share-gal">${share.photo ? '' : ICON.plus}</span><span>Galeria</span></button></div></div>
    <div class="two"><button class="btn" data-act="share-save" disabled>Salvar imagem</button><button class="btn main" data-act="share-go" disabled>Compartilhar</button></div>`);
  $('#sheet').dataset.day = h.day;
  document.querySelectorAll('[data-thumb]').forEach(cv => { const x = cv.getContext('2d'); THEMES[cv.dataset.thumb].draw(x, cv.width, cv.height, cv.width / 1080, cv.height) });
  if (share.photo) galleryThumb();
  shareRender();
}
function galleryThumb() {
  const el = $('#share-gal'); if (!el) return;
  el.innerHTML = '<canvas width="108" height="135"></canvas>';
  const cv = el.firstChild, c = cv.getContext('2d'), p = share.photo, k = Math.max(cv.width / p.width, cv.height / p.height);
  c.drawImage(p, (cv.width - p.width * k) / 2, (cv.height - p.height * k) / 2, p.width * k, p.height * k);
}
function shareRender() {
  const cv = $('#share-canvas'), h = state.history.find(x => x.id === share.id); if (!cv || !h) return;
  drawShare(cv, h, share.bg, share.photo);
  cv.parentElement.dataset.fmt = share.fmt;
  const n = ++share.n; share.blob = null;
  document.querySelectorAll('[data-act="share-go"],[data-act="share-save"]').forEach(b => b.disabled = true);
  // A imagem fica pronta antes do toque, porque alguns celulares só abrem o compartilhamento logo após o toque
  cv.toBlob(b => {
    if (n !== share.n || !b) return; share.blob = b;
    document.querySelectorAll('[data-act="share-go"],[data-act="share-save"]').forEach(x => x.disabled = false);
  }, 'image/jpeg', .92);
}
function shareFile() {
  const h = state.history.find(x => x.id === share.id);
  return new File([share.blob], `minha-serie-treino-${h.day}-${new Date(h.start).toLocaleDateString('sv-SE')}-${share.fmt.replace(':', 'x')}.jpg`, { type: 'image/jpeg' });
}
function saveShare() {
  const f = shareFile(), a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast('Imagem salva.');
}
async function goShare() {
  if (!share.blob) return;
  const f = shareFile();
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  saveShare(); toast('Este navegador não abre o compartilhamento. A imagem foi salva para você postar.');
}
async function loadSharePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    // Reduz fotos grandes para a montagem ficar rápida
    const k = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    share.photo = cv; share.bg = 'foto';
    document.querySelectorAll('.share-bg').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === 'share-photo'));
    galleryThumb(); shareRender();
  } catch { toast('Não foi possível usar esta imagem. Tente outra.'); }
  finally { URL.revokeObjectURL(url); }
}

Object.assign(ACT, {
  share: v => shareSheet(v),
  'share-fmt': v => { share.fmt = v; document.querySelectorAll('#share-fmt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); shareRender(); },
  'share-bg': v => { share.bg = +v; document.querySelectorAll('.share-bg').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); shareRender(); },
  'share-photo': () => share.photo && share.bg !== 'foto' ? ACT['share-use-photo']() : $('#share-input').click(),
  'share-use-photo': () => { share.bg = 'foto'; document.querySelectorAll('.share-bg').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === 'share-photo')); shareRender(); },
  'share-save': saveShare, 'share-go': () => goShare()
});
$('#share-input').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) loadSharePhoto(f); });
