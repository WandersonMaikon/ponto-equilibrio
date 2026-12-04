// =============================================================================
// Motor de precificação — Ponto Equilíbrio
// -----------------------------------------------------------------------------
// Funções puras: sem DOM, sem estado global, sem efeitos colaterais.
// Regras documentadas em docs/02-regras-de-negocio.md — qualquer mudança aqui
// deve atualizar o doc e os testes em tests/pricing.test.js.
// =============================================================================

/** Capacidade do botijão P13, em kg. */
export const GAS_CYLINDER_KG = 13;

/** Menor divisor aceito no cálculo "por dentro" (margem + taxas ≤ 95%). */
export const MIN_DIVISOR = 0.05;

/** Converte qualquer entrada em número finito ≥ min. */
export function toNumber(value, min = 0, fallback = min) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

/** Inteiro ≥ 1 (bolos na fornada, volume mensal). */
const toCount = (value) => Math.max(1, Math.floor(toNumber(value, 1)));

const kwhOf = (watts, minutes) => (toNumber(watts) * (toNumber(minutes) / 60)) / 1000;

/** Custo proporcional de um ingrediente na receita. */
export function ingredientCost({ packPrice, packQty, usedQty }) {
  const qty = toNumber(packQty);
  return qty > 0 ? (toNumber(packPrice) / qty) * toNumber(usedQty) : 0;
}

/** Soma dos custos de todos os ingredientes. */
export function ingredientsSubtotal(ingredients = []) {
  return ingredients.reduce((sum, item) => sum + ingredientCost(item), 0);
}

/**
 * Custo do forno por bolo (RN-02). Gás ou elétrico; nos dois casos dividido
 * pelos bolos da fornada.
 */
export function ovenCost(oven = {}, tariffKwh = 0) {
  const cakesPerBatch = toCount(oven.cakesPerBatch);
  const minutes = toNumber(oven.minutes);

  if (oven.type === 'electric') {
    const kwhPerBatch = kwhOf(oven.electricWatts, minutes);
    return {
      type: 'electric',
      cakesPerBatch,
      kwhPerBatch,
      cost: (kwhPerBatch * toNumber(tariffKwh)) / cakesPerBatch,
    };
  }

  const pricePerKg = toNumber(oven.gasCylinderPrice) / GAS_CYLINDER_KG;
  const costPerHour = pricePerKg * toNumber(oven.gasConsumptionKgH);
  return {
    type: 'gas',
    cakesPerBatch,
    pricePerKg,
    costPerHour,
    cost: (costPerHour * (minutes / 60)) / cakesPerBatch,
  };
}

/** Eletrodomésticos usados no preparo de cada bolo (RN-03). */
export function appliancesCost({ applianceWatts, applianceMinutes, tariffKwh } = {}) {
  const kwh = kwhOf(applianceWatts, applianceMinutes);
  return { kwh, cost: kwh * toNumber(tariffKwh) };
}

/** Mão de obra por bolo a partir do ganho mensal desejado (RN-05). */
export function laborCost({ monthlySalary, monthlyHours, activeMinutes } = {}) {
  const hourlyRate = toNumber(monthlySalary) / toNumber(monthlyHours, 1);
  return { hourlyRate, cost: hourlyRate * (toNumber(activeMinutes) / 60) };
}

/** Rateio dos custos fixos mensais pelo volume estimado (RN-06). */
export function fixedCostPerUnit({ monthlyFixedCosts, monthlyVolume } = {}) {
  const volume = toCount(monthlyVolume);
  return { monthlyVolume: volume, cost: toNumber(monthlyFixedCosts) / volume };
}

/**
 * Calcula a precificação completa de um bolo.
 *
 * @param {object} input  Mesmo formato de DEFAULT_INPUT.
 */
