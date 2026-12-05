// Persistência local (BL-02, ADR-0002). A "storage" é injetada para poder
// testar no Node com um objeto simples { getItem, setItem, removeItem }.
//
// Formatos salvos:
//   v1 (v0.1–v0.2) uma receita de bolo
//   v2 (v0.3)      um produto qualquer, tudo por produção ÷ rendimento
//   v3 (fase 2)    caderno: negócio + matérias-primas + produtos
//   v4 (v0.5)      produto com outras formas de venda (RN-18): saleForms
import { DEFAULT_INPUT, HEATING_TYPES, SALE_UNITS } from '../core/pricing.js';
import { UNITS } from '../core/units.js';
import { emptyBusiness } from '../core/catalog.js';

/** Nome da chave mantido desde a v0.1 para não perder dados (ADR-0002). */
export const STORAGE_KEY = 'pe:v1:recipe';
export const SCHEMA_VERSION = 4;

/** Caderno vazio: o primeiro uso começa sem exemplo (RF-14). */
export function defaultState() {
  return { schemaVersion: SCHEMA_VERSION, business: emptyBusiness(), materials: [], products: [] };
}

export function makeId(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '');
/** Número finito ≥ 0, ou null (campo vazio). */
const numOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

// -----------------------------------------------------------------------------
// v1 → v2 → v3
// -----------------------------------------------------------------------------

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

/**
 * v1 (bolo) → v2 (qualquer produto). Na v1 os ingredientes, a batedeira e a
 * mão de obra eram por bolo, e só o forno era dividido pelos "bolos na
 * fornada". Migra com rendimento 1 e divide o tempo de forno pela fornada
 * antiga: o preço salvo continua exatamente o mesmo.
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

/**
 * v2 (um produto) → v3 (caderno). Os dados do negócio saem do produto; cada
 * ingrediente vira uma matéria-prima do cadastro; o produto passa a apontar
 * para elas. O preço continua o mesmo (RF-25).
 */
