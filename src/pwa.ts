import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface Action {
  label: string;
  primary?: boolean;
  onClick: () => void;
}

const container = (): HTMLElement => document.getElementById('bandeaux')!;

function showBanner(id: string, text: string, actions: Action[]): () => void {
  document.getElementById(id)?.remove();
  const el = document.createElement('div');
  el.id = id;
  el.className = 'bandeau';
  el.setAttribute('role', 'status');

  const p = document.createElement('p');
  p.textContent = text;
  el.append(p);

  const row = document.createElement('div');
  row.className = 'actions';
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    if (a.primary) b.className = 'primary';
    b.addEventListener('click', () => a.onClick());
    row.append(b);
  }
  el.append(row);
  container().append(el);
  return () => el.remove();
}

const isStandalone = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

function initInstall(): void {
  if (isStandalone()) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    const evt = e as BeforeInstallPromptEvent;
    const close = showBanner('bandeau-install', 'Installer Stat Météo sur cet appareil ?', [
      { label: 'Plus tard', onClick: () => close() },
      {
        label: 'Installer',
        primary: true,
        onClick: async () => {
          await evt.prompt();
          await evt.userChoice;
          close();
        }
      }
    ]);
  });

  window.addEventListener('appinstalled', () =>
    document.getElementById('bandeau-install')?.remove()
  );

  // Safari iOS n'émet pas beforeinstallprompt : on affiche la marche à suivre.
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    const close = showBanner(
      'bandeau-install',
      'Pour installer : touchez Partager, puis « Sur l’écran d’accueil ».',
      [{ label: 'Compris', primary: true, onClick: () => close() }]
    );
  }
}

function initUpdate(): void {
  const updateSW = registerSW({
    onNeedRefresh() {
      const close = showBanner('bandeau-maj', 'Une nouvelle version est disponible.', [
        { label: 'Plus tard', onClick: () => close() },
        { label: 'Mettre à jour', primary: true, onClick: () => updateSW(true) }
      ]);
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Vérifie les mises à jour toutes les heures et au retour sur l'application.
      setInterval(() => registration.update(), 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update();
      });
    }
  });
}

export function initPwa(): void {
  initInstall();
  initUpdate();
}
