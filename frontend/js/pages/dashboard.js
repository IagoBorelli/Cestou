import { apiFetch } from '../api/client.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { showToast } from '../components/toast.js';

let dashboardChart = null;

export function renderDashboardPage({ navigate }) {
  const html = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-brand-navy">Dashboard</h1>
          <p class="text-sm text-ink-secondary mt-0.5">Visão geral dos seus gastos e listas de compras.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <a href="/history" data-link class="btn-secondary flex-1 sm:flex-none">
            <i data-lucide="receipt" class="w-4 h-4"></i>
            <span>Histórico</span>
          </a>
          <a href="/lists" data-link class="btn-primary flex-1 sm:flex-none">
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>Nova Lista</span>
          </a>
        </div>
      </div>

      <!-- 4 Cards de Resumo -->
      <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="card flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wider text-ink-secondary">Total gasto no mês</p>
            <p id="card-month-total" class="text-2xl font-bold text-brand-navy mt-2">R$ 0,00</p>
            <p id="card-month-sub" class="text-xs text-ink-secondary mt-1">Mês atual</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-brand-emerald flex items-center justify-center shrink-0">
            <i data-lucide="wallet" class="w-5 h-5"></i>
          </div>
        </div>

        <div class="card flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wider text-ink-secondary">Compras no mês</p>
            <p id="card-month-count" class="text-2xl font-bold text-brand-navy mt-2">0</p>
            <p class="text-xs text-ink-secondary mt-1">Finalizadas</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-brand-navyLight flex items-center justify-center shrink-0">
            <i data-lucide="shopping-cart" class="w-5 h-5"></i>
          </div>
        </div>

        <div class="card flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wider text-ink-secondary">Média por compra</p>
            <p id="card-avg-purchase" class="text-2xl font-bold text-brand-navy mt-2">R$ 0,00</p>
            <p class="text-xs text-ink-secondary mt-1">Histórico geral</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <i data-lucide="trending-up" class="w-5 h-5"></i>
          </div>
        </div>

        <div class="card flex items-start justify-between">
          <div class="min-w-0">
            <p class="text-xs font-medium uppercase tracking-wider text-ink-secondary">Última compra</p>
            <p id="card-last-total" class="text-2xl font-bold text-brand-navy mt-2">—</p>
            <p id="card-last-meta" class="text-xs text-ink-secondary mt-1 truncate">Nenhuma registrada</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-ink-secondary flex items-center justify-center shrink-0">
            <i data-lucide="calendar-check" class="w-5 h-5"></i>
          </div>
        </div>
      </section>

      <!-- Gráfico Resumido + Listas -->
      <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="card lg:col-span-2 flex flex-col">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-semibold text-brand-navy">Gastos mensais</h2>
              <p class="text-xs text-ink-secondary">Evolução dos últimos 6 meses</p>
            </div>
            <a href="/reports" data-link class="text-xs font-semibold text-brand-emeraldDark hover:underline">Ver relatórios</a>
          </div>

          <div class="relative flex-1 min-h-[250px] flex items-center justify-center">
            <canvas id="monthly-expenses-chart" class="hidden w-full h-full"></canvas>
            <div id="chart-empty-state" class="max-w-xs text-center py-8">
              <i data-lucide="bar-chart-2" class="w-8 h-8 text-slate-300 mx-auto mb-2"></i>
              <p class="text-sm font-medium text-ink-primary">Ainda não há dados suficientes</p>
              <p class="text-xs text-ink-secondary mt-1">Finalize sua primeira compra para visualizar a evolução mensal.</p>
            </div>
          </div>
        </div>

        <div class="space-y-6">
          <div class="card">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-base font-semibold text-brand-navy">Em andamento</h2>
              <a href="/lists" data-link class="text-xs font-semibold text-brand-emeraldDark hover:underline">Ver todas</a>
            </div>
            <div id="dash-active-lists" class="space-y-2 text-xs text-ink-secondary">Carregando...</div>
          </div>

          <div class="card">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-base font-semibold text-brand-navy">Últimas finalizadas</h2>
              <a href="/history" data-link class="text-xs font-semibold text-brand-emeraldDark hover:underline">Histórico</a>
            </div>
            <div id="dash-recent-purchases" class="space-y-2 text-xs text-ink-secondary">Carregando...</div>
          </div>
        </div>
      </section>
    </div>
  `;

  const mount = async () => {
    try {
      const res = await apiFetch('/api/reports/dashboard');
      const { cards, monthlySeries, activeLists, recentPurchases } = res.data;

      document.getElementById('card-month-total').textContent = formatCurrency(cards.totalSpentMonth);
      document.getElementById('card-month-count').textContent = String(cards.monthPurchaseCount);
      document.getElementById('card-avg-purchase').textContent = formatCurrency(cards.avgPerPurchase);

      if (cards.lastPurchase) {
        document.getElementById('card-last-total').textContent = formatCurrency(cards.lastPurchase.total);
        document.getElementById('card-last-meta').textContent = `${cards.lastPurchase.name} • ${formatDate(cards.lastPurchase.date)}`;
      }

      // Listas ativas
      const activeEl = document.getElementById('dash-active-lists');
      activeEl.innerHTML = activeLists.length
        ? activeLists
            .map(
              (l) => `
            <a href="/lists/${l.id}" data-link class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/60 transition-colors">
              <span class="font-semibold text-ink-primary truncate">${l.name}</span>
              <span class="text-ink-secondary shrink-0">${l.itemCount} itens</span>
            </a>`
            )
            .join('')
        : `<p class="py-3 text-center">Nenhuma lista ativa no momento.</p>`;

      // Últimas compras
      const recentEl = document.getElementById('dash-recent-purchases');
      recentEl.innerHTML = recentPurchases.length
        ? recentPurchases
            .map(
              (p) => `
            <a href="/history" data-link class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
              <div class="min-w-0">
                <p class="font-semibold text-ink-primary truncate">${p.name}</p>
                <p class="text-[11px] text-ink-secondary">${formatDate(p.date)}</p>
              </div>
              <span class="font-bold text-brand-navy shrink-0">${formatCurrency(p.finalTotal)}</span>
            </a>`
            )
            .join('')
        : `<p class="py-3 text-center">Nenhuma compra finalizada ainda.</p>`;

      // Gráfico Mensal (Chart.js)
      if (monthlySeries.length > 0 && window.Chart) {
        const canvas = document.getElementById('monthly-expenses-chart');
        document.getElementById('chart-empty-state').classList.add('hidden');
        canvas.classList.remove('hidden');

        if (dashboardChart) dashboardChart.destroy();
        dashboardChart = new window.Chart(canvas, {
          type: 'bar',
          data: {
            labels: monthlySeries.map((s) => s.label),
            datasets: [
              {
                label: 'Total gasto (R$)',
                data: monthlySeries.map((s) => s.total),
                backgroundColor: '#10B981',
                borderRadius: 8,
                maxBarThickness: 42,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { callback: (v) => `R$ ${v}` },
              },
            },
          },
        });
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return { html, mount };
}