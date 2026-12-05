// Painel no computador: fluxos principais da v0.4, contra o build de produção.
import { test, expect } from '@playwright/test';
import { V2_GOLDEN, brl, collectConsoleErrors, fill, openWithSaved, savedState } from './helpers.js';

const result = (page) => page.getByRole('complementary', { name: 'Resultado' });

async function newMaterial(page, { name, price, size, unit }) {
  await page.getByRole('button', { name: 'Nova matéria-prima' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nova matéria-prima' });
  await expect(dialog.getByLabel('Nome', { exact: true })).toBeFocused();
  await dialog.getByLabel('Nome', { exact: true }).fill(name);
  await fill(dialog, 'Preço pago', price);
  await fill(dialog, 'Tamanho do pacote', size);
  await dialog.getByLabel('Unidade do pacote').selectOption({ label: unit });
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toBeHidden();
}

async function addItem(page, name, qty) {
  await page.getByLabel('Adicionar matéria-prima à composição').selectOption({ label: name });
  await fill(page, `Quantidade de ${name}`, qty);
}

test('primeiro uso: do caderno vazio ao caso de ouro digitado pela interface (R$ 38,82 · 21)', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('/');

  // Começa vazio e guiado (RF-14, BL-16)
  await expect(page.getByRole('heading', { name: 'Início', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Primeiros passos' })).toBeVisible();

  // 1. Negócio
  await page.getByRole('link', { name: 'Preencher' }).click();
  await expect(page.getByRole('heading', { name: 'Negócio', level: 1 })).toBeVisible();
  await fill(page, 'Quanto quer ganhar por mês', '2640');
  await fill(page, 'Horas de trabalho no mês', '120');
  await expect(page.getByText(/Sua hora vale/)).toContainText(brl('22,00'));
  await fill(page, 'Total dos custos fixos', '300');
  await fill(page, 'Preço do botijão (13 kg)', '117');
  await fill(page, 'Tarifa de energia', '0,95');

  // 2. Matérias-primas (a farinha em kg, usada em g: conversão BL-07)
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Matérias-primas/ }).click();
  await newMaterial(page, { name: 'Laranjas (3 unid.)', price: '6', size: '1000', unit: 'g (grama)' });
  await newMaterial(page, { name: 'Ovos (3 unid.)', price: '24', size: '30', unit: 'un (unidade)' });
  await newMaterial(page, { name: 'Farinha de trigo', price: '5,50', size: '1', unit: 'kg (quilo)' });
  await newMaterial(page, { name: 'Açúcar refinado', price: '4,50', size: '1000', unit: 'g (grama)' });
  await newMaterial(page, { name: 'Óleo de soja/milho', price: '7,20', size: '900', unit: 'ml (mililitro)' });
  await newMaterial(page, { name: 'Fermento químico', price: '6', size: '100', unit: 'g (grama)' });
  await expect(page.getByRole('row', { name: /Farinha de trigo/ })).toContainText(brl('5,50') );

  // 3. Produto
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Produtos/ }).click();
  await page.getByRole('button', { name: 'Novo produto' }).click();
  await expect(page.getByLabel('Nome do produto')).toBeFocused();
  await page.getByLabel('Nome do produto').fill('Bolo de laranja');
  await fill(page, 'Uma produção rende', '1');

  // Sem tudo preenchido, não há preço: há a lista do que falta (RN-15)
  await expect(result(page)).toContainText(/Faltam \d+ dados para o preço/);

  await addItem(page, 'Laranjas (3 unid.)', '450');
  await addItem(page, 'Ovos (3 unid.)', '3');
  await addItem(page, 'Farinha de trigo', '240');
  await addItem(page, 'Açúcar refinado', '270');
  await addItem(page, 'Óleo de soja/milho', '120');
  await addItem(page, 'Fermento químico', '15');
  await expect(page.getByText('Matéria-prima da produção:')).toContainText(brl('9,50'));

  await page.getByRole('radio', { name: 'Gás' }).click();
  await fill(page, 'Tempo ligado por produção', '50');
  await fill(page, 'Consumo de gás', '0,15');
  await fill(page, 'Aparelhos elétricos (potência)', '600');
  await fill(page, 'Tempo de uso dos aparelhos', '6');
  await fill(page, 'Seu tempo de trabalho por produção', '30');
  await fill(page, 'Embalagem por unidade', '2,5');
  await fill(page, 'Quanto você vende por mês', '100');

  await expect(result(page)).toContainText('Preço sugerido');
  await expect(result(page)).toContainText(brl('38,82'));
  await expect(result(page)).toContainText('21 unidades');
  await expect(result(page)).toContainText(brl('27,18')); // custo

  // Volta ao Início: passos concluídos, produto completo
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click();
  await expect(page.getByRole('heading', { name: 'Primeiros passos' })).toBeHidden();
  await expect(page.getByRole('link', { name: /Bolo de laranja/ })).toContainText(brl('38,82'));

  // Ficou salvo no aparelho, no formato novo
  const saved = await savedState(page);
  expect(saved.schemaVersion).toBe(4);
  expect(saved.materials).toHaveLength(6);
  expect(saved.products[0].items).toHaveLength(6);
  expect(errors).toEqual([]);
});

