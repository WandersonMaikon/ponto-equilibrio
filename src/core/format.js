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

/** Quantidade com a unidade de venda: "1 unidade", "21 fatias", "2,5 kg". */
export function formatUnits(count, unitKey) {
  const unit = SALE_UNITS[unitKey] ?? SALE_UNITS.un;
  const n = Number.isFinite(count) ? count : 0;
  const text = n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return `${text} ${n === 1 ? unit.singular : unit.plural}`;
}
