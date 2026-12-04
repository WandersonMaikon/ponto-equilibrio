// Caderno de produtos (fase 2): negócio + matérias-primas + produtos.
// Puro: monta a entrada do motor (pricing.js) a partir do caderno e aponta o
// que falta preencher (RN-15). A conta continua toda em calculatePricing.
import { calculatePricing } from './pricing.js';
import { UNITS, isCompatible, toBase } from './units.js';

/** Campo vazio: null, undefined, '' ou número inválido. Zero NÃO é vazio. */
export const isBlank = (v) => v === null || v === undefined || v === '' || Number.isNaN(Number(v));

const num = (v) => (isBlank(v) ? 0 : Number(v));

/** Negócio novo: tudo vazio, a pessoa preenche (decisão Q1). */
export function emptyBusiness() {
  return {
    monthlySalary: null,
    monthlyHours: null,
    monthlyFixedCosts: null,
    gasCylinderPrice: null,
    tariffKwh: null,
    defaultMarginPct: 30,
    defaultSalesFeePct: 0,
  };
}

/** Produto novo, já com margem e taxa padrão do negócio. */
export function emptyProduct(business = emptyBusiness(), id = '') {
  return {
    id,
    name: '',
    yield: { qty: null, unit: 'un' },
    items: [],
    heating: { type: 'none', minutes: null, gasConsumptionKgH: null, electricWatts: null },
    appliances: { watts: null, minutes: null },
    laborMinutes: null,
    packaging: null,
    marginPct: business.defaultMarginPct ?? 30,
    salesFeePct: business.defaultSalesFeePct ?? 0,
    roundUp: false,
    monthlyVolume: null,
  };
}

/** Preço por unidade base de uma matéria-prima (ex.: R$ por g). null se faltar dado. */
export function materialUnitPrice(material) {
  if (!material || isBlank(material.packPrice) || isBlank(material.packQty)) return null;
  const pack = toBase(material.packQty, material.packUnit);
  if (!pack || pack.qty <= 0) return null;
  return { price: Number(material.packPrice) / pack.qty, unit: pack.unit };
}

/** Custo de um item da composição, por produção. null se faltar dado ou a unidade não combinar. */
export function itemCost(item, material) {
  const unitPrice = materialUnitPrice(material);
  if (!unitPrice || isBlank(item.qty) || !isCompatible(material.packUnit, item.unit)) return null;
  return unitPrice.price * toBase(item.qty, item.unit).qty;
}

/** Monta a entrada de calculatePricing (mesmo formato de DEFAULT_INPUT). */
export function buildPricingInput(business, product, materials) {
  const byId = new Map(materials.map((m) => [m.id, m]));
  return {
    productName: product.name,
    yield: { qty: num(product.yield?.qty), unit: product.yield?.unit ?? 'un' },
    materials: product.items.map((item, index) => {
      const material = byId.get(item.materialId);
      const pack = material && toBase(material.packQty, material.packUnit);
      const used = toBase(item.qty, item.unit);
      const ok = material && pack && used && isCompatible(material.packUnit, item.unit);
      return {
        id: index + 1,
        name: material?.name ?? '',
        packPrice: ok ? num(material.packPrice) : 0,
        packQty: ok ? pack.qty : 0,
        usedQty: ok ? used.qty : 0,
        unit: ok ? pack.unit : 'un',
      };
    }),
    heating: {
      type: product.heating?.type ?? 'none',
      minutes: num(product.heating?.minutes),
      gasCylinderPrice: num(business.gasCylinderPrice),
      gasConsumptionKgH: num(product.heating?.gasConsumptionKgH),
      electricWatts: num(product.heating?.electricWatts),
    },
    energy: {
      tariffKwh: num(business.tariffKwh),
      applianceWatts: num(product.appliances?.watts),
      applianceMinutes: num(product.appliances?.minutes),
    },
    packaging: num(product.packaging),
    labor: {
      monthlySalary: num(business.monthlySalary),
      monthlyHours: num(business.monthlyHours),
      activeMinutes: num(product.laborMinutes),
    },
    fixed: {
      monthlyFixedCosts: num(business.monthlyFixedCosts),
      monthlyVolume: num(product.monthlyVolume),
    },
    marginPct: num(product.marginPct),
    salesFeePct: num(product.salesFeePct),
    roundUp: Boolean(product.roundUp),
  };
}

