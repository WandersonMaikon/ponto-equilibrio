import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  load,
  save,
  migrate,
  defaultState,
  exportBackup,
  parseBackup,
  STORAGE_KEY,
  SCHEMA_VERSION,
} from '../src/state/storage.js';
import { calculatePricing, DEFAULT_INPUT } from '../src/core/pricing.js';
import { priceProduct } from '../src/core/catalog.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
    },
    data,
  };
}

const priceOf = (state, index = 0) => priceProduct(state.business, state.products[index], state.materials).result;

test('sem nada salvo: caderno vazio, sem produto de exemplo (RF-14)', () => {
  const { state, restored } = load(memoryStorage());
  assert.equal(restored, false);
  assert.equal(state.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(state.products, []);
  assert.deepEqual(state.materials, []);
  assert.equal(state.business.monthlySalary, null);
  assert.equal(state.business.gasCylinderPrice, null);
});

test('salvar e carregar devolve o mesmo caderno', () => {
  const storage = memoryStorage();
  const state = migrate({ schemaVersion: 2, ...structuredClone(DEFAULT_INPUT) });
  state.products[0].name = 'Sabonete de lavanda';
  state.business.monthlyFixedCosts = 0;
  assert.equal(save(storage, state), true);
  const { state: loaded, restored } = load(storage);
  assert.equal(restored, true);
  assert.deepEqual(loaded, state);
});

test('JSON corrompido volta ao caderno vazio sem quebrar', () => {
  const { state, restored } = load(memoryStorage({ [STORAGE_KEY]: '{oops' }));
  assert.equal(restored, false);
  assert.deepEqual(state, defaultState());
});

test('v2 (v0.3) vira o primeiro produto do caderno com o mesmo preço (RF-25)', () => {
  const v2 = { schemaVersion: 2, ...structuredClone(DEFAULT_INPUT), productName: 'Bolo de laranja' };
  const s = migrate(v2);
  assert.equal(s.products.length, 1);
  assert.equal(s.products[0].name, 'Bolo de laranja');
  assert.equal(s.materials.length, 6);
  assert.equal(s.business.monthlySalary, 2640);
  assert.equal(s.business.gasCylinderPrice, 117);
  assert.equal(s.products[0].items[0].materialId, s.materials[0].id);
  const before = calculatePricing(structuredClone(DEFAULT_INPUT));
  const after = priceOf(s);
  assert.ok(Math.abs(after.finalPrice - before.finalPrice) < 1e-9);
  assert.equal(after.breakEvenUnits, before.breakEvenUnits);
});

test('v1 (bolo, v0.2) migra até o caderno sem mudar o preço', () => {
  const v1 = {
    schemaVersion: 1,
    recipeName: 'Bolo de cenoura',
    ingredients: [{ id: 1, name: 'Cenoura', packPrice: 6, packQty: 1000, usedQty: 300, unit: 'g' }],
    oven: { type: 'electric', minutes: 40, cakesPerBatch: 2, gasCylinderPrice: 117, gasConsumptionKgH: 0.15, electricWatts: 2000 },
    energy: { tariffKwh: 0.95, applianceWatts: 600, applianceMinutes: 6 },
    packaging: 2.5,
    labor: { monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 },
    fixed: { monthlyFixedCosts: 300, monthlyVolume: 100 },
    marginPct: 30,
    salesFeePct: 0,
    roundUp: false,
  };
  // Regra antiga: forno ÷ bolos na fornada; o resto por bolo.
  const ovenPerCake = (((2000 * (40 / 60)) / 1000) * 0.95) / 2;
  const oldCost = 1.8 + ovenPerCake + 0.057 + 2.5 + 11 + 3;
  const s = migrate(v1);
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.equal(s.products[0].name, 'Bolo de cenoura');
  assert.equal(s.products[0].heating.minutes, 20);
  assert.ok(Math.abs(priceOf(s).totalUnitCost - oldCost) < 1e-9);
});

test('saneamento: campos estranhos saem, tipos errados viram vazio, limites valem', () => {
  const s = migrate({
    schemaVersion: 3,
    hacker: true,
    business: { monthlySalary: 'muito', monthlyHours: -5, monthlyFixedCosts: '300', extra: 1 },
    materials: [{ id: 'm1', name: 'Farinha', packPrice: 5, packQty: 1, packUnit: 'saco' }, 'lixo'],
    products: [
      {
        id: 'p1',
        name: 'Pão',
        yield: { qty: 10, unit: 'balde' },
        items: [{ materialId: 'm1', qty: 500, unit: 'g' }, { materialId: 'nao-existe', qty: 1, unit: 'g' }],
        heating: { type: 'lenha' },
        marginPct: 95,
      },
    ],
  });
  assert.equal('hacker' in s, false);
  assert.equal(s.business.monthlySalary, null);
  assert.equal(s.business.monthlyHours, null);
  assert.equal(s.business.monthlyFixedCosts, 300);
  assert.equal('extra' in s.business, false);
  assert.equal(s.materials.length, 1);
  assert.equal(s.materials[0].packUnit, 'g');
  const p = s.products[0];
  assert.equal(p.yield.unit, 'un');
  assert.equal(p.items.length, 1);
  assert.equal(p.heating.type, 'none');
  assert.equal(p.marginPct, 80);
});

test('ids duplicados ou ausentes ganham id novo', () => {
  const s = migrate({
    schemaVersion: 3,
    materials: [
      { id: 'm1', name: 'A', packUnit: 'g' },
      { id: 'm1', name: 'B', packUnit: 'g' },
      { name: 'C', packUnit: 'g' },
    ],
  });
  assert.equal(new Set(s.materials.map((m) => m.id)).size, 3);
});

test('versão desconhecida volta ao caderno vazio', () => {
  assert.deepEqual(migrate({ schemaVersion: 99 }), defaultState());
});

test('save não quebra quando o storage lança erro (cota cheia)', () => {
  const broken = {
    setItem: () => {
      throw new Error('QuotaExceeded');
    },
  };
  assert.equal(save(broken, defaultState()), false);
});

test('backup: exportar e importar devolve o mesmo caderno (RF-24)', () => {
  const state = migrate({ schemaVersion: 2, ...structuredClone(DEFAULT_INPUT) });
  const back = parseBackup(exportBackup(state));
  assert.equal(back.ok, true);
  assert.deepEqual(back.state, state);
});

test('backup: recusa arquivo que não é do app', () => {
  assert.equal(parseBackup('não é json').ok, false);
  assert.equal(parseBackup('{"nome":"planilha"}').ok, false);
  assert.equal(parseBackup('[1,2]').ok, false);
});

test('v3 → v4: produtos ganham formas de venda vazias, sem mudar o resto (RN-18)', () => {
  const s = migrate({
    schemaVersion: 3,
    products: [{ id: 'p1', name: 'Bolo', yield: { qty: 1, unit: 'un' }, items: [], monthlyVolume: 100 }],
  });
  assert.equal(s.schemaVersion, 4);
  assert.deepEqual(s.products[0].saleForms, []);
  assert.equal(s.products[0].monthlyVolume, 100);
});

test('saneamento das formas de venda: unidade válida, números ou vazio, ids únicos', () => {
  const s = migrate({
    schemaVersion: 4,
    products: [
      {
        id: 'p1',
        name: 'Bolo',
        saleForms: [
          { id: 'f1', unit: 'fatia', yieldQty: 12, packaging: 0.5, extraMinutes: '10', chargedPrice: 6, hacker: 1 },
          { id: 'f1', unit: 'balde', yieldQty: -3, packaging: 'muito' },
          'lixo',
        ],
      },
    ],
  });
  const [a, b] = s.products[0].saleForms;
  assert.equal(s.products[0].saleForms.length, 2);
  assert.deepEqual(a, { id: 'f1', unit: 'fatia', yieldQty: 12, packaging: 0.5, extraMinutes: 10, chargedPrice: 6 });
  assert.equal(b.unit, 'fatia');
  assert.equal(b.yieldQty, null);
  assert.equal(b.packaging, null);
  assert.notEqual(b.id, 'f1');
});
