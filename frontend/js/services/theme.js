const THEME_KEY = 'smartbuy_theme';

export function isDarkMode() {
  return document.documentElement.classList.contains('dark');
}

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  updateThemeIcons();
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