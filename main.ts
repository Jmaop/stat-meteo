import './style.css';
import { initPwa } from './pwa';
import { CANEJAN, loadResult, validateYears, type Granularity, type Place, type Result } from './weather';
import { chartSvg, legendHtml, renderResult, type Metric } from './render';

initPwa();

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const y1El = $<HTMLInputElement>('y1');
const y2El = $<HTMLInputElement>('y2');
const goBtn = $<HTMLButtonElement>('go');
const statut = $('statut');
const out = $('resultat');

const now = new Date().getFullYear();
y2El.value = String(now - 1);
y1El.value = String(now - 3);
y1El.max = y2El.max = String(now);

let place: Place = CANEJAN;
let gran: Granularity = 'month';
let metric: Metric = 'temp';
let last: Result | null = null;
let lastWidth = 0;

function setStatus(text: string, error = false): void {
  statut.textContent = text;
  statut.classList.toggle('erreur', error);
}

function setPressed(groupId: string, value: string): void {
  document.querySelectorAll<HTMLButtonElement>(`#${groupId} button`).forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.v === value))
  );
}

async function run(): Promise<void> {
  const y1 = Number(y1El.value);
  const y2 = Number(y2El.value);
  const err = validateYears(y1, y2);
  if (err) return setStatus(err, true);
  setStatus('Chargement des données…');
  goBtn.disabled = true;
  try {
    const r = await loadResult(place, y1, y2, gran);
    last = r;
    renderResult(out, r, gran, metric);
    lastWidth = out.clientWidth;
    setStatus(`${place.label} · ${y1}–${y2}`);
  } catch (e) {
    out.hidden = true;
    setStatus(e instanceof Error ? e.message : 'Une erreur est survenue.', true);
  } finally {
    goBtn.disabled = false;
  }
}

function locate(): void {
  if (!('geolocation' in navigator)) {
    setPressed('seg-lieu', 'home');
    return setStatus('La géolocalisation n’est pas disponible sur cet appareil.', true);
  }
  setStatus('Recherche de ta position…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(2));
      const lon = Number(pos.coords.longitude.toFixed(2));
      place = { label: `Ma position (${lat.toFixed(2)}, ${lon.toFixed(2)})`, lat, lon };
      setPressed('seg-lieu', 'me');
      interface Orientation { lock?: (o: string) => Promise<void>; unlock?: () => void }
const orientation = (): Orientation => screen.orientation as unknown as Orientation;
let overlay: HTMLElement | null = null;

function drawOverlay(): void {
  if (!overlay || !last) return;
  const box = overlay.querySelector<HTMLElement>('.plein-chart')!;
  box.innerHTML = chartSvg(last, gran, metric, Math.max(280, box.clientWidth), Math.max(200, box.clientHeight));
  overlay.querySelector<HTMLElement>('.hint')!.hidden = window.innerWidth >= window.innerHeight;
}

function closeFull(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  try { orientation().unlock?.(); } catch { /* non pris en charge */ }
  overlay?.remove();
  overlay = null;
}

async function openFull(): Promise<void> {
  if (!last || overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'plein';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Graphique en grand');
  overlay.innerHTML =
    `<div class="plein-bar"><div class="legend">${legendHtml(last, metric)}</div><button type="button" class="fermer">Fermer</button></div>` +
    '<p class="hint" hidden>Tourne ton téléphone en mode paysage pour agrandir le graphique.</p>' +
    '<div class="plein-chart"></div>';
  document.body.append(overlay);
  overlay.querySelector('.fermer')!.addEventListener('click', closeFull);
  drawOverlay();
  // Plein écran et verrouillage en paysage : pris en charge surtout sur Android.
  try { await overlay.requestFullscreen?.(); } catch { /* refusé ou absent */ }
  try { await orientation().lock?.('landscape'); } catch { /* iOS : rotation manuelle */ }
  drawOverlay();
}

out.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#agrandir')) void openFull();
});
document.addEventListener('fullscreenchange', () => {
  if (overlay && !document.fullscreenElement) closeFull();
  else drawOverlay();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay) closeFull();
});

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (overlay) return drawOverlay();
    if (!last || out.hidden || out.clientWidth === lastWidth) return;
    renderResult(out, last, gran, metric);
    lastWidth = out.clientWidth;
  }, 200);
});

void run();
    },
    (e) => {
      place = CANEJAN;
      setPressed('seg-lieu', 'home');
      setStatus(
        e.code === e.PERMISSION_DENIED
          ? 'Accès à la position refusé. Autorise-le dans les réglages du navigateur.'
          : 'Position introuvable. Réessaie.',
        true
      );
    },
    { timeout: 10_000, maximumAge: 600_000 }
  );
}

