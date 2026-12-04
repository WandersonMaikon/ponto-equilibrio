import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, migrate, defaultState, STORAGE_KEY } from '../src/state/storage.js';
import { calculatePricing } from '../src/core/pricing.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    data,
  };
}

test('sem nada salvo carrega o padrão', () => {
  const { state, restored } = load(memoryStorage());
  assert.equal(restored, false);
  assert.deepEqual(state, defaultState());
});

test('salvar e carregar devolve o mesmo estado', () => {
  const storage = memoryStorage();
  const state = defaultState();
  state.productName = 'Sabonete de lavanda';
  state.marginPct = 42;
  state.heating.type = 'none';
  state.yield = { qty: 12, unit: 'un' };
  assert.equal(save(storage, state), true);
  const { state: loaded, restored } = load(storage);
  assert.equal(restored, true);
  assert.deepEqual(loaded, state);
});

test('JSON corrompido volta ao padrão sem quebrar', () => {
  const { state, restored } = load(memoryStorage({ [STORAGE_KEY]: '{oops' }));
  assert.equal(restored, false);
  assert.deepEqual(state, defaultState());
});

test('campos ausentes são preenchidos e campos estranhos descartados', () => {
  const s = migrate({ schemaVersion: 2, marginPct: 25, hacker: true, heating: { minutes: 40 } });
  assert.equal(s.marginPct, 25);
  assert.equal(s.heating.minutes, 40);
  assert.equal(s.heating.gasCylinderPrice, 117);
  assert.equal('hacker' in s, false);
});

test('tipos errados não entram', () => {
  const s = migrate({
    schemaVersion: 2,
    marginPct: 'muito',
    heating: { type: 'lenha' },
    yield: { qty: -2, unit: 'balde' },
  });
  assert.equal(s.marginPct, 30);
  assert.equal(s.heating.type, 'gas');
  assert.deepEqual(s.yield, { qty: 1, unit: 'un' });
});

test('matérias-primas são saneadas e ids duplicados corrigidos', () => {
  const s = migrate({
    schemaVersion: 2,
    materials: [
      { id: 1, name: 'A', packPrice: '5', packQty: 100, usedQty: 10, unit: 'kg' },
      { id: 1, name: 'B', packPrice: 2, packQty: 10, usedQty: 1, unit: 'un' },
      'lixo',
    ],
  });
  assert.equal(s.materials.length, 2);
  assert.equal(s.materials[0].packPrice, 5);
  assert.equal(s.materials[0].unit, 'g');
  assert.notEqual(s.materials[0].id, s.materials[1].id);
});

test('lista de matérias-primas vazia volta ao padrão', () => {
  const s = migrate({ schemaVersion: 2, materials: [] });
  assert.equal(s.materials.length, defaultState().materials.length);
});

test('versão desconhecida volta ao padrão', () => {
  assert.deepEqual(migrate({ schemaVersion: 99, marginPct: 10 }), defaultState());
});

test('save não quebra quando o storage lança erro (cota cheia)', () => {
  const broken = { setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.equal(save(broken, defaultState()), false);
});

test('v1 (bolo) migra para v2 sem mudar o preço', () => {
  // Formato salvo pela v0.2, com 2 bolos na fornada e forno elétrico.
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
  // Preço pela regra antiga: forno ÷ bolos na fornada; o resto por bolo.
  const ovenPerCake = ((2000 * (40 / 60)) / 1000) * 0.95 / 2;
  const oldCost = 1.8 + ovenPerCake + 0.057 + 2.5 + 11 + 3;

  const s = migrate(v1);
  assert.equal(s.schemaVersion, 2);
  assert.equal(s.productName, 'Bolo de cenoura');
  assert.equal(s.materials[0].name, 'Cenoura');
  assert.equal(s.heating.type, 'electric');
  assert.equal(s.heating.minutes, 20);
  assert.equal('oven' in s, false);
  assert.equal('ingredients' in s, false);
  assert.deepEqual(s.yield, { qty: 1, unit: 'un' });
  const r = calculatePricing(s);
  assert.ok(Math.abs(r.totalUnitCost - oldCost) < 1e-9, `custo ${r.totalUnitCost} ≠ ${oldCost}`);
  assert.ok(Math.abs(r.finalPrice - oldCost / 0.7) < 1e-9);
});
