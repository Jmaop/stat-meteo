import type { Granularity, Result } from './weather';

const COLORS = ['#ffb000', '#4cc9f0', '#80ed99', '#ff6b6b', '#c77dff', '#f8f272', '#ff9e5e', '#5eead4', '#f78fb3', '#a3a3ff'];
const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f = (v: number | null): string => (v === null ? '–' : fmt.format(v));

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

function chart(r: Result, g: Granularity): string {
  const W = 680, H = 320, L = 44, R = 12, T = 12, B = 30;
  const all: number[] = [];
  for (const y of r.years) for (const c of r.data[y]) {
    if (c.min !== null) all.push(c.min);
    if (c.max !== null) all.push(c.max);
  }
  if (all.length === 0) return '<p class="vide">Aucune donnée pour cette période.</p>';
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
  r.labels.forEach((lab, i) => {
    const show = g === 'month' ? true : g === 'week' ? i % 4 === 0 : lab.startsWith('1 ');
    if (!show) return;
    const text = g === 'day' ? lab.slice(2) : lab;
    s += `<text class="ax" x="${x(i)}" y="${H - 10}" text-anchor="middle">${text}</text>`;
  });
  r.years.forEach((yr, k) => {
    const c = COLORS[k % COLORS.length];
    const cells = r.data[yr];
    s += `<path d="${linePath(cells.map((v) => v.max), x, y)}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="${linePath(cells.map((v) => v.min), x, y)}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>`;
  });
  return s + '</svg>';
}

function table(r: Result): string {
  let t = '<div class="scroll"><table><thead><tr><th rowspan="2" scope="col">Période</th>';
  r.years.forEach((yr, k) => {
    t += `<th colspan="2" scope="colgroup" style="--c:${COLORS[k % COLORS.length]}">${yr}</th>`;
  });
  t += '</tr><tr>';
  r.years.forEach(() => { t += '<th scope="col">Mini</th><th scope="col">Maxi</th>'; });
  t += '</tr></thead><tbody>';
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

export function renderResult(el: HTMLElement, r: Result, g: Granularity): void {
  const legend = r.years
    .map((yr, k) => `<span class="chip"><i style="background:${COLORS[k % COLORS.length]}"></i>${yr}</span>`)
    .join('');
  const note = r.incomplete ? '<p class="note">Les derniers jours de la période ne sont pas encore disponibles.</p>' : '';
  el.innerHTML =
    `<h2>${r.place.label}</h2>` +
    `<div class="legend">${legend}<span class="key">trait plein : maxi · pointillé : mini</span></div>` +
    `<div class="chart">${chart(r, g)}</div>${note}` +
    `<h3>Détail</h3>${table(r)}` +
    '<p class="note">Données de réanalyse (ERA5) sur une grille d’environ 10 km : elles peuvent différer de quelques degrés des relevés d’une station. Semaines de 7 jours à partir du 1er janvier.</p>';
  el.hidden = false;
}
