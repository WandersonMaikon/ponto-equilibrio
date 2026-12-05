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
  assert.match(text, /Uma produção rende 1 unidade\. Valores por unidade:/);
  assert.match(text, /PREÇO DE VENDA SUGERIDO: R\$ 38,82 por unidade/);
  assert.match(text, /Ponto de equilíbrio: 21 unidades\/mês/);
});

test('resumo com forno elétrico e ponto de equilíbrio inexistente', () => {
  const input = structuredClone(DEFAULT_INPUT);
  input.heating.type = 'electric';
  input.marginPct = 0;
  input.fixed.monthlyFixedCosts = 0;
  const text = nbsp(buildSummary('', calculatePricing(input)));
  assert.match(text, /MEU PRODUTO/);
  assert.match(text, /Forno\/fogão elétrico:/);
  assert.match(text, /não atingível/);
});

test('resumo sem forno, com rendimento e unidade de venda', () => {
  const input = structuredClone(DEFAULT_INPUT);
  input.heating.type = 'none';
  input.yield = { qty: 2.5, unit: 'kg' };
  const text = nbsp(buildSummary('Geleia', calculatePricing(input)));
  assert.match(text, /Uma produção rende 2,5 kg\. Valores por kg:/);
  assert.doesNotMatch(text, /Gás de cozinha|elétrico/);
  assert.match(text, /CUSTO TOTAL POR KG:/);
});

test('resumo com outra forma de venda (RN-18): só entram as completas', () => {
  const r = calculatePricing(structuredClone(DEFAULT_INPUT));
  const slice = calculatePricing({ ...structuredClone(DEFAULT_INPUT), yield: { qty: 12, unit: 'fatia' } });
  const pending = calculatePricing({ ...structuredClone(DEFAULT_INPUT), yield: { qty: 1, unit: 'cento' } });
  const text = nbsp(
    buildSummary('Bolo', r, [
      { complete: true, result: slice },
      { complete: false, result: pending },
    ]),
  );
  assert.match(text, /Em fatias \(12 fatias por produção\): R\$ [\d,]+ por fatia/);
  assert.doesNotMatch(text, /centos/);
});
