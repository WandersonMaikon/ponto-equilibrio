import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPricingInput,
  priceProduct,
  productIssues,
  materialUnitPrice,
  itemCost,
  productsUsing,
  isDuplicateMaterial,
  emptyBusiness,
  emptyProduct,
  isBlank,
} from '../src/core/catalog.js';
import { calculatePricing, DEFAULT_INPUT } from '../src/core/pricing.js';
import { toBase, compatibleUnits, isCompatible } from '../src/core/units.js';

const close = (actual, expected, eps = 0.005) =>
  assert.ok(Math.abs(actual - expected) < eps, `esperado ≈ ${expected}, recebido ${actual}`);

/** O caso de ouro (bolo de laranja) montado como caderno. */
function goldenCatalog() {
  const business = {
    monthlySalary: 2640,
    monthlyHours: 120,
    monthlyFixedCosts: 300,
    gasCylinderPrice: 117,
    tariffKwh: 0.95,
    defaultMarginPct: 30,
    defaultSalesFeePct: 0,
  };
  const materials = DEFAULT_INPUT.materials.map((m) => ({
    id: `m${m.id}`,
    name: m.name,
    packPrice: m.packPrice,
    packQty: m.packQty,
    packUnit: m.unit,
  }));
  const product = {
    ...emptyProduct(business, 'p1'),
    name: 'Bolo de laranja',
    yield: { qty: 1, unit: 'un' },
    items: DEFAULT_INPUT.materials.map((m) => ({ materialId: `m${m.id}`, qty: m.usedQty, unit: m.unit })),
    heating: { type: 'gas', minutes: 50, gasConsumptionKgH: 0.15, electricWatts: 2000 },
    appliances: { watts: 600, minutes: 6 },
    laborMinutes: 30,
    packaging: 2.5,
    monthlyVolume: 100,
  };
  return { business, materials, product };
}

test('unidades: conversão para a base e compatibilidade', () => {
  assert.deepEqual(toBase(2, 'kg'), { qty: 2000, unit: 'g' });
  assert.deepEqual(toBase(1.5, 'L'), { qty: 1500, unit: 'ml' });
  assert.deepEqual(toBase(2, 'duzia'), { qty: 24, unit: 'un' });
  assert.equal(toBase(1, 'balde'), null);
  assert.deepEqual(compatibleUnits('kg'), ['g', 'kg']);
  assert.equal(isCompatible('L', 'ml'), true);
  assert.equal(isCompatible('kg', 'un'), false);
});

test('campo vazio não é zero', () => {
  assert.equal(isBlank(null), true);
  assert.equal(isBlank(''), true);
  assert.equal(isBlank(undefined), true);
  assert.equal(isBlank(0), false);
});

test('caso de ouro pelo caderno: mesmo resultado do motor (R$ 38,82 · 21)', () => {
  const { business, materials, product } = goldenCatalog();
  const { result, issues, complete } = priceProduct(business, product, materials);
  assert.deepEqual(issues, []);
  assert.equal(complete, true);
  close(result.finalPrice, 38.824);
  assert.equal(result.breakEvenUnits, 21);
  const direct = calculatePricing(structuredClone(DEFAULT_INPUT));
  close(result.totalUnitCost, direct.totalUnitCost, 1e-9);
});

test('pacote em kg e uso em g dão o mesmo custo que tudo em g (BL-07)', () => {
  const { business, materials, product } = goldenCatalog();
  const inKg = materials.map((m) => (m.packUnit === 'g' ? { ...m, packQty: m.packQty / 1000, packUnit: 'kg' } : m));
  close(priceProduct(business, product, inKg).result.finalPrice, 38.824);
});

test('preço por unidade base e custo do item', () => {
  const farinha = { id: 'm1', name: 'Farinha', packPrice: 5.5, packQty: 1, packUnit: 'kg' };
  assert.deepEqual(materialUnitPrice(farinha), { price: 0.0055, unit: 'g' });
  close(itemCost({ materialId: 'm1', qty: 240, unit: 'g' }, farinha), 1.32);
  close(itemCost({ materialId: 'm1', qty: 0.24, unit: 'kg' }, farinha), 1.32);
  assert.equal(itemCost({ materialId: 'm1', qty: 2, unit: 'un' }, farinha), null);
  assert.equal(materialUnitPrice({ ...farinha, packPrice: null }), null);
});