test('dados da v0.3 viram o primeiro produto com o mesmo preço (RF-25)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN);
  await expect(page.getByRole('link', { name: /Bolo de laranja/ })).toContainText(brl('38,82'));
  // Previsão do mês (RN-16): com um produto só, bate com a projeção da ficha
  const forecast = page.getByRole('region', { name: 'Previsão do mês' });
  await expect(forecast).toContainText(brl('2.264,73')); // fica para você
  await expect(forecast).toContainText(brl('3.882,43')); // faturamento
  await expect(page.getByRole('meter', { name: 'Custos fixos cobertos' })).toHaveAttribute('aria-valuenow', '100');
  await expect(page.getByText('Tudo em dia')).toBeVisible();

  await page.getByRole('link', { name: /Bolo de laranja/ }).click();
  await expect(page.getByRole('heading', { name: 'Bolo de laranja', level: 1 })).toBeVisible();
  await expect(result(page)).toContainText('21 unidades');
  await expect(page.getByLabel(/^Quantidade de /)).toHaveCount(6);

  // Recarregar mantém tudo (salvo como v3)
  await page.reload();
  await expect(result(page)).toContainText(brl('38,82'));
  expect((await savedState(page)).schemaVersion).toBe(4);
});

test('campo vazio não vira zero e o atalho leva ao campo (RN-15, RF-16)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  const labor = page.getByLabel('Seu tempo de trabalho por produção');
  await labor.fill('');
  await expect(result(page)).toContainText('Falta 1 dado para o preço');
  await expect(result(page)).not.toContainText('Preço sugerido');

  await labor.blur();
  await result(page).getByRole('button', { name: /Seu tempo de trabalho na produção/ }).click();
  await expect(labor).toBeFocused();
  await labor.fill('30');
  await expect(result(page)).toContainText(brl('38,82'));

  // Dado que falta no Negócio: o atalho troca de página e foca o campo certo
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Negócio' }).click();
  await page.getByLabel('Total dos custos fixos').fill('');
  await page.goBack();
  await result(page).getByRole('button', { name: /Custos fixos do mês/ }).click();
  await expect(page).toHaveURL(/#\/negocio$/);
  await expect(page.getByLabel('Total dos custos fixos')).toBeFocused();
});

test('zero é resposta válida: custos fixos 0 dão preço', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/negocio');
  await page.getByLabel('Total dos custos fixos').fill('0');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Produtos/ }).click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toContainText('Completo');
});

test('excluir matéria-prima em uso pede confirmação e dá para desfazer (RN-14)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/materias-primas');
  await page.getByRole('button', { name: 'Excluir Farinha de trigo' }).click();

  const confirm = page.getByRole('dialog', { name: 'Excluir "Farinha de trigo"?' });
  await expect(confirm).toContainText('Bolo de laranja');
  await confirm.getByRole('button', { name: 'Excluir mesmo assim' }).click();
  await expect(page.getByRole('row', { name: /Farinha de trigo/ })).toHaveCount(0);
  expect((await savedState(page)).products[0].items).toHaveLength(5);

  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('row', { name: /Farinha de trigo/ })).toHaveCount(1);
  expect((await savedState(page)).products[0].items).toHaveLength(6);
});

test('matéria-prima repetida é recusada (RN-13)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/materias-primas');
  await page.getByRole('button', { name: 'Nova matéria-prima' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nova matéria-prima' });
  await dialog.getByLabel('Nome', { exact: true }).fill('  farinha de TRIGO ');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toContainText('Já existe');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('row', { name: /Farinha de trigo/i })).toHaveCount(1);
});

