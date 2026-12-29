import { apiFetch } from '../api/client.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDate, formatQty } from '../utils/format.js';

export function renderHistoryPage({ navigate }) {
  const currentYear = new Date().getFullYear();

  const html = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-brand-navy">Histórico de Compras</h1>
          <p class="text-sm text-ink-secondary mt-0.5">Consulte compras anteriores, marcas e preços registrados.</p>
        </div>

        <div class="flex items-center gap-2">
          <select id="filter-month" class="input-field py-2 text-xs w-auto">
            <option value="">Todos os meses</option>
            ${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
              .map((m, idx) => `<option value="${idx + 1}">${m}</option>`)
              .join('')}
          </select>
          <select id="filter-year" class="input-field py-2 text-xs w-auto">
            <option value="">Todos os anos</option>
            ${[currentYear, currentYear - 1, currentYear - 2]
              .map((y) => `<option value="${y}">${y}</option>`)
              .join('')}
          </select>
        </div>
      </div>

      <div id="history-list" class="space-y-3">
        <div class="card py-12 text-center text-sm text-ink-secondary">Carregando histórico...</div>
      </div>
    </div>
  `;

  const mount = () => {
    const container = document.getElementById('history-list');
    const monthSel = document.getElementById('filter-month');
    const yearSel = document.getElementById('filter-year');

    const loadHistory = async () => {
      const params = new URLSearchParams();
      if (monthSel.value && yearSel.value) {
        params.set('month', monthSel.value);
        params.set('year', yearSel.value);
      } else if (yearSel.value) {
        params.set('year', yearSel.value);
      }

      try {
        const res = await apiFetch(`/api/purchases?${params.toString()}`);
        const purchases = res.data.purchases;

        if (!purchases.length) {
          container.innerHTML = `
            <div class="card py-14 text-center">
              <i data-lucide="receipt" class="w-10 h-10 text-slate-300 mx-auto mb-3"></i>
              <p class="text-sm font-semibold text-ink-primary">Nenhuma compra encontrada</p>
              <p class="text-xs text-ink-secondary mt-1">Finalize uma compra no modo supermercado para iniciar seu histórico.</p>
            </div>
          `;
          if (window.lucide) window.lucide.createIcons({ nodes: [container] });
          return;
        }

        container.innerHTML = purchases
          .map(
            (p) => `
          <div class="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-200 transition-colors">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <h2 class="text-base font-bold text-brand-navy">${p.listNameSnapshot}</h2>
                <span class="text-xs text-ink-secondary">• ${formatDate(p.purchaseDate)}</span>
              </div>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                <span>${p.itemCount} ${p.itemCount === 1 ? 'produto' : 'produtos'}</span>
                ${Number(p.discountTotal) > 0 ? `<span class="text-emerald-600 font-medium">Economia: ${formatCurrency(p.discountTotal)}</span>` : ''}
                ${p.estimatedBudgetSnapshot ? `<span>Orçamento: ${formatCurrency(p.estimatedBudgetSnapshot)}</span>` : ''}
              </div>
            </div>

            <div class="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <p class="text-lg font-bold text-brand-navy">${formatCurrency(p.finalTotal)}</p>
              <div class="flex items-center gap-2">
                <button data-view-purchase="${p.id}" class="btn-secondary py-2 px-3 text-xs">Detalhes</button>
                <button data-dup-purchase="${p.id}" title="Duplicar como nova lista" class="btn-primary py-2 px-3 text-xs">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                  <span class="hidden sm:inline">Nova Lista</span>
                </button>
              </div>
            </div>
          </div>
        `
          )
          .join('');

        if (window.lucide) window.lucide.createIcons({ nodes: [container] });

        container.querySelectorAll('[data-view-purchase]').forEach((btn) => {
          btn.addEventListener('click', () => openPurchaseDetail(btn.dataset.viewPurchase));
        });

        container.querySelectorAll('[data-dup-purchase]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              const res = await apiFetch(`/api/purchases/${btn.dataset.dupPurchase}/duplicate`, { method: 'POST' });
              showToast('Nova lista criada a partir da compra!', 'success');
              navigate(`/lists/${res.data.list.id}`);
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    const openPurchaseDetail = async (id) => {
      try {
        const res = await apiFetch(`/api/purchases/${id}`);
        const p = res.data.purchase;

        openModal({
          title: `${p.listNameSnapshot} (${formatDate(p.purchaseDate)})`,
          contentHtml: `
            <div class="space-y-4">
              <div class="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                ${p.items
                  .map(
                    (i) => `
                  <div class="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <div class="min-w-0">
                      <p class="font-semibold text-ink-primary truncate">${i.productNameSnapshot}</p>
                      <p class="text-xs text-ink-secondary">
                        ${formatQty(i.quantity)} ${i.unit} × ${formatCurrency(i.unitPrice)}
                        ${i.brandNameSnapshot ? ` • ${i.brandNameSnapshot}` : ''}
                      </p>
                    </div>
                    <div class="text-right shrink-0">
                      <p class="font-bold text-brand-navy">${formatCurrency(i.totalPrice)}</p>
                      ${Number(i.discountAmount) > 0 ? `<p class="text-[11px] text-emerald-600">-${formatCurrency(i.discountAmount)}</p>` : ''}
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>

              <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1 text-sm">
                <div class="flex justify-between text-ink-secondary"><span>Subtotal</span><span>${formatCurrency(p.subtotal)}</span></div>
                <div class="flex justify-between text-emerald-600"><span>Descontos</span><span>-${formatCurrency(p.discountTotal)}</span></div>
                <div class="flex justify-between font-bold text-brand-navy pt-1 border-t border-slate-200">
                  <span>Total pago</span>
                  <span>${formatCurrency(p.finalTotal)}</span>
                </div>
              </div>
            </div>
          `,
        });
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    monthSel.addEventListener('change', () => {
      if (monthSel.value && !yearSel.value) yearSel.value = String(currentYear);
      loadHistory();
    });
    yearSel.addEventListener('change', loadHistory);

    loadHistory();
  };

  return { html, mount };
}