document.querySelectorAll<HTMLButtonElement>('#seg-lieu button').forEach((b) =>
  b.addEventListener('click', () => {
    if (b.dataset.v === 'me') return locate();
    place = CANEJAN;
    setPressed('seg-lieu', 'home');
    interface Orientation { lock?: (o: string) => Promise<void>; unlock?: () => void }
const orientation = (): Orientation => screen.orientation as unknown as Orientation;
let overlay: HTMLElement | null = null;

function drawOverlay(): void {
  if (!overlay || !last) return;
  const box = overlay.querySelector<HTMLElement>('.plein-chart')!;
  box.innerHTML = chartSvg(last, gran, metric, Math.max(280, box.clientWidth), Math.max(200, box.clientHeight));
  overlay.querySelector<HTMLElement>('.hint')!.hidden = window.innerWidth >= window.innerHeight;
}

function closeFull(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  try { orientation().unlock?.(); } catch { /* non pris en charge */ }
  overlay?.remove();
  overlay = null;
}

async function openFull(): Promise<void> {
  if (!last || overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'plein';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Graphique en grand');
  overlay.innerHTML =
    `<div class="plein-bar"><div class="legend">${legendHtml(last, metric)}</div><button type="button" class="fermer">Fermer</button></div>` +
    '<p class="hint" hidden>Tourne ton téléphone en mode paysage pour agrandir le graphique.</p>' +
    '<div class="plein-chart"></div>';
  document.body.append(overlay);
  overlay.querySelector('.fermer')!.addEventListener('click', closeFull);
  drawOverlay();
  // Plein écran et verrouillage en paysage : pris en charge surtout sur Android.
  try { await overlay.requestFullscreen?.(); } catch { /* refusé ou absent */ }
  try { await orientation().lock?.('landscape'); } catch { /* iOS : rotation manuelle */ }
  drawOverlay();
}

out.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#agrandir')) void openFull();
});
document.addEventListener('fullscreenchange', () => {
  if (overlay && !document.fullscreenElement) closeFull();
  else drawOverlay();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay) closeFull();
});

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (overlay) return drawOverlay();
    if (!last || out.hidden || out.clientWidth === lastWidth) return;
    renderResult(out, last, gran, metric);
    lastWidth = out.clientWidth;
  }, 200);
});

void run();
  })
);
document.querySelectorAll<HTMLButtonElement>('#seg-pas button').forEach((b) =>
  b.addEventListener('click', () => {
    gran = b.dataset.v as Granularity;
    setPressed('seg-pas', gran);
    interface Orientation { lock?: (o: string) => Promise<void>; unlock?: () => void }
const orientation = (): Orientation => screen.orientation as unknown as Orientation;
let overlay: HTMLElement | null = null;

function drawOverlay(): void {
  if (!overlay || !last) return;
  const box = overlay.querySelector<HTMLElement>('.plein-chart')!;
  box.innerHTML = chartSvg(last, gran, metric, Math.max(280, box.clientWidth), Math.max(200, box.clientHeight));
  overlay.querySelector<HTMLElement>('.hint')!.hidden = window.innerWidth >= window.innerHeight;
}

function closeFull(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  try { orientation().unlock?.(); } catch { /* non pris en charge */ }
  overlay?.remove();
  overlay = null;
}

async function openFull(): Promise<void> {
  if (!last || overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'plein';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Graphique en grand');
  overlay.innerHTML =
    `<div class="plein-bar"><div class="legend">${legendHtml(last, metric)}</div><button type="button" class="fermer">Fermer</button></div>` +
    '<p class="hint" hidden>Tourne ton téléphone en mode paysage pour agrandir le graphique.</p>' +
    '<div class="plein-chart"></div>';
  document.body.append(overlay);
  overlay.querySelector('.fermer')!.addEventListener('click', closeFull);
  drawOverlay();
  // Plein écran et verrouillage en paysage : pris en charge surtout sur Android.
  try { await overlay.requestFullscreen?.(); } catch { /* refusé ou absent */ }
  try { await orientation().lock?.('landscape'); } catch { /* iOS : rotation manuelle */ }
  drawOverlay();
}

out.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#agrandir')) void openFull();
});
document.addEventListener('fullscreenchange', () => {
  if (overlay && !document.fullscreenElement) closeFull();
  else drawOverlay();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay) closeFull();
});

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (overlay) return drawOverlay();
    if (!last || out.hidden || out.clientWidth === lastWidth) return;
    renderResult(out, last, gran, metric);
    lastWidth = out.clientWidth;
  }, 200);
});

