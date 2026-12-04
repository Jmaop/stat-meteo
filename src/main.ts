import './style.css';
import { initPwa } from './pwa';
import { CANEJAN, loadResult, validateYears, type Granularity, type Place } from './weather';
import { renderResult } from './render';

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
    renderResult(out, r, gran);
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
    void run();
  })
);
document.querySelectorAll<HTMLButtonElement>('#seg-pas button').forEach((b) =>
  b.addEventListener('click', () => {
    gran = b.dataset.v as Granularity;
    setPressed('seg-pas', gran);
    void run();
  })
);
goBtn.addEventListener('click', () => void run());

void run();