test('mudar o preço de uma matéria-prima recalcula o produto (RF-06)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/materias-primas');
  await page.getByRole('button', { name: 'Editar Farinha de trigo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar matéria-prima' });
  await fill(dialog, 'Preço pago', '11');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await page.goto('#/produtos/p1');
  await expect(result(page)).not.toContainText(brl('38,82'));
  await expect(page.getByText('Matéria-prima da produção:')).toContainText(brl('10,82'));
});

test('duplicar e excluir produto, com desfazer', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  await page.getByRole('button', { name: 'Duplicar' }).click();
  await expect(page.getByRole('heading', { name: 'Bolo de laranja (cópia)', level: 1 })).toBeVisible();
  await expect(result(page)).toContainText(brl('38,82'));

  await page.getByRole('link', { name: 'Produtos', exact: true }).first().click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toHaveCount(2);
  await page.getByRole('button', { name: 'Excluir Bolo de laranja (cópia)' }).click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toHaveCount(2);
});

test('cadastrar matéria-prima direto da ficha já coloca na composição (RF-08)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  await page.getByRole('button', { name: 'Cadastrar matéria-prima' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nova matéria-prima' });
  await dialog.getByLabel('Nome', { exact: true }).fill('Raspas de laranja');
  await fill(dialog, 'Preço pago', '3');
  await fill(dialog, 'Tamanho do pacote', '50');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByLabel('Quantidade de Raspas de laranja')).toBeFocused();
  await expect(result(page)).toContainText('Falta 1 dado para o preço');
  await page.getByLabel('Quantidade de Raspas de laranja').fill('10');
  await expect(result(page)).toContainText('Preço sugerido');
});

test('backup: baixar, apagar tudo e restaurar (RF-24)', async ({ page }, testInfo) => {
  await openWithSaved(page, V2_GOLDEN, '#/negocio');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar backup' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^ponto-equilibrio-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = testInfo.outputPath('backup.json');
  await download.saveAs(file);
  const { readFile } = await import('node:fs/promises');
  const backup = JSON.parse(await readFile(file, 'utf8'));
  expect(backup.app).toBe('ponto-equilibrio');
  expect(backup.schemaVersion).toBe(4);
  expect(backup.products).toHaveLength(1);

  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await page.getByRole('dialog', { name: 'Apagar todos os dados?' }).getByRole('button', { name: 'Apagar tudo' }).click();
  expect((await savedState(page)).products).toHaveLength(0);

  await page.locator('input[type="file"]').setInputFiles(file);
  const confirm = page.getByRole('dialog', { name: 'Restaurar este backup?' });
  await expect(confirm).toContainText('1 produto(s) e 6 matéria(s)-prima(s)');
  await confirm.getByRole('button', { name: 'Restaurar' }).click();
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Produtos/ }).click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toContainText(brl('38,82'));
});

test('backup: arquivo que não é do app é recusado', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/negocio');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'planilha.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"nome":"planilha"}'),
  });
  await expect(page.getByRole('alert')).toContainText('não parece um backup');
  expect((await savedState(page)).products).toHaveLength(1);
});

test('copiar a ficha do produto para a área de transferência', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  await page.getByRole('button', { name: 'Copiar ficha para enviar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Ficha copiada' })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('FICHA DE PRECIFICAÇÃO — BOLO DE LARANJA');
  expect(text).toMatch(/PREÇO DE VENDA SUGERIDO: R\$\s38,82/);
});

test('ponto de equilíbrio: quanto vender, simulação e tabela (RN-10, RN-17)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  await expect(result(page)).toContainText('21 unidades por mês');
  await result(page).getByRole('link', { name: 'Ver gráfico e simular' }).click();

  await expect(page.getByRole('heading', { name: 'Ponto de equilíbrio', level: 1 })).toBeVisible();
  const answer = page.getByRole('region', { name: 'Bolo de laranja' });
  await expect(answer).toContainText('21 unidades');
  await expect(answer).toContainText('79 unidades a mais');
  await expect(page.getByRole('meter', { name: 'Previsto em relação ao ponto de equilíbrio' })).toHaveAttribute('aria-valuenow', '100');

  // Simulador: começa no previsto (100) e bate com a previsão do mês
  const sim = page.getByRole('region', { name: 'E se eu vender…' });
  await expect(sim.getByLabel('Quantidade no mês (unidades)')).toHaveValue('100');
  await expect(sim).toContainText(/Lucro de R\$\s1\.164,73/);
  await expect(sim).toContainText(brl('2.264,73'));

  await sim.getByLabel('Quantidade no mês (unidades)').fill('12');
  await expect(sim).toContainText(/Prejuízo de R\$\s124,23/);
  await sim.getByRole('button', { name: 'Uma a mais' }).click();
  await expect(sim.getByLabel('Quantidade no mês (unidades)')).toHaveValue('13');
  await sim.getByRole('button', { name: /Voltar ao previsto/ }).click();
  await expect(sim.getByLabel('Quantidade no mês (unidades)')).toHaveValue('100');

  // Tabela do gráfico
  await page.getByRole('button', { name: 'Ver em tabela' }).click();
  await expect(page.getByRole('row', { name: /21 unidades ponto de equilíbrio/ })).toContainText(brl('815,31'));
  await expect(page.getByRole('row', { name: /0 unidades/ }).first()).toContainText(brl('300,00'));
  await page.getByRole('button', { name: 'Ver gráfico' }).click();
  await expect(page.getByText('Quantidade vendida no mês (unidades)')).toBeVisible();

  // Pelo menu também chega
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ponto de equilíbrio' }).click();
  await expect(answer).toContainText('21 unidades');
});

