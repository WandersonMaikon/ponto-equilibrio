// =============================================================================
// Motor de precificação — Ponto Equilíbrio
// -----------------------------------------------------------------------------
// Funções puras: sem DOM, sem estado global, sem efeitos colaterais.
// Extraído de prototipo/calculadora_bolo_mobile.html (função recalculate),
// mantendo exatamente o mesmo comportamento. Regras documentadas em
// docs/02-regras-de-negocio.md — qualquer mudança aqui deve atualizar o doc
// e os testes em tests/pricing.test.js.
// =============================================================================

/** Capacidade do botijão P13, em kg. */
export const GAS_CYLINDER_KG = 13;

/** Menor divisor aceito no cálculo "por dentro" (margem + taxas ≤ 95%). */
export const MIN_DIVISOR = 0.05;

/** Converte qualquer entrada em número finito ≥ min (padrão 0). */
export function toNumber(value, min = 0, fallback = min) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

/** Custo proporcional de um ingrediente na receita. */
export function ingredientCost({ packPrice, packQty, usedQty }) {
  const price = toNumber(packPrice);
  const qty = toNumber(packQty);
  const used = toNumber(usedQty);
  return qty > 0 ? (price / qty) * used : 0;
}

/** Soma dos custos de todos os ingredientes. */
export function ingredientsSubtotal(ingredients = []) {
  return ingredients.reduce((sum, item) => sum + ingredientCost(item), 0);
}

/** Custo de gás por bolo. */
export function gasCost({ cylinderPrice, consumptionKgH, minutes, cakesPerBatch }) {
  const pricePerKg = toNumber(cylinderPrice) / GAS_CYLINDER_KG;
  const costPerHour = pricePerKg * toNumber(consumptionKgH);
  const batch = Math.max(1, Math.floor(toNumber(cakesPerBatch, 1)));
  const cost = (costPerHour * (toNumber(minutes) / 60)) / batch;
  return { pricePerKg, costPerHour, cakesPerBatch: batch, cost };
}

/** Custo de energia elétrica por bolo (não é dividido pela fornada — ver doc). */
export function energyCost({ watts, minutes, tariffKwh }) {
  const kwh = (toNumber(watts) * (toNumber(minutes) / 60)) / 1000;
  return { kwh, cost: kwh * toNumber(tariffKwh) };
}

/** Mão de obra por bolo a partir do ganho mensal desejado. */
export function laborCost({ monthlySalary, monthlyHours, activeMinutes }) {
  const hourlyRate = toNumber(monthlySalary) / toNumber(monthlyHours, 1);
  return { hourlyRate, cost: hourlyRate * (toNumber(activeMinutes) / 60) };
}

/** Rateio dos custos fixos mensais pelo volume estimado. */
export function fixedCostPerUnit({ monthlyFixedCosts, monthlyVolume }) {
  const volume = Math.max(1, Math.floor(toNumber(monthlyVolume, 1)));
  return { monthlyVolume: volume, cost: toNumber(monthlyFixedCosts) / volume };
}

/**
 * Calcula a precificação completa de um bolo.
 *
 * @param {object} input
 * @param {Array<{packPrice:number, packQty:number, usedQty:number}>} input.ingredients
 * @param {{cylinderPrice:number, consumptionKgH:number, minutes:number, cakesPerBatch:number}} input.gas
 * @param {{watts:number, minutes:number, tariffKwh:number}} input.energy
 * @param {number} input.packaging              Custo da embalagem por bolo (R$)
 * @param {{monthlySalary:number, monthlyHours:number, activeMinutes:number}} input.labor
 * @param {{monthlyFixedCosts:number, monthlyVolume:number}} input.fixed
 * @param {number} input.marginPct              Margem líquida desejada (%)
 * @param {number} input.salesFeePct            Taxa de venda / app (%)
 * @param {boolean} [input.roundUp=false]       Arredonda o preço para cima (R$ ,00)
 */
