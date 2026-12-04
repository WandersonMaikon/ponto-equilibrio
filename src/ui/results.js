// Painel de resultados: card de preço, subtotais, rosca, projeção e barra mobile.
// Só formata o que o motor calculou — nenhuma conta de negócio aqui.
import { formatBRL, formatPct, formatNumber, pluralize } from '../core/format.js';
import { $, setText } from './dom.js';

const COLORS = {
  ingredients: '#f59e0b',
  utilities: '#f97316',
  packaging: '#06b6d4',
  labor: '#6366f1',
  fixed: '#a855f7',
  fees: '#f43f5e',
  profit: '#10b981',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderResults(r, state) {
  // Subtotais por seção
  setText('subtotal-ingredients-badge', formatBRL(r.subtotalIngredients));
  setText('subtotal-utilities-badge', formatBRL(r.subtotalUtilities));
  setText('subtotal-operational-badge', formatBRL(r.subtotalOperational));

  // Forno
  setText('oven-cost-display', formatBRL(r.oven.cost));
  const batch = pluralize(r.oven.cakesPerBatch, 'bolo');
  const minutes = formatNumber(Number(state.oven.minutes) || 0, 0);
  setText(
    'oven-formula-hint',
    r.oven.type === 'electric'
      ? `${formatNumber(r.oven.kwhPerBatch, 3)} kWh × ${formatBRL(Number(state.energy.tariffKwh) || 0)}/kWh ÷ ${batch}. A potência nominal é o pior caso: com termostato, o consumo real costuma ser menor.`
      : `${formatBRL(r.oven.pricePerKg)}/kg × ${formatNumber(Number(state.oven.gasConsumptionKgH) || 0, 2)} kg/h = ${formatBRL(r.oven.costPerHour)}/h · ${minutes} min ÷ ${batch}`,
  );

  // Eletrodomésticos
  setText('energy-cost-display', formatBRL(r.appliances.cost));
  setText(
    'energy-formula-hint',
    `Consumo: ${formatNumber(r.appliances.kwh, 3)} kWh × ${formatBRL(Number(state.energy.tariffKwh) || 0)}/kWh${
      r.oven.type === 'electric' ? ' · a mesma tarifa vale para o forno elétrico' : ''
    }`,
  );

  // Operacional
  setText('hourly-rate-display', `${formatBRL(r.labor.hourlyRate)}/h`);
  setText('labor-cost-display', `${formatBRL(r.labor.cost)} / bolo`);
  setText('fixed-cost-display', `${formatBRL(r.fixed.cost)} / bolo`);

  // Aviso de margem + taxa
  $('margin-warning').hidden = !r.divisorClamped;

  // Card de preço
  setText('final-price-display', formatBRL(r.finalPrice));
  const exactEl = $('exact-price-sub');
  const showExact = state.roundUp && Math.abs(r.finalPrice - r.exactPrice) > 0.009;
  exactEl.hidden = !showExact;
  if (showExact) exactEl.textContent = `(Exato: ${formatBRL(r.exactPrice)})`;

  setText('markup-display', `${formatNumber(r.markup, 2)}x`);
  setText('total-cost-display', formatBRL(r.totalUnitCost));

  $('net-profit-box').classList.toggle('is-loss', r.isLoss);
  setText('net-profit-label', r.isLoss ? 'Prejuízo' : 'Lucro Líquido');
  setText('net-profit-display', formatBRL(r.netProfit));

  setText('breakeven-display', r.breakEvenUnits === null ? 'N/A' : pluralize(r.breakEvenUnits, 'bolo'));
  const hint = $('breakeven-hint');
  const fixedCosts = Number(state.fixed.monthlyFixedCosts) || 0;
  if (r.breakEvenUnits === null) {
    hint.textContent = `Atenção: o preço atual não cobre os custos variáveis por bolo (${formatBRL(r.variableCostUnit)}). Aumente a margem.`;
  } else if (fixedCosts === 0) {
    hint.textContent = `Sem custos fixos informados: cada bolo vendido já gera ${formatBRL(r.contributionMargin)} de contribuição.`;
  } else {
    hint.innerHTML = '';
    hint.append(
      'Vendendo ',
      Object.assign(document.createElement('strong'), {
        className: 'text-stone-200',
        textContent: `${pluralize(r.breakEvenUnits, 'bolo')}/mês`,
      }),
      `, você cobre os ${formatBRL(fixedCosts)} de custos fixos. Acima disso, cada bolo gera ${formatBRL(r.contributionMargin)} de contribuição.`,
    );
  }

  // Selo de lucro real
  const badge = $('effective-margin-badge');
  badge.textContent = `${r.isLoss ? 'Prejuízo' : 'Lucro real'}: ${formatPct(r.effectiveMarginPct)}`;
  badge.classList.toggle('badge-loss', r.isLoss);
  badge.classList.toggle('badge-profit', !r.isLoss);

  // Rosca + legenda
  setText('donut-center-price', formatBRL(r.finalPrice));
  renderDonut(r);

  // Projeção
  setText('proj-volume', String(r.fixed.monthlyVolume));
  setText('proj-revenue', formatBRL(r.projectedRevenue));
  setText('proj-total-gain', formatBRL(r.projectedTotalGain));

  // Barra mobile
  setText('mobile-price', formatBRL(r.finalPrice));
  setText('mobile-profit', formatBRL(r.netProfit));
  setText('mobile-profit-label', r.isLoss ? 'Prejuízo' : 'Lucro líquido');
  $('mobile-profit').parentElement.classList.toggle('is-loss', r.isLoss);
}

function renderDonut(r) {
  const svg = $('donut-chart');
  const legend = $('breakdown-legend');
  svg.replaceChildren();
  legend.replaceChildren();

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const circle = (color, dash, offset) => {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', '60');
    c.setAttribute('cy', '60');
    c.setAttribute('r', String(radius));
    c.setAttribute('fill', 'transparent');
    c.setAttribute('stroke', color);
    c.setAttribute('stroke-width', '16');
    if (dash) c.setAttribute('stroke-dasharray', dash);
    if (offset) c.setAttribute('stroke-dashoffset', String(offset));
    return c;
  };

  if (r.finalPrice <= 0) {
    svg.appendChild(circle('#e7e5e4'));
  } else {
    let cumulative = 0;
    for (const item of r.breakdown) {
      if (item.pct <= 0.1) continue;
      const len = (Math.min(item.pct, 100 - cumulative) / 100) * circumference;
      if (len <= 0) break;
      svg.appendChild(circle(COLORS[item.key], `${len} ${circumference}`, -(cumulative / 100) * circumference));
      cumulative += item.pct;
    }
  }

  for (const item of r.breakdown) {
    const isLossRow = item.key === 'profit' && r.isLoss;
    const li = document.createElement('li');
    li.className = 'flex items-center justify-between text-xs';

    const left = document.createElement('div');
    left.className = 'flex items-center gap-2 min-w-0';
    const dot = document.createElement('span');
    dot.className = 'w-2.5 h-2.5 rounded-full shrink-0';
    dot.style.backgroundColor = isLossRow ? '#e11d48' : COLORS[item.key];
    const label = document.createElement('span');
    label.className = isLossRow ? 'text-rose-700 font-semibold truncate' : 'text-stone-600 truncate';
    label.textContent = isLossRow ? 'Prejuízo' : item.label;
    left.append(dot, label);

    const right = document.createElement('div');
    right.className = 'flex items-center gap-2 shrink-0 font-medium';
    const value = document.createElement('span');
    value.className = isLossRow ? 'text-rose-700 font-semibold' : 'text-stone-900 font-semibold';
    value.textContent = formatBRL(isLossRow ? r.netProfit : item.value);
    const pct = document.createElement('span');
    pct.className = 'text-stone-400 w-11 text-right';
    pct.textContent = isLossRow ? formatPct(r.effectiveMarginPct) : formatPct(item.pct);
    right.append(value, pct);

    li.append(left, right);
    legend.appendChild(li);
  }
}

export function announcement(r) {
  return r.isLoss
    ? `Preço sugerido ${formatBRL(r.finalPrice)}. Prejuízo de ${formatBRL(-r.netProfit)} por bolo.`
    : `Preço sugerido ${formatBRL(r.finalPrice)}. Lucro de ${formatBRL(r.netProfit)} por bolo.`;
}
