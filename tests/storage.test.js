import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, migrate, defaultState, STORAGE_KEY } from '../src/state/storage.js';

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
  state.recipeName = 'Bolo de cenoura';
  state.marginPct = 42;
  state.oven.type = 'electric';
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
  const s = migrate({ schemaVersion: 1, marginPct: 25, hacker: true, oven: { minutes: 40 } });
  assert.equal(s.marginPct, 25);
  assert.equal(s.oven.minutes, 40);
  assert.equal(s.oven.gasCylinderPrice, 117);
  assert.equal('hacker' in s, false);
});

test('tipos errados não entram', () => {
  const s = migrate({ schemaVersion: 1, marginPct: 'muito', oven: { type: 'lenha' } });
  assert.equal(s.marginPct, 30);
  assert.equal(s.oven.type, 'gas');
});

test('ingredientes são saneados e ids duplicados corrigidos', () => {
  const s = migrate({
    schemaVersion: 1,
    ingredients: [
      { id: 1, name: 'A', packPrice: '5', packQty: 100, usedQty: 10, unit: 'kg' },
      { id: 1, name: 'B', packPrice: 2, packQty: 10, usedQty: 1, unit: 'un' },
      'lixo',
    ],
  });
  assert.equal(s.ingredients.length, 2);
  assert.equal(s.ingredients[0].packPrice, 5);
  assert.equal(s.ingredients[0].unit, 'g');
  assert.notEqual(s.ingredients[0].id, s.ingredients[1].id);
});

test('lista de ingredientes vazia volta ao padrão', () => {
  const s = migrate({ schemaVersion: 1, ingredients: [] });
  assert.equal(s.ingredients.length, defaultState().ingredients.length);
});

test('versão desconhecida volta ao padrão', () => {
  assert.deepEqual(migrate({ schemaVersion: 99, marginPct: 10 }), defaultState());
});

test('save não quebra quando o storage lança erro (cota cheia)', () => {
  const broken = { setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.equal(save(broken, defaultState()), false);
});
