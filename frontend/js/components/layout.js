const NAV_ITEMS = [
  { path: '/dashboard', label: 'Início', icon: 'layout-dashboard' },
  { path: '/lists', label: 'Listas', icon: 'list-checks' },
  { path: '/history', label: 'Histórico', icon: 'receipt' },
  { path: '/reports', label: 'Relatórios', icon: 'bar-chart-3' },
];

export function renderAppShell(currentPath, contentHtml, user = { name: 'Usuário' }) {
  const isActive = (path) => currentPath === path || currentPath.startsWith(`${path}/`);

  const sidebarLinks = NAV_ITEMS.map((item) => {
    const active = isActive(item.path);
    return `
      <a href="${item.path}" data-link class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
        active
          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-brand-emeraldDark dark:text-emerald-400 font-semibold'
          : 'text-ink-secondary hover:bg-slate-100 hover:text-ink-primary'
      }">
        <i data-lucide="${item.icon}" class="w-5 h-5"></i>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');

  const bottomNavLinks = NAV_ITEMS.map((item) => {
    const active = isActive(item.path);
    return `
      <a href="${item.path}" data-link class="flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
        active ? 'text-brand-emeraldDark font-semibold' : 'text-ink-secondary'
      }">
        <i data-lucide="${item.icon}" class="w-5 h-5 ${active ? 'stroke-[2.4]' : ''}"></i>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');

  return `
    <div class="min-h-screen flex bg-surface-bg">
      <!-- Sidebar Desktop -->
      <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div class="flex items-center gap-2.5 px-6 h-16 border-b border-slate-100">
          <div class="w-9 h-9 rounded-xl bg-brand-emerald flex items-center justify-center text-white shadow-sm">
            <i data-lucide="shopping-basket" class="w-5 h-5"></i>
          </div>
          <span class="text-lg font-bold tracking-tight text-brand-navy">Cest<span class="text-brand-emerald">ou</span></span>
        </div>

        <nav class="flex-1 p-4 space-y-1.5">
          ${sidebarLinks}
        </nav>

        <div class="p-4 border-t border-slate-100">
          <div class="flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 px-3 py-2.5">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-ink-primary truncate">${user.name}</p>
              <p class="text-[11px] text-ink-secondary truncate">Conta pessoal</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button data-theme-toggle title="Alternar tema" class="p-2 rounded-lg text-slate-400 hover:text-brand-emerald hover:bg-slate-200/60 transition-colors">
                <i data-lucide="moon" class="w-4 h-4"></i>
              </button>
              <button id="btn-logout-desktop" title="Sair" class="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                <i data-lucide="log-out" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <!-- Conteúdo Principal -->
      <div class="flex-1 flex flex-col lg:pl-64 min-w-0">
        <!-- Header Mobile -->
        <header class="lg:hidden sticky top-0 z-30 bg-white/90 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 pt-[env(safe-area-inset-top)]">
          <div class="flex items-center justify-between h-14 px-4">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-lg bg-brand-emerald flex items-center justify-center text-white">
                <i data-lucide="shopping-basket" class="w-4 h-4"></i>
              </div>
              <span class="text-base font-bold tracking-tight text-brand-navy">Cest<span class="text-brand-emerald">ou</span></span>
            </div>
            <div class="flex items-center gap-1">
              <button data-theme-toggle title="Alternar tema" class="p-2 rounded-lg text-ink-secondary hover:text-brand-emerald">
                <i data-lucide="moon" class="w-5 h-5"></i>
              </button>
              <button id="btn-logout-mobile" title="Sair" class="p-2 rounded-lg text-ink-secondary hover:text-red-600">
                <i data-lucide="log-out" class="w-5 h-5"></i>
              </button>
            </div>
          </div>
        </header>

        <!-- Área da Página -->
        <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8 animate-view">
          ${contentHtml}
        </main>
      </div>

      <!-- Bottom Navigation Mobile -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 pb-[env(safe-area-inset-bottom)]">
        ${bottomNavLinks}
      </nav>
    </div>
  `;
}