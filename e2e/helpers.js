// Apoio dos testes de interface: dados da v0.3 e atalhos de preenchimento.
import { expect } from '@playwright/test';

export const STORAGE_KEY = 'pe:v1:recipe';

/** Formato salvo pela v0.3 (schema v2): o caso de ouro, bolo de laranja. */
export const V2_GOLDEN = {
  schemaVersion: 2,
  productName: 'Bolo de laranja',
  yield: { qty: 1, unit: 'un' },
  materials: [
    { id: 1, name: 'Laranjas (3 unid.)', packPrice: 6, packQty: 1000, usedQty: 450, unit: 'g' },
    { id: 2, name: 'Ovos (3 unid.)', packPrice: 24, packQty: 30, usedQty: 3, unit: 'un' },
    { id: 3, name: 'Farinha de trigo', packPrice: 5.5, packQty: 1000, usedQty: 240, unit: 'g' },
    { id: 4, name: 'Açúcar refinado', packPrice: 4.5, packQty: 1000, usedQty: 270, unit: 'g' },
    { id: 5, name: 'Óleo de soja/milho', packPrice: 7.2, packQty: 900, usedQty: 120, unit: 'ml' },
    { id: 6, name: 'Fermento químico', packPrice: 6, packQty: 100, usedQty: 15, unit: 'g' },
  ],
  heating: { type: 'gas', minutes: 50, gasCylinderPrice: 117, gasConsumptionKgH: 0.15, electricWatts: 2000 },
  energy: { tariffKwh: 0.95, applianceWatts: 600, applianceMinutes: 6 },
  packaging: 2.5,
  labor: { monthlySalary: 2640, monthlyHours: 120, activeMinutes: 30 },
  fixed: { monthlyFixedCosts: 300, monthlyVolume: 100 },
  marginPct: 30,
  salesFeePct: 0,
  roundUp: false,
};

/** Abre o painel com um formato salvo já no aparelho (só na primeira carga da página). */
export async function openWithSaved(page, saved, path = '#/') {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('e2e-seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('e2e-seeded', '1');
      }
    },
    [STORAGE_KEY, JSON.stringify(saved)],
  );
  await page.goto(path);
}

/** Lê o caderno salvo, esperando o salvamento com atraso (300 ms) acontecer. */
export async function savedState(page) {
  await page.waitForTimeout(400);
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
}

/** Preço em reais como aparece na tela ("R$ 38,82", com espaço fino ou comum). */
export const brl = (text) => new RegExp(`R\\$\\s${text.replace('.', '\\.')}`);

/** Preenche um campo pelo rótulo, trocando o que havia. */
export async function fill(scope, label, value, options = {}) {
  const field = scope.getByLabel(label, options);
  await field.fill(String(value));
  return field;
}

export async function expectNoHorizontalScroll(page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, 'a página não pode rolar para o lado').toBeLessThanOrEqual(clientWidth);
}

/** Erros no console da página (inclui violação de CSP). */
export function collectConsoleErrors(page) {
  const errors = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}
