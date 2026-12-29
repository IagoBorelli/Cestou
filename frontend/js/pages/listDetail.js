import { apiFetch } from '../api/client.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderSkeletonCards } from '../components/skeleton.js';
import { formatCurrency, formatQty, UNITS } from '../utils/format.js';

export function renderListDetailPage({ params, navigate }) {
  const listId = params.id;

  const html = `
    <div class="space-y-6">
      <!-- Topo -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div class="flex items-start gap-3">
          <a href="/lists" data-link class="btn-secondary p-2.5 shrink-0">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
          </a>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h1 id="list-title" class="text-2xl font-bold tracking-tight text-brand-navy truncate">Carregando...</h1>
              <button id="btn-edit-list" title="Editar lista" class="p-1.5 rounded-lg text-slate-400 hover:text-brand-emerald hover:bg-slate-100 shrink-0">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
            </div>
            <p id="list-meta" class="text-xs text-ink-secondary mt-0.5"></p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button id="btn-favorites" class="btn-secondary flex-1 sm:flex-none">
            <i data-lucide="star" class="w-4 h-4 text-amber-500"></i>
            <span>Favoritos</span>
          </button>
          <button id="btn-add-item" class="btn-primary flex-1 sm:flex-none">
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>Adicionar Produto</span>
          </button>
        </div>
      </div>

      <!-- Barra de Ação para o Modo Compra -->
      <div id="start-shopping-bar" class="hidden card bg-brand-navy text-white border-none flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p class="text-sm font-semibold">Tudo pronto para ir ao supermercado?</p>
          <p class="text-xs text-slate-300">Inicie o modo compra para registrar marcas, preços e descontos em tempo real.</p>
        </div>
        <button id="btn-start-shopping" class="btn-primary shrink-0">
          <i data-lucide="shopping-cart" class="w-4 h-4"></i>
          <span>Iniciar Compra</span>
        </button>
      </div>

      <!-- Itens agrupados por categoria -->
      <div id="items-container" class="space-y-4">
        ${renderSkeletonCards(2, 'grid-cols-1')}
      </div>
    </div>
  `;

  const mount = () => {
    let categories = [];
    let currentList = null;

    const loadData = async () => {
      try {
        const [listRes, catRes] = await Promise.all([
          apiFetch(`/api/lists/${listId}`),
          apiFetch('/api/categories'),
        ]);
        currentList = listRes.data.list;
        categories = catRes.data.categories;
        renderList();
      } catch (err) {
        showToast(err.message, 'error');
        navigate('/lists');
      }
    };

    const renderList = () => {
      document.getElementById('list-title').textContent = currentList.name;
      const metaParts = [`${currentList.items.length} itens`];
      if (currentList.estimatedBudget) {
        metaParts.push(`Orçamento: ${formatCurrency(currentList.estimatedBudget)}`);
      }
      if (currentList.description) metaParts.push(currentList.description);
      document.getElementById('list-meta').textContent = metaParts.join(' • ');

      const shoppingBar = document.getElementById('start-shopping-bar');
      shoppingBar.classList.toggle('hidden', currentList.items.length === 0);

      const container = document.getElementById('items-container');
      if (!currentList.items.length) {
        container.innerHTML = `
          <div class="card py-14 text-center">
            <i data-lucide="shopping-basket" class="w-10 h-10 text-slate-300 mx-auto mb-3"></i>
            <p class="text-sm font-semibold text-ink-primary">Sua lista está vazia</p>
            <p class="text-xs text-ink-secondary mt-1">Adicione produtos manualmente ou importe dos seus favoritos.</p>
          </div>
        `;
        if (window.lucide) window.lucide.createIcons({ nodes: [container] });
        return;
      }

      const grouped = currentList.items.reduce((acc, item) => {
        const catName = item.product.category.name;
        if (!acc[catName]) acc[catName] = [];
        acc[catName].push(item);
        return acc;
      }, {});

      container.innerHTML = Object.entries(grouped)
        .map(
          ([catName, items]) => `
          <section class="card p-4 sm:p-5">
            <h2 class="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-3">${catName}</h2>
            <div class="divide-y divide-slate-100">
              ${items
                .map(
                  (item) => `
                <div class="py-3 flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <p class="text-sm font-semibold text-ink-primary truncate">${item.product.name}</p>
                      <button data-fav-product="${item.product.id}" data-is-fav="${item.product.isFavorite}" title="Favoritar produto" class="p-1 text-slate-300 hover:text-amber-500">
                        <i data-lucide="star" class="w-3.5 h-3.5 ${item.product.isFavorite ? 'fill-amber-400 text-amber-400' : ''}"></i>
                      </button>
                    </div>
                    ${item.notes ? `<p class="text-xs text-ink-secondary truncate">${item.notes}</p>` : ''}
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <div class="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                      <button data-qty-minus="${item.id}" data-qty="${item.plannedQuantity}" class="w-9 h-9 flex items-center justify-center text-ink-secondary hover:text-ink-primary font-bold text-base">-</button>
                      <span class="px-2 text-xs font-semibold text-ink-primary min-w-[3.5rem] text-center">${formatQty(item.plannedQuantity)} ${item.unit}</span>
                      <button data-qty-plus="${item.id}" data-qty="${item.plannedQuantity}" class="w-9 h-9 flex items-center justify-center text-ink-secondary hover:text-ink-primary font-bold text-base">+</button>
                    </div>
                    <button data-remove-item="${item.id}" class="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
        )
        .join('');

      if (window.lucide) window.lucide.createIcons({ nodes: [container] });

      container.querySelectorAll('[data-qty-minus], [data-qty-plus]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.qtyMinus || btn.dataset.qtyPlus;
          const currentQty = Number(btn.dataset.qty);
          const delta = btn.dataset.qtyPlus ? 1 : -1;
          const nextQty = Math.max(1, currentQty + delta);
          if (nextQty === currentQty) return;

          try {
            await apiFetch(`/api/items/${id}`, { method: 'PUT', body: { plannedQuantity: nextQty } });
            loadData();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      container.querySelectorAll('[data-remove-item]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/items/${btn.dataset.removeItem}`, { method: 'DELETE' });
            showToast('Item removido.', 'info');
            loadData();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      container.querySelectorAll('[data-fav-product]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const nextFav = btn.dataset.isFav !== 'true';
          try {
            await apiFetch(`/api/products/${btn.dataset.favProduct}`, {
              method: 'PUT',
              body: { isFavorite: nextFav },
            });
            showToast(nextFav ? 'Adicionado aos favoritos!' : 'Removido dos favoritos.', 'info');
            loadData();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    };

    // Modal: Editar lista inline
    document.getElementById('btn-edit-list')?.addEventListener('click', () => {
      if (!currentList) return;
      openModal({
        title: 'Editar lista',
        contentHtml: `
          <form id="edit-list-inline-form" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Nome da lista *</label>
              <input name="name" type="text" required value="${currentList.name}" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Descrição</label>
              <input name="description" type="text" value="${currentList.description || ''}" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Orçamento estimado (R$)</label>
              <input name="estimatedBudget" type="number" step="0.01" min="0" inputmode="decimal" value="${currentList.estimatedBudget || ''}" class="input-field" />
            </div>
            <button type="submit" class="btn-primary w-full py-3">Salvar alterações</button>
          </form>
        `,
        onMount: ({ close }) => {
          const form = document.getElementById('edit-list-inline-form');
          form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/lists/${listId}`, {
                method: 'PUT',
                body: {
                  name: form.name.value.trim(),
                  description: form.description.value.trim() || null,
                  estimatedBudget: form.estimatedBudget.value ? Number(form.estimatedBudget.value) : null,
                },
              });
              showToast('Lista atualizada!', 'success');
              close();
              loadData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });

    // Modal: Adicionar Produto
    document.getElementById('btn-add-item')?.addEventListener('click', () => {
      openModal({
        title: 'Adicionar produto à lista',
        contentHtml: `
          <form id="add-item-form" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Nome do produto *</label>
              <input name="productName" type="text" required placeholder="Ex: Arroz, Feijão, Detergente" class="input-field" autofocus />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-medium text-ink-primary mb-1.5">Categoria *</label>
                <select name="categoryId" required class="input-field">
                  ${categories.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-ink-primary mb-1.5">Unidade</label>
                <select name="unit" class="input-field">
                  ${UNITS.map((u) => `<option value="${u}">${u}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Quantidade planejada *</label>
              <input name="plannedQuantity" type="number" step="0.01" min="0.01" value="1" inputmode="decimal" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium text-ink-primary mb-1.5">Observação (opcional)</label>
              <input name="notes" type="text" placeholder="Ex: Integral, pacote 5kg" class="input-field" />
            </div>
            <label class="flex items-center gap-2 text-sm text-ink-primary cursor-pointer">
              <input name="isFavorite" type="checkbox" class="rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald" />
              <span>Salvar nos produtos favoritos</span>
            </label>
            <button type="submit" class="btn-primary w-full py-3">Adicionar à lista</button>
          </form>
        `,
        onMount: ({ close }) => {
          const form = document.getElementById('add-item-form');
          form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/lists/${listId}/items`, {
                method: 'POST',
                body: {
                  productName: form.productName.value.trim(),
                  categoryId: form.categoryId.value,
                  unit: form.unit.value,
                  plannedQuantity: Number(form.plannedQuantity.value),
                  notes: form.notes.value.trim() || null,
                  isFavorite: form.isFavorite.checked,
                },
              });
              showToast('Produto adicionado!', 'success');
              close();
              loadData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });

    // Modal: Adicionar dos Favoritos
    document.getElementById('btn-favorites')?.addEventListener('click', async () => {
      try {
        const res = await apiFetch('/api/products?favorite=true');
        const favs = res.data.products;

        openModal({
          title: 'Produtos favoritos',
          contentHtml: favs.length
            ? `<div class="space-y-2">
                ${favs
                  .map(
                    (p) => `
                  <div class="flex items-center justify-between p-3 rounded-xl border border-slate-200">
                    <div>
                      <p class="text-sm font-semibold text-ink-primary">${p.name}</p>
                      <p class="text-xs text-ink-secondary">${p.category.name} • ${p.defaultUnit}</p>
                    </div>
                    <button data-add-fav="${p.id}" data-unit="${p.defaultUnit}" class="btn-primary py-1.5 px-3 text-xs">Adicionar</button>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : `<p class="text-sm text-ink-secondary text-center py-6">Você ainda não favoritou nenhum produto. Toque na estrela ao lado de um item para salvá-lo aqui.</p>`,
          onMount: ({ close }) => {
            document.querySelectorAll('[data-add-fav]').forEach((btn) => {
              btn.addEventListener('click', async () => {
                try {
                  await apiFetch(`/api/lists/${listId}/items`, {
                    method: 'POST',
                    body: {
                      productId: btn.dataset.addFav,
                      plannedQuantity: 1,
                      unit: btn.dataset.unit,
                    },
                  });
                  showToast('Favorito adicionado à lista!', 'success');
                  close();
                  loadData();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              });
            });
          },
        });
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-start-shopping')?.addEventListener('click', () => {
      navigate(`/shopping/${listId}`);
    });

    loadData();
  };

  return { html, mount };
}