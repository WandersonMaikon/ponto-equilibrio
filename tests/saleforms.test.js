// Outras formas de venda do mesmo produto (RN-18).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkPrice,
  emptyBusiness,
  emptyProduct,
  emptySaleForm,
  priceProduct,
  priceSaleForms,
  saleFormIssues,
  suggestedFormYield,
} from '../src/core/catalog.js';
import { DEFAULT_INPUT } from '../src/core/pricing.js';

const close = (actual, expected, eps = 0.005) =>
  assert.ok(Math.abs(actual - expected) < eps, `esperado ≈ ${expected}, recebido ${actual}`);

/** O caso de ouro (bolo de laranja inteiro) montado como caderno. */
function golden(saleForms = []) {
  const business = {
    ...emptyBusiness(),
    monthlySalary: 2640,
    monthlyHours: 120,
    monthlyFixedCosts: 300,
    gasCylinderPrice: 117,
    tariffKwh: 0.95,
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
    saleForms,
  };
  return { business, materials, product };
}

const slices = (patch = {}) => ({ ...emptySaleForm(null, 'f1'), unit: 'fatia', yieldQty: 12, ...patch });

test('forma nova: começa em fatias, ou em unidades se o produto já é vendido em fatias', () => {
  assert.equal(emptySaleForm({ yield: { qty: 1, unit: 'un' } }).unit, 'fatia');
  assert.equal(emptySaleForm({ yield: { qty: 12, unit: 'fatia' } }).unit, 'un');
  assert.equal(emptyProduct().saleForms.length, 0);
});

test('mesma produção, mesmos custos: 12 fatias somam o preço do bolo inteiro', () => {
  // Embalagem do bolo inteiro dividida pelas fatias, nenhum tempo a mais.
  const { business, materials, product } = golden([slices({ packaging: 2.5 / 12 })]);
  const main = priceProduct(business, product, materials);
  const [form] = priceSaleForms(business, product, materials, main);
  assert.equal(form.complete, true);
  close(main.result.finalPrice, 38.82);
  close(form.result.finalPrice * 12, main.result.finalPrice);
  close(form.comparison.revenueDiff, 0);
  close(form.comparison.profitDiff, 0);
  // os custos fixos continuam R$ 3,00 por bolo: R$ 0,25 por fatia
  close(form.result.fixed.cost, 0.25);
  assert.equal(form.result.saleUnit, 'fatia');
});

test('fatia com embalagem própria e tempo para cortar: preço por fatia e comparação por produção', () => {
  const { business, materials, product } = golden([slices({ packaging: 0.5, extraMinutes: 10 })]);
  const [form] = priceSaleForms(business, product, materials);
  // custo da fatia = (custo do bolo − embalagem do bolo) ÷ 12 + R$ 0,50 + 10 min de trabalho ÷ 12
  const cost = (27.177 - 2.5) / 12 + 0.5 + (22 * (10 / 60)) / 12;
  close(form.result.totalUnitCost, cost);
  close(form.result.finalPrice, cost / 0.7);
  close(form.result.finalPrice, 4.09);
  close(form.comparison.mainRevenue, 38.82);
  close(form.comparison.formRevenue, (cost / 0.7) * 12);
  assert.ok(form.comparison.revenueDiff > 10);
  // ponto de equilíbrio em fatias, se vendesse só assim
  assert.equal(form.result.breakEvenUnits, Math.ceil(300 / form.result.contributionMargin));
});

test('forma sem rendimento: aponta o que falta e não dá preço', () => {
  const { business, materials, product } = golden([slices({ yieldQty: null })]);
  const [form] = priceSaleForms(business, product, materials);
  assert.equal(form.complete, false);
  assert.equal(form.comparison, null);
  assert.deepEqual(saleFormIssues(form.form).map((i) => i.message), ['Quantas fatias saem de uma produção']);
  assert.equal(saleFormIssues(slices({ yieldQty: 0 })).length, 1);
  assert.equal(saleFormIssues(slices()).length, 0);
});

test('produto incompleto: a forma também fica sem preço', () => {
  const { business, materials, product } = golden([slices()]);
  const [form] = priceSaleForms(business, { ...product, laborMinutes: null }, materials);
  assert.equal(form.complete, false);
  assert.equal(form.check, null);
});

test('preço que a pessoa cobra: lucro, margem e diferença para o sugerido', () => {
  const { business, materials, product } = golden([slices({ packaging: 0.5, extraMinutes: 10, chargedPrice: 6 })]);
  const [form] = priceSaleForms(business, product, materials);
  const c = form.check;
  close(c.profit, 6 - form.result.totalUnitCost);
  close(c.marginPct, (c.profit / 6) * 100);
  close(c.vsSuggested, 6 - form.result.finalPrice);
  close(c.perProduction, c.profit * 12);
  assert.equal(c.isProfit, true);

  const low = checkPrice(form.result, 2);
  assert.equal(low.isLoss, true);
  assert.equal(checkPrice(form.result, null), null);
  assert.equal(checkPrice(form.result, ''), null);
});

test('preço cobrado desconta a taxa de venda', () => {
  const r = { totalUnitCost: 2, salesFeePct: 10, finalPrice: 4, yieldQty: 1 };
  const c = checkPrice(r, 5);
  close(c.fee, 0.5);
  close(c.profit, 2.5);
  // preço mínimo: R$ 2,00 de custo com 10% de taxa = R$ 2,22 (2,22 − 0,22 de taxa = 2,00)
  close(c.minPrice, 2 / 0.9);
  close(checkPrice(r, c.minPrice).profit, 0);
});

test('rendimento sugerido entre unidade, dúzia e cento', () => {
  const p = { yield: { qty: 100, unit: 'un' } };
  close(suggestedFormYield(p, 'duzia'), 8.3333);
  assert.equal(suggestedFormYield(p, 'cento'), 1);
  assert.equal(suggestedFormYield({ yield: { qty: 2, unit: 'cento' } }, 'un'), 200);
  assert.equal(suggestedFormYield(p, 'fatia'), null);
  assert.equal(suggestedFormYield({ yield: { qty: null, unit: 'un' } }, 'duzia'), null);
});

test('salgado por unidade e por cento: o cento sai pelo preço de 100 unidades', () => {
  const { business, materials, product } = golden();
  const salgado = { ...product, yield: { qty: 100, unit: 'un' }, packaging: 0, monthlyVolume: 1000 };
  const form = { ...emptySaleForm(salgado, 'f1'), unit: 'cento', yieldQty: 1 };
  const main = priceProduct(business, salgado, materials);
  const [cento] = priceSaleForms(business, { ...salgado, saleForms: [form] }, materials, main);
  close(cento.result.finalPrice, main.result.finalPrice * 100);
  // 1000 unidades no mês = 10 centos: o rateio dos fixos é o mesmo
  close(cento.result.fixed.cost, main.result.fixed.cost * 100);
});
