import { apiFetch } from '../api/client.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatQty } from '../utils/format.js';
import { previewItemTotals } from '../services/discountPreview.js';

const DISCOUNT_LABELS = {
  NONE: 'Sem desconto',
  PERCENTAGE: 'Desconto percentual (%)',
  FIXED: 'Desconto em valor fixo (R$)',
  BULK_QUANTITY: 'Desconto por quantidade',
  BUY_X_PAY_Y: 'Leve X, Pague Y',
  PROMO_UNIT_PRICE: 'Preço promocional por unidade',
};

export function renderShoppingModePage({ params, navigate }) {
  const listId = params.id;

  const html = `
    <div class="min-h-screen flex flex-col bg-surface-bg pb-36">
      <!-- Header Compacto Fixo -->
      <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3">
        <div class="max-w-3xl mx-auto">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <a href="/lists/${listId}" data-link class="p-2 -ml-2 rounded-xl text-ink-secondary hover:bg-slate-100">
                <i data-lucide="arrow-left" class="w-5 h-5"></i>
              </a>
              <div class="min-w-0">
                <h1 id="shop-list-name" class="text-base font-bold text-brand-navy truncate">Carregando...</h1>
                <p id="shop-progress-text" class="text-xs text-ink-secondary">0 de 0 comprados</p>
              </div>
            </div>
            <span id="shop-progress-pct" class="text-xs font-bold text-brand-emeraldDark bg-emerald-50 px-2.5 py-1 rounded-full">0%</span>
          </div>

          <!-- Barra de Progresso -->
          <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2.5">
            <div id="shop-progress-bar" class="h-full bg-brand-emerald transition-all duration-300" style="width: 0%"></div>
          </div>
        </div>
      </header>

      <!-- Lista de Produtos -->
      <main id="shop-items-container" class="flex-1 w-full max-w-3xl mx-auto px-4 py-5 space-y-6">
        <div class="card py-12 text-center text-sm text-ink-secondary">Carregando produtos...</div>
      </main>

      <!-- Resumo Financeiro Fixo no Rodapé -->
      <footer class="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div class="max-w-3xl mx-auto space-y-2.5">
          <div class="flex items-center justify-between text-xs text-ink-secondary">
            <div class="flex items-center gap-3">
              <span>Subtotal: <strong id="sum-subtotal" class="text-ink-primary">R$ 0,00</strong></span>
              <span class="text-emerald-600">Descontos: <strong id="sum-discount">-R$ 0,00</strong></span>
            </div>
            <span id="sum-budget-diff" class="font-semibold"></span>
          </div>

          <div class="flex items-center justify-between gap-4">
            <div>
              <p class="text-[11px] uppercase tracking-wider font-semibold text-ink-secondary">Total parcial</p>
              <p id="sum-total" class="text-2xl font-bold text-brand-navy leading-tight">R$ 0,00</p>
            </div>
            <button id="btn-open-finalize" disabled class="btn-primary py-3 px-5 text-sm">
              <i data-lucide="check-circle-2" class="w-4 h-4"></i>
              <span>Finalizar Compra</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  `;

  const mount = () => {
    let currentList = null;
    let userBrands = [];

    const loadData = async () => {
      try {
        const [listRes, brandsRes] = await Promise.all([
          apiFetch(`/api/lists/${listId}`),
          apiFetch('/api/brands'),
        ]);
        currentList = listRes.data.list;
        userBrands = brandsRes.data.brands;
        renderShoppingUI();
      } catch (err) {
        showToast(err.message, 'error');
        navigate('/lists');
      }
    };

    const getSummary = () => {
      const items = currentList.items || [];
      const purchased = items.filter((i) => i.isPurchased);
      const pending = items.filter((i) => !i.isPurchased);
      const subtotal = purchased.reduce((acc, i) => acc + Number(i.calculatedSubtotal || 0), 0);
      const discount = purchased.reduce((acc, i) => acc + Number(i.calculatedDiscount || 0), 0);
      const total = purchased.reduce((acc, i) => acc + Number(i.calculatedTotal || 0), 0);
      const budget = currentList.estimatedBudget ? Number(currentList.estimatedBudget) : null;

      return { items, purchased, pending, subtotal, discount, total, budget };
    };

    const renderShoppingUI = () => {
      const { items, purchased, pending, subtotal, discount, total, budget } = getSummary();
      const pct = items.length ? Math.round((purchased.length / items.length) * 100) : 0;

      document.getElementById('shop-list-name').textContent = currentList.name;
      document.getElementById('shop-progress-text').textContent = `${purchased.length} de ${items.length} comprados • ${pending.length} pendentes`;
      document.getElementById('shop-progress-pct').textContent = `${pct}%`;
      document.getElementById('shop-progress-bar').style.width = `${pct}%`;

      document.getElementById('sum-subtotal').textContent = formatCurrency(subtotal);
      document.getElementById('sum-discount').textContent = `-${formatCurrency(discount)}`;
      document.getElementById('sum-total').textContent = formatCurrency(total);

      const budgetEl = document.getElementById('sum-budget-diff');
      if (budget !== null) {
        const diff = budget - total;
        if (diff >= 0) {
          budgetEl.textContent = `Restam ${formatCurrency(diff)}`;
          budgetEl.className = 'font-semibold text-emerald-600';
        } else {
          budgetEl.textContent = `Acima ${formatCurrency(Math.abs(diff))}`;
          budgetEl.className = 'font-semibold text-red-600';
        }
      } else {
        budgetEl.textContent = '';
      }

      const btnFinalize = document.getElementById('btn-open-finalize');
      btnFinalize.disabled = purchased.length === 0;

      const container = document.getElementById('shop-items-container');
      const renderItemCard = (item) => {
        const checked = item.isPurchased;
        return `
          <div class="card p-3.5 sm:p-4 flex items-center gap-3.5 transition-all ${checked ? 'bg-emerald-50/40 border-emerald-200/80' : 'hover:border-slate-300'}">
            <button data-toggle-item="${item.id}" class="w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0 transition-all active:scale-90 ${
              checked ? 'bg-brand-emerald border-brand-emerald text-white' : 'border-slate-300 bg-white'
            }">
              ${checked ? '<i data-lucide="check" class="w-4 h-4 stroke-[3]"></i>' : ''}
            </button>

            <div data-edit-item="${item.id}" class="min-w-0 flex-1 cursor-pointer">
              <p class="text-sm font-semibold ${checked ? 'line-through text-ink-secondary' : 'text-ink-primary'} truncate">
                ${item.product.name}
              </p>
              <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary mt-0.5">
                <span>${formatQty(checked ? item.purchasedQuantity : item.plannedQuantity)} ${item.unit}</span>
                ${checked && item.brand?.name ? `<span>• ${item.brand.name}</span>` : ''}
                ${checked && item.unitPrice ? `<span>• ${formatCurrency(item.unitPrice)}/${item.unit}</span>` : ''}
                ${!checked && item.notes ? `<span>• ${item.notes}</span>` : ''}
              </div>
            </div>

            ${
              checked
                ? `<div data-edit-item="${item.id}" class="text-right shrink-0 cursor-pointer">
                     <p class="text-sm font-bold text-brand-navy">${formatCurrency(item.calculatedTotal)}</p>
                     ${
                       Number(item.calculatedDiscount) > 0
                         ? `<p class="text-[11px] font-medium text-emerald-600">-${formatCurrency(item.calculatedDiscount)}</p>`
                         : ''
                     }
                   </div>`
                : `<button data-edit-item="${item.id}" class="btn-secondary py-1.5 px-3 text-xs shrink-0">Registrar</button>`
            }
          </div>
        `;
      };

      let sectionsHtml = '';
      if (pending.length) {
        sectionsHtml += `
          <section class="space-y-2.5">
            <h2 class="text-xs font-bold uppercase tracking-wider text-ink-secondary px-1">Pendentes (${pending.length})</h2>
            ${pending.map(renderItemCard).join('')}
          </section>
        `;
      }

      if (purchased.length) {
        sectionsHtml += `
          <section class="space-y-2.5">
            <h2 class="text-xs font-bold uppercase tracking-wider text-emerald-700 px-1">No carrinho (${purchased.length})</h2>
            ${purchased.map(renderItemCard).join('')}
          </section>
        `;
      }

      container.innerHTML = sectionsHtml;
      if (window.lucide) window.lucide.createIcons({ nodes: [container] });

      // Checkbox: se já comprado, desmarca direto; se pendente, abre Bottom Sheet
      container.querySelectorAll('[data-toggle-item]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const item = currentList.items.find((i) => i.id === btn.dataset.toggleItem);
          if (!item) return;

          if (item.isPurchased) {
            try {
              await apiFetch(`/api/items/${item.id}/purchase`, {
                method: 'PUT',
                body: { isPurchased: false },
              });
              showToast(`${item.product.name} voltou para pendentes.`, 'info');
              loadData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          } else {
            openItemPurchaseSheet(item);
          }
        });
      });

      // Clicar no item ou em "Registrar" abre o Bottom Sheet para preencher/editar
      container.querySelectorAll('[data-edit-item]').forEach((el) => {
        el.addEventListener('click', () => {
          const item = currentList.items.find((i) => i.id === el.dataset.editItem);
          if (item) openItemPurchaseSheet(item);
        });
      });
    };

    const openItemPurchaseSheet = (item) => {
      const meta = item.discountMeta || {};
      const initialQty = item.purchasedQuantity ?? item.plannedQuantity;
      const initialPrice = item.unitPrice ?? '';
      const initialType = item.discountType || 'NONE';

      openModal({
        title: item.product.name,
        contentHtml: `
          <form id="purchase-item-form" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-ink-secondary mb-1">Marca adquirida</label>
              <input name="brandName" list="user-brands-datalist" type="text" value="${item.brand?.name || ''}" placeholder="Ex: Tio João, Camil, Ypê" class="input-field" />
              <datalist id="user-brands-datalist">
                ${userBrands.map((b) => `<option value="${b.name}"></option>`).join('')}
              </datalist>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-ink-secondary mb-1">Quantidade (${item.unit}) *</label>
                <input name="purchasedQuantity" type="number" step="0.01" min="0.01" inputmode="decimal" required value="${initialQty}" class="input-field text-base font-semibold" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-ink-secondary mb-1">Preço unitário (R$) *</label>
                <input name="unitPrice" type="number" step="0.01" min="0" inputmode="decimal" required value="${initialPrice}" placeholder="0,00" class="input-field text-base font-semibold" autofocus />
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-ink-secondary mb-1">Tipo de desconto / promoção</label>
              <select name="discountType" class="input-field">
                ${Object.entries(DISCOUNT_LABELS)
                  .map(([k, label]) => `<option value="${k}" ${initialType === k ? 'selected' : ''}>${label}</option>`)
                  .join('')}
              </select>
            </div>

            <!-- Campos dinâmicos de desconto -->
            <div id="discount-fields" class="space-y-3"></div>

            <div>
              <label class="block text-xs font-semibold text-ink-secondary mb-1">Observação (opcional)</label>
              <input name="notes" type="text" value="${item.notes || ''}" placeholder="Ex: Embalagem econômica" class="input-field" />
            </div>

            <!-- Prévia em tempo real -->
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1 text-sm">
              <div class="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span id="prev-subtotal">R$ 0,00</span>
              </div>
              <div class="flex justify-between text-emerald-600">
                <span>Desconto</span>
                <span id="prev-discount">-R$ 0,00</span>
              </div>
              <div class="flex justify-between font-bold text-brand-navy pt-1 border-t border-slate-200">
                <span>Total do item</span>
                <span id="prev-total">R$ 0,00</span>
              </div>
            </div>

            <button type="submit" class="btn-primary w-full py-3.5 text-base">
              Salvar no Carrinho
            </button>
          </form>
        `,
        onMount: ({ close }) => {
          const form = document.getElementById('purchase-item-form');
          const discountFields = document.getElementById('discount-fields');

          const renderDiscountFields = () => {
            const type = form.discountType.value;
            if (type === 'PERCENTAGE') {
              discountFields.innerHTML = `
                <div>
                  <label class="block text-xs font-semibold text-ink-secondary mb-1">Percentual de desconto (%)</label>
                  <input name="discountValue" type="number" step="0.01" min="0" max="100" inputmode="decimal" value="${item.discountValue || ''}" placeholder="Ex: 10" class="input-field" />
                </div>`;
            } else if (type === 'FIXED') {
              discountFields.innerHTML = `
                <div>
                  <label class="block text-xs font-semibold text-ink-secondary mb-1">Valor do desconto (R$)</label>
                  <input name="discountValue" type="number" step="0.01" min="0" inputmode="decimal" value="${item.discountValue || ''}" placeholder="Ex: 10,00" class="input-field" />
                </div>`;
            } else if (type === 'BULK_QUANTITY') {
              discountFields.innerHTML = `
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">Qtd. mínima</label>
                    <input name="minQty" type="number" step="1" min="1" inputmode="numeric" value="${meta.minQty || 2}" class="input-field" />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">Desconto total (R$)</label>
                    <input name="discountValue" type="number" step="0.01" min="0" inputmode="decimal" value="${item.discountValue || ''}" placeholder="Ex: 5,00" class="input-field" />
                  </div>
                </div>`;
            } else if (type === 'BUY_X_PAY_Y') {
              discountFields.innerHTML = `
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">Leve (X)</label>
                    <input name="buyQty" type="number" step="1" min="2" inputmode="numeric" value="${meta.buyQty || 3}" class="input-field" />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">Pague (Y)</label>
                    <input name="payQty" type="number" step="1" min="1" inputmode="numeric" value="${meta.payQty || 2}" class="input-field" />
                  </div>
                </div>`;
            } else if (type === 'PROMO_UNIT_PRICE') {
              discountFields.innerHTML = `
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">A partir de (qtd)</label>
                    <input name="minQty" type="number" step="1" min="1" inputmode="numeric" value="${meta.minQty || 3}" class="input-field" />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-ink-secondary mb-1">Preço promo/un (R$)</label>
                    <input name="promoUnitPrice" type="number" step="0.01" min="0" inputmode="decimal" value="${meta.promoUnitPrice || ''}" placeholder="0,00" class="input-field" />
                  </div>
                </div>`;
            } else {
              discountFields.innerHTML = '';
            }
            updatePreview();
          };

          const collectPayload = () => {
            const type = form.discountType.value;
            const discountMeta = {};
            if (form.minQty) discountMeta.minQty = Number(form.minQty.value);
            if (form.buyQty) discountMeta.buyQty = Number(form.buyQty.value);
            if (form.payQty) discountMeta.payQty = Number(form.payQty.value);
            if (form.promoUnitPrice) discountMeta.promoUnitPrice = Number(form.promoUnitPrice.value);

            return {
              isPurchased: true,
              brandName: form.brandName.value.trim() || null,
              purchasedQuantity: Number(form.purchasedQuantity.value),
              unitPrice: Number(form.unitPrice.value),
              discountType: type,
              discountValue: form.discountValue?.value ? Number(form.discountValue.value) : null,
              discountMeta: Object.keys(discountMeta).length ? discountMeta : null,
              notes: form.notes.value.trim() || null,
            };
          };

          const updatePreview = () => {
            const p = collectPayload();
            const res = previewItemTotals({
              quantity: p.purchasedQuantity,
              unitPrice: p.unitPrice,
              discountType: p.discountType,
              discountValue: p.discountValue,
              discountMeta: p.discountMeta,
            });
            document.getElementById('prev-subtotal').textContent = formatCurrency(res.subtotal);
            document.getElementById('prev-discount').textContent = `-${formatCurrency(res.discountAmount)}`;
            document.getElementById('prev-total').textContent = formatCurrency(res.totalPrice);
          };

          form.discountType.addEventListener('change', renderDiscountFields);
          form.addEventListener('input', updatePreview);
          renderDiscountFields();

          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/items/${item.id}/purchase`, {
                method: 'PUT',
                body: collectPayload(),
              });
              showToast(`${item.product.name} salvo no carrinho!`, 'success');
              close();
              loadData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    };

    // Modal de Confirmação para Finalizar Compra
    document.getElementById('btn-open-finalize')?.addEventListener('click', () => {
      const { purchased, pending, subtotal, discount, total, budget } = getSummary();
      openModal({
        title: 'Finalizar compra',
        contentHtml: `
          <div class="space-y-4">
            <p class="text-sm text-ink-secondary">
              Confira o resumo antes de salvar no histórico. ${
                pending.length > 0
                  ? `<strong class="text-amber-600">${pending.length} item(ns) pendente(s) não entrarão no valor final.</strong>`
                  : 'Todos os itens da lista foram comprados!'
              }
            </p>
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
              <div class="flex justify-between"><span>Itens comprados</span><strong>${purchased.length}</strong></div>
              <div class="flex justify-between"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
              <div class="flex justify-between text-emerald-600"><span>Economia em descontos</span><strong>-${formatCurrency(discount)}</strong></div>
              ${budget !== null ? `<div class="flex justify-between text-ink-secondary"><span>Orçamento estimado</span><span>${formatCurrency(budget)}</span></div>` : ''}
              <div class="flex justify-between text-base font-bold text-brand-navy pt-2 border-t border-slate-200">
                <span>Total final</span>
                <span>${formatCurrency(total)}</span>
              </div>
            </div>
            <button id="btn-confirm-finalize" class="btn-primary w-full py-3.5 text-base">
              Confirmar e Salvar Compra
            </button>
          </div>
        `,
        onMount: ({ close }) => {
          const btn = document.getElementById('btn-confirm-finalize');
          btn?.addEventListener('click', async () => {
            try {
              btn.disabled = true;
              await apiFetch('/api/purchases/finalize', {
                method: 'POST',
                body: { shoppingListId: listId },
              });
              showToast('Compra finalizada e registrada no histórico!', 'success');
              close();
              navigate('/history');
            } catch (err) {
              showToast(err.message, 'error');
              btn.disabled = false;
            }
          });
        },
      });
    });

    loadData();
  };

  return { html, mount };
}