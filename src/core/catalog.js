// Caderno de produtos (fase 2): negócio + matérias-primas + produtos.
// Puro: monta a entrada do motor (pricing.js) a partir do caderno e aponta o
// que falta preencher (RN-15). A conta continua toda em calculatePricing.
import { calculatePricing, SALE_UNITS } from './pricing.js';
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
    saleForms: [],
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

// =============================================================================
// Outras formas de venda do mesmo produto (RN-18): o bolo inteiro ou em fatias,
// o salgado por unidade ou por cento. É a mesma produção, dividida de outro jeito.
// =============================================================================

/** Quantas unidades cada forma "contável" tem (para sugerir o rendimento). */
const COUNT_UNITS = { un: 1, duzia: 12, cento: 100 };

/** Forma de venda nova: começa em fatias (ou em unidades, se o produto já é vendido em fatias). */
export function emptySaleForm(product, id = '') {
  return {
    id,
    unit: product?.yield?.unit === 'fatia' ? 'un' : 'fatia',
    yieldQty: null,
    packaging: null,
    extraMinutes: null,
    chargedPrice: null,
  };
}

/**
 * Rendimento que dá para deduzir sem a pessoa contar: 100 unidades = 8,33 dúzias = 1 cento.
 * Só entre unidade, dúzia e cento; nos outros casos (fatia, kg…) devolve null.
 */
export function suggestedFormYield(product, unit) {
  const from = COUNT_UNITS[product?.yield?.unit];
  const to = COUNT_UNITS[unit];
  const qty = product?.yield?.qty;
  if (!from || !to || isBlank(qty) || Number(qty) <= 0) return null;
  return Math.round(((Number(qty) * from) / to) * 10000) / 10000;
}

/** O que falta numa forma de venda. Embalagem, tempo a mais e preço cobrado são opcionais. */
export function saleFormIssues(form) {
  if (isBlank(form.yieldQty) || Number(form.yieldQty) <= 0) {
    const plural = (SALE_UNITS[form.unit] ?? SALE_UNITS.un).plural;
    return [{ area: 'produto', field: `form-${form.id}`, message: `Quantas ${plural} saem de uma produção` }];
  }
  return [];
}

/**
 * Entrada de calculatePricing para outra forma de venda: a mesma produção, com outro
 * rendimento, a embalagem dessa forma e o tempo a mais (cortar, porcionar, embalar).
 * Os custos fixos continuam por produção: o volume do mês é convertido para a nova forma.
 */
export function buildSaleFormInput(business, product, materials, form) {
  const base = buildPricingInput(business, product, materials);
  const formYield = num(form.yieldQty);
  const mainVolume = Math.max(1, Math.floor(base.fixed.monthlyVolume || 1));
  const ratio = base.yield.qty > 0 ? formYield / base.yield.qty : 0;
  return {
    ...base,
    yield: { qty: formYield, unit: SALE_UNITS[form.unit] ? form.unit : 'un' },
    packaging: num(form.packaging),
    labor: { ...base.labor, activeMinutes: base.labor.activeMinutes + num(form.extraMinutes) },
    fixed: { ...base.fixed, monthlyVolume: mainVolume * ratio, exactVolume: true },
  };
}

/**
 * Confere um preço que a pessoa já cobra (ou quer cobrar) contra o custo calculado.
 * null se o preço estiver vazio.
 */
export function checkPrice(r, price) {
  if (isBlank(price)) return null;
  const p = Number(price);
  const fee = p * (r.salesFeePct / 100);
  const profit = p - r.totalUnitCost - fee;
  return {
    price: p,
    fee,
    profit,
    marginPct: p > 0 ? (profit / p) * 100 : 0,
    isLoss: profit < -0.005,
    isProfit: profit > 0.005,
    /** Diferença para o preço sugerido: positivo = cobra mais que o sugerido. */
    vsSuggested: p - r.finalPrice,
    /** Lucro de uma produção inteira vendida assim. */
    perProduction: profit * r.yieldQty,
    /** Menor preço sem prejuízo: paga o custo e a taxa de venda. */
    minPrice: r.salesFeePct < 100 ? r.totalUnitCost / (1 - r.salesFeePct / 100) : null,
  };
}

/** Uma produção vendida de cada jeito: quanto vende e quanto sobra de lucro. */
export function compareSaleForm(main, form) {
  const mainRevenue = main.finalPrice * main.yieldQty;
  const formRevenue = form.finalPrice * form.yieldQty;
  const mainProfit = main.netProfit * main.yieldQty;
  const formProfit = form.netProfit * form.yieldQty;
  return {
    mainRevenue,
    formRevenue,
    revenueDiff: formRevenue - mainRevenue,
    mainProfit,
    formProfit,
    profitDiff: formProfit - mainProfit,
    /** Quanto a forma custa a mais por produção (embalagem e tempo a mais). */
    extraCost: form.totalUnitCost * form.yieldQty - main.totalUnitCost * main.yieldQty,
  };
}

/**
 * Preço de cada forma de venda de um produto. Cada forma só tem preço quando o produto
 * está completo e a forma diz quanto uma produção rende.
 * @returns {{ form, result, issues, complete, comparison, check }[]}
 */
export function priceSaleForms(business, product, materials, mainPriced = priceProduct(business, product, materials)) {
  return (product.saleForms ?? []).map((form) => {
    const issues = saleFormIssues(form);
    const result = calculatePricing(buildSaleFormInput(business, product, materials, form));
    const complete = mainPriced.complete && issues.length === 0;
    return {
      form,
      result,
      issues,
      complete,
      comparison: complete ? compareSaleForm(mainPriced.result, result) : null,
      check: complete ? checkPrice(result, form.chargedPrice) : null,
    };
  });
}
