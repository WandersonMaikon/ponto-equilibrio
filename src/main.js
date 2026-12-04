// Ponto de entrada: estado → motor → UI. Fluxo de mão única (docs/03-arquitetura.md).
import { calculatePricing, LIMITS } from './core/pricing.js';
import { buildSummary } from './core/summary.js';
import { load, save, defaultState } from './state/storage.js';
import { $, debounce, getPath, setPath } from './ui/dom.js';
import { showToast } from './ui/toast.js';
import { renderIngredients, refreshRow, bindIngredientEvents, focusIngredientName } from './ui/ingredients.js';
import { renderResults, announcement } from './ui/results.js';
import { shareText } from './ui/share.js';

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null; // bloqueado (modo privado antigo, política do navegador)
  }
})();

let { state } = load(storage);
let result = null;

// -----------------------------------------------------------------------------
// Persistência
// -----------------------------------------------------------------------------
const setSaveStatus = (ok) => {
  const el = $('save-status');
  el.querySelector('span').textContent = ok ? 'Salvo neste aparelho' : 'Não foi possível salvar';
  el.classList.toggle('text-rose-600', !ok);
};
const persist = debounce(() => setSaveStatus(save(storage, state)), 300);
window.addEventListener('pagehide', () => persist.flush());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') persist.flush();
});

// -----------------------------------------------------------------------------
// Ciclo: mudou o estado → recalcula → renderiza → salva
// -----------------------------------------------------------------------------
const announce = debounce(() => {
  if (result) $('sr-announcer').textContent = announcement(result);
}, 1200);

function update() {
  result = calculatePricing(state);
  renderResults(result, state);
  persist();
  announce();
}

// -----------------------------------------------------------------------------
// Campos simples ligados por data-bind="caminho.no.estado"
// -----------------------------------------------------------------------------
const boundFields = () => document.querySelectorAll('[data-bind]');

function clampForPath(path, value) {
  const limit = LIMITS[path];
  return limit ? Math.min(limit.max, Math.max(limit.min, value)) : value;
}

function readField(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'number' || el.type === 'range') {
    const n = el.valueAsNumber;
    return clampForPath(el.dataset.bind, Number.isFinite(n) ? n : 0);
  }
  return el.value;
}

function writeField(el, value) {
  if (el.type === 'checkbox') el.checked = Boolean(value);
  else el.value = value ?? '';
}

function fillAllFields() {
  boundFields().forEach((el) => writeField(el, getPath(state, el.dataset.bind)));
  syncOvenType();
  syncFeePresets();
  renderIngredients(state.ingredients);
}

document.addEventListener('input', (e) => {
  const path = e.target.dataset?.bind;
  if (!path) return;
  const value = readField(e.target);
  setPath(state, path, value);
  // Mantém pares campo/slider sincronizados (sem mexer no campo que está sendo digitado)
  boundFields().forEach((el) => {
    if (el !== e.target && el.dataset.bind === path) writeField(el, value);
  });
  if (path === 'salesFeePct') syncFeePresets();
  update();
});

// Ao sair do campo, mostra o valor limitado (ex.: digitou 95% → mostra 80%)
document.addEventListener('change', (e) => {
  const path = e.target.dataset?.bind;
  if (path && LIMITS[path]) writeField(e.target, getPath(state, path));
});

// -----------------------------------------------------------------------------
// Tipo de forno
// -----------------------------------------------------------------------------
function syncOvenType() {
  const type = state.oven.type;
  document.querySelectorAll('[data-oven-type]').forEach((btn) => {
    const active = btn.dataset.ovenType === type;
    btn.setAttribute('aria-checked', String(active));
    btn.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll('[data-oven-only]').forEach((el) => {
    el.hidden = el.dataset.ovenOnly !== type;
  });
}

document.querySelectorAll('[data-oven-type]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.oven.type = btn.dataset.ovenType;
    syncOvenType();
    update();
  });
  btn.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    state.oven.type = state.oven.type === 'gas' ? 'electric' : 'gas';
    syncOvenType();
    document.querySelector(`[data-oven-type="${state.oven.type}"]`).focus();
    update();
  });
});

// -----------------------------------------------------------------------------
// Atalhos de taxa
// -----------------------------------------------------------------------------
function syncFeePresets() {
  document.querySelectorAll('.fee-preset-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.fee) === Number(state.salesFeePct)));
  });
}

document.querySelectorAll('.fee-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.salesFeePct = Number(btn.dataset.fee);
    boundFields().forEach((el) => {
      if (el.dataset.bind === 'salesFeePct') writeField(el, state.salesFeePct);
    });
    syncFeePresets();
    update();
  });
});

// -----------------------------------------------------------------------------
// Ingredientes
// -----------------------------------------------------------------------------
bindIngredientEvents({
  onChange(id, field, value) {
    const item = state.ingredients.find((i) => i.id === id);
    if (!item) return;
    item[field] = value;
    refreshRow(item);
    update();
  },
  onRemove(id) {
    if (state.ingredients.length <= 1) {
      showToast('Mantenha pelo menos 1 ingrediente na receita.', { warning: true });
      return;
    }
    const index = state.ingredients.findIndex((i) => i.id === id);
    const [removed] = state.ingredients.splice(index, 1);
    renderIngredients(state.ingredients);
    update();
    showToast(`"${removed.name || 'Ingrediente'}" removido.`, {
      action: 'Desfazer',
      onAction() {
        state.ingredients.splice(index, 0, removed);
        renderIngredients(state.ingredients);
        update();
      },
    });
  },
});

$('add-ingredient-btn').addEventListener('click', () => {
  const id = Math.max(0, ...state.ingredients.map((i) => i.id)) + 1;
  state.ingredients.push({ id, name: 'Novo ingrediente', packPrice: 5, packQty: 1000, usedQty: 100, unit: 'g' });
  renderIngredients(state.ingredients);
  update();
  focusIngredientName(id);
});

// -----------------------------------------------------------------------------
// Cabeçalho: restaurar, compartilhar, instalar
// -----------------------------------------------------------------------------
$('reset-btn').addEventListener('click', () => {
  const previous = structuredClone(state);
  state = defaultState();
  fillAllFields();
  update();
  showToast('Valores padrão restaurados.', {
    action: 'Desfazer',
    onAction() {
      state = previous;
      fillAllFields();
      update();
      showToast('Sua receita voltou.');
    },
  });
});

$('share-btn').addEventListener('click', async () => {
  const outcome = await shareText(buildSummary(state.recipeName, result), 'Ficha de precificação');
  if (outcome === 'copied') showToast('Resumo copiado. É só colar no WhatsApp!');
  else if (outcome === 'failed') showToast('Não foi possível copiar automaticamente.', { warning: true });
});

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  $('install-btn').hidden = false;
});
$('install-btn').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('install-btn').hidden = true;
});
window.addEventListener('appinstalled', () => {
  $('install-btn').hidden = true;
  showToast('App instalado! Agora ele abre direto da tela inicial.');
});

// -----------------------------------------------------------------------------
// Barra mobile
// -----------------------------------------------------------------------------
$('mobile-details-btn').addEventListener('click', () => {
  $('result-card').scrollIntoView({ behavior: 'smooth' });
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(
    ([entry]) => $('mobile-bar').classList.toggle('is-hidden', entry.isIntersecting),
    { threshold: 0.3 },
  ).observe($('result-card'));
}

// -----------------------------------------------------------------------------
// Início
// -----------------------------------------------------------------------------
fillAllFields();
update();

// Pede ao navegador para não apagar os dados (Safari apaga após 7 dias sem uso)
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
