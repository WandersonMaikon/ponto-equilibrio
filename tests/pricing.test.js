import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePricing,
  materialCost,
  heatingCost,
  appliancesCost,
  laborCost,
  fixedCostPerUnit,
  toNumber,
  toYield,
  DEFAULT_INPUT,
} from '../src/core/pricing.js';

const close = (actual, expected, eps = 0.005) =>
  assert.ok(Math.abs(actual - expected) < eps, `esperado ≈ ${expected}, recebido ${actual}`);

const withDefaults = (overrides = {}) => ({ ...structuredClone(DEFAULT_INPUT), ...overrides });

test('toNumber trata vazio, texto e negativos', () => {
  assert.equal(toNumber(''), 0);
  assert.equal(toNumber('abc'), 0);
  assert.equal(toNumber(-5), 0);
  assert.equal(toNumber('2,5'), 2); // parseFloat para na vírgula — a UI deve enviar ponto
  assert.equal(toNumber(0, 1), 1);
});

test('rendimento: número > 0, aceita fração; inválido vira 1', () => {
  assert.equal(toYield(50), 50);
  assert.equal(toYield(2.5), 2.5);
  assert.equal(toYield(0), 1);
  assert.equal(toYield(-3), 1);
  assert.equal(toYield('abc'), 1);
});

test('custo de matéria-prima é proporcional ao uso', () => {
  close(materialCost({ packPrice: 24, packQty: 30, usedQty: 3 }), 2.4);
  assert.equal(materialCost({ packPrice: 10, packQty: 0, usedQty: 5 }), 0);
});

test('gás: botijão P13, consumo por hora, dividido pelo rendimento', () => {
  const base = { type: 'gas', gasCylinderPrice: 117, gasConsumptionKgH: 0.15, minutes: 50 };
  const g = heatingCost(base, 0, 1);
  close(g.pricePerKg, 9);
  close(g.costPerHour, 1.35);
  close(g.batchCost, 1.125);
  close(g.cost, 1.125);
  close(heatingCost(base, 0, 2).cost, 0.5625);
  close(heatingCost(base, 0, 0).cost, 1.125); // rendimento inválido vira 1
});

test('forno/fogão elétrico: kWh × tarifa, dividido pelo rendimento (BL-05)', () => {
  const heating = { type: 'electric', electricWatts: 2000, minutes: 50 };
  const e1 = heatingCost(heating, 0.95, 1);
  close(e1.kwhPerBatch, 1.6667, 0.001);
  close(e1.cost, 1.5833, 0.001);
  close(heatingCost(heating, 0.95, 2).cost, 0.7917, 0.001);
});

test('sem forno nem fogão ("Não uso") o custo é zero', () => {
  const h = heatingCost({ type: 'none', minutes: 50, gasCylinderPrice: 117, gasConsumptionKgH: 0.15 }, 0.95, 1);
  assert.equal(h.cost, 0);
  assert.equal(h.batchCost, 0);
});

test('aparelhos: kWh × tarifa por produção, dividido pelo rendimento', () => {
  const energy = { applianceWatts: 600, applianceMinutes: 6, tariffKwh: 0.95 };
  const a = appliancesCost(energy);
  close(a.kwh, 0.06, 1e-9);
  close(a.cost, 0.057, 1e-9);
  close(appliancesCost(energy, 3).cost, 0.019, 1e-9);
});

test('mão de obra e custos fixos', () => {
  const l = laborCost({ monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 });
  close(l.hourlyRate, 22);
  close(l.cost, 11);
  close(laborCost({ monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 }, 10).cost, 1.1);
  close(fixedCostPerUnit({ monthlyFixedCosts: 300, monthlyVolume: 100 }).cost, 3);
  close(fixedCostPerUnit({ monthlyFixedCosts: 300, monthlyVolume: 0 }).cost, 300);
});

test('cenário padrão (caso de ouro)', () => {
  const r = calculatePricing(withDefaults());
  assert.equal(r.yieldQty, 1);
  assert.equal(r.saleUnit, 'un');
  close(r.subtotalMaterials, 9.495);
  close(r.subtotalUtilities, 1.182);
  close(r.subtotalOperational, 16.5);
  close(r.totalUnitCost, 27.177);
  close(r.finalPrice, 38.824);
  close(r.netProfit, 11.647);
  close(r.effectiveMarginPct, 30);
  close(r.markup, 1.4286);
  close(r.contributionMargin, 14.647);
  assert.equal(r.breakEvenUnits, 21);
  assert.equal(r.isLoss, false);
  close(r.projectedRevenue, 3882.43, 0.01);
  close(r.projectedTotalGain, 2264.73, 0.01);
});

test('a soma da composição fecha no preço final', () => {
  const r = calculatePricing(withDefaults({ salesFeePct: 15 }));
  close(r.breakdown.reduce((s, i) => s + i.value, 0), r.finalPrice);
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
  assert.equal(r.isLoss, false);
  assert.equal(r.breakEvenUnits, 100);
});

test('sem contribuição positiva o ponto de equilíbrio é null', () => {
  const r = calculatePricing({
    ...withDefaults({ marginPct: 0 }),
    fixed: { monthlyFixedCosts: 0, monthlyVolume: 100 },
  });
  assert.equal(r.breakEvenUnits, null);
});

test('margem + taxa absurdas com arredondamento não geram prejuízo falso', () => {
  const r = calculatePricing(withDefaults({ marginPct: 0, salesFeePct: 0, roundUp: true }));
  assert.equal(r.isLoss, false);
});

test('margem + taxa = 95% exatos também acende o aviso (ponto flutuante)', () => {
  const r = calculatePricing(withDefaults({ marginPct: 80, salesFeePct: 15 }));
  assert.equal(r.divisorClamped, true);
});

test('rendimento divide tudo, menos embalagem e custos fixos', () => {
  // Brigadeiro: uma panela rende 50 unidades.
  const r = calculatePricing({
    ...withDefaults(),
    yield: { qty: 50, unit: 'un' },
    materials: [{ id: 1, name: 'Leite condensado', packPrice: 7.5, packQty: 395, usedQty: 790, unit: 'g' }],
    heating: { type: 'gas', minutes: 20, gasCylinderPrice: 117, gasConsumptionKgH: 0.2, electricWatts: 0 },
    energy: { tariffKwh: 0.95, applianceWatts: 0, applianceMinutes: 0 },
    packaging: 0.15,
    labor: { monthlySalary: 2640, monthlyHours: 120, activeMinutes: 90 },
  });
  close(r.materialsPerBatch, 15);
  close(r.subtotalMaterials, 0.3);
  close(r.heating.batchCost, 0.6);
  close(r.heating.cost, 0.012);
  close(r.labor.batchCost, 33);
  close(r.labor.cost, 0.66);
  close(r.packagingCost, 0.15); // por unidade de venda, não divide
  close(r.fixed.cost, 3); // R$ 300 ÷ 100 por mês, não divide
});

test('dobrar a produção e o rendimento não muda o preço', () => {
  const base = withDefaults();
  const double = structuredClone(base);
  double.yield = { qty: 2, unit: 'un' };
  double.materials = double.materials.map((m) => ({ ...m, usedQty: m.usedQty * 2 }));
  double.heating.minutes *= 2;
  double.energy.applianceMinutes *= 2;
  double.labor.activeMinutes *= 2;
  close(calculatePricing(double).finalPrice, calculatePricing(base).finalPrice);
});

test('unidade de venda desconhecida vira "un"', () => {
  assert.equal(calculatePricing({ ...withDefaults(), yield: { qty: 1, unit: 'balde' } }).saleUnit, 'un');
});
