// Painel no celular (390 px, toque): o mesmo painel se adapta.
import { test, expect } from '@playwright/test';
import { V2_GOLDEN, brl, expectNoHorizontalScroll, openWithSaved } from './helpers.js';

const PAGES = ['#/', '#/produtos', '#/produtos/p1', '#/materias-primas', '#/equilibrio', '#/negocio'];

test('nenhuma página rola para o lado', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN);
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});

test('menu em gaveta: abre, navega e fecha', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN);
  await expect(page.getByRole('complementary').filter({ hasText: 'Matérias-primas' })).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menu' }).tap();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: /Matérias-primas/ }).tap();
  await expect(menu).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Matérias-primas', level: 1 })).toBeVisible();
});

test('listas viram cartões e a ficha mostra o preço antes do formulário', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos');
  await expect(page.locator('table')).toBeHidden();
  await expect(page.getByRole('link', { name: /Bolo de laranja/ })).toContainText(brl('38,82'));

  await page.getByRole('link', { name: /Bolo de laranja/ }).tap();
  await expect(page.getByRole('heading', { name: 'Bolo de laranja', level: 1 })).toBeVisible();
  const price = page.getByRole('complementary', { name: 'Resultado' }).getByText('Preço sugerido', { exact: true });
  const form = page.getByRole('heading', { name: 'Identificação' });
  const [priceBox, formBox] = [await price.boundingBox(), await form.boundingBox()];
  expect(priceBox.y).toBeLessThan(formBox.y);
});

test('toque: botões e campos com pelo menos 44 px e campos com 16 px', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll('main .btn, main .control')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => {
        const box = el.getBoundingClientRect();
        return {
          what: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30) || el.id,
          height: box.height,
          font: parseFloat(getComputedStyle(el).fontSize),
          isField: el.classList.contains('control'),
        };
      }),
  );
  expect(sizes.length).toBeGreaterThan(20);
  for (const s of sizes) {
    expect(s.height, `altura de "${s.what}"`).toBeGreaterThanOrEqual(44);
    if (s.isField) expect(s.font, `fonte de "${s.what}"`).toBeGreaterThanOrEqual(16);
  }
});

test('editar quantidade na composição empilhada recalcula', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  const qty = page.getByLabel('Quantidade de Farinha de trigo');
  await qty.tap();
  await qty.fill('480');
  await expect(page.getByText('Matéria-prima da produção:')).toContainText(brl('10,82'));
  await expectNoHorizontalScroll(page);
});
