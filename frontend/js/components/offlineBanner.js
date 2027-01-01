import { showToast } from './toast.js';

export function initConnectionMonitor() {
  const banner = document.createElement('div');
  banner.id = 'offline-banner';
  banner.className =
  'hidden fixed top-0 inset-x-0 z-[60] bg-amber-500 text-white text-xs font-semibold text-center pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 px-4 shadow-md';
  banner.innerHTML =
    'Sem conexão com a internet. Alterações não serão salvas até a conexão retornar.';
  document.body.appendChild(banner);

  const updateStatus = (notify = false) => {
    const offline = !navigator.onLine;
    banner.classList.toggle('hidden', !offline);
    if (notify) {
      if (offline) {
        showToast('Conexão perdida. Verifique sua internet antes de salvar.', 'warning');
      } else {
        showToast('Conexão restabelecida!', 'success');
      }
    }
  };

  window.addEventListener('offline', () => updateStatus(true));
  window.addEventListener('online', () => updateStatus(true));
  updateStatus(false);
}