export function openModal({ title, contentHtml, onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div id="modal-backdrop" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div class="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[90vh] flex flex-col animate-view">
        <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 class="text-base font-bold text-brand-navy">${title}</h3>
          <button id="modal-close-btn" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink-primary">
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

  const close = () => {
    root.innerHTML = '';
  };

  document.getElementById('modal-close-btn')?.addEventListener('click', close);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') close();
  });

  if (typeof onMount === 'function') {
    onMount({ close });
  }

  return { close };
}