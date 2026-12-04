// Ponto de equilíbrio de um produto: o mês conforme a quantidade vendida, o gráfico e a
// tabela (RN-10 e RN-17). Funções puras sobre o resultado de calculatePricing.

const STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** Arredonda para cima num número "redondo" de eixo (1; 1,2; 1,5; 2; 2,5; 3; 4; 5; 6; 8 × 10ⁿ). */
export function niceCeil(value, steps = STEPS) {
  if (!(value > 0)) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  for (const m of steps) if (m * exp >= value - 1e-9) return m * exp;
  return 10 * exp;
}

/** Marcas de eixo de 0 até `max`, com passo redondo (1, 2, 2,5 ou 5 × 10ⁿ). */
function ticks(max, count, { integer = false } = {}) {
  let step = niceCeil(max / count, [1, 2, 2.5, 5, 10]);
  if (integer) step = Math.max(1, Math.ceil(step));
  const out = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

/** O mês vendendo `units` unidades: vendas, gastos e o que sobra (RN-17). */
export function monthAt(r, units) {
  const q = Number.isFinite(units) && units > 0 ? units : 0;
  const revenue = r.finalPrice * q;
  const variableCosts = r.variableCostUnit * q;
  const fixedCosts = r.monthlyFixedCosts;
  const costs = variableCosts + fixedCosts;
  const result = revenue - costs;
  return {
    units: q,
    revenue,
    variableCosts,
    fixedCosts,
    costs,
    result,
    labor: r.labor.cost * q,
    forYou: result + r.labor.cost * q,
    isProfit: result > 0.005,
    isLoss: result < -0.005,
    /** Unidades acima (+) ou abaixo (−) do ponto de equilíbrio; null se ele não existe. */
    vsBreakEven: r.breakEvenUnits === null ? null : q - r.breakEvenUnits,
  };
}

/** Resumo do ponto de equilíbrio para a tela: quanto vender, quanto isso dá e a folga do previsto. */
export function breakEvenSummary(r) {
  const units = r.breakEvenUnits;
  const planned = r.fixed.monthlyVolume;
  return {
    reachable: units !== null,
    units,
    revenue: units === null ? null : units * r.finalPrice,
    price: r.finalPrice,
    variableCostUnit: r.variableCostUnit,
    fixedCosts: r.monthlyFixedCosts,
    /** Quanto cada unidade vendida deixa para pagar os custos fixos (e, depois deles, de lucro). */
    perUnit: r.contributionMargin,
    planned,
    plannedMonth: monthAt(r, planned),
    /** Previsto − necessário: positivo é folga, negativo é o que falta vender. */
    cushion: units === null ? null : planned - units,
    /** Quanto do ponto de equilíbrio o previsto alcança (0–100). */
    reachedPct: units === null ? 0 : units === 0 ? 100 : Math.min(100, (planned / units) * 100),
  };
}

const align = (x) => (x < 25 ? 'start' : x > 75 ? 'end' : 'center');

/**
 * Gráfico de vendas × gastos conforme a quantidade vendida no mês.
 * Coordenadas em % da área do gráfico (x da esquerda, y de cima), prontas para um SVG
 * com viewBox 0 0 100 100: a tela não faz conta.
 */
export function breakEvenChart(r, { units = null } = {}) {
  const planned = r.fixed.monthlyVolume;
  const fixed = r.monthlyFixedCosts;
  const exact = r.contributionMargin > 0 ? fixed / r.contributionMargin : null;
  const reach = Math.max(planned, r.breakEvenUnits ?? 0, Number.isFinite(units) ? units : 0, 1);
  const xMax = Math.max(5, niceCeil(reach * 1.15));
  const endRevenue = r.finalPrice * xMax;
  const endCosts = fixed + r.variableCostUnit * xMax;
  const yMax = niceCeil(Math.max(endRevenue, endCosts, 1) * 1.05);

  const pt = (q, v) => ({ x: (q / xMax) * 100, y: 100 - (v / yMax) * 100 });
  const centroid = (pts) => ({
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  });

  const revenue = [pt(0, 0), pt(xMax, endRevenue)];
  const costs = [pt(0, fixed), pt(xMax, endCosts)];

  let breakEven = null;
  let lossArea;
  let profitArea = null;
  if (exact !== null) {
    const at = pt(exact, r.finalPrice * exact);
    breakEven = { ...at, align: align(at.x), units: r.breakEvenUnits, revenue: r.breakEvenUnits * r.finalPrice };
    lossArea = [pt(0, 0), at, pt(0, fixed)];
    profitArea = [at, pt(xMax, endRevenue), pt(xMax, endCosts)];
  } else {
    lossArea = [pt(0, 0), pt(xMax, endRevenue), pt(xMax, endCosts), pt(0, fixed)];
  }

  const marker = (q) => ({ units: q, x: (q / xMax) * 100, align: align((q / xMax) * 100) });

  return {
    xMax,
    yMax,
    revenue,
    costs,
    breakEven,
    lossArea,
    profitArea,
    // "Prejuízo" fica logo acima do começo da linha de gastos (o triângulo pode ser pequeno);
    // "Lucro" fica no meio da área de lucro.
    lossLabel: exact !== null && exact > 0 ? { x: 1, y: costs[0].y - 5, align: 'start' } : null,
    profitLabel: profitArea ? centroid(profitArea) : null,
    planned: marker(planned),
    // Os dois rótulos ficam no alto; se estiverem perto, o da simulação sobe uma linha.
    simulated:
      Number.isFinite(units) && units !== planned
        ? { ...marker(units), row: Math.abs(units - planned) / xMax < 0.18 ? 1 : 0 }
        : null,
    xTicks: ticks(xMax, 5, { integer: true }).map((value) => ({ value, pct: (value / xMax) * 100 })),
    yTicks: ticks(yMax, 4).map((value) => ({ value, pct: 100 - (value / yMax) * 100 })),
  };
}

/** Tabela do gráfico (acessível): algumas quantidades, o ponto de equilíbrio e o previsto. */
export function breakEvenTable(r) {
  const chart = breakEvenChart(r);
  const quantities = new Set(chart.xTicks.map((t) => t.value));
  if (r.breakEvenUnits !== null) quantities.add(r.breakEvenUnits);
  quantities.add(r.fixed.monthlyVolume);
  return [...quantities]
    .sort((a, b) => a - b)
    .map((q) => ({
      ...monthAt(r, q),
      isBreakEven: q === r.breakEvenUnits,
      isPlanned: q === r.fixed.monthlyVolume,
    }));
}

/** Botões − e + do simulador: anda uma unidade, sem passar de 0 nem do limite. */
export function stepUnits(units, delta, max = 100000) {
  const base = Number.isFinite(units) ? Math.round(units) : 0;
  return Math.min(max, Math.max(0, base + delta));
}
