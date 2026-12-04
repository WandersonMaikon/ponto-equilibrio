// Persistência local (BL-02, ADR-0002). A "storage" é injetada para poder
// testar no Node com um objeto simples { getItem, setItem, removeItem }.
import { DEFAULT_INPUT, HEATING_TYPES, SALE_UNITS } from '../core/pricing.js';

export const STORAGE_KEY = 'pe:v1:recipe';
export const SCHEMA_VERSION = 2;

export function defaultState() {
  return { schemaVersion: SCHEMA_VERSION, ...structuredClone(DEFAULT_INPUT) };
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Mescla `saved` sobre `defaults`, mantendo só chaves conhecidas e tipos compatíveis. */
function mergeKnown(defaults, saved) {
  if (!isPlainObject(saved)) return defaults;
  const out = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (!(key in saved)) continue;
    const d = defaults[key];
    const s = saved[key];
    if (isPlainObject(d)) out[key] = mergeKnown(d, s);
    else if (Array.isArray(d)) out[key] = Array.isArray(s) ? s : d;
    else if (typeof s === typeof d) out[key] = s;
  }
  return out;
}

function sanitizeMaterials(list) {
  const clean = list
    .filter(isPlainObject)
    .map((item, index) => ({
      id: Number.isInteger(item.id) ? item.id : index + 1,
      name: typeof item.name === 'string' ? item.name : '',
      packPrice: Number(item.packPrice) || 0,
      packQty: Number(item.packQty) || 0,
      usedQty: Number(item.usedQty) || 0,
      unit: ['g', 'ml', 'un'].includes(item.unit) ? item.unit : 'g',
    }));
  // ids únicos
  const seen = new Set();
  let next = Math.max(0, ...clean.map((i) => i.id)) + 1;
  for (const item of clean) {
    if (seen.has(item.id)) item.id = next++;
    seen.add(item.id);
  }
  return clean;
}

/**
 * v1 (bolo) → v2 (qualquer produto). Na v1 os ingredientes, a batedeira e a
 * mão de obra eram por bolo, e só o forno era dividido pelos "bolos na
 * fornada". A v2 lança tudo por produção e divide pelo rendimento. Migra com
 * rendimento 1 e divide o tempo de forno pela fornada antiga: o preço salvo
 * continua exatamente o mesmo.
 */
function migrateV1toV2(v1) {
  const { recipeName, ingredients, oven, ...rest } = v1;
  const out = { ...rest, schemaVersion: 2, yield: { qty: 1, unit: 'un' } };
  if (recipeName !== undefined) out.productName = recipeName;
  if (ingredients !== undefined) out.materials = ingredients;
  if (isPlainObject(oven)) {
    const { cakesPerBatch, ...heating } = oven;
    const perBatch = Math.max(1, Math.floor(Number(cakesPerBatch) || 1));
    if (typeof heating.minutes === 'number') heating.minutes = heating.minutes / perBatch;
    out.heating = heating;
  }
  return out;
}

/** Converte qualquer JSON salvo para o formato atual. */
export function migrate(raw) {
  if (!isPlainObject(raw)) return defaultState();
  if (raw.schemaVersion === 1) raw = migrateV1toV2(raw);
  if (raw.schemaVersion !== SCHEMA_VERSION) return defaultState();

  const state = mergeKnown(defaultState(), raw);
  state.schemaVersion = SCHEMA_VERSION;
  state.materials = sanitizeMaterials(state.materials);
  if (state.materials.length === 0) state.materials = defaultState().materials;
  if (!HEATING_TYPES.includes(state.heating.type)) state.heating.type = 'gas';
  if (!(state.yield.unit in SALE_UNITS)) state.yield.unit = 'un';
  if (!(state.yield.qty > 0)) state.yield.qty = 1;
  return state;
}

export function load(storage) {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (!text) return { state: defaultState(), restored: false };
    return { state: migrate(JSON.parse(text)), restored: true };
  } catch {
    return { state: defaultState(), restored: false };
  }
}

export function save(storage, state) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false; // cota cheia ou modo privado
  }
}
