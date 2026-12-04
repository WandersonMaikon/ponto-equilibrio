// Ponto de entrada: estado → motor → UI. Fluxo de mão única (docs/03-arquitetura.md).
import { calculatePricing, LIMITS, HEATING_TYPES } from './core/pricing.js';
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
  syncHeatingType();
  syncFeePresets();
  renderIngredients(state.materials);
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
// Forno ou fogão: gás, elétrico ou "não uso"
// -----------------------------------------------------------------------------
function syncHeatingType() {
  const type = state.heating.type;
  document.querySelectorAll('[data-heating-type]').forEach((btn) => {
    const active = btn.dataset.heatingType === type;
    btn.setAttribute('aria-checked', String(active));
    btn.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll('[data-heating-only]').forEach((el) => {
    el.hidden = !el.dataset.heatingOnly.split(' ').includes(type);
  });
}

function setHeatingType(type) {
  state.heating.type = type;
  syncHeatingType();
  update();
}

document.querySelectorAll('[data-heating-type]').forEach((btn) => {
  btn.addEventListener('click', () => setHeatingType(btn.dataset.heatingType));
  btn.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = HEATING_TYPES.indexOf(state.heating.type);
    const next = HEATING_TYPES[(i + step + HEATING_TYPES.length) % HEATING_TYPES.length];
    setHeatingType(next);
    document.querySelector(`[data-heating-type="${next}"]`).focus();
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
// Matérias-primas
// -----------------------------------------------------------------------------
bindIngredientEvents({
  onChange(id, field, value) {
    const item = state.materials.find((i) => i.id === id);
    if (!item) return;
    item[field] = value;
    refreshRow(item);
    update();
  },
  onRemove(id) {
    if (state.materials.length <= 1) {
      showToast('Mantenha pelo menos 1 matéria-prima no produto.', { warning: true });
      return;
    }
    const index = state.materials.findIndex((i) => i.id === id);
    const [removed] = state.materials.splice(index, 1);
    renderIngredients(state.materials);
    update();
    showToast(`"${removed.name || 'Matéria-prima'}" removido.`, {
      action: 'Desfazer',
      onAction() {
        state.materials.splice(index, 0, removed);
        renderIngredients(state.materials);
        update();
      },
    });
  },
});

$('add-ingredient-btn').addEventListener('click', () => {
  const id = Math.max(0, ...state.materials.map((i) => i.id)) + 1;
  state.materials.push({ id, name: 'Nova matéria-prima', packPrice: 5, packQty: 1000, usedQty: 100, unit: 'g' });
  renderIngredients(state.materials);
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
      showToast('Seu produto voltou.');
    },
  });
});

$('share-btn').addEventListener('click', async () => {
  const outcome = await shareText(buildSummary(state.productName, result), 'Ficha de precificação');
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
  registerServiceWorker();
}

// Versão nova (BL-14): o SW novo espera; a pessoa decide quando atualizar.
async function registerServiceWorker() {
  let updateRequested = false;
  const offerUpdate = (worker) =>
    showToast('Nova versão disponível.', {
      action: 'Atualizar',
      duration: 0,
      onAction() {
        updateRequested = true;
        worker.postMessage('skip-waiting');
      },
    });

  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!updateRequested) return; // primeira instalação: não recarrega
      updateRequested = false;
      persist.flush();
      location.reload();
    });
    // App instalado fica aberto por dias: procura versão nova ao voltar para ele.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  } catch {
    // sem service worker o app funciona, só não fica offline
  }
}