export function calculatePricing(input) {
  const subtotalIngredients = ingredientsSubtotal(input.ingredients);

  const tariffKwh = toNumber(input.energy?.tariffKwh);
  const oven = ovenCost(input.oven, tariffKwh);
  const appliances = appliancesCost(input.energy);
  const subtotalUtilities = oven.cost + appliances.cost;

  const packagingCost = toNumber(input.packaging);
  const labor = laborCost(input.labor);
  const fixed = fixedCostPerUnit(input.fixed);
  const subtotalOperational = packagingCost + labor.cost + fixed.cost;

  const totalUnitCost = subtotalIngredients + subtotalUtilities + subtotalOperational;

  // RN-08 — precificação "por dentro": preço = custo / (1 − margem − taxa)
  const marginPct = toNumber(input.marginPct);
  const salesFeePct = toNumber(input.salesFeePct);
  const rawDivisor = 1 - (marginPct + salesFeePct) / 100;
  const divisorClamped = rawDivisor <= MIN_DIVISOR + 1e-9; // tolerância: 1 − 0,95 ≠ 0,05 em ponto flutuante
  const divisor = divisorClamped ? MIN_DIVISOR : rawDivisor;

  const exactPrice = totalUnitCost / divisor;
  const finalPrice = input.roundUp ? Math.ceil(exactPrice) : exactPrice;

  // RN-09 — valores reais sobre o preço praticado
  const feeAmount = finalPrice * (salesFeePct / 100);
  const netProfit = finalPrice - totalUnitCost - feeAmount;
  const effectiveMarginPct = finalPrice > 0 ? (netProfit / finalPrice) * 100 : 0;
  const markup = totalUnitCost > 0 ? finalPrice / totalUnitCost : 0;

  // RN-10 — ponto de equilíbrio
  const variableCostUnit =
    subtotalIngredients + subtotalUtilities + packagingCost + labor.cost + feeAmount;
  const contributionMargin = finalPrice - variableCostUnit;
  const monthlyFixedCosts = toNumber(input.fixed?.monthlyFixedCosts);
  const breakEvenUnits =
    contributionMargin > 0 ? Math.ceil(monthlyFixedCosts / contributionMargin) : null;

  // RN-11 — projeção mensal
  const projectedRevenue = finalPrice * fixed.monthlyVolume;
  const projectedTotalGain = (netProfit + labor.cost) * fixed.monthlyVolume;

  // RN-12 — composição (lucro negativo aparece como 0 no gráfico; ver `isLoss`)
  const breakdown = [
    { key: 'ingredients', label: 'Ingredientes', value: subtotalIngredients },
    { key: 'utilities', label: 'Forno e Energia', value: subtotalUtilities },
    { key: 'packaging', label: 'Embalagem', value: packagingCost },
    { key: 'labor', label: 'Mão de Obra', value: labor.cost },
    { key: 'fixed', label: 'Custos Fixos', value: fixed.cost },
    { key: 'fees', label: 'Taxas Venda', value: feeAmount },
    { key: 'profit', label: 'Lucro Líquido', value: Math.max(0, netProfit) },
  ].map((item) => ({
    ...item,
    pct: finalPrice > 0 ? Math.max(0, (item.value / finalPrice) * 100) : 0,
  }));

  return {
    subtotalIngredients,
    oven,
    appliances,
    subtotalUtilities,
    packagingCost,
    labor,
    fixed,
    subtotalOperational,
    totalUnitCost,
    marginPct,
    salesFeePct,
    divisor,
    divisorClamped,
    exactPrice,
    finalPrice,
    feeAmount,
    netProfit,
    isLoss: netProfit < -0.005,
    effectiveMarginPct,
    markup,
    variableCostUnit,
    contributionMargin,
    breakEvenUnits,
    projectedRevenue,
    projectedTotalGain,
    breakdown,
  };
}

/** Limites dos campos de margem e taxa (BL-08: campo e slider iguais). */
export const LIMITS = Object.freeze({
  marginPct: { min: 0, max: 80 },
  salesFeePct: { min: 0, max: 50 },
});

/** Receita padrão: Bolo de Laranja Caseiro (médio, aro 22 cm). */
export const DEFAULT_INPUT = Object.freeze({
  recipeName: 'Bolo de Laranja Caseiro (Médio - Aro 22 cm)',
  ingredients: [
    { id: 1, name: 'Laranjas (3 unid.)', packPrice: 6.0, packQty: 1000, usedQty: 450, unit: 'g' },
    { id: 2, name: 'Ovos (3 unid.)', packPrice: 24.0, packQty: 30, usedQty: 3, unit: 'un' },
    { id: 3, name: 'Farinha de trigo', packPrice: 5.5, packQty: 1000, usedQty: 240, unit: 'g' },
    { id: 4, name: 'Açúcar refinado', packPrice: 4.5, packQty: 1000, usedQty: 270, unit: 'g' },
    { id: 5, name: 'Óleo de soja/milho', packPrice: 7.2, packQty: 900, usedQty: 120, unit: 'ml' },
    { id: 6, name: 'Fermento químico', packPrice: 6.0, packQty: 100, usedQty: 15, unit: 'g' },
  ],
  oven: {
    type: 'gas',
    minutes: 50,
    cakesPerBatch: 1,
    gasCylinderPrice: 117,
    gasConsumptionKgH: 0.15,
    electricWatts: 2000,
  },
  energy: { tariffKwh: 0.95, applianceWatts: 600, applianceMinutes: 6 },
  packaging: 2.5,
  labor: { monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 },
  fixed: { monthlyFixedCosts: 300, monthlyVolume: 100 },
  marginPct: 30,
  salesFeePct: 0,
  roundUp: false,
});
