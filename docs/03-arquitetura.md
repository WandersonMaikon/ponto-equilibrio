# 03 · Arquitetura

## Estrutura (v0.3)

Decisões registradas em [`adr/`](adr/). O protótipo em `prototipo/` continua congelado, como referência visual e funcional.

```
index.html                 ← página do app (marcação vinda do protótipo, sem JS embutido)
manifest.webmanifest       ← PWA: nome, ícones, cor do tema
sw.js                      ← service worker: stale-while-revalidate; versão nova espera a pessoa tocar em "Atualizar" (BL-14)
scripts/sw-version.js      ← calcula a VERSION do sw.js pelo conteúdo dos arquivos (`npm run sw:version`)
tailwind.config.cjs        ← só gera CSS
assets/
  css/app.css              ← GERADO por `npm run build:css` (não editar à mão)
  fonts/                   ← Inter e Plus Jakarta Sans variáveis, subconjunto latin (OFL)
  icons/                   ← icon.svg (fonte) + PNGs 32/180/192/512 + maskable
src/
  styles/app.css           ← FONTE do CSS: @font-face, componentes, regras de celular
  core/                    ← regras de negócio PURAS (sem DOM), testadas
    pricing.js             ← motor de cálculo, DEFAULT_INPUT, LIMITS
    format.js              ← formatBRL, formatPct, pluralize
    summary.js             ← texto da ficha para compartilhar
  state/
    storage.js             ← load/save/migrate com schemaVersion (storage injetável)
  ui/
    dom.js                 ← $, escapeHtml, debounce, getPath/setPath
    ingredients.js         ← lista de matérias-primas (delegação de eventos; o nome do arquivo é da v0.2)
    results.js             ← card de preço, subtotais, rosca, projeção, barra mobile
    share.js               ← Web Share no celular, clipboard no resto
    toast.js               ← avisos com ação "Desfazer"
  main.js                  ← liga tudo
tests/                     ← pricing, storage, summary, sw (node:test)
```

### Fluxo de dados (mão única)

```
 campo com data-bind="oven.minutes" ─▶ setPath(state, …) ─▶ update()
                                                              │
                          ┌───────────────────────────────────┤
                          ▼                                   ▼
          calculatePricing(state) ─▶ renderResults()   save(localStorage)  (debounce 300 ms)
```

- Campos simples são ligados ao estado pelo atributo `data-bind` (caminho no objeto). Os pares campo/slider com o mesmo `data-bind` se sincronizam sozinhos.
- A lista de matérias-primas só é recriada quando muda de estrutura (adicionar, remover, restaurar). Ao digitar, só a linha é atualizada e o foco não se perde.

- **O `core` não conhece o DOM.** Recebe um objeto e devolve um objeto. Por isso é testável no Node.
- **A UI não faz conta.** Ela só lê o resultado de `calculatePricing` e formata.
- **O estado é um objeto serializável** (o mesmo formato de `DEFAULT_INPUT`), então salvar, restaurar e exportar é só JSON.

## Modelo de dados

### MVP (um produto)

O formato é o de `DEFAULT_INPUT` em `pricing.js`, com um campo de versão:

Chave no `localStorage`: `pe:v1:recipe`.

```jsonc
{
  "schemaVersion": 2,
  "productName": "Bolo de Laranja…",
  "yield": { "qty": 1, "unit": "un" },          // rendimento de uma produção, em unidades de venda (RN-00)
  "materials": [{ "id": 1, "name": "…", "packPrice": 6, "packQty": 1000, "usedQty": 450, "unit": "g" }],
  "heating": { "type": "gas", "minutes": 50, "gasCylinderPrice": 117, "gasConsumptionKgH": 0.15, "electricWatts": 2000 },  // type: gas | electric | none
  "energy": { "tariffKwh": 0.95, "applianceWatts": 600, "applianceMinutes": 6 },
  "packaging": 2.5,
  "labor": { "monthlySalary": 2640, "monthlyHours": 120, "activeMinutes": 30 },
  "fixed": { "monthlyFixedCosts": 300, "monthlyVolume": 100 },
  "marginPct": 30, "salesFeePct": 0, "roundUp": false
}
```

A v1 (modelo de bolo: `recipeName`, `ingredients`, `oven.cakesPerBatch`) é migrada para a v2 por `migrateV1toV2` em `src/state/storage.js`, sem mudar o preço salvo.

### Fase 2 (caderno de produtos): separar **negócio** de **produto**

Hoje cada produto repete dados que são do negócio inteiro. Na fase 2 a separação fica assim:

| Entidade | Campos | Por quê |
|---|---|---|
| **Negócio** (1) | preço do botijão, tarifa kWh, ganho mensal, horas/mês, custos fixos, volume total | mudam junto para todos os produtos |
| **Matéria-prima** (N) | nome, preço do pacote, qtd do pacote, unidade | o preço da farinha (ou da glicerina) é atualizado **uma vez** e vale para todos os produtos |
| **Produto** (N) | nome, itens (matéria-prima + qtd usada na produção), forno ou fogão (tipo, min), aparelhos (W, min), tempo ativo, rendimento e unidade de venda, embalagem, margem, taxa | o que muda de um produto para outro |

> ⚠️ Com vários produtos, o **rateio de custos fixos e o ponto de equilíbrio passam a ser do mix de produtos**, não de um produto só. Isso muda o RN-06 e o RN-10 e pede uma ADR própria antes da fase 3.

## Requisitos não funcionais

| Requisito | Alvo |
|---|---|
| Offline | 100% das funções do MVP sem rede depois da 1ª visita |
| Desempenho | recálculo < 16 ms; LCP < 2 s em 4G lento |
| Tamanho | página + JS + CSS < 150 KB (sem fontes) |
| Acessibilidade | WCAG 2.1 AA: rótulos em todos os campos, contraste, foco visível |
| Navegadores | Chrome Android e Safari iOS das 2 últimas versões principais |
| Privacidade | nenhum dado sai do aparelho no MVP |

## Testes

- `npm test`: 39 testes com node:test, sem dependências.
  - `pricing`: fórmulas e caso de referência
  - `storage`: salvar e carregar, JSON corrompido, migração (inclusive v1 → v2 sem mudar o preço), saneamento
  - `summary`: texto compartilhado
  - `sw`: todo módulo, fonte e ícone está no cache offline; a `VERSION` corresponde ao conteúdo; a versão nova espera a pessoa
- A UI foi verificada no Chrome (desktop e 390 px). Teste automatizado de UI (Playwright) fica para quando a UI crescer.