void run();
  })
);
document.querySelectorAll<HTMLButtonElement>('#seg-donnees button').forEach((b) =>
  b.addEventListener('click', () => {
    metric = b.dataset.v as Metric;
    setPressed('seg-donnees', metric);
    interface Orientation { lock?: (o: string) => Promise<void>; unlock?: () => void }
const orientation = (): Orientation => screen.orientation as unknown as Orientation;
let overlay: HTMLElement | null = null;

function drawOverlay(): void {
  if (!overlay || !last) return;
  const box = overlay.querySelector<HTMLElement>('.plein-chart')!;
  box.innerHTML = chartSvg(last, gran, metric, Math.max(280, box.clientWidth), Math.max(200, box.clientHeight));
  overlay.querySelector<HTMLElement>('.hint')!.hidden = window.innerWidth >= window.innerHeight;
}

function closeFull(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  try { orientation().unlock?.(); } catch { /* non pris en charge */ }
  overlay?.remove();
  overlay = null;
}

async function openFull(): Promise<void> {
  if (!last || overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'plein';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Graphique en grand');
  overlay.innerHTML =
    `<div class="plein-bar"><div class="legend">${legendHtml(last, metric)}</div><button type="button" class="fermer">Fermer</button></div>` +
    '<p class="hint" hidden>Tourne ton téléphone en mode paysage pour agrandir le graphique.</p>' +
    '<div class="plein-chart"></div>';
  document.body.append(overlay);
  overlay.querySelector('.fermer')!.addEventListener('click', closeFull);
  drawOverlay();
  // Plein écran et verrouillage en paysage : pris en charge surtout sur Android.
  try { await overlay.requestFullscreen?.(); } catch { /* refusé ou absent */ }
  try { await orientation().lock?.('landscape'); } catch { /* iOS : rotation manuelle */ }
  drawOverlay();
}

out.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#agrandir')) void openFull();
});
document.addEventListener('fullscreenchange', () => {
  if (overlay && !document.fullscreenElement) closeFull();
  else drawOverlay();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay) closeFull();
});

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (overlay) return drawOverlay();
    if (!last || out.hidden || out.clientWidth === lastWidth) return;
    renderResult(out, last, gran, metric);
    lastWidth = out.clientWidth;
  }, 200);
});

void run();
  })
);
goBtn.addEventListener('click', () => void run());

interface Orientation { lock?: (o: string) => Promise<void>; unlock?: () => void }
const orientation = (): Orientation => screen.orientation as unknown as Orientation;
let overlay: HTMLElement | null = null;

function drawOverlay(): void {
  if (!overlay || !last) return;
  const box = overlay.querySelector<HTMLElement>('.plein-chart')!;
  box.innerHTML = chartSvg(last, gran, metric, Math.max(280, box.clientWidth), Math.max(200, box.clientHeight));
  overlay.querySelector<HTMLElement>('.hint')!.hidden = window.innerWidth >= window.innerHeight;
}

function closeFull(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  try { orientation().unlock?.(); } catch { /* non pris en charge */ }
  overlay?.remove();
  overlay = null;
}

async function openFull(): Promise<void> {
  if (!last || overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'plein';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Graphique en grand');
  overlay.innerHTML =
    `<div class="plein-bar"><div class="legend">${legendHtml(last, metric)}</div><button type="button" class="fermer">Fermer</button></div>` +
    '<p class="hint" hidden>Tourne ton téléphone en mode paysage pour agrandir le graphique.</p>' +
    '<div class="plein-chart"></div>';
  document.body.append(overlay);
  overlay.querySelector('.fermer')!.addEventListener('click', closeFull);
  drawOverlay();
  // Plein écran et verrouillage en paysage : pris en charge surtout sur Android.
  try { await overlay.requestFullscreen?.(); } catch { /* refusé ou absent */ }
  try { await orientation().lock?.('landscape'); } catch { /* iOS : rotation manuelle */ }
  drawOverlay();
}

out.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#agrandir')) void openFull();
});
document.addEventListener('fullscreenchange', () => {
  if (overlay && !document.fullscreenElement) closeFull();
  else drawOverlay();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay) closeFull();
});

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (overlay) return drawOverlay();
    if (!last || out.hidden || out.clientWidth === lastWidth) return;
    renderResult(out, last, gran, metric);
    lastWidth = out.clientWidth;
  }, 200);
});

void run();
