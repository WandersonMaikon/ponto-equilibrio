import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reduce } from '../src/state/reducer.js';
import { migrate, defaultState } from '../src/state/storage.js';
import { DEFAULT_INPUT } from '../src/core/pricing.js';

const golden = () => migrate({ schemaVersion: 2, ...structuredClone(DEFAULT_INPUT) });

test('excluir matéria-prima tira ela da composição dos produtos (RN-14)', () => {
  const s = reduce(golden(), { type: 'material/delete', id: 'm1', at: 't' });
  assert.equal(s.materials.some((m) => m.id === 'm1'), false);
  assert.equal(s.products[0].items.some((i) => i.materialId === 'm1'), false);
  assert.equal(s.products[0].items.length, 5);
  assert.equal(s.products[0].updatedAt, 't');
});

test('salvar matéria-prima cria ou substitui', () => {
  let s = reduce(defaultState(), { type: 'material/save', material: { id: 'a', name: 'Cera' }, at: 't1' });
  s = reduce(s, { type: 'material/save', material: { id: 'a', name: 'Cera de soja' }, at: 't2' });
  assert.deepEqual(s.materials, [{ id: 'a', name: 'Cera de soja', updatedAt: 't2' }]);
});

test('duplicar produto copia tudo, com id e nome novos, logo abaixo do original', () => {
  const s = reduce(golden(), { type: 'product/duplicate', id: 'p1', newId: 'p2', at: 't' });
  assert.equal(s.products.length, 2);
  assert.equal(s.products[1].id, 'p2');
  assert.match(s.products[1].name, /\(cópia\)$/);
  assert.deepEqual(s.products[1].items, s.products[0].items);
  assert.notEqual(s.products[1].items, s.products[0].items);
});

test('atualizar e excluir produto; negócio recebe só o que mudou', () => {
  let s = reduce(golden(), { type: 'product/update', id: 'p1', patch: { marginPct: 40 }, at: 't' });
  assert.equal(s.products[0].marginPct, 40);
  s = reduce(s, { type: 'business/update', patch: { monthlyHours: 100 } });
  assert.equal(s.business.monthlyHours, 100);
  assert.equal(s.business.monthlySalary, 2640);
  s = reduce(s, { type: 'product/delete', id: 'p1' });
  assert.deepEqual(s.products, []);
});
