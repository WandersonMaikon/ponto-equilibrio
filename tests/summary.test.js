import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePricing, DEFAULT_INPUT } from '../src/core/pricing.js';
import { buildSummary } from '../src/core/summary.js';

const nbsp = (s) => s.replace(/ /g, ' ');

test('resumo do cenário padrão', () => {
  const r = calculatePricing(structuredClone(DEFAULT_INPUT));
  const text = nbsp(buildSummary('Bolo de laranja', r));
  assert.match(text, /FICHA DE PRECIFICAÇÃO — BOLO DE LARANJA/);
  assert.match(text, /Gás de cozinha: R\$ 1,13/);
  assert.match(text, /PREÇO DE VENDA SUGERIDO: R\$ 38,82/);
  assert.match(text, /Ponto de equilíbrio: 21 bolos\/mês/);
});

test('resumo com forno elétrico e ponto de equilíbrio inexistente', () => {
  const input = structuredClone(DEFAULT_INPUT);
  input.oven.type = 'electric';
  input.marginPct = 0;
  input.fixed.monthlyFixedCosts = 0;
  const text = nbsp(buildSummary('', calculatePricing(input)));
  assert.match(text, /BOLO CASEIRO/);
  assert.match(text, /Forno elétrico:/);
  assert.match(text, /não atingível/);
});
