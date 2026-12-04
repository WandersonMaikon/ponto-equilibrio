import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePricing,
  ingredientCost,
  gasCost,
  energyCost,
  laborCost,
  fixedCostPerUnit,
  toNumber,
  DEFAULT_INPUT,
} from '../src/core/pricing.js';

const close = (actual, expected, eps = 0.005) =>
  assert.ok(Math.abs(actual - expected) < eps, `esperado ≈ ${expected}, recebido ${actual}`);

const withDefaults = (overrides = {}) => ({
  ...structuredClone(DEFAULT_INPUT),
  ...overrides,
});

test('toNumber trata vazio, texto e negativos', () => {
  assert.equal(toNumber(''), 0);
  assert.equal(toNumber('abc'), 0);
  assert.equal(toNumber(-5), 0);
  assert.equal(toNumber('2,5'), 2); // parseFloat para na vírgula — a UI deve usar ponto
  assert.equal(toNumber(0, 1), 1);
});

test('custo de ingrediente é proporcional ao uso', () => {
  close(ingredientCost({ packPrice: 24, packQty: 30, usedQty: 3 }), 2.4);
  assert.equal(ingredientCost({ packPrice: 10, packQty: 0, usedQty: 5 }), 0);
});

test('gás: botijão P13, consumo por hora e divisão pela fornada', () => {
  const g = gasCost({ cylinderPrice: 117, consumptionKgH: 0.15, minutes: 50, cakesPerBatch: 1 });
  close(g.pricePerKg, 9);
  close(g.costPerHour, 1.35);
  close(g.cost, 1.125);
  const g2 = gasCost({ cylinderPrice: 117, consumptionKgH: 0.15, minutes: 50, cakesPerBatch: 2 });
  close(g2.cost, 0.5625);
  // fornada inválida vira 1
  assert.equal(gasCost({ cylinderPrice: 117, consumptionKgH: 0.15, minutes: 50, cakesPerBatch: 0 }).cakesPerBatch, 1);
});

test('energia: kWh × tarifa', () => {
  const e = energyCost({ watts: 600, minutes: 6, tariffKwh: 0.95 });
  close(e.kwh, 0.06, 1e-9);
  close(e.cost, 0.057, 1e-9);
});

test('mão de obra e custos fixos', () => {
  const l = laborCost({ monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 });
  close(l.hourlyRate, 22);
  close(l.cost, 11);
  close(fixedCostPerUnit({ monthlyFixedCosts: 300, monthlyVolume: 100 }).cost, 3);
  // volume zero não divide por zero
  close(fixedCostPerUnit({ monthlyFixedCosts: 300, monthlyVolume: 0 }).cost, 300);
});

test('cenário padrão do protótipo (caso de ouro)', () => {
  const r = calculatePricing(withDefaults());
  close(r.subtotalIngredients, 9.495);
  close(r.subtotalUtilities, 1.182);
  close(r.subtotalOperational, 16.5);
  close(r.totalUnitCost, 27.177);
  close(r.finalPrice, 38.824);
  close(r.netProfit, 11.647);
  close(r.effectiveMarginPct, 30);
  close(r.markup, 1.4286);
  // margem de contribuição = 38,82 − (9,50 + 1,18 + 2,50 + 11,00) = 14,65 → 300 / 14,65 = 20,5 → 21
  close(r.contributionMargin, 14.647);
  assert.equal(r.breakEvenUnits, 21);
  close(r.projectedRevenue, 3882.43, 0.01);
  close(r.projectedTotalGain, 2264.73, 0.01);
});

test('a soma da composição fecha no preço final', () => {
  const r = calculatePricing(withDefaults({ salesFeePct: 15 }));
  const sum = r.breakdown.reduce((s, i) => s + i.value, 0);
  close(sum, r.finalPrice);
  close(r.breakdown.reduce((s, i) => s + i.pct, 0), 100, 0.01);
});

test('taxa de venda: lucro real se mantém na margem desejada', () => {
  const r = calculatePricing(withDefaults({ salesFeePct: 15 }));
  close(r.finalPrice, 27.177 / 0.55, 0.01);
  close(r.effectiveMarginPct, 30);
  close(r.feeAmount, r.finalPrice * 0.15);
});

test('arredondamento para cima altera lucro real, não o custo', () => {
  const r = calculatePricing(withDefaults({ roundUp: true }));
  assert.equal(r.finalPrice, 39);
  close(r.exactPrice, 38.824);
  assert.ok(r.effectiveMarginPct > 30);
});

test('margem + taxa ≥ 95% limita o divisor em 0,05', () => {
  const r = calculatePricing(withDefaults({ marginPct: 80, salesFeePct: 20 }));
  assert.equal(r.divisorClamped, true);
  assert.equal(r.divisor, 0.05);
  close(r.finalPrice, 27.177 / 0.05, 0.01);
});

test('margem zero: preço = custo e ponto de equilíbrio = volume estimado', () => {
  const r = calculatePricing(withDefaults({ marginPct: 0 }));
  close(r.finalPrice, r.totalUnitCost);
  close(r.netProfit, 0);
  // contribuição = custo fixo unitário (3,00) → 300 / 3 = 100
  assert.equal(r.breakEvenUnits, 100);
});

test('sem contribuição positiva o ponto de equilíbrio é null', () => {
  const r = calculatePricing({
    ...withDefaults({ marginPct: 0 }),
    fixed: { monthlyFixedCosts: 0, monthlyVolume: 100 },
  });
  assert.equal(r.breakEvenUnits, null);
});
