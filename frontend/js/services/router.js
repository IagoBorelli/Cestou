import { renderAppShell } from '../components/layout.js';
import { renderLoginPage } from '../pages/login.js';
import { renderRegisterPage } from '../pages/register.js';
import { renderDashboardPage } from '../pages/dashboard.js';
import { renderListsPage } from '../pages/lists.js';
import { renderListDetailPage } from '../pages/listDetail.js';
import { renderShoppingModePage } from '../pages/shoppingMode.js';
import { renderHistoryPage } from '../pages/history.js';
import { renderReportsPage } from '../pages/reports.js';
import { showToast } from '../components/toast.js';
import { checkSession, logoutUser } from './authState.js';
import { updateThemeIcons } from './theme.js';

const ROUTES = [
  { path: '/login', public: true, render: renderLoginPage },
  { path: '/register', public: true, render: renderRegisterPage },
  { path: '/dashboard', public: false, render: renderDashboardPage },
  { path: '/lists', public: false, render: renderListsPage },
  { path: '/lists/:id', public: false, render: renderListDetailPage },
  { path: '/shopping/:id', public: false, fullscreen: true, render: renderShoppingModePage },
  { path: '/history', public: false, render: renderHistoryPage },
  { path: '/reports', public: false, render: renderReportsPage },
];

function matchRoute(pathname) {
  for (const route of ROUTES) {
    const paramNames = [];
    const regexPath = route.path.replace(/:([^/]+)/g, (_, key) => {
      paramNames.push(key);
      return '([^/]+)';
    });
    const match = pathname.match(new RegExp(`^${regexPath}$`));
    if (match) {
      const params = {};
      paramNames.forEach((name, idx) => {
        params[name] = match[idx + 1];
      });
      return { route, params };
    }
  }
  return { route: ROUTES.find((r) => r.path === '/dashboard'), params: {} };
}

export function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  renderRoute();
}

export async function renderRoute() {
  const app = document.getElementById('app');
  let path = window.location.pathname;

  const user = await checkSession();

  if (path === '/') {
    path = user ? '/dashboard' : '/login';
    window.history.replaceState({}, '', path);
  }

  const { route, params } = matchRoute(path);

  if (!route.public && !user) {
    window.history.replaceState({}, '', '/login');
    return renderRoute();
  }

  if (route.public && user) {
    window.history.replaceState({}, '', '/dashboard');
    return renderRoute();
  }

  const page = route.render({ navigate, user, params });

  if (route.public || route.fullscreen) {
    app.innerHTML = page.html;
  } else {
    app.innerHTML = renderAppShell(path, page.html, user);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }

  updateThemeIcons();

  if (typeof page.mount === 'function') {
    page.mount();
  }

  ['btn-logout-desktop', 'btn-logout-mobile'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', async () => {
        try {
          await logoutUser();
          showToast('Sessão encerrada.', 'info');
          navigate('/login');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  });
}

export function initRouter() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-link]');
    if (link) {
      e.preventDefault();
      navigate(link.getAttribute('href'));
    }
  });

  window.addEventListener('popstate', renderRoute);
  renderRoute();
}