test('outra forma de venda: o bolo em fatias, com preço, comparação e conferência (RN-18)', async ({ page }) => {
  await openWithSaved(page, V2_GOLDEN, '#/produtos/p1');
  const card = page.getByRole('region', { name: 'Outras formas de venda' });
  await card.getByRole('button', { name: 'Adicionar forma de venda' }).click();
  await expect(card.getByLabel('Uma produção rende')).toBeFocused();
  const slices = card.getByRole('region', { name: 'Resultado em fatias' });
  await expect(slices).toContainText('Falta: quantas fatias saem de uma produção.');

  // 12 fatias, potinho de R$ 0,50 e 10 minutos para cortar e embalar
  await fill(card, 'Uma produção rende', 12);
  await fill(card, 'Embalagem por fatia', '0,50');
  await fill(card, 'Tempo a mais por produção', 10);
  await expect(slices).toContainText(brl('4,09'));
  await expect(slices.getByRole('row', { name: /em 12 fatias/ })).toContainText(brl('49,06'));
  await expect(slices.getByRole('row', { name: /como 1 unidade/ })).toContainText(brl('38,82'));
  await expect(slices).toContainText(/vende R\$\s10,24 a mais/);
  await expect(result(page).getByRole('list', { name: 'Outras formas de venda' })).toContainText(brl('4,09'));

  // Conferir o preço que a pessoa cobra
  await fill(card, 'Quanto você cobra por fatia', 6);
  await expect(slices).toContainText('você lucra');
  await fill(card, 'Quanto você cobra por fatia', 2);
  await expect(slices).toContainText('prejuízo');
  await expect(slices).toContainText(/cobre pelo menos R\$\s2,86/);

  // A lista de produtos mostra o preço da fatia
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Produtos' }).click();
  await expect(page.getByRole('row', { name: /Bolo de laranja/ })).toContainText(/Em fatias:\s*R\$\s4,09/);

  // Tirar e desfazer
  await page.getByRole('link', { name: 'Bolo de laranja' }).click();
  await card.getByRole('button', { name: 'Tirar a venda em fatias' }).click();
  await expect(slices).toBeHidden();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(slices).toContainText(brl('4,09'));
});

test('ponto de equilíbrio sem produto completo explica o que fazer', async ({ page }) => {
  await page.goto('#/equilibrio');
  await expect(page.getByRole('heading', { name: 'Nenhum produto com preço completo' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver produtos' })).toBeVisible();
});

test('páginas sem erro no console e com CSP ativa', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await openWithSaved(page, V2_GOLDEN);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  for (const path of ['#/', '#/produtos', '#/produtos/p1', '#/materias-primas', '#/equilibrio', '#/negocio']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });

  test('depois da primeira visita, abre sem internet', async ({ page, context }) => {
    await openWithSaved(page, V2_GOLDEN);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect(page.getByText('Pronto: o painel agora funciona sem internet.')).toBeVisible();
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('link', { name: /Bolo de laranja/ })).toContainText(brl('38,82'));
    await page.goto('#/materias-primas');
    await expect(page.getByRole('row', { name: /Farinha de trigo/ })).toBeVisible();
    // a tela do ponto de equilíbrio é um arquivo à parte: também precisa abrir offline
    await page.goto('#/equilibrio');
    await expect(page.getByRole('region', { name: 'Bolo de laranja' })).toContainText('21 unidades');
    await context.setOffline(false);
  });
});
