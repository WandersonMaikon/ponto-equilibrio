// Formatação pt-BR. Puro: usado pela UI e pelo texto de resumo.
import { SALE_UNITS } from './pricing.js';

export function formatBRL(value) {
  const n = Number.isFinite(value) ? value : 0;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatPct(value) {
  const n = Number.isFinite(value) ? value : 0;
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
}

export function formatNumber(value, decimals = 2) {
  const n = Number.isFinite(value) ? value : 0;
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function pluralize(count, singular, plural = singular + 's') {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Nome da unidade de venda no singular (ex.: "fatia", "cento"). */
export function unitName(unitKey) {
  return (SALE_UNITS[unitKey] ?? SALE_UNITS.un).singular;
}

/** Nome da unidade de venda no plural: "unidades", "fatias", "kg". */
export function unitPluralName(unitKey) {
  return (SALE_UNITS[unitKey] ?? SALE_UNITS.un).plural;
}

/** Quantidade com a unidade de venda: "1 unidade", "21 fatias", "2,5 kg". */
export function formatUnits(count, unitKey) {
  const unit = SALE_UNITS[unitKey] ?? SALE_UNITS.un;
  const n = Number.isFinite(count) ? count : 0;
  const text = n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return `${text} ${n === 1 ? unit.singular : unit.plural}`;
}

/**
 * Lê um número digitado do jeito brasileiro ("5,50", "1.234,5") ou com ponto ("5.5").
 * Vazio vira null; texto inválido ou negativo vira NaN.
 */
export function parseDecimal(text) {
  let t = String(text ?? '').trim().replace(/\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  if (!/^\d*\.?\d*$/.test(t) || t === '.') return NaN;
  return Number(t);
}

/** Número para um campo editável: sem separador de milhar, vírgula decimal. */
export function formatInputNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '';
  return Number(value).toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 4 });
}
