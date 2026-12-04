export interface Place { label: string; lat: number; lon: number }
export type Granularity = 'day' | 'week' | 'month';
export interface Cell { min: number | null; max: number | null; rain: number | null }
export interface Result {
  place: Place;
  years: number[];
  labels: string[];
  data: Record<number, Cell[]>;
  incomplete: boolean;
}

export const CANEJAN: Place = { label: 'Canéjan (33610)', lat: 44.77, lon: -0.62 };
export const MIN_YEAR = 1940;
export const MAX_YEARS = 10;

interface Daily {
  time: string[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const pad = (n: number): string => String(n).padStart(2, '0');

// Les 366 jours d'une année bissextile, pour aligner toutes les années entre elles.
const DAY_KEYS: string[] = [];
const DAY_INDEX = new Map<string, number>();
for (let m = 1; m <= 12; m++) {
  const n = new Date(Date.UTC(2024, m, 0)).getUTCDate();
  for (let d = 1; d <= n; d++) {
    DAY_INDEX.set(`${pad(m)}-${pad(d)}`, DAY_KEYS.length);
    DAY_KEYS.push(`${d} ${MONTHS[m - 1]}`);
  }
}

export function labelsFor(g: Granularity): string[] {
  if (g === 'month') return MONTHS;
  if (g === 'week') return Array.from({ length: 53 }, (_, i) => `S${i + 1}`);
  return DAY_KEYS;
}

function indexFor(date: string, g: Granularity): number {
  const [y, m, d] = date.split('-').map(Number);
  if (g === 'month') return m - 1;
  if (g === 'day') return DAY_INDEX.get(`${pad(m)}-${pad(d)}`) ?? -1;
  const doy = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000);
  return Math.floor(doy / 7);
}

export function validateYears(y1: number, y2: number): string | null {
  const now = new Date().getFullYear();
  if (!Number.isInteger(y1) || !Number.isInteger(y2)) return 'Saisis deux années.';
  if (y1 < MIN_YEAR || y2 > now) return `Les années doivent être comprises entre ${MIN_YEAR} et ${now}.`;
  if (y1 > y2) return 'La première année doit être antérieure à la seconde.';
  if (y2 - y1 + 1 > MAX_YEARS) return `Choisis ${MAX_YEARS} années au maximum.`;
  return null;
}

const memo = new Map<string, Daily>();

async function fetchDaily(place: Place, y1: number, y2: number): Promise<{ daily: Daily; end: string }> {
  // Les données récentes ont quelques jours de retard.
  const latest = new Date(Date.now() - 4 * 86_400_000).toISOString().slice(0, 10);
  const end = `${y2}-12-31` < latest ? `${y2}-12-31` : latest;
  const start = `${y1}-01-01`;
  if (start > end) throw new Error('Ces années ne sont pas encore disponibles.');

  const key = `sm2:${place.lat}:${place.lon}:${start}:${end}`;
  const hit = memo.get(key);
  if (hit) return { daily: hit, end };
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      const daily = JSON.parse(stored) as Daily;
      memo.set(key, daily);
      return { daily, end };
    }
  } catch { /* stockage indisponible */ }

  const url =
    'https://archive-api.open-meteo.com/v1/archive' +
    `?latitude=${place.lat}&longitude=${place.lon}&start_date=${start}&end_date=${end}` +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FParis';
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('Impossible de joindre le service météo. Vérifie ta connexion et réessaie.');
  }
  if (!res.ok) throw new Error(`Le service météo a répondu une erreur (${res.status}). Réessaie dans un instant.`);
  const json = (await res.json()) as { daily?: Daily };
  if (!json.daily) throw new Error('Réponse inattendue du service météo.');
  memo.set(key, json.daily);
  try { localStorage.setItem(key, JSON.stringify(json.daily)); } catch { /* quota */ }
  return { daily: json.daily, end };
}

export async function loadResult(place: Place, y1: number, y2: number, g: Granularity): Promise<Result> {
  const { daily, end } = await fetchDaily(place, y1, y2);
  const labels = labelsFor(g);
  const years: number[] = [];
  const data: Record<number, Cell[]> = {};
  for (let y = y1; y <= y2; y++) {
    years.push(y);
    data[y] = labels.map(() => ({ min: null, max: null, rain: null }));
  }
  daily.time.forEach((date, i) => {
    const y = Number(date.slice(0, 4));
    const idx = indexFor(date, g);
    const cell = data[y]?.[idx];
    if (!cell) return;
    const tmax = daily.temperature_2m_max[i];
    const tmin = daily.temperature_2m_min[i];
    if (tmax != null) cell.max = cell.max === null ? tmax : Math.max(cell.max, tmax);
    if (tmin != null) cell.min = cell.min === null ? tmin : Math.min(cell.min, tmin);
    const rain = daily.precipitation_sum?.[i];
    if (rain != null) cell.rain = (cell.rain ?? 0) + rain;
  });
  return { place, years, labels, data, incomplete: end < `${y2}-12-31` };
}
