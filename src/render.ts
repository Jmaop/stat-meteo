import type { Granularity, Result } from './weather';

export type Metric = 'temp' | 'rain';

const COLORS = ['#ffb000', '#4cc9f0', '#80ed99', '#ff6b6b', '#c77dff', '#f8f272', '#ff9e5e', '#5eead4', '#f78fb3', '#a3a3ff'];
const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f = (v: number | null): string => (v === null ? '–' : fmt.format(v));
let W = 680, H = 400;
const L = 50, R = 14, T = 28, B = 38;

function linePath(values: (number | null)[], x: (i: number) => number, y: (v: number) => number): string {
  let d = '';
  let pen = false;
  values.forEach((v, i) => {
    if (v === null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

function xTicks(r: Result, g: Granularity, pos: (i: number) => number): string {
  let s = '';
  r.labels.forEach((lab, i) => {
    const narrow = W < 520;
    const show = g === 'month' ? true : g === 'week' ? i % (narrow ? 8 : 4) === 0 : lab.startsWith('1 ');
    if (!show) return;
    const name = g === 'day' ? lab.slice(2) : lab;
    const text = narrow && g !== 'week' ? name[0].toUpperCase() : name;
    s += `<text class="ax" x="${pos(i).toFixed(1)}" y="${H - 12}" text-anchor="middle">${text}</text>`;
  });
  return s;
}

interface Mark { x: number; y: number; text: string; color: string }

// Point + valeur sur le sommet de chaque courbe ; les étiquettes qui se chevauchent sont décalées.
function marks(list: Mark[]): string {
  const placed: { x: number; y: number }[] = [];
  let s = '';
  for (const m of [...list].sort((a, b) => a.x - b.x)) {
    const lx = Math.min(Math.max(m.x, L + 24), W - R - 24);
    let ly = m.y - 11;
    for (let i = 0; i < 12 && placed.some((p) => Math.abs(p.x - lx) < 48 && Math.abs(p.y - ly) < 15); i++) ly -= 15;
    if (ly < 12) ly = m.y + 22;
    placed.push({ x: lx, y: ly });
    s += `<circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="5" fill="${m.color}" stroke="#11151a" stroke-width="2"/>`;
    s += `<text class="val" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${m.color}" text-anchor="middle">${m.text}</text>`;
  }
  return s;
}

const EMPTY = '<p class="vide">Aucune donnée pour cette période.</p>';

function chartTemp(r: Result, g: Granularity): string {
  const all: number[] = [];
  for (const yr of r.years) for (const c of r.data[yr]) {
    if (c.min !== null) all.push(c.min);
    if (c.max !== null) all.push(c.max);
  }
  if (all.length === 0) return EMPTY;
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const n = r.labels.length;
  const x = (i: number): number => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number): number => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);

  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbes des températures mini et maxi par année">`;
  for (let t = lo; t <= hi; t += 5) {
    s += `<line class="grid${t === 0 ? ' zero' : ''}" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`;
    s += `<text class="ax" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${t}°</text>`;
  }
  s += xTicks(r, g, x);
  r.years.forEach((yr, k) => {
    const c = COLORS[k % COLORS.length];
    const cells = r.data[yr];
    s += `<path d="${linePath(cells.map((v) => v.max), x, y)}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="${linePath(cells.map((v) => v.min), x, y)}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>`;
  });
  const peaks: Mark[] = [];
  r.years.forEach((yr, k) => {
    let bi = -1, bv = -Infinity;
    r.data[yr].forEach((c, i) => { if (c.max !== null && c.max > bv) { bv = c.max; bi = i; } });
    if (bi >= 0) peaks.push({ x: x(bi), y: y(bv), text: `${f(bv)}°`, color: COLORS[k % COLORS.length] });
  });
  return s + marks(peaks) + '</svg>';
}

function chartRain(r: Result, g: Granularity): string {
  const vals: number[] = [];
  for (const yr of r.years) for (const c of r.data[yr]) if (c.rain !== null) vals.push(c.rain);
  if (vals.length === 0) return EMPTY;
  const maxV = Math.max(...vals, 1);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => maxV / s <= 6) ?? 500;
  const hi = Math.ceil(maxV / step) * step;
  const n = r.labels.length;
  const slot = (W - L - R) / n;
  const group = slot * 0.8;
  const bw = Math.max(group / r.years.length, 0.6);
  const y = (v: number): number => T + (1 - v / hi) * (H - T - B);

  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pluie cumulée par période et par année">`;
  for (let t = 0; t <= hi; t += step) {
    s += `<line class="grid${t === 0 ? ' zero' : ''}" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`;
    s += `<text class="ax" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
  }
  s += xTicks(r, g, (i) => L + i * slot + slot / 2);
  const peaks: Mark[] = [];
  r.years.forEach((yr, k) => {
    const c = COLORS[k % COLORS.length];
    let bi = -1, bv = 0;
    r.data[yr].forEach((cell, i) => {
      if (!cell.rain || cell.rain <= 0) return;
      const x0 = L + i * slot + (slot - group) / 2 + k * bw;
      s += `<rect x="${x0.toFixed(1)}" y="${y(cell.rain).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(cell.rain)).toFixed(1)}" fill="${c}"/>`;
      if (cell.rain > bv) { bv = cell.rain; bi = i; }
    });
    if (bi >= 0) peaks.push({ x: L + bi * slot + (slot - group) / 2 + k * bw + bw / 2, y: y(bv), text: f(bv), color: c });
  });
  return s + marks(peaks) + '</svg>';
}

function head(r: Result, cols: string[]): string {
  let t = '<div class="scroll"><table><thead><tr><th rowspan="2" scope="col">Période</th>';
  r.years.forEach((yr, k) => {
    t += `<th colspan="${cols.length}" scope="colgroup" style="--c:${COLORS[k % COLORS.length]}">${yr}</th>`;
  });
  t += '</tr><tr>';
  r.years.forEach(() => { t += cols.map((c) => `<th scope="col">${c}</th>`).join(''); });
  return t + '</tr></thead>';
}

function tableTemp(r: Result): string {
  let t = head(r, ['Mini', 'Maxi']) + '<tbody>';
  r.labels.forEach((lab, i) => {
    t += `<tr><th scope="row">${lab}</th>`;
    for (const yr of r.years) {
      const c = r.data[yr][i];
      t += `<td>${f(c.min)}</td><td>${f(c.max)}</td>`;
    }
    t += '</tr>';
  });
  return t + '</tbody></table></div>';
}

function tableRain(r: Result): string {
  let t = head(r, ['mm']) + '<tbody>';
  r.labels.forEach((lab, i) => {
    t += `<tr><th scope="row">${lab}</th>`;
    for (const yr of r.years) t += `<td>${f(r.data[yr][i].rain)}</td>`;
    t += '</tr>';
  });
  t += '</tbody><tfoot><tr><th scope="row">Total</th>';
  for (const yr of r.years) {
    const cells = r.data[yr].filter((c) => c.rain !== null);
    t += `<td>${cells.length ? f(cells.reduce((a, c) => a + (c.rain ?? 0), 0)) : '–'}</td>`;
  }
  return t + '</tr></tfoot></table></div>';
}

export function chartSvg(r: Result, g: Granularity, m: Metric, w: number, h: number): string {
  W = w;
  H = h;
  return m === 'temp' ? chartTemp(r, g) : chartRain(r, g);
}

export function legendHtml(r: Result, m: Metric): string {
  const chips = r.years
    .map((yr, k) => `<span class="chip"><i style="background:${COLORS[k % COLORS.length]}"></i>${yr}</span>`)
    .join('');
  const key =
    m === 'temp'
      ? 'trait plein : maxi · pointillé : mini · point : valeur la plus haute'
      : 'pluie cumulée par période, en mm · point : valeur la plus haute';
  return `${chips}<span class="key">${key}</span>`;
}

export function renderResult(el: HTMLElement, r: Result, g: Granularity, m: Metric): void {
  el.hidden = false;
  // Le graphique est dessiné à la taille réelle de l'écran pour que le texte reste lisible.
  const w = Math.max(280, Math.min(900, Math.round(el.clientWidth - 42)));
  const h = Math.max(260, Math.min(420, Math.round(w * 0.65)));
  const note = r.incomplete ? '<p class="note">Les derniers jours de la période ne sont pas encore disponibles.</p>' : '';
  el.innerHTML =
    `<div class="rhead"><h2>${r.place.label}</h2><button type="button" id="agrandir">Agrandir (paysage)</button></div>` +
    `<div class="legend">${legendHtml(r, m)}</div>` +
    `<div class="chart">${chartSvg(r, g, m, w, h)}</div>${note}` +
    `<h3>Détail</h3>${m === 'temp' ? tableTemp(r) : tableRain(r)}` +
    '<p class="note">Données de réanalyse (ERA5) sur une grille d’environ 10 km : elles peuvent différer de quelques degrés ou de quelques millimètres des relevés d’une station. Semaines de 7 jours à partir du 1er janvier.</p>';
}
