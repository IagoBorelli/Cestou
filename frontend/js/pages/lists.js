import { apiFetch } from '../api/client.js';
import { openModal, confirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderSkeletonCards } from '../components/skeleton.js';
import { formatCurrency, formatDate } from '../utils/format.js';

const STATUS_LABELS = {
  DRAFT: { text: 'Planejando', cls: 'bg-slate-100 text-slate-700' },
  IN_PROGRESS: { text: 'Em andamento', cls: 'bg-amber-50 text-amber-700' },
  COMPLETED: { text: 'Finalizada', cls: 'bg-emerald-50 text-emerald-700' },
  ARCHIVED: { text: 'Arquivada', cls: 'bg-slate-100 text-slate-500' },
};

export function renderListsPage({ navigate }) {
  const html = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-brand-navy">Listas de Compras</h1>
          <p class="text-sm text-ink-secondary mt-0.5">Crie, organize e duplique suas listas.</p>
        </div>
        <button id="btn-new-list" class="btn-primary w-full sm:w-auto">
          <i data-lucide="plus" class="w-4 h-4"></i>
          <span>Nova Lista</span>
        </button>
      </div>

      <div id="lists-container" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        ${renderSkeletonCards(3)}
      </div>
    </div>
  `;

  const openListFormModal = (existingList = null, onSaved) => {
    openModal({
      title: existingList ? 'Editar lista' : 'Nova lista de compras',
      contentHtml: `
        <form id="list-form" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-ink-primary mb-1.5">Nome da lista *</label>
            <input name="name" type="text" required value="${existingList?.name || ''}" placeholder="Ex: Compra do mês, Feira semanal" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium text-ink-primary mb-1.5">Descrição (opcional)</label>
            <input name="description" type="text" value="${existingList?.description || ''}" placeholder="Ex: Supermercado Atacadão" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium text-ink-primary mb-1.5">Orçamento estimado (R$)</label>
            <input name="estimatedBudget" type="number" step="0.01" min="0" inputmode="decimal" value="${existingList?.estimatedBudget || ''}" placeholder="0,00" class="input-field" />
          </div>
          <div class="flex gap-2.5 pt-2">
            <button type="submit" class="btn-primary flex-1 py-3">
              ${existingList ? 'Salvar alterações' : 'Criar lista'}
            </button>
          </div>
        </form>
      `,
      onMount: ({ close }) => {
        const form = document.getElementById('list-form');
        form?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            name: form.name.value.trim(),
            description: form.description.value.trim() || null,
            estimatedBudget: form.estimatedBudget.value ? Number(form.estimatedBudget.value) : null,
          };

          try {
            if (existingList) {
              await apiFetch(`/api/lists/${existingList.id}`, { method: 'PUT', body: payload });
              showToast('Lista atualizada!', 'success');
            } else {
              const res = await apiFetch('/api/lists', { method: 'POST', body: payload });
              showToast('Lista criada!', 'success');
              close();
              navigate(`/lists/${res.data.list.id}`);
              return;
            }
            close();
            onSaved();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  };

  const mount = () => {
    const container = document.getElementById('lists-container');

    const loadLists = async () => {
      try {
        const res = await apiFetch('/api/lists');
        const lists = res.data.lists;

        if (!lists.length) {
          container.innerHTML = `
            <div class="card col-span-full flex flex-col items-center justify-center text-center py-14">
              <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-brand-emerald flex items-center justify-center mb-3">
                <i data-lucide="list-plus" class="w-6 h-6"></i>
              </div>
              <h2 class="text-base font-semibold text-ink-primary">Nenhuma lista criada ainda</h2>
              <p class="text-sm text-ink-secondary max-w-xs mt-1">Crie sua primeira lista para adicionar produtos e planejar suas compras.</p>
              <button id="btn-empty-new-list" class="btn-primary mt-4">
                <i data-lucide="plus" class="w-4 h-4"></i>
                <span>Criar primeira lista</span>
              </button>
            </div>
          `;
          if (window.lucide) window.lucide.createIcons({ nodes: [container] });
          document.getElementById('btn-empty-new-list')?.addEventListener('click', () => {
            openListFormModal(null, loadLists);
          });
          return;
        }

        container.innerHTML = lists
          .map((list) => {
            const st = STATUS_LABELS[list.status] || STATUS_LABELS.DRAFT;
            return `
              <div class="card flex flex-col justify-between gap-4 hover:border-emerald-200 transition-colors">
                <div>
                  <div class="flex items-start justify-between gap-2">
                    <a href="/lists/${list.id}" data-link class="text-base font-bold text-brand-navy hover:text-brand-emeraldDark transition-colors line-clamp-1">
                      ${list.name}
                    </a>
                    <span class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}">${st.text}</span>
                  </div>
                  ${list.description ? `<p class="text-xs text-ink-secondary mt-1 line-clamp-2">${list.description}</p>` : ''}
                  <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                    <span class="inline-flex items-center gap-1">
                      <i data-lucide="package" class="w-3.5 h-3.5"></i>
                      ${list.totalItems} ${list.totalItems === 1 ? 'item' : 'itens'}
                    </span>
                    ${
                      list.estimatedBudget
                        ? `<span class="inline-flex items-center gap-1 font-medium text-ink-primary">
                             <i data-lucide="wallet" class="w-3.5 h-3.5 text-brand-emerald"></i>
                             ${formatCurrency(list.estimatedBudget)}
                           </span>`
                        : ''
                    }
                    <span>${formatDate(list.createdAt)}</span>
                  </div>
                </div>

                <div class="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <a href="/lists/${list.id}" data-link class="btn-secondary flex-1 py-2 text-xs">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    <span>Abrir</span>
                  </a>
                  <button data-duplicate="${list.id}" title="Duplicar lista" class="btn-secondary p-2">
                    <i data-lucide="copy" class="w-4 h-4"></i>
                  </button>
                  <button data-delete="${list.id}" title="Excluir lista" class="btn-secondary p-2 hover:text-red-600 hover:border-red-200">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                  </button>
                </div>
              </div>
            `;
          })
          .join('');

        if (window.lucide) window.lucide.createIcons({ nodes: [container] });

        container.querySelectorAll('[data-duplicate]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await apiFetch(`/api/lists/${btn.dataset.duplicate}/duplicate`, { method: 'POST' });
              showToast('Lista duplicada com sucesso!', 'success');
              loadLists();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });

        container.querySelectorAll('[data-delete]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const confirmed = await confirmModal({
              title: 'Excluir lista',
              message: 'Tem certeza que deseja excluir esta lista? Essa ação não pode ser desfeita.',
              confirmText: 'Excluir',
              danger: true,
            });
            if (!confirmed) return;

            try {
              await apiFetch(`/api/lists/${btn.dataset.delete}`, { method: 'DELETE' });
              showToast('Lista excluída.', 'info');
              loadLists();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    document.getElementById('btn-new-list')?.addEventListener('click', () => {
      openListFormModal(null, loadLists);
    });

    loadLists();
  };

  return { html, mount };
}