export function calculatePricing(input) {
  const subtotalIngredients = ingredientsSubtotal(input.ingredients);

  const gas = gasCost(input.gas);
  const energy = energyCost(input.energy);
  const subtotalUtilities = gas.cost + energy.cost;

  const packagingCost = toNumber(input.packaging);
  const labor = laborCost(input.labor);
  const fixed = fixedCostPerUnit(input.fixed);
  const subtotalOperational = packagingCost + labor.cost + fixed.cost;

  const totalUnitCost = subtotalIngredients + subtotalUtilities + subtotalOperational;

  // Precificação "por dentro": preço = custo / (1 - margem - taxa)
  const marginPct = toNumber(input.marginPct);
  const salesFeePct = toNumber(input.salesFeePct);
  const rawDivisor = 1 - (marginPct + salesFeePct) / 100;
  const divisorClamped = rawDivisor <= MIN_DIVISOR;
  const divisor = divisorClamped ? MIN_DIVISOR : rawDivisor;

  const exactPrice = totalUnitCost / divisor;
  const finalPrice = input.roundUp ? Math.ceil(exactPrice) : exactPrice;

  // Valores reais sobre o preço praticado (pode diferir do exato se arredondado)
  const feeAmount = finalPrice * (salesFeePct / 100);
  const netProfit = finalPrice - totalUnitCost - feeAmount;
  const effectiveMarginPct = finalPrice > 0 ? (netProfit / finalPrice) * 100 : 0;
  const markup = totalUnitCost > 0 ? finalPrice / totalUnitCost : 0;

  // Ponto de equilíbrio: custos fixos ÷ margem de contribuição unitária
  const variableCostUnit =
    subtotalIngredients + subtotalUtilities + packagingCost + labor.cost + feeAmount;
  const contributionMargin = finalPrice - variableCostUnit;
  const monthlyFixedCosts = toNumber(input.fixed?.monthlyFixedCosts);
  const breakEvenUnits =
    contributionMargin > 0 ? Math.ceil(monthlyFixedCosts / contributionMargin) : null;

  // Projeção mensal no volume estimado
  const projectedRevenue = finalPrice * fixed.monthlyVolume;
  const projectedTotalGain = (netProfit + labor.cost) * fixed.monthlyVolume;

  const breakdown = [
    { key: 'ingredients', label: 'Ingredientes', value: subtotalIngredients },
    { key: 'utilities', label: 'Gás e Energia', value: subtotalUtilities },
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
    gas,
    energy,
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

/** Receita padrão do protótipo: Bolo de Laranja Caseiro (médio, aro 22 cm). */
export const DEFAULT_INPUT = Object.freeze({
  recipeName: 'Bolo de Laranja Caseiro (Médio - Aro 22 cm)',
  ingredients: [
    { name: 'Laranjas (3 unid.)', packPrice: 6.0, packQty: 1000, usedQty: 450, unit: 'g' },
    { name: 'Ovos (3 unid.)', packPrice: 24.0, packQty: 30, usedQty: 3, unit: 'un' },
    { name: 'Farinha de trigo', packPrice: 5.5, packQty: 1000, usedQty: 240, unit: 'g' },
    { name: 'Açúcar refinado', packPrice: 4.5, packQty: 1000, usedQty: 270, unit: 'g' },
    { name: 'Óleo de soja/milho', packPrice: 7.2, packQty: 900, usedQty: 120, unit: 'ml' },
    { name: 'Fermento químico', packPrice: 6.0, packQty: 100, usedQty: 15, unit: 'g' },
  ],
  gas: { cylinderPrice: 117, consumptionKgH: 0.15, minutes: 50, cakesPerBatch: 1 },
  energy: { watts: 600, minutes: 6, tariffKwh: 0.95 },
  packaging: 2.5,
  labor: { monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 },
  fixed: { monthlyFixedCosts: 300, monthlyVolume: 100 },
  marginPct: 30,
  salesFeePct: 0,
  roundUp: false,
});