test('produto vazio lista o que falta, sem inventar valores (RN-15)', () => {
  const issues = productIssues(emptyBusiness(), emptyProduct(emptyBusiness(), 'p1'), []);
  const fields = issues.map((i) => i.field);
  for (const f of ['monthlySalary', 'monthlyHours', 'monthlyFixedCosts', 'name', 'yield', 'items', 'laborMinutes', 'monthlyVolume']) {
    assert.ok(fields.includes(f), `faltou apontar ${f}`);
  }
});

test('zero é resposta válida: custos fixos 0 e sem embalagem não viram pendência', () => {
  const { business, materials, product } = goldenCatalog();
  const issues = productIssues({ ...business, monthlyFixedCosts: 0 }, { ...product, packaging: null }, materials);
  assert.deepEqual(issues, []);
});

test('forno a gás pede preço do botijão; elétrico ou aparelho pede tarifa', () => {
  const { business, materials, product } = goldenCatalog();
  const gas = productIssues({ ...business, gasCylinderPrice: null }, product, materials).map((i) => i.field);
  assert.ok(gas.includes('gasCylinderPrice'));
  const power = productIssues({ ...business, tariffKwh: null }, product, materials).map((i) => i.field);
  assert.ok(power.includes('tariffKwh')); // a batedeira usa energia
  const none = productIssues(
    { ...business, gasCylinderPrice: null, tariffKwh: null },
    { ...product, heating: { type: 'none' }, appliances: { watts: null, minutes: null } },
    materials,
  );
  assert.deepEqual(none, []);
});

test('unidade incompatível e matéria-prima sem preço viram pendência e custo zero', () => {
  const { business, materials, product } = goldenCatalog();
  const broken = { ...product, items: [{ materialId: 'm3', qty: 2, unit: 'un' }] };
  const { issues, result } = priceProduct(business, broken, materials);
  assert.ok(issues.some((i) => i.message.includes('Unidade de "Farinha de trigo"')));
  assert.equal(result.subtotalMaterials, 0);
  const noPrice = materials.map((m) => (m.id === 'm1' ? { ...m, packPrice: null } : m));
  assert.ok(productIssues(business, product, noPrice).some((i) => i.area === 'materia' && i.field === 'm1'));
});

test('buildPricingInput leva negócio e produto para o formato do motor', () => {
  const { business, materials, product } = goldenCatalog();
  const input = buildPricingInput(business, product, materials);
  assert.equal(input.labor.monthlySalary, 2640);
  assert.equal(input.heating.gasCylinderPrice, 117);
  assert.equal(input.energy.applianceWatts, 600);
  assert.equal(input.materials.length, 6);
});

test('produtos que usam uma matéria-prima (RN-14) e nome duplicado (RN-13)', () => {
  const { materials, product } = goldenCatalog();
  const other = { ...product, id: 'p2', items: [] };
  assert.deepEqual(productsUsing('m1', [product, other]).map((p) => p.id), ['p1']);
  assert.equal(isDuplicateMaterial({ name: ' farinha de TRIGO ', packUnit: 'kg' }, materials), true);
  assert.equal(isDuplicateMaterial({ name: 'Farinha de trigo', packUnit: 'un' }, materials), false);
  assert.equal(isDuplicateMaterial({ id: 'm3', name: 'Farinha de trigo', packUnit: 'g' }, materials), false);
});

test('negócio: pendências e valor da hora', async () => {
  const { businessIssues, hourlyRate } = await import('../src/core/catalog.js');
  assert.equal(businessIssues(emptyBusiness()).length, 3);
  assert.equal(hourlyRate(emptyBusiness()), null);
  assert.equal(hourlyRate({ monthlySalary: 2640, monthlyHours: 120 }), 22);
});

test('número digitado no jeito brasileiro', async () => {
  const { parseDecimal, formatInputNumber } = await import('../src/core/format.js');
  assert.equal(parseDecimal('5,50'), 5.5);
  assert.equal(parseDecimal('1.234,5'), 1234.5);
  assert.equal(parseDecimal('5.5'), 5.5);
  assert.equal(parseDecimal(' '), null);
  assert.ok(Number.isNaN(parseDecimal('abc')));
  assert.ok(Number.isNaN(parseDecimal('-3')));
  assert.equal(formatInputNumber(0.0055), '0,0055');
  assert.equal(formatInputNumber(1234.5), '1234,5');
  assert.equal(formatInputNumber(null), '');
});

test('preço de referência por kg, L ou unidade', async () => {
  const { referencePrice } = await import('../src/core/catalog.js');
  close(referencePrice({ packPrice: 5.5, packQty: 1000, packUnit: 'g' }).price, 5.5);
  assert.equal(referencePrice({ packPrice: 7.2, packQty: 900, packUnit: 'ml' }).unit, 'L');
  close(referencePrice({ packPrice: 24, packQty: 2.5, packUnit: 'duzia' }).price, 0.8);
  assert.equal(referencePrice({ packPrice: null, packQty: 1, packUnit: 'kg' }), null);
});

