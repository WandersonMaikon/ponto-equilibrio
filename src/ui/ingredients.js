// Lista de matérias-primas: renderização e eventos (delegação no contêiner).
import { materialCost } from '../core/pricing.js';
import { formatBRL } from '../core/format.js';
import { $, escapeHtml } from './dom.js';

const UNITS = ['g', 'ml', 'un'];
const INPUT =
  'w-full border border-stone-200 bg-white py-1.5 text-xs sm:text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500';

function rowHtml(item) {
  const name = escapeHtml(item.name || 'matéria-prima');
  const unitOptions = UNITS.map(
    (u) => `<option value="${u}" ${item.unit === u ? 'selected' : ''}>${u}</option>`,
  ).join('');

  return `
    <div class="sm:col-span-4">
      <label class="sm:hidden text-[10px] font-semibold uppercase text-stone-400 block mb-0.5" for="ing-name-${item.id}">Matéria-prima</label>
      <input id="ing-name-${item.id}" data-field="name" type="text" value="${escapeHtml(item.name)}" placeholder="Ex: farinha, glicerina, linha" maxlength="80" autocomplete="off"
        aria-label="Nome da matéria-prima"
        class="${INPUT} rounded-lg px-2.5" />
    </div>
    <div class="ing-fields grid grid-cols-3 sm:contents gap-2">
      <div class="sm:col-span-2">
        <label class="sm:hidden text-[10px] font-semibold uppercase text-stone-400 block mb-0.5" aria-hidden="true">Pacote (R$)</label>
        <input data-field="packPrice" type="number" inputmode="decimal" step="0.05" min="0" value="${item.packPrice}"
          aria-label="Preço do pacote de ${name}, em reais"
          class="${INPUT} rounded-lg px-2 text-right" />
      </div>
      <div class="sm:col-span-2">
        <label class="sm:hidden text-[10px] font-semibold uppercase text-stone-400 block mb-0.5" aria-hidden="true">Total (<span data-unit-label>${item.unit}</span>)</label>
        <div class="flex items-center">
          <input data-field="packQty" type="number" inputmode="decimal" step="1" min="0" value="${item.packQty}"
            aria-label="Quantidade no pacote de ${name}"
            class="${INPUT} rounded-l-lg border-r-0 px-2 text-right" />
          <select data-field="unit" aria-label="Unidade de ${name}"
            class="rounded-r-lg border border-stone-200 bg-stone-100 px-1 py-1.5 text-[11px] font-semibold text-stone-600 focus:outline-none">
            ${unitOptions}
          </select>
        </div>
      </div>
      <div class="sm:col-span-2">
        <label class="sm:hidden text-[10px] font-semibold uppercase text-stone-400 block mb-0.5" aria-hidden="true">Usado (<span data-unit-label>${item.unit}</span>)</label>
        <input data-field="usedQty" type="number" inputmode="decimal" step="1" min="0" value="${item.usedQty}"
          aria-label="Quantidade de ${name} usada na produção"
          class="${INPUT} rounded-lg px-2 text-right font-semibold text-amber-800" />
      </div>
    </div>
    <div class="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-stone-200/60">
      <span class="sm:hidden text-xs text-stone-500">Custo na produção:</span>
      <div class="flex items-center gap-1.5">
        <span data-cost class="text-xs sm:text-sm font-bold text-stone-800 whitespace-nowrap">${formatBRL(materialCost(item))}</span>
        <button type="button" data-remove title="Remover matéria-prima" aria-label="Remover ${name}"
          class="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </button>
      </div>
    </div>`;
}

export function renderIngredients(ingredients) {
  const container = $('ingredients-list');
  container.innerHTML = '';
  for (const item of ingredients) {
    const row = document.createElement('div');
    row.className =
      'ing-row bg-stone-50/90 hover:bg-stone-100/70 transition rounded-xl p-2.5 sm:p-2 border border-stone-200/70 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center';
    row.dataset.ingId = String(item.id);
    row.innerHTML = rowHtml(item);
    container.appendChild(row);
  }
}

/** Atualiza o custo e os rótulos acessíveis de uma linha sem recriá-la (mantém o foco). */
export function refreshRow(item) {
  const row = document.querySelector(`.ing-row[data-ing-id="${item.id}"]`);
  if (!row) return;
  row.querySelector('[data-cost]').textContent = formatBRL(materialCost(item));
  row.querySelectorAll('[data-unit-label]').forEach((el) => (el.textContent = item.unit));
  const name = item.name || 'matéria-prima';
  row.querySelector('[data-field="packPrice"]').setAttribute('aria-label', `Preço do pacote de ${name}, em reais`);
  row.querySelector('[data-field="packQty"]').setAttribute('aria-label', `Quantidade no pacote de ${name}`);
  row.querySelector('[data-field="unit"]').setAttribute('aria-label', `Unidade de ${name}`);
  row.querySelector('[data-field="usedQty"]').setAttribute('aria-label', `Quantidade de ${name} usada na produção`);
  row.querySelector('[data-remove]').setAttribute('aria-label', `Remover ${name}`);
}

/**
 * Liga os eventos da lista.
 * @param {{ onChange: (id:number, field:string, value:any) => void, onRemove: (id:number) => void }} handlers
 */
export function bindIngredientEvents({ onChange, onRemove }) {
  const container = $('ingredients-list');

  const handle = (e) => {
    const field = e.target.dataset.field;
    const row = e.target.closest('.ing-row');
    if (!field || !row) return;
    const id = Number(row.dataset.ingId);
    let value = e.target.value;
    if (e.target.type === 'number') value = Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : 0;
    onChange(id, field, value);
  };
  container.addEventListener('input', handle);
  container.addEventListener('change', (e) => {
    if (e.target.tagName === 'SELECT') handle(e);
  });

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    onRemove(Number(btn.closest('.ing-row').dataset.ingId));
  });
}

export function focusIngredientName(id) {
  const input = $(`ing-name-${id}`);
  if (input) {
    input.focus();
    input.select();
  }
}
