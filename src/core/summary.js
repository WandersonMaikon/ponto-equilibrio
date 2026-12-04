// Texto da ficha de precificação para compartilhar (BL-04). Puro e testável.
import { formatBRL, formatPct, pluralize } from './format.js';

export function buildSummary(recipeName, r) {
  const name = (recipeName || 'Bolo caseiro').trim().toUpperCase();
  const ovenLabel = r.oven.type === 'electric' ? 'Forno elétrico' : 'Gás de cozinha';
  const breakEven =
    r.breakEvenUnits === null
      ? 'não atingível com este preço'
      : `${pluralize(r.breakEvenUnits, 'bolo')}/mês`;
  const profitLine = r.isLoss
    ? `⚠️ Prejuízo por bolo: ${formatBRL(r.netProfit)} (${formatPct(r.effectiveMarginPct)})`
    : `📈 Lucro líquido por bolo: ${formatBRL(r.netProfit)} (${formatPct(r.effectiveMarginPct)})`;

  return [
    `📊 FICHA DE PRECIFICAÇÃO — ${name}`,
    '----------------------------------------',
    `• Ingredientes: ${formatBRL(r.subtotalIngredients)}`,
    `• ${ovenLabel}: ${formatBRL(r.oven.cost)}`,
    `• Energia (eletrodomésticos): ${formatBRL(r.appliances.cost)}`,
    `• Embalagem: ${formatBRL(r.packagingCost)}`,
    `• Mão de obra: ${formatBRL(r.labor.cost)}`,
    `• Custos fixos rateados: ${formatBRL(r.fixed.cost)}`,
    '----------------------------------------',
    `💰 CUSTO TOTAL UNITÁRIO: ${formatBRL(r.totalUnitCost)}`,
    `🏷️ PREÇO DE VENDA SUGERIDO: ${formatBRL(r.finalPrice)}`,
    profitLine,
    `💳 Taxas de venda (${formatPct(r.salesFeePct)}): ${formatBRL(r.feeAmount)}`,
    `⚖️ Ponto de equilíbrio: ${breakEven}`,
    '',
    'Calculado com Ponto Equilíbrio',
  ].join('\n');
}
