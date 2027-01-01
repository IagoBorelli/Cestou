import { showToast } from '../components/toast.js';
import { apiFetch } from '../api/client.js';
import { setUser } from '../services/authState.js';

export function renderRegisterPage({ navigate }) {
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
            <h1 class="text-xl font-bold text-brand-navy">Criar conta</h1>
            <p class="text-sm text-ink-secondary mt-1">Comece a controlar seus gastos no supermercado.</p>
          </div>

          <form id="register-form" class="space-y-4" novalidate>
            <div>
              <label for="name" class="block text-sm font-medium text-ink-primary mb-1.5">Nome completo</label>
              <input id="name" name="name" type="text" autocomplete="name" required placeholder="Seu nome" class="input-field" />
            </div>

            <div>
              <label for="email" class="block text-sm font-medium text-ink-primary mb-1.5">E-mail</label>
              <input id="email" name="email" type="email" autocomplete="email" required placeholder="voce@exemplo.com" class="input-field" />
            </div>

            <div>
              <label for="password" class="block text-sm font-medium text-ink-primary mb-1.5">Senha</label>
              <div class="relative">
                <input id="password" name="password" type="password" autocomplete="new-password" required placeholder="Mínimo 6 caracteres" class="input-field pr-11" />
                <button type="button" data-toggle-password="password" aria-label="Mostrar ou ocultar senha" class="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-ink-primary">
                  <i data-lucide="eye" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-ink-primary mb-1.5">Confirmar senha</label>
              <div class="relative">
                <input id="confirmPassword" name="confirmPassword" type="password" autocomplete="new-password" required placeholder="Repita a senha" class="input-field pr-11" />
                <button type="button" data-toggle-password="confirmPassword" aria-label="Mostrar ou ocultar confirmação de senha" class="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-ink-primary">
                  <i data-lucide="eye" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <button type="submit" class="btn-primary w-full py-3 mt-2">
              <span>Criar minha conta</span>
              <i data-lucide="user-plus" class="w-4 h-4"></i>
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-ink-secondary">
            Já possui uma conta?
            <a href="/login" data-link class="font-semibold text-brand-emeraldDark hover:underline">Fazer login</a>
          </p>
        </div>
      </div>
    </div>
  `;

  const mount = () => {
    const form = document.getElementById('register-form');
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
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const password = form.password.value;
      const confirmPassword = form.confirmPassword.value;

      if (name.length < 2) return showToast('Informe seu nome completo.', 'warning');
      if (!email || !email.includes('@')) return showToast('Informe um e-mail válido.', 'warning');
      if (password.length < 6) return showToast('A senha deve ter no mínimo 6 caracteres.', 'warning');
      if (password !== confirmPassword) return showToast('As senhas não conferem.', 'error');

      try {
        submitBtn.disabled = true;
        const res = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: { name, email, password, confirmPassword },
        });
        setUser(res.data.user);
        showToast('Conta criada com sucesso!', 'success');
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