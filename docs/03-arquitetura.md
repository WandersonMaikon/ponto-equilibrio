# 03 · Arquitetura

## Estrutura (v0.4, painel React)

Decisões registradas em [`adr/`](adr/). O protótipo em `prototipo/` continua congelado, como referência de proposta; a cara do painel é nova.

```
index.html                 ← entrada do Vite (o build acrescenta CSP, manifest e assets)
vite.config.js             ← React, Tailwind 4, PWA (registerType: 'prompt'), CSP só no build, base './'
public/icons/              ← ícones do app (copiados como estão), gerados por scripts/gerar-icones.py
scripts/gerar-icones.py    ← desenha a balança em SVG e PNG (Python + Pillow; só para refazer os ícones)
src/
  core/                    ← regras de negócio PURAS (sem React, sem DOM), testadas
    pricing.js             ← motor de cálculo (RN-00..RN-12), DEFAULT_INPUT = caso de ouro
    units.js               ← unidades g/kg/ml/L/un/dúzia e conversão para a base
    catalog.js             ← caderno → entrada do motor; o que falta (RN-15); RN-13/14; resumos; previsão do mês (RN-16); outras formas de venda (RN-18)
    breakeven.js           ← ponto de equilíbrio de um produto: mês por quantidade, gráfico em %, tabela (RN-17)
    format.js              ← formatBRL, formatPct, parseDecimal (vírgula), formatInputNumber
    summary.js             ← texto da ficha para compartilhar
  state/
    storage.js             ← load/save/migrate v1→v2→v3→v4, saneamento, backup (storage injetável)
    reducer.js             ← ações do caderno (puro: id e horário vêm na ação)
  app/                     ← interface React
    main.jsx, App.jsx      ← provedores e troca de página
    router.js              ← rotas com # (#/, #/produtos, #/produtos/:id, #/materias-primas, #/equilibrio[/:id], #/negocio)
    store.jsx              ← contexto + useReducer; salva com espera de 300 ms e ao sair da página; avisos e "Desfazer"
    pricing.js             ← usePricedProducts (chama o core), useCreateProduct
    styles.css             ← Tailwind 4, tokens e componentes base
    fonts/                 ← Inter variável (OFL), empacotada pelo Vite
    components/            ← ui.jsx (Button, Field, NumberInput, Dialog…), Layout, MaterialDialog, ResultPanel, SaleForms, UpdatePrompt
    pages/                 ← Home, Products, ProductEditor, Materials, BreakEven (carregada à parte, com lazy), Business
tests/                     ← pricing, catalog (com units e format), storage, reducer, summary, router
e2e/                       ← testes de interface (Playwright): painel.spec.js (computador), celular.spec.js
playwright.config.js       ← build + preview na porta 4174; perfis computador e celular
```

### Fluxo de dados (mão única)

```
 campo ─▶ dispatch({ type: 'product/update', … }) ─▶ reduce(state) ─▶ novo estado
                                                                       │
                  ┌────────────────────────────────────────────────────┤
                  ▼                                                    ▼
   priceProduct(business, product, materials)              save(localStorage)  (espera 300 ms;
   = productIssues + calculatePricing                         e na hora ao esconder ou fechar a aba)
                  │
                  ▼
   ResultPanel: preço, composição, equilíbrio, projeção   ou   lista do que falta
```

- **O `core` não conhece React nem o DOM.** Recebe objetos e devolve objetos; por isso é testado no Node.
- **A UI não faz conta.** Lê o resultado do core e formata. Somas e médias para a tela também ficam no core (`catalogSummary`, `referencePrice`, `hourlyRate`).
- **O estado é um objeto serializável**: salvar, restaurar, desfazer e fazer backup é só JSON.
- **Desfazer** guarda o estado anterior e o devolve com a ação `replace`.

## Modelo de dados (schema v4, caderno)

Chave no `localStorage`: `pe:v1:recipe` (mantida desde a v0.1 para não perder dados).

```jsonc
{
  "schemaVersion": 4,
  "business": {                      // vale para todos os produtos
    "monthlySalary": 2640, "monthlyHours": 120, "monthlyFixedCosts": 300,
    "gasCylinderPrice": 117, "tariffKwh": 0.95,
    "defaultMarginPct": 30, "defaultSalesFeePct": 0
  },
  "materials": [                     // cadastro único: o preço muda aqui e vale em todo produto
    { "id": "m1", "name": "Farinha de trigo", "packPrice": 5.5, "packQty": 1, "packUnit": "kg", "updatedAt": "…" }
  ],
  "products": [
    {
      "id": "p1", "name": "Bolo de laranja",
      "yield": { "qty": 1, "unit": "un" },                     // rendimento (RN-00)
      "items": [{ "materialId": "m1", "qty": 240, "unit": "g" }],  // unidade compatível com o pacote
      "heating": { "type": "gas", "minutes": 50, "gasConsumptionKgH": 0.15, "electricWatts": null },
      "appliances": { "watts": 600, "minutes": 6 },
      "laborMinutes": 30, "packaging": 2.5,
      "marginPct": 30, "salesFeePct": 0, "roundUp": false, "monthlyVolume": 100,
      "saleForms": [                                            // outras formas de venda (RN-18)
        { "id": "f1", "unit": "fatia", "yieldQty": 12, "packaging": 0.5, "extraMinutes": 10, "chargedPrice": null }
      ],
      "createdAt": "…", "updatedAt": "…"
    }
  ]
}
```

