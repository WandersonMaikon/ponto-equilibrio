import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, href } from '../src/app/router.js';

test('rotas do painel', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
  assert.deepEqual(parseRoute('#/produtos'), { name: 'products' });
  assert.deepEqual(parseRoute(href.product('p 1')), { name: 'product', id: 'p 1' });
  assert.deepEqual(parseRoute('#/materias-primas'), { name: 'materials' });
  assert.deepEqual(parseRoute('#/negocio'), { name: 'business' });
  assert.deepEqual(parseRoute(href.breakEven()), { name: 'breakeven' });
  assert.deepEqual(parseRoute(href.breakEven('p1')), { name: 'breakeven', id: 'p1' });
  assert.deepEqual(parseRoute('#/xyz'), { name: 'notfound' });
});
