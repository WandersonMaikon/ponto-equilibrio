# 03 · Arquitetura

## Estado atual

```
prototipo/calculadora_bolo_mobile.html   ← protótipo de referência (1 arquivo, ~89 KB)
src/core/pricing.js                       ← motor de cálculo puro, extraído do protótipo
tests/pricing.test.js                     ← testes do motor (node:test, sem dependências)
```

O protótipo tem tudo num arquivo só: HTML, Tailwind 3 compilado e embutido, e JS com estado global, renderização por `innerHTML` e eventos `oninput` inline. Ele funciona bem e é a **referência visual e funcional**. O motor de cálculo já está separado e testado em `src/core`.

## Arquitetura alvo (MVP)

Decisões registradas em [`adr/`](adr/).

```
index.html                 ← casca da página (marcação vinda do protótipo)
manifest.webmanifest       ← PWA: nome, ícones, cor do tema
sw.js                      ← service worker: cache offline (cache-first)
assets/
  css/app.css              ← Tailwind compilado + estilos próprios
  icons/                   ← ícones do PWA
src/
  core/                    ← regras de negócio PURAS (sem DOM). 100% testadas.
    pricing.js
    units.js               ← (fase 2) conversão g/kg, ml/L, dúzia
  state/
    store.js               ← estado da receita + assinatura de mudanças
    storage.js             ← persistência (localStorage → IndexedDB)
  ui/
    format.js              ← formatBRL, formatPct
    ingredients.js         ← lista de ingredientes
    results.js             ← card de preço, métricas, barra mobile
    donut.js               ← gráfico SVG de composição
    share.js               ← Web Share API / clipboard
  main.js                  ← liga tudo
tests/
```

### Fluxo de dados (mão única)

```
 entrada do usuário ─▶ store.update(campo, valor)
                             │
                             ├─▶ storage.save(estado)       (com debounce)
                             │
                             └─▶ calculatePricing(estado) ─▶ ui.render(resultado)
```

- **O `core` não conhece o DOM.** Recebe um objeto e devolve um objeto. Por isso é testável no Node.
- **A UI não faz conta.** Ela só lê o resultado de `calculatePricing` e formata.
- **O estado é um objeto serializável** (o mesmo formato de `DEFAULT_INPUT`), então salvar, restaurar e exportar é só JSON.

## Modelo de dados

### MVP (uma receita)

O formato é o de `DEFAULT_INPUT` em `pricing.js`, com um campo de versão:

```jsonc
{
  "schemaVersion": 1,
  "recipeName": "Bolo de Laranja…",
  "ingredients": [{ "id": "…", "name": "…", "packPrice": 6, "packQty": 1000, "usedQty": 450, "unit": "g" }],
  "gas": { "cylinderPrice": 117, "consumptionKgH": 0.15, "minutes": 50, "cakesPerBatch": 1 },
  "energy": { "watts": 600, "minutes": 6, "tariffKwh": 0.95 },
  "packaging": 2.5,
  "labor": { "monthlySalary": 2640, "monthlyHours": 120, "activeMinutes": 30 },
  "fixed": { "monthlyFixedCosts": 300, "monthlyVolume": 100 },
  "marginPct": 30, "salesFeePct": 0, "roundUp": false
}
```

### Fase 2 (caderno de receitas): separar **negócio** de **receita**

Hoje cada receita repete dados que são do negócio inteiro. Na fase 2 a separação fica assim:

| Entidade | Campos | Por quê |
|---|---|---|
| **Negócio** (1) | preço do botijão, tarifa kWh, ganho mensal, horas/mês, custos fixos, volume total | mudam junto para todas as receitas |
| **Insumo** (N) | nome, preço do pacote, qtd do pacote, unidade | o preço da farinha é atualizado **uma vez** e vale para todas as receitas |
| **Receita** (N) | nome, itens (insumo + qtd usada), forno (min, consumo, fornada), batedeira (W, min), tempo ativo, embalagem, margem, taxa, rendimento (fatias) | o que muda de bolo para bolo |

> ⚠️ Com várias receitas, o **rateio de custos fixos e o ponto de equilíbrio passam a ser do mix de produtos**, não de uma receita só. Isso muda o RN-06 e o RN-10 e pede uma ADR própria antes da fase 3.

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

- `npm test`: motor de cálculo (node:test, sem dependências).
- Fase 1: testes de `storage` (migração de `schemaVersion`) e um teste de fumaça da UI com Playwright (opcional).