/** O que falta nos dados do negócio (valem para todos os produtos). */
export function businessIssues(business) {
  const issues = [];
  const add = (field, message) => issues.push({ area: 'negocio', field, message });
  if (isBlank(business.monthlySalary)) add('monthlySalary', 'Quanto você quer ganhar por mês');
  if (isBlank(business.monthlyHours) || Number(business.monthlyHours) < 1)
    add('monthlyHours', 'Quantas horas você trabalha por mês');
  if (isBlank(business.monthlyFixedCosts)) add('monthlyFixedCosts', 'Custos fixos do mês (pode ser 0)');
  return issues;
}

/** Quanto vale uma hora do seu trabalho (RN-05). null enquanto faltar salário ou horas. */
export function hourlyRate(business) {
  if (isBlank(business.monthlySalary) || isBlank(business.monthlyHours) || Number(business.monthlyHours) < 1) return null;
  return Number(business.monthlySalary) / Number(business.monthlyHours);
}

/**
 * O que falta para o preço ser confiável (RN-15, RF-16).
 * Campo obrigatório vazio não vira zero: entra aqui. Opcionais vazios contam como zero.
 * @returns {{ area: 'negocio'|'produto'|'materia', field: string, message: string }[]}
 */
export function productIssues(business, product, materials) {
  const issues = [];
  const add = (area, field, message) => issues.push({ area, field, message });
  const byId = new Map(materials.map((m) => [m.id, m]));

  issues.push(...businessIssues(business));

  if (!String(product.name ?? '').trim()) add('produto', 'name', 'Nome do produto');
  if (isBlank(product.yield?.qty) || Number(product.yield.qty) <= 0)
    add('produto', 'yield', 'Quanto uma produção rende');
  if (product.items.length === 0) add('produto', 'items', 'Pelo menos uma matéria-prima');

  product.items.forEach((item) => {
    const material = byId.get(item.materialId);
    if (!material) {
      add('produto', 'items', 'Uma matéria-prima da composição não existe mais');
      return;
    }
    if (!materialUnitPrice(material)) add('materia', material.id, `Preço e quantidade do pacote de "${material.name}"`);
    if (!isCompatible(material.packUnit, item.unit))
      add('produto', 'items', `Unidade de "${material.name}": use ${UNITS[material.packUnit]?.base ?? 'a mesma unidade do pacote'}`);
    if (isBlank(item.qty)) add('produto', 'items', `Quanto de "${material.name}" vai na produção`);
  });

  const heating = product.heating?.type ?? 'none';
  if (heating !== 'none' && isBlank(product.heating.minutes)) add('produto', 'heating', 'Tempo de forno ou fogão');
  if (heating === 'gas' && isBlank(business.gasCylinderPrice)) add('negocio', 'gasCylinderPrice', 'Preço do botijão de gás');
  if (heating === 'gas' && isBlank(product.heating.gasConsumptionKgH)) add('produto', 'heating', 'Consumo de gás (kg/h)');
  if (heating === 'electric' && isBlank(product.heating.electricWatts)) add('produto', 'heating', 'Potência do forno ou fogão elétrico');
  const usesPower = heating === 'electric' || num(product.appliances?.watts) > 0;
  if (usesPower && isBlank(business.tariffKwh)) add('negocio', 'tariffKwh', 'Tarifa de energia (R$/kWh)');

  if (isBlank(product.laborMinutes)) add('produto', 'laborMinutes', 'Seu tempo de trabalho na produção');
  if (isBlank(product.monthlyVolume) || Number(product.monthlyVolume) < 1)
    add('produto', 'monthlyVolume', 'Quanto você vende por mês');

  return issues;
}

/** Preço de um produto do caderno: resultado do motor + o que falta. */
export function priceProduct(business, product, materials) {
  const issues = productIssues(business, product, materials);
  const result = calculatePricing(buildPricingInput(business, product, materials));
  return { result, issues, complete: issues.length === 0 };
}

/** Produtos que usam uma matéria-prima (RN-14). */
export function productsUsing(materialId, products) {
  return products.filter((p) => p.items.some((item) => item.materialId === materialId));
}

/** Nome já usado por outra matéria-prima com a mesma unidade base? (RN-13) */
export function isDuplicateMaterial(candidate, materials) {
  const name = String(candidate.name ?? '').trim().toLocaleLowerCase('pt-BR');
  const base = UNITS[candidate.packUnit]?.base;
  return materials.some(
    (m) => m.id !== candidate.id && m.name.trim().toLocaleLowerCase('pt-BR') === name && UNITS[m.packUnit]?.base === base,
  );
}