function migrateV2toV3(raw) {
  const v2 = mergeKnown({ schemaVersion: 2, ...structuredClone(DEFAULT_INPUT) }, raw);
  const now = new Date().toISOString();
  const list = Array.isArray(v2.materials) ? v2.materials.filter(isPlainObject) : [];
  const materials = list.map((m, i) => ({
    id: `m${i + 1}`,
    name: text(m.name) || `Matéria-prima ${i + 1}`,
    packPrice: numOrNull(m.packPrice),
    packQty: numOrNull(m.packQty),
    packUnit: ['g', 'ml', 'un'].includes(m.unit) ? m.unit : 'g',
    updatedAt: now,
  }));
  return {
    schemaVersion: 3,
    business: {
      monthlySalary: numOrNull(v2.labor.monthlySalary),
      monthlyHours: numOrNull(v2.labor.monthlyHours),
      monthlyFixedCosts: numOrNull(v2.fixed.monthlyFixedCosts),
      gasCylinderPrice: numOrNull(v2.heating.gasCylinderPrice),
      tariffKwh: numOrNull(v2.energy.tariffKwh),
      defaultMarginPct: numOrNull(v2.marginPct) ?? 30,
      defaultSalesFeePct: numOrNull(v2.salesFeePct) ?? 0,
    },
    materials,
    products: [
      {
        id: 'p1',
        name: text(v2.productName) || 'Meu produto',
        yield: { qty: v2.yield.qty > 0 ? v2.yield.qty : 1, unit: v2.yield.unit in SALE_UNITS ? v2.yield.unit : 'un' },
        items: list.map((m, i) => ({ materialId: `m${i + 1}`, qty: numOrNull(m.usedQty), unit: materials[i].packUnit })),
        heating: {
          type: HEATING_TYPES.includes(v2.heating.type) ? v2.heating.type : 'gas',
          minutes: numOrNull(v2.heating.minutes),
          gasConsumptionKgH: numOrNull(v2.heating.gasConsumptionKgH),
          electricWatts: numOrNull(v2.heating.electricWatts),
        },
        appliances: { watts: numOrNull(v2.energy.applianceWatts), minutes: numOrNull(v2.energy.applianceMinutes) },
        laborMinutes: numOrNull(v2.labor.activeMinutes),
        packaging: numOrNull(v2.packaging),
        marginPct: numOrNull(v2.marginPct) ?? 30,
        salesFeePct: numOrNull(v2.salesFeePct) ?? 0,
        roundUp: Boolean(v2.roundUp),
        monthlyVolume: numOrNull(v2.fixed.monthlyVolume),
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

// -----------------------------------------------------------------------------
// Saneamento do v3: só chaves conhecidas, tipos certos, referências válidas
// -----------------------------------------------------------------------------

function sanitizeBusiness(b) {
  const base = emptyBusiness();
  if (!isPlainObject(b)) return base;
  const out = {};
  for (const key of Object.keys(base)) out[key] = key in b ? numOrNull(b[key]) : base[key];
  if (out.defaultMarginPct === null) out.defaultMarginPct = base.defaultMarginPct;
  if (out.defaultSalesFeePct === null) out.defaultSalesFeePct = base.defaultSalesFeePct;
  return out;
}

function uniqueIds(list, prefix) {
  const seen = new Set();
  for (const item of list) {
    if (!item.id || seen.has(item.id)) item.id = makeId(prefix);
    seen.add(item.id);
  }
  return list;
}

function sanitizeMaterials(list) {
  if (!Array.isArray(list)) return [];
  return uniqueIds(
    list.filter(isPlainObject).map((m) => ({
      id: text(m.id, 40),
      name: text(m.name),
      packPrice: numOrNull(m.packPrice),
      packQty: numOrNull(m.packQty),
      packUnit: m.packUnit in UNITS ? m.packUnit : 'g',
      updatedAt: text(m.updatedAt, 40) || null,
    })),
    'm',
  );
}

function sanitizeSaleForms(list) {
  if (!Array.isArray(list)) return [];
  return uniqueIds(
    list.filter(isPlainObject).map((f) => ({
      id: text(f.id, 40),
      unit: f.unit in SALE_UNITS ? f.unit : 'fatia',
      yieldQty: numOrNull(f.yieldQty),
      packaging: numOrNull(f.packaging),
      extraMinutes: numOrNull(f.extraMinutes),
      chargedPrice: numOrNull(f.chargedPrice),
    })),
    'f',
  );
}

function sanitizeProducts(list, materialIds) {
  if (!Array.isArray(list)) return [];
  return uniqueIds(
    list.filter(isPlainObject).map((p) => {
      const heating = isPlainObject(p.heating) ? p.heating : {};
      const appliances = isPlainObject(p.appliances) ? p.appliances : {};
      const yieldObj = isPlainObject(p.yield) ? p.yield : {};
      return {
        id: text(p.id, 40),
        name: text(p.name),
        yield: { qty: numOrNull(yieldObj.qty), unit: yieldObj.unit in SALE_UNITS ? yieldObj.unit : 'un' },
        items: (Array.isArray(p.items) ? p.items : [])
          .filter((i) => isPlainObject(i) && materialIds.has(i.materialId))
          .map((i) => ({ materialId: i.materialId, qty: numOrNull(i.qty), unit: i.unit in UNITS ? i.unit : 'g' })),
        heating: {
          type: HEATING_TYPES.includes(heating.type) ? heating.type : 'none',
          minutes: numOrNull(heating.minutes),
          gasConsumptionKgH: numOrNull(heating.gasConsumptionKgH),
          electricWatts: numOrNull(heating.electricWatts),
        },
        appliances: { watts: numOrNull(appliances.watts), minutes: numOrNull(appliances.minutes) },
        laborMinutes: numOrNull(p.laborMinutes),
        packaging: numOrNull(p.packaging),
        marginPct: Math.min(80, numOrNull(p.marginPct) ?? 30),
        salesFeePct: Math.min(50, numOrNull(p.salesFeePct) ?? 0),
        roundUp: Boolean(p.roundUp),
        monthlyVolume: numOrNull(p.monthlyVolume),
        saleForms: sanitizeSaleForms(p.saleForms),
        createdAt: text(p.createdAt, 40) || null,
        updatedAt: text(p.updatedAt, 40) || null,
      };
    }),
    'p',
  );
}

/** Converte qualquer JSON salvo (v1 a v4) para o formato atual. */
export function migrate(raw) {
  if (!isPlainObject(raw)) return defaultState();
  if (raw.schemaVersion === 1) raw = migrateV1toV2(raw);
  if (raw.schemaVersion === 2) raw = migrateV2toV3(raw);
  // v3 → v4: os produtos ganham "outras formas de venda", que começam vazias (o saneamento cria a lista).
  if (raw.schemaVersion === 3) raw = { ...raw, schemaVersion: 4 };
  if (raw.schemaVersion !== SCHEMA_VERSION) return defaultState();

  const materials = sanitizeMaterials(raw.materials);
  return {
    schemaVersion: SCHEMA_VERSION,
    business: sanitizeBusiness(raw.business),
    materials,
    products: sanitizeProducts(raw.products, new Set(materials.map((m) => m.id))),
  };
}

// -----------------------------------------------------------------------------
// Aparelho e backup
// -----------------------------------------------------------------------------

export function load(storage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return { state: defaultState(), restored: false };
    return { state: migrate(JSON.parse(raw)), restored: true };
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

/** Texto do arquivo de backup (RF-24). */
export function exportBackup(state) {
  return JSON.stringify({ app: 'ponto-equilibrio', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

/** Lê um arquivo de backup. Não aceita qualquer JSON: precisa ter cara de backup do app. */
export function parseBackup(fileText) {
  let raw;
  try {
    raw = JSON.parse(fileText);
  } catch {
    return { ok: false, error: 'O arquivo não é um backup válido (JSON ilegível).' };
  }
  if (!isPlainObject(raw) || ![1, 2, 3, 4].includes(raw.schemaVersion)) {
    return { ok: false, error: 'O arquivo não parece um backup do Ponto Equilíbrio.' };
  }
  return { ok: true, state: migrate(raw) };
}