test('resumo do caderno: média só dos produtos completos', async () => {
  const { catalogSummary } = await import('../src/core/catalog.js');
  const s = catalogSummary([
    { complete: true, result: { effectiveMarginPct: 30 } },
    { complete: true, result: { effectiveMarginPct: 20 } },
    { complete: false, result: { effectiveMarginPct: 99 } },
  ]);
  assert.deepEqual(s, { total: 3, complete: 2, pending: 1, avgMarginPct: 25 });
  assert.equal(catalogSummary([]).avgMarginPct, null);
});

test('previsão do mês: um produto dá o mesmo que a projeção dele (RN-16)', async () => {
  const { monthlyForecast, productLeftovers } = await import('../src/core/catalog.js');
  const { business, materials, product } = goldenCatalog();
  const one = priceProduct(business, product, materials);
  const f = monthlyForecast(business, [one]);
  close(f.revenue, one.result.projectedRevenue, 1e-9);
  close(f.forYou, one.result.projectedTotalGain, 1e-9);
  close(f.profit, one.result.netProfit * 100, 1e-9);
  close(f.costs + f.forYou, f.revenue, 1e-9);
  assert.equal(f.fixedCostsCoveredPct, 100);
  const [row] = productLeftovers([{ ...one, product }]);
  close(row.leftover - 300, f.profit, 1e-9);
});

test('previsão do mês: custos fixos saem uma vez só, não uma por produto (RN-16)', async () => {
  const { monthlyForecast } = await import('../src/core/catalog.js');
  const { business, materials, product } = goldenCatalog();
  const a = priceProduct(business, product, materials);
  const b = priceProduct(business, { ...product, id: 'p2' }, materials);
  const f = monthlyForecast(business, [a, b]);
  // Dois produtos iguais: o dobro da sobra, menos 300 uma vez só.
  close(f.profit, 2 * a.result.contributionMargin * 100 - 300, 1e-9);
  assert.ok(f.profit > a.result.netProfit * 100 * 2); // somar o lucro de cada um contaria 600
  const incomplete = { ...b, complete: false };
  assert.equal(monthlyForecast(business, [incomplete]).products, 0);
  assert.equal(monthlyForecast(business, [incomplete]).fixedCosts, 0);
  assert.equal(monthlyForecast(business, []).marginPct, null);
});

test('ranking do que cada produto deixa no mês, do maior para o menor', async () => {
  const { productLeftovers } = await import('../src/core/catalog.js');
  const { business, materials, product } = goldenCatalog();
  const small = { ...product, id: 'p2', name: 'Mini', monthlyVolume: 10 };
  const rows = productLeftovers([
    { product: small, ...priceProduct(business, small, materials) },
    { product, ...priceProduct(business, product, materials) },
    { product: { ...product, id: 'p3' }, ...priceProduct(business, { ...product, laborMinutes: null }, materials) },
  ]);
  assert.deepEqual(rows.map((r) => r.id), ['p1', 'p2']);
  assert.equal(rows[0].barPct, 100);
  close(rows[1].barPct, (rows[1].leftover / rows[0].leftover) * 100, 1e-9);
});

test('o que pede atenção: prejuízo, dado faltando e matéria-prima sem preço', async () => {
  const { attentionItems } = await import('../src/core/catalog.js');
  const { business, materials, product } = goldenCatalog();
  const loss = { ...product, id: 'p2', name: 'Barato', marginPct: 0, roundUp: false };
  const lossPriced = priceProduct(business, loss, materials);
  lossPriced.result = { ...lossPriced.result, isLoss: true }; // força o caso
  const pending = { ...product, id: 'p3', name: 'Sem tempo', laborMinutes: null };
  const noPrice = [...materials, { id: 'm9', name: 'Glitter', packPrice: null, packQty: 10, packUnit: 'g' }];
  const items = attentionItems(
    [
      { product, ...priceProduct(business, product, materials) },
      { product: loss, ...lossPriced },
      { product: pending, ...priceProduct(business, pending, materials) },
    ],
    noPrice,
    [product, loss, pending],
  );
  assert.deepEqual(items.map((i) => [i.kind, i.id]), [['loss', 'p2'], ['pending', 'p3'], ['material', 'm9']]);
  assert.equal(items[1].detail, 'Falta 1 dado');
  assert.equal(items[2].detail, 'Sem preço');
});
