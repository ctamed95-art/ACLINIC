import { useEffect, useState } from 'react';
import { Download, X, Share2, MoreVertical } from 'lucide-react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function InstallApp() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isInstalled());
  const [helpOpen, setHelpOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setInstallPrompt(null);
      setHelpOpen(false);
    }
    function onConnectionChange() { setIsOffline(!navigator.onLine); }
    function onDisplayChange() { setInstalled(isInstalled()); }
    const media = window.matchMedia('(display-mode: standalone)');
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onConnectionChange);
    window.addEventListener('offline', onConnectionChange);
    media.addEventListener('change', onDisplayChange);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onConnectionChange);
      window.removeEventListener('offline', onConnectionChange);
      media.removeEventListener('change', onDisplayChange);
    };
  }, []);

  useEffect(() => {
    if (!helpOpen) return;
    // Keep browser Back/Android system Back consistent with the close button.
    window.history.pushState({ ...window.history.state, installHelp: true }, '');
    function onPopState() { setHelpOpen(false); }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') window.history.back();
    }
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [helpOpen]);

  function closeHelp() {
    if (window.history.state?.installHelp) window.history.back();
    else setHelpOpen(false);
  }

  async function handleInstall() {
    if (!installPrompt) {
      setHelpOpen(true);
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === 'accepted') setInstalled(true);
    } catch {
      setInstallPrompt(null);
      setHelpOpen(true);
    }
  }

  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

  return (
    <>
      {isOffline && (
        <div role="status" className="fixed top-16 left-3 right-3 md:top-3 md:left-auto md:right-4 z-[70] max-w-sm mx-auto md:mx-0 rounded-lg border border-sky-700/50 bg-neutral-900 px-4 py-3 text-xs text-sky-200 shadow-xl">
          Sin internet. Consultas, acceso y reservas requieren conexión.
        </div>
      )}
      {!installed && (
        <button
          type="button"
          onClick={handleInstall}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 inline-flex items-center gap-2 rounded-full border border-sky-500/40 bg-neutral-900/95 px-4 py-2.5 text-xs font-semibold text-sky-300 shadow-xl shadow-black/40 backdrop-blur transition hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          aria-label="Instalar ACLINIC"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Instalar app
        </button>
      )}
      {helpOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/80 px-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="install-heading" className="relative w-full max-w-sm rounded-2xl border border-neutral-700 bg-neutral-900 p-6 text-white shadow-2xl">
            <button type="button" onClick={closeHelp} className="absolute right-3 top-3 rounded-lg p-2 text-neutral-400 hover:text-white" aria-label="Cerrar instrucciones de instalación">
              <X className="h-5 w-5" />
            </button>
            <h2 id="install-heading" className="pr-6 text-lg font-bold">Instalar en el dispositivo</h2>
            {ios ? (
              <p className="mt-4 flex gap-3 text-sm leading-6 text-neutral-300">
                <Share2 className="mt-1 h-5 w-5 shrink-0 text-sky-400" />
                En Safari, toca Compartir y selecciona «Añadir a pantalla de inicio».
              </p>
            ) : mobile ? (
              <p className="mt-4 flex gap-3 text-sm leading-6 text-neutral-300">
                <MoreVertical className="mt-1 h-5 w-5 shrink-0 text-sky-400" />
                Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».
              </p>
            ) : (
              <p className="mt-4 flex gap-3 text-sm leading-6 text-neutral-300">
                <Download className="mt-1 h-5 w-5 shrink-0 text-sky-400" />
                Usa el icono de instalación en la barra de direcciones o el menú del navegador.
              </p>
            )}
            <p className="mt-4 text-xs text-neutral-500">Requiere HTTPS y un navegador compatible. Las reservas requieren internet.</p>
          </section>
        </div>
      )}
    </>
  );
}
