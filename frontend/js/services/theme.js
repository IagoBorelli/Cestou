const THEME_KEY = 'smartbuy_theme';

export function isDarkMode() {
  return document.documentElement.classList.contains('dark');
}

export function getChartTheme() {
  const dark = isDarkMode();
  return {
    textColor: dark ? '#94A3B8' : '#64748B',
    gridColor: dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)',
    lineColor: dark ? '#38BDF8' : '#172554',
    lineFill: dark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(23, 37, 84, 0.10)',
  };
}

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  updateThemeIcons();
  window.dispatchEvent(new CustomEvent('themechange', { detail: { dark } }));
}

export function updateThemeIcons() {
  const dark = isDarkMode();
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.innerHTML = `<i data-lucide="${dark ? 'sun' : 'moon'}" class="w-4 h-4"></i>`;
    btn.title = dark ? 'Ativar modo claro' : 'Ativar modo escuro';
    if (window.lucide) window.lucide.createIcons({ nodes: [btn] });
  });
}

export function initTheme() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (btn) toggleTheme();
  });
}