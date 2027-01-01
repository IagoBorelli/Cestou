import { showToast } from '../components/toast.js';
import { apiFetch } from '../api/client.js';
import { setUser } from '../services/authState.js';

export function renderLoginPage({ navigate }) {
  const html = `
    <div class="min-h-screen flex flex-col justify-center px-4 py-12 bg-surface-bg relative">
      <button data-theme-toggle title="Alternar tema" class="btn-secondary p-2.5 fixed top-[calc(1rem+env(safe-area-inset-top))] right-4">
        <i data-lucide="moon" class="w-4 h-4"></i>
      </button>

      <div class="sm:mx-auto sm:w-full sm:max-w-md animate-view">
        <div class="flex items-center justify-center gap-2.5 mb-8">
          <div class="w-10 h-10 rounded-xl bg-brand-emerald flex items-center justify-center text-white shadow-sm">
            <i data-lucide="shopping-basket" class="w-5 h-5"></i>
          </div>
          <span class="text-2xl font-bold tracking-tight text-brand-navy">Cest<span class="text-brand-emerald">ou</span></span>
        </div>

        <div class="card p-6 sm:p-8">
          <div class="mb-6">
            <h1 class="text-xl font-bold text-brand-navy">Entrar na sua conta</h1>
            <p class="text-sm text-ink-secondary mt-1">Acompanhe suas compras e histórico de preços.</p>
          </div>

          <form id="login-form" class="space-y-4" novalidate>
            <div>
              <label for="email" class="block text-sm font-medium text-ink-primary mb-1.5">E-mail</label>
              <input id="email" name="email" type="email" autocomplete="email" required placeholder="voce@exemplo.com" class="input-field" />
            </div>

            <div>
              <label for="password" class="block text-sm font-medium text-ink-primary mb-1.5">Senha</label>
              <div class="relative">
                <input id="password" name="password" type="password" autocomplete="current-password" required placeholder="••••••••" class="input-field pr-11" />
                <button type="button" data-toggle-password="password" aria-label="Mostrar ou ocultar senha" class="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-ink-primary">
                  <i data-lucide="eye" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <button type="submit" class="btn-primary w-full py-3 mt-2">
              <span>Entrar</span>
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-ink-secondary">
            Ainda não tem conta?
            <a href="/register" data-link class="font-semibold text-brand-emeraldDark hover:underline">Criar conta</a>
          </p>
        </div>
      </div>
    </div>
  `;

  const mount = () => {
    const form = document.getElementById('login-form');
    const submitBtn = form?.querySelector('button[type="submit"]');

    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
        if (window.lucide) window.lucide.createIcons({ nodes: [btn] });
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.email.value.trim();
      const password = form.password.value;

      if (!email || !email.includes('@')) return showToast('Informe um e-mail válido.', 'warning');
      if (!password) return showToast('Informe sua senha.', 'warning');

      try {
        submitBtn.disabled = true;
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setUser(res.data.user);
        showToast(`Bem-vindo, ${res.data.user.name.split(' ')[0]}!`, 'success');
        navigate('/dashboard');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  };

  return { html, mount };
}