// Texto da ficha de precificação para compartilhar (BL-04). Puro e testável.
import { formatBRL, formatPct, formatUnits, unitName, unitPluralName } from './format.js';

const HEATING_LABEL = { gas: 'Gás de cozinha', electric: 'Forno/fogão elétrico' };

/**
 * @param {object[]} forms  Outras formas de venda (RN-18), de priceSaleForms; só entram as completas.
 */
export function buildSummary(productName, r, forms = []) {
  const name = (productName || 'Meu produto').trim().toUpperCase();
  const per = unitName(r.saleUnit);
  const breakEven =
    r.breakEvenUnits === null
      ? 'não atingível com este preço'
      : `${formatUnits(r.breakEvenUnits, r.saleUnit)}/mês`;
  const profitLine = r.isLoss
    ? `⚠️ Prejuízo por ${per}: ${formatBRL(r.netProfit)} (${formatPct(r.effectiveMarginPct)})`
    : `📈 Lucro líquido por ${per}: ${formatBRL(r.netProfit)} (${formatPct(r.effectiveMarginPct)})`;

  return [
    `📊 FICHA DE PRECIFICAÇÃO — ${name}`,
    `Uma produção rende ${formatUnits(r.yieldQty, r.saleUnit)}. Valores por ${per}:`,
    '----------------------------------------',
    `• Matéria-prima: ${formatBRL(r.subtotalMaterials)}`,
    ...(r.heating.type === 'none' ? [] : [`• ${HEATING_LABEL[r.heating.type]}: ${formatBRL(r.heating.cost)}`]),
    `• Energia (aparelhos): ${formatBRL(r.appliances.cost)}`,
    `• Embalagem: ${formatBRL(r.packagingCost)}`,
    `• Mão de obra: ${formatBRL(r.labor.cost)}`,
    `• Custos fixos rateados: ${formatBRL(r.fixed.cost)}`,
    '----------------------------------------',
    `💰 CUSTO TOTAL POR ${per.toUpperCase()}: ${formatBRL(r.totalUnitCost)}`,
    `🏷️ PREÇO DE VENDA SUGERIDO: ${formatBRL(r.finalPrice)} por ${per}`,
    ...forms
      .filter((f) => f.complete)
      .map(
        ({ result: f }) =>
          `🔹 Em ${unitPluralName(f.saleUnit)} (${formatUnits(f.yieldQty, f.saleUnit)} por produção): ${formatBRL(f.finalPrice)} por ${unitName(f.saleUnit)}`,
      ),
    profitLine,
    `💳 Taxas de venda (${formatPct(r.salesFeePct)}): ${formatBRL(r.feeAmount)}`,
    `⚖️ Ponto de equilíbrio: ${breakEven}`,
    '',
    'Calculado com Ponto Equilíbrio',
  ].join('\n');
}
