// =============================================================================
// Motor de precificação — Ponto Equilíbrio
// -----------------------------------------------------------------------------
// Funções puras: sem DOM, sem estado global, sem efeitos colaterais.
// Regras documentadas em docs/02-regras-de-negocio.md — qualquer mudança aqui
// deve atualizar o doc e os testes em tests/pricing.test.js.
//
// Modelo (RN-00): matéria-prima, gás/energia e tempo de trabalho são lançados
// para UMA PRODUÇÃO inteira e divididos pelo rendimento (quantas unidades de
// venda a produção rende). Embalagem já é por unidade de venda.
// =============================================================================

/** Capacidade do botijão P13, em kg. */
export const GAS_CYLINDER_KG = 13;

/** Menor divisor aceito no cálculo "por dentro" (margem + taxas ≤ 95%). */
export const MIN_DIVISOR = 0.05;

/**
 * Unidades de venda: em que unidade o rendimento, o preço, o volume mensal e o
 * ponto de equilíbrio são expressos. A conta é a mesma para todas.
 */
export const SALE_UNITS = Object.freeze({
  un: { singular: 'unidade', plural: 'unidades' },
  fatia: { singular: 'fatia', plural: 'fatias' },
  pedaco: { singular: 'pedaço', plural: 'pedaços' },
  pote: { singular: 'pote', plural: 'potes' },
  duzia: { singular: 'dúzia', plural: 'dúzias' },
  cento: { singular: 'cento', plural: 'centos' },
  kg: { singular: 'kg', plural: 'kg' },
});

/** Tipos de aquecimento (forno ou fogão). `none` = o produto não usa. */
export const HEATING_TYPES = Object.freeze(['gas', 'electric', 'none']);

/** Converte qualquer entrada em número finito ≥ min. */
export function toNumber(value, min = 0, fallback = min) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

/** Inteiro ≥ 1 (volume mensal). */
const toCount = (value) => Math.max(1, Math.floor(toNumber(value, 1)));

/** Rendimento: número > 0 (aceita fração, ex.: 2,5 kg). Inválido ou ≤ 0 vira 1. */
export function toYield(value) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

const kwhOf = (watts, minutes) => (toNumber(watts) * (toNumber(minutes) / 60)) / 1000;

/** Custo proporcional de uma matéria-prima na produção (RN-01). */
export function materialCost({ packPrice, packQty, usedQty }) {
  const qty = toNumber(packQty);
  return qty > 0 ? (toNumber(packPrice) / qty) * toNumber(usedQty) : 0;
}

/** Soma dos custos de todas as matérias-primas de uma produção. */
export function materialsSubtotal(materials = []) {
  return materials.reduce((sum, item) => sum + materialCost(item), 0);
}

/**
 * Custo do forno ou fogão (RN-02), por produção e por unidade de venda.
 * Gás, elétrico ou `none` (não usa).
 */
export function heatingCost(heating = {}, tariffKwh = 0, yieldQty = 1) {
  const qty = toYield(yieldQty);
  const minutes = toNumber(heating.minutes);

  if (heating.type === 'none') {
    return { type: 'none', batchCost: 0, cost: 0 };
  }

  if (heating.type === 'electric') {
    const kwhPerBatch = kwhOf(heating.electricWatts, minutes);
    const batchCost = kwhPerBatch * toNumber(tariffKwh);
    return { type: 'electric', kwhPerBatch, batchCost, cost: batchCost / qty };
  }

  const pricePerKg = toNumber(heating.gasCylinderPrice) / GAS_CYLINDER_KG;
  const costPerHour = pricePerKg * toNumber(heating.gasConsumptionKgH);
  const batchCost = costPerHour * (minutes / 60);
  return { type: 'gas', pricePerKg, costPerHour, batchCost, cost: batchCost / qty };
}

/** Aparelhos elétricos usados em uma produção (RN-03). */
export function appliancesCost({ applianceWatts, applianceMinutes, tariffKwh } = {}, yieldQty = 1) {
  const kwh = kwhOf(applianceWatts, applianceMinutes);
  const batchCost = kwh * toNumber(tariffKwh);
  return { kwh, batchCost, cost: batchCost / toYield(yieldQty) };
}

/** Mão de obra a partir do ganho mensal desejado (RN-05). */
export function laborCost({ monthlySalary, monthlyHours, activeMinutes } = {}, yieldQty = 1) {
  const hourlyRate = toNumber(monthlySalary) / toNumber(monthlyHours, 1);
  const batchCost = hourlyRate * (toNumber(activeMinutes) / 60);
  return { hourlyRate, batchCost, cost: batchCost / toYield(yieldQty) };
}

/**
 * Rateio dos custos fixos mensais pelo volume estimado (RN-06).
 * `exactVolume`: aceita volume fracionado (outra forma de venda do mesmo produto, RN-18).
 */
export function fixedCostPerUnit({ monthlyFixedCosts, monthlyVolume, exactVolume = false } = {}) {
  const volume = exactVolume ? toNumber(monthlyVolume) || 1 : toCount(monthlyVolume);
  return { monthlyVolume: volume, cost: toNumber(monthlyFixedCosts) / volume };
}

/**
 * Calcula a precificação completa de um produto, por unidade de venda.
 *
 * @param {object} input  Mesmo formato de DEFAULT_INPUT.
 */
export function calculatePricing(input) {
  const yieldQty = toYield(input.yield?.qty);
  const saleUnit = SALE_UNITS[input.yield?.unit] ? input.yield.unit : 'un';

  const materialsPerBatch = materialsSubtotal(input.materials);
  const subtotalMaterials = materialsPerBatch / yieldQty;

  const tariffKwh = toNumber(input.energy?.tariffKwh);
  const heating = heatingCost(input.heating, tariffKwh, yieldQty);
  const appliances = appliancesCost(input.energy, yieldQty);
  const subtotalUtilities = heating.cost + appliances.cost;

  const packagingCost = toNumber(input.packaging);
  const labor = laborCost(input.labor, yieldQty);
  const fixed = fixedCostPerUnit(input.fixed);
  const subtotalOperational = packagingCost + labor.cost + fixed.cost;

  const totalUnitCost = subtotalMaterials + subtotalUtilities + subtotalOperational;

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
    subtotalMaterials + subtotalUtilities + packagingCost + labor.cost + feeAmount;
  const contributionMargin = finalPrice - variableCostUnit;
  const monthlyFixedCosts = toNumber(input.fixed?.monthlyFixedCosts);
  const breakEvenUnits =
    contributionMargin > 0 ? Math.ceil(monthlyFixedCosts / contributionMargin) : null;

  // RN-11 — projeção mensal
  const projectedRevenue = finalPrice * fixed.monthlyVolume;
  const projectedTotalGain = (netProfit + labor.cost) * fixed.monthlyVolume;

  // RN-12 — composição (lucro negativo aparece como 0 no gráfico; ver `isLoss`)
  const breakdown = [
    { key: 'materials', label: 'Matéria-Prima', value: subtotalMaterials },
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
    yieldQty,
    saleUnit,
    materialsPerBatch,
    subtotalMaterials,
    heating,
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
    monthlyFixedCosts,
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

/**
 * Produto de exemplo (caso de ouro dos testes): Bolo de Laranja Caseiro, médio,
 * aro 22 cm. Uma produção rende 1 unidade. É só o ponto de partida: o app serve
 * para qualquer produto feito a partir de matéria-prima.
 */
export const DEFAULT_INPUT = Object.freeze({
  productName: 'Bolo de Laranja Caseiro (Médio - Aro 22 cm)',
  yield: { qty: 1, unit: 'un' },
  materials: [
    { id: 1, name: 'Laranjas (3 unid.)', packPrice: 6.0, packQty: 1000, usedQty: 450, unit: 'g' },
    { id: 2, name: 'Ovos (3 unid.)', packPrice: 24.0, packQty: 30, usedQty: 3, unit: 'un' },
    { id: 3, name: 'Farinha de trigo', packPrice: 5.5, packQty: 1000, usedQty: 240, unit: 'g' },
    { id: 4, name: 'Açúcar refinado', packPrice: 4.5, packQty: 1000, usedQty: 270, unit: 'g' },
    { id: 5, name: 'Óleo de soja/milho', packPrice: 7.2, packQty: 900, usedQty: 120, unit: 'ml' },
    { id: 6, name: 'Fermento químico', packPrice: 6.0, packQty: 100, usedQty: 15, unit: 'g' },
  ],
  heating: {
    type: 'gas',
    minutes: 50,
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
