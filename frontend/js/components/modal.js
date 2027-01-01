export function openModal({ title, contentHtml, onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  document.body.style.overflow = 'hidden';

  root.innerHTML = `
    <div id="modal-backdrop" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
      <div class="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-view border border-slate-200/80 dark:border-slate-800">
        <!-- Handle visual para mobile -->
        <div class="sm:hidden flex justify-center pt-2.5 pb-1">
          <div class="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700"></div>
        </div>

        <div class="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 class="text-base font-bold text-brand-navy truncate pr-2">${title}</h3>
          <button id="modal-close-btn" aria-label="Fechar" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-ink-primary">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <div class="p-5 overflow-y-auto">
          ${contentHtml}
        </div>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons({ nodes: [root] });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') close();
  };

  const close = () => {
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKeyDown);
    root.innerHTML = '';
  };

  document.addEventListener('keydown', onKeyDown);
  document.getElementById('modal-close-btn')?.addEventListener('click', close);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') close();
  });

  if (typeof onMount === 'function') {
    onMount({ close });
  }

  return { close };
}

export function confirmModal({ title = 'Confirmar ação', message, confirmText = 'Confirmar', danger = true }) {
  return new Promise((resolve) => {
    openModal({
      title,
      contentHtml: `
        <div class="space-y-5">
          <p class="text-sm text-ink-secondary leading-relaxed">${message}</p>
          <div class="flex items-center gap-2.5">
            <button id="confirm-cancel" type="button" class="btn-secondary flex-1 py-2.5">Cancelar</button>
            <button id="confirm-ok" type="button" class="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-emerald hover:bg-brand-emeraldDark'
            }">${confirmText}</button>
          </div>
        </div>
      `,
      onMount: ({ close }) => {
        document.getElementById('confirm-cancel')?.addEventListener('click', () => {
          close();
          resolve(false);
        });
        document.getElementById('confirm-ok')?.addEventListener('click', () => {
          close();
          resolve(true);
        });
      },
    });
  });
}