- Campo numérico não preenchido é `null`, nunca `0` (RN-15). Zero é resposta válida.
- `buildPricingInput` converte o caderno para o formato de `DEFAULT_INPUT` (unidades para a base, campos vazios como 0) e `calculatePricing` faz a conta de sempre. `productIssues` lista o que falta; o painel só mostra o preço quando a lista está vazia.
- **Migração:** v1 (bolo, v0.2) → v2 (um produto, v0.3) → v3. A v3 tira os dados do negócio do produto, cria uma matéria-prima por ingrediente e um produto `p1` que aponta para elas. O preço salvo não muda (testado). v3 → v4 só acrescenta `saleForms: []` a cada produto.
- **Saneamento:** chave desconhecida sai; número inválido ou negativo vira `null`; margem ≤ 80% e taxa ≤ 50%; item que aponta para matéria-prima inexistente sai; id repetido ganha id novo.
- **Backup:** `exportBackup` gera o JSON com `app: 'ponto-equilibrio'`; `parseBackup` só aceita arquivo com `schemaVersion` 1, 2, 3 ou 4 e passa pela migração.

> ⚠️ Com vários produtos, cada um ainda rateia **todos** os custos fixos pelo seu próprio volume mensal (RN-06), e o ponto de equilíbrio é por produto (RN-10). Ratear pelo mix de produtos muda essas regras e pede uma ADR própria (fase 3).

## Hospedagem

GitHub Pages. O app é estático, com `base: './'` e rotas com `#`, então funciona em qualquer subpasta. A partir da v0.4 o Pages publica o `dist/` gerado por um GitHub Actions (o `main` deixa de ser servido direto da raiz).

## Requisitos não funcionais

| Requisito | Alvo | Situação (v0.4) |
|---|---|---|
| Offline | 100% das funções depois da 1ª visita | service worker do vite-plugin-pwa com precache de tudo |
| Desempenho | recálculo < 16 ms; LCP < 2 s em 4G lento | recálculo com `useMemo` por produto |
| Tamanho | JS inicial ≤ 100 KB gzip | ~93 KB (React ~60 KB + app) |
| Acessibilidade | WCAG 2.1 AA: rótulos, contraste, foco visível | rótulo em todo campo, `<dialog>` nativo, foco no título ao trocar de página |
| Navegadores | Chrome, Edge, Safari e Firefox recentes; Chrome Android e Safari iOS | |
| Privacidade | nenhum dado sai do aparelho | CSP `default-src 'self'`, sem chamadas externas |

## Testes

- `npm test`: 54 testes com node:test, sem dependências.
  - `pricing`: fórmulas e caso de ouro
  - `catalog`: caso de ouro montado pelo caderno, conversão de unidades, o que falta (RN-15), RN-13/14, número com vírgula, resumos
  - `storage`: caderno vazio, salvar e carregar, migração v1, v2 e v3 → v4 com o mesmo preço, saneamento, backup
  - `reducer`: excluir matéria-prima tira dos produtos, duplicar, atualizar
  - `summary`, `router`
- `npm run test:e2e`: 19 testes de interface com Playwright ([ADR-0004](adr/0004-playwright-testes-de-interface.md)), contra o build de produção.
  - **computador** (1280 × 800): caso de ouro digitado do zero pela interface (R$ 38,82 · 21), migração da v0.3, campo vazio e atalhos (RN-15), zero válido, RN-13, RN-14 com desfazer, preço da matéria-prima recalcula (RF-06), duplicar e excluir, cadastro pela ficha (RF-08), backup (baixar, apagar, restaurar, recusar arquivo estranho), copiar ficha, console sem erro e CSP, offline depois da 1ª visita
  - **celular** (390 × 844, toque): nenhuma página rola para o lado, menu em gaveta, listas em cartões, preço antes do formulário, toque ≥ 44 px e campos com 16 px
  - Localmente usam o Chrome instalado; no CI, o Chromium do Playwright. O deploy só acontece se passarem.
