import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePricing, DEFAULT_INPUT } from '../src/core/pricing.js';
import { breakEvenChart, breakEvenSummary, breakEvenTable, monthAt, niceCeil } from '../src/core/breakeven.js';

const close = (actual, expected, eps = 0.01) =>
  assert.ok(Math.abs(actual - expected) < eps, `esperado ≈ ${expected}, recebido ${actual}`);

const golden = () => calculatePricing(DEFAULT_INPUT);
const withInput = (patch) => calculatePricing({ ...DEFAULT_INPUT, ...patch });

test('niceCeil: números redondos de eixo', () => {
  assert.equal(niceCeil(115), 120);
  assert.equal(niceCeil(7), 8);
  assert.equal(niceCeil(1000), 1000);
  assert.equal(niceCeil(1001), 1200);
  assert.equal(niceCeil(0), 1);
});

test('caso de ouro: 21 unidades pagam os custos fixos; o mês previsto bate com a previsão (RN-16)', () => {
  const r = golden();
  const s = breakEvenSummary(r);
  assert.equal(s.reachable, true);
  assert.equal(s.units, 21);
  close(s.revenue, 21 * r.finalPrice);
  assert.equal(s.planned, 100);
  assert.equal(s.cushion, 79);
  assert.equal(s.reachedPct, 100);
  close(s.plannedMonth.result, 1164.73);
  close(s.plannedMonth.forYou, 2264.73);
  close(s.plannedMonth.revenue, 3882.43);
});

test('monthAt: abaixo do ponto é prejuízo, a partir dele é lucro', () => {
  const r = golden();
  const zero = monthAt(r, 0);
  close(zero.result, -300);
  assert.equal(zero.isLoss, true);
  assert.equal(monthAt(r, 20).isLoss, true);
  assert.equal(monthAt(r, 21).isProfit, true);
  assert.equal(monthAt(r, 21).vsBreakEven, 0);
  assert.equal(monthAt(r, 10).vsBreakEven, -11);
  // vazio ou negativo vira 0 unidade
  assert.equal(monthAt(r, null).units, 0);
  assert.equal(monthAt(r, -5).units, 0);
});

/** Resultado montado à mão (preço praticado, custo variável e fixos do mês). */
function fake({ price, variable, fixed, planned, labor = 0 }) {
  const contributionMargin = price - variable;
  return {
    finalPrice: price,
    variableCostUnit: variable,
    contributionMargin,
    monthlyFixedCosts: fixed,
    breakEvenUnits: contributionMargin > 0 ? Math.ceil(fixed / contributionMargin) : null,
    fixed: { monthlyVolume: planned },
    labor: { cost: labor },
  };
}

test('previsto abaixo do necessário: folga negativa e alcance parcial', () => {
  const r = fake({ price: 10, variable: 6, fixed: 200, planned: 30 }); // precisa de 50
  const s = breakEvenSummary(r);
  assert.equal(s.units, 50);
  assert.equal(s.cushion, -20);
  close(s.reachedPct, 60);
  assert.equal(s.plannedMonth.isLoss, true);
  close(s.plannedMonth.result, -80);
});

test('sem custos fixos: qualquer venda já dá lucro', () => {
  const r = withInput({ fixed: { monthlyFixedCosts: 0, monthlyVolume: 100 } });
  const s = breakEvenSummary(r);
  assert.equal(s.units, 0);
  assert.equal(s.reachedPct, 100);
  const c = breakEvenChart(r);
  assert.equal(c.lossLabel, null);
  assert.ok(c.profitLabel);
});

test('preço que não cobre o custo variável: não há ponto de equilíbrio', () => {
  const r = fake({ price: 10, variable: 12, fixed: 200, planned: 30 });
  const s = breakEvenSummary(r);
  assert.equal(s.reachable, false);
  assert.equal(s.units, null);
  assert.equal(s.cushion, null);
  const c = breakEvenChart(r);
  assert.equal(c.breakEven, null);
  assert.equal(c.profitArea, null);
  assert.equal(c.lossArea.length, 4);
  assert.equal(c.lossLabel, null);
});

test('gráfico: eixos redondos, linhas que se cruzam no ponto e tudo dentro de 0–100%', () => {
  const r = golden();
  const c = breakEvenChart(r);
  assert.equal(c.xMax, 120);
  assert.ok(c.yMax >= r.finalPrice * c.xMax);
  // as linhas começam em 0 (vendas) e nos custos fixos (gastos)
  close(c.revenue[0].y, 100);
  close(c.costs[0].y, 100 - (300 / c.yMax) * 100);
  // o cruzamento fica onde vendas = gastos
  const exact = 300 / r.contributionMargin;
  close(c.breakEven.x, (exact / c.xMax) * 100);
  assert.equal(c.breakEven.units, 21);
  assert.equal(c.breakEven.align, 'start');
  close(c.planned.x, (100 / 120) * 100);
  assert.equal(c.simulated, null);
  for (const p of [...c.revenue, ...c.costs, ...c.lossArea, ...c.profitArea]) {
    assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100, JSON.stringify(p));
  }
  assert.deepEqual(
    c.xTicks.map((t) => t.value),
    [0, 25, 50, 75, 100],
  );
  assert.ok(c.xTicks.every((t) => Number.isInteger(t.value)));
  assert.equal(c.yTicks[0].pct, 100);
});

test('gráfico com simulação: o eixo cresce para caber a quantidade simulada', () => {
  const r = golden();
  const c = breakEvenChart(r, { units: 300 });
  assert.ok(c.xMax >= 300);
  assert.equal(c.simulated.units, 300);
  assert.equal(breakEvenChart(r, { units: 100 }).simulated, null); // igual ao previsto
});

test('tabela: inclui o ponto de equilíbrio e o previsto, em ordem', () => {
  const rows = breakEvenTable(golden());
  const units = rows.map((row) => row.units);
  assert.deepEqual(units, [...units].sort((a, b) => a - b));
  assert.ok(rows.find((row) => row.isBreakEven && row.units === 21));
  assert.ok(rows.find((row) => row.isPlanned && row.units === 100));
});

test('stepUnits: anda de uma em uma, sem ficar negativo', async () => {
  const { stepUnits } = await import('../src/core/breakeven.js');
  assert.equal(stepUnits(10, 1), 11);
  assert.equal(stepUnits(0, -1), 0);
  assert.equal(stepUnits(null, 1), 1);
  assert.equal(stepUnits(99999, 5), 100000);
});

test('rótulos de previsto e simulação não se sobrepõem', () => {
  const r = golden();
  assert.equal(breakEvenChart(r, { units: 12 }).simulated.row, 0);
  assert.equal(breakEvenChart(r, { units: 95 }).simulated.row, 1);
});
