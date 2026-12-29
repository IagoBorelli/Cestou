import { apiFetch } from '../api/client.js';
import { showToast } from '../components/toast.js';
import { formatCurrency } from '../utils/format.js';

let activeCharts = [];

function clearCharts() {
  activeCharts.forEach((c) => c.destroy());
  activeCharts = [];
}

export function renderReportsPage() {
  const html = `
    <div class="space-y-6">
      <!-- Cabeçalho + Filtro de Período -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-brand-navy">Relatórios e Inteligência</h1>
          <p class="text-sm text-ink-secondary mt-0.5">Análises baseadas exclusivamente no seu histórico real.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select id="rep-period" class="input-field py-2 text-xs w-auto">
            <option value="30d">Últimos 30 dias</option>
            <option value="3m">Últimos 3 meses</option>
            <option value="6m" selected>Últimos 6 meses</option>
            <option value="12m">Últimos 12 meses</option>
            <option value="custom">Personalizado</option>
          </select>
          <div id="rep-custom-dates" class="hidden flex items-center gap-2">
            <input id="rep-start" type="date" class="input-field py-1.5 text-xs w-auto" />
            <input id="rep-end" type="date" class="input-field py-1.5 text-xs w-auto" />
          </div>
        </div>
      </div>

      <!-- Abas dos 4 Relatórios -->
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button data-tab="expenses" class="rep-tab btn-primary py-2 text-xs shrink-0">Média de Gastos</button>
        <button data-tab="price" class="rep-tab btn-secondary py-2 text-xs shrink-0">Variação de Preços</button>
        <button data-tab="brands" class="rep-tab btn-secondary py-2 text-xs shrink-0">Comparar Marcas</button>
        <button data-tab="discounts" class="rep-tab btn-secondary py-2 text-xs shrink-0">Descontos e Economia</button>
      </div>

      <!-- Conteúdo do Relatório -->
      <div id="report-content" class="space-y-4"></div>
    </div>
  `;

  const mount = async () => {
    let currentTab = 'expenses';
    let userProducts = [];
    const contentEl = document.getElementById('report-content');
    const periodSel = document.getElementById('rep-period');
    const customBox = document.getElementById('rep-custom-dates');
    const startInput = document.getElementById('rep-start');
    const endInput = document.getElementById('rep-end');

    try {
      const prodRes = await apiFetch('/api/products');
      userProducts = prodRes.data.products;
    } catch {
      userProducts = [];
    }

    const getQuery = () => {
      const q = new URLSearchParams({ period: periodSel.value });
      if (periodSel.value === 'custom' && startInput.value && endInput.value) {
        q.set('startDate', startInput.value);
        q.set('endDate', endInput.value);
      }
      return q.toString();
    };

    const renderEmpty = (title, text) => `
      <div class="card py-14 text-center">
        <i data-lucide="bar-chart-3" class="w-10 h-10 text-slate-300 mx-auto mb-3"></i>
        <p class="text-sm font-semibold text-ink-primary">${title}</p>
        <p class="text-xs text-ink-secondary max-w-sm mx-auto mt-1">${text}</p>
      </div>
    `;

    const loadTab = async () => {
      clearCharts();
      contentEl.innerHTML = `<div class="card py-10 text-center text-sm text-ink-secondary">Carregando dados...</div>`;

      try {
        if (currentTab === 'expenses') {
          const res = await apiFetch(`/api/reports/expenses?${getQuery()}`);
          const d = res.data;
          if (!d.purchaseCount) {
            contentEl.innerHTML = renderEmpty('Sem compras neste período', 'Registre e finalize compras para acompanhar sua média de gastos.');
            if (window.lucide) window.lucide.createIcons({ nodes: [contentEl] });
            return;
          }

          contentEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="card"><p class="text-xs text-ink-secondary">Total no período</p><p class="text-2xl font-bold text-brand-navy mt-1">${formatCurrency(d.totalSpent)}</p></div>
              <div class="card"><p class="text-xs text-ink-secondary">Média por compra</p><p class="text-2xl font-bold text-brand-navy mt-1">${formatCurrency(d.avgPerPurchase)}</p></div>
              <div class="card"><p class="text-xs text-ink-secondary">Média mensal</p><p class="text-2xl font-bold text-brand-emeraldDark mt-1">${formatCurrency(d.avgMonthly)}</p></div>
            </div>
            <div class="card">
              <h2 class="text-sm font-bold text-brand-navy mb-4">Evolução dos gastos</h2>
              <div class="h-72"><canvas id="chart-expenses"></canvas></div>
            </div>
          `;

          activeCharts.push(
            new window.Chart(document.getElementById('chart-expenses'), {
              type: 'line',
              data: {
                labels: d.series.map((s) => s.label),
                datasets: [{
                  label: 'Gasto mensal (R$)',
                  data: d.series.map((s) => s.total),
                  borderColor: '#10B981',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  fill: true,
                  tension: 0.3,
                }],
              },
              options: { responsive: true, maintainAspectRatio: false },
            })
          );
        } else if (currentTab === 'price' || currentTab === 'brands') {
          if (!userProducts.length) {
            contentEl.innerHTML = renderEmpty('Nenhum produto cadastrado', 'Adicione produtos e finalize compras para analisar preços e marcas.');
            if (window.lucide) window.lucide.createIcons({ nodes: [contentEl] });
            return;
          }

          contentEl.innerHTML = `
            <div class="card flex flex-col sm:flex-row sm:items-center gap-3">
              <label class="text-sm font-semibold text-brand-navy shrink-0">Selecione o produto:</label>
              <select id="rep-product-select" class="input-field sm:max-w-xs">
                ${userProducts.map((p) => `<option value="${p.id}">${p.name} (${p.defaultUnit})</option>`).join('')}
              </select>
            </div>
            <div id="rep-product-result"></div>
          `;

          const prodSelect = document.getElementById('rep-product-select');
          const resultBox = document.getElementById('rep-product-result');

          const loadProductReport = async () => {
            clearCharts();
            const productId = prodSelect.value;

            if (currentTab === 'price') {
              const res = await apiFetch(`/api/reports/price-history?productId=${productId}&${getQuery()}`);
              const { summary, series } = res.data;
              if (!summary) {
                resultBox.innerHTML = renderEmpty('Sem histórico de preço para este produto', 'Finalize compras contendo este produto para visualizar a variação.');
                if (window.lucide) window.lucide.createIcons({ nodes: [resultBox] });
                return;
              }

              resultBox.innerHTML = `
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                  <div class="card"><p class="text-xs text-ink-secondary">Menor preço</p><p class="text-xl font-bold text-emerald-600 mt-1">${formatCurrency(summary.minPrice)}</p></div>
                  <div class="card"><p class="text-xs text-ink-secondary">Maior preço</p><p class="text-xl font-bold text-red-600 mt-1">${formatCurrency(summary.maxPrice)}</p></div>
                  <div class="card"><p class="text-xs text-ink-secondary">Preço médio</p><p class="text-xl font-bold text-brand-navy mt-1">${formatCurrency(summary.avgPrice)}</p></div>
                  <div class="card"><p class="text-xs text-ink-secondary">Variação</p><p class="text-xl font-bold ${summary.variationPct > 0 ? 'text-red-600' : 'text-emerald-600'} mt-1">${summary.variationPct > 0 ? '+' : ''}${summary.variationPct}%</p></div>
                </div>
                <div class="card">
                  <h2 class="text-sm font-bold text-brand-navy mb-4">Evolução do preço unitário (${summary.unit})</h2>
                  <div class="h-72"><canvas id="chart-price"></canvas></div>
                </div>
              `;

              activeCharts.push(
                new window.Chart(document.getElementById('chart-price'), {
                  type: 'line',
                  data: {
                    labels: series.map((s) => `${s.label} (${s.brand})`),
                    datasets: [{
                      label: 'Preço unitário (R$)',
                      data: series.map((s) => s.unitPrice),
                      borderColor: '#172554',
                      backgroundColor: 'rgba(23, 37, 84, 0.1)',
                      fill: true,
                      tension: 0.25,
                    }],
                  },
                  options: { responsive: true, maintainAspectRatio: false },
                })
              );
            } else {
              const res = await apiFetch(`/api/reports/brand-comparison?productId=${productId}&${getQuery()}`);
              const { brands } = res.data;
              if (!brands.length) {
                resultBox.innerHTML = renderEmpty('Sem marcas registradas', 'Informe a marca ao comprar este produto para comparar preços.');
                if (window.lucide) window.lucide.createIcons({ nodes: [resultBox] });
                return;
              }

              resultBox.innerHTML = `
                <div class="card mb-4">
                  <h2 class="text-sm font-bold text-brand-navy mb-4">Preço médio por marca</h2>
                  <div class="h-64"><canvas id="chart-brands"></canvas></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  ${brands
                    .map(
                      (b) => `
                    <div class="card p-4">
                      <p class="font-bold text-brand-navy">${b.brand} <span class="text-xs font-normal text-ink-secondary">(${b.unit})</span></p>
                      <p class="text-xl font-bold text-brand-emeraldDark mt-1">${formatCurrency(b.avgPrice)} <span class="text-xs font-normal text-ink-secondary">média</span></p>
                      <p class="text-xs text-ink-secondary mt-1">Min: ${formatCurrency(b.minPrice)} • Max: ${formatCurrency(b.maxPrice)} • ${b.records}x</p>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              `;

              activeCharts.push(
                new window.Chart(document.getElementById('chart-brands'), {
                  type: 'bar',
                  data: {
                    labels: brands.map((b) => `${b.brand} (${b.unit})`),
                    datasets: [{
                      label: 'Preço médio (R$)',
                      data: brands.map((b) => b.avgPrice),
                      backgroundColor: '#10B981',
                      borderRadius: 8,
                    }],
                  },
                  options: { responsive: true, maintainAspectRatio: false },
                })
              );
            }
          };

          prodSelect.addEventListener('change', loadProductReport);
          loadProductReport();
        } else if (currentTab === 'discounts') {
          const res = await apiFetch(`/api/reports/discounts?${getQuery()}`);
          const d = res.data;
          if (!d.promoCount) {
            contentEl.innerHTML = renderEmpty('Nenhum desconto registrado no período', 'Aplique promoções no modo compra para acompanhar sua economia.');
            if (window.lucide) window.lucide.createIcons({ nodes: [contentEl] });
            return;
          }

          contentEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="card"><p class="text-xs text-ink-secondary">Total economizado</p><p class="text-2xl font-bold text-emerald-600 mt-1">${formatCurrency(d.totalSaved)}</p></div>
              <div class="card"><p class="text-xs text-ink-secondary">Promoções aproveitadas</p><p class="text-2xl font-bold text-brand-navy mt-1">${d.promoCount}</p></div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div class="card">
                <h2 class="text-sm font-bold text-brand-navy mb-4">Economia por categoria</h2>
                <div class="h-64"><canvas id="chart-disc-cat"></canvas></div>
              </div>
              <div class="card">
                <h2 class="text-sm font-bold text-brand-navy mb-4">Evolução dos descontos</h2>
                <div class="h-64"><canvas id="chart-disc-month"></canvas></div>
              </div>
            </div>
          `;

          activeCharts.push(
            new window.Chart(document.getElementById('chart-disc-cat'), {
              type: 'doughnut',
              data: {
                labels: d.byCategory.map((c) => c.category),
                datasets: [{
                  data: d.byCategory.map((c) => c.total),
                  backgroundColor: ['#10B981', '#172554', '#3B82F6', '#F59E0B', '#8B5CF6', '#EF4444'],
                }],
              },
              options: { responsive: true, maintainAspectRatio: false },
            }),
            new window.Chart(document.getElementById('chart-disc-month'), {
              type: 'bar',
              data: {
                labels: d.monthlySeries.map((m) => m.label),
                datasets: [{
                  label: 'Economia (R$)',
                  data: d.monthlySeries.map((m) => m.total),
                  backgroundColor: '#10B981',
                  borderRadius: 8,
                }],
              },
              options: { responsive: true, maintainAspectRatio: false },
            })
          );
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    document.querySelectorAll('.rep-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.tab;
        document.querySelectorAll('.rep-tab').forEach((b) => {
          b.className = b === btn ? 'rep-tab btn-primary py-2 text-xs shrink-0' : 'rep-tab btn-secondary py-2 text-xs shrink-0';
        });
        loadTab();
      });
    });

    periodSel.addEventListener('change', () => {
      customBox.classList.toggle('hidden', periodSel.value !== 'custom');
      if (periodSel.value !== 'custom') loadTab();
    });
    startInput.addEventListener('change', () => { if (startInput.value && endInput.value) loadTab(); });
    endInput.addEventListener('change', () => { if (startInput.value && endInput.value) loadTab(); });

    loadTab();
  };

  return { html, mount };
}