/** Preço para mostrar na tela: por kg, por L ou por unidade. null se faltar dado. */
export function referencePrice(material) {
  const unitPrice = materialUnitPrice(material);
  if (!unitPrice) return null;
  if (unitPrice.unit === 'g') return { price: unitPrice.price * 1000, unit: 'kg' };
  if (unitPrice.unit === 'ml') return { price: unitPrice.price * 1000, unit: 'L' };
  return { price: unitPrice.price, unit: 'un' };
}

/** Resumo do caderno para a tela Início. `priced` = lista de { complete, result }. */
export function catalogSummary(priced) {
  const complete = priced.filter((p) => p.complete);
  return {
    total: priced.length,
    complete: complete.length,
    pending: priced.length - complete.length,
    avgMarginPct: complete.length
      ? complete.reduce((sum, p) => sum + p.result.effectiveMarginPct, 0) / complete.length
      : null,
  };
}

/**
 * Previsão do mês com todos os produtos completos (RN-16). Não muda preço nenhum.
 * Cada produto "deixa" no mês (preço − custos variáveis − taxa) × volume; os custos
 * fixos do negócio saem UMA vez do total (somar o lucro de cada produto os contaria
 * de novo em cada um, porque cada preço já rateia o total pelo próprio volume).
 * @param {{ complete: boolean, result: object }[]} priced
 */
export function monthlyForecast(business, priced) {
  const complete = priced.filter((p) => p.complete);
  const fixedCosts = complete.length ? num(business.monthlyFixedCosts) : 0;
  let revenue = 0;
  let leftover = 0;
  let labor = 0;
  for (const { result: r } of complete) {
    const volume = r.fixed.monthlyVolume;
    revenue += r.finalPrice * volume;
    leftover += r.contributionMargin * volume;
    labor += r.labor.cost * volume;
  }
  const profit = leftover - fixedCosts;
  const forYou = profit + labor;
  return {
    products: complete.length,
    revenue,
    fixedCosts,
    labor,
    profit,
    forYou,
    costs: revenue - forYou,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : null,
    fixedCostsCoveredPct: fixedCosts > 0 ? Math.min(100, (leftover / fixedCosts) * 100) : 100,
  };
}

/** Quanto cada produto completo deixa no mês, antes dos custos fixos (RN-16), do maior para o menor. */
export function productLeftovers(priced) {
  const rows = priced
    .filter((p) => p.complete)
    .map(({ product, result: r }) => ({
      id: product.id,
      name: product.name,
      saleUnit: r.saleUnit,
      price: r.finalPrice,
      volume: r.fixed.monthlyVolume,
      leftover: r.contributionMargin * r.fixed.monthlyVolume,
    }))
    .sort((a, b) => b.leftover - a.leftover);
  // Comprimento da barra (0–100) em relação ao maior; sobra negativa não desenha barra.
  const max = Math.max(0, ...rows.map((r) => r.leftover));
  return rows.map((r) => ({ ...r, barPct: max > 0 ? Math.max(0, (r.leftover / max) * 100) : 0 }));
}

/**
 * O que pede atenção no caderno, do mais grave ao menos grave.
 * @returns {{ kind: 'loss'|'clamped'|'pending'|'material', id: string, name: string, detail: string }[]}
 */
export function attentionItems(priced, materials, products) {
  const items = [];
  for (const { product, result: r, complete } of priced) {
    const name = product.name || 'Produto sem nome';
    if (complete && r.isLoss) items.push({ kind: 'loss', id: product.id, name, detail: 'Vende com prejuízo' });
    else if (complete && r.divisorClamped) items.push({ kind: 'clamped', id: product.id, name, detail: 'Margem + taxa acima de 95%' });
  }
  for (const { product, issues } of priced) {
    if (issues.length > 0)
      items.push({
        kind: 'pending',
        id: product.id,
        name: product.name || 'Produto sem nome',
        detail: issues.length === 1 ? 'Falta 1 dado' : `Faltam ${issues.length} dados`,
      });
  }
  for (const m of materials) {
    if (!materialUnitPrice(m)) {
      const used = productsUsing(m.id, products).length;
      items.push({
        kind: 'material',
        id: m.id,
        name: m.name,
        detail: used ? `Sem preço · usada em ${used === 1 ? '1 produto' : `${used} produtos`}` : 'Sem preço',
      });
    }
  }
  return items;
}
