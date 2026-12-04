// Unidades de medida das matérias-primas e conversão para a unidade base (BL-07, RF-05).
// Puro: sem DOM. O pacote pode estar em kg/L/dúzia e o uso em g/ml/un.

/** Unidades aceitas. `base` é a unidade em que a conta é feita; `factor` converte para ela. */
export const UNITS = Object.freeze({
  g: { label: 'g', base: 'g', factor: 1 },
  kg: { label: 'kg', base: 'g', factor: 1000 },
  ml: { label: 'ml', base: 'ml', factor: 1 },
  L: { label: 'L', base: 'ml', factor: 1000 },
  un: { label: 'un', base: 'un', factor: 1 },
  duzia: { label: 'dúzia', base: 'un', factor: 12 },
});

export const UNIT_KEYS = Object.freeze(Object.keys(UNITS));

/** Unidades em que dá para medir o uso de uma matéria-prima comprada em `packUnit`. */
export function compatibleUnits(packUnit) {
  const base = UNITS[packUnit]?.base;
  return base ? UNIT_KEYS.filter((key) => UNITS[key].base === base) : [];
}

export function isCompatible(fromUnit, toUnit) {
  const a = UNITS[fromUnit];
  const b = UNITS[toUnit];
  return Boolean(a && b && a.base === b.base);
}

/** Converte uma quantidade para a unidade base (ex.: 2 kg → 2000 g). Unidade desconhecida vira null. */
export function toBase(qty, unit) {
  const u = UNITS[unit];
  const n = Number(qty);
  if (!u || !Number.isFinite(n)) return null;
  return { qty: n * u.factor, unit: u.base };
}
