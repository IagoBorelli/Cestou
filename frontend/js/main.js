import { initRouter } from './services/router.js';
import { initTheme } from './services/theme.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initRouter();
});