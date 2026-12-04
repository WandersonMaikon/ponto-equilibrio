# CLAUDE.md

Guia para agentes de IA que trabalham neste repositório.

## Projeto

**Ponto Equilíbrio**: painel de precificação para **qualquer produto feito a partir de matéria-prima** (bolo, salgado, sabonete, vela, artesanato), pensado primeiro para o computador, que se adapta ao celular e funciona offline. Público: quem produz em pequena escala para vender, no Brasil. Não use linguagem só de bolo ou de cozinha. **Todo dado é informado pela própria pessoa:** o app não sugere produtos, matérias-primas nem preços, não usa IA e não traz modelos prontos; ele orienta com exemplos e dicas. Leia [docs/01-visao-produto.md](docs/01-visao-produto.md) e [docs/07-requisitos.md](docs/07-requisitos.md) antes de propor funcionalidades.

## Regras

- **Idioma:** a interface, os documentos e as mensagens de commit ficam em **português do Brasil**. Os identificadores de código ficam em inglês (`packPrice`, `calculatePricing`).
- **Regras de negócio só em `src/core/`**: funções puras, sem React e sem DOM. A UI nunca faz conta, nem soma ou média: se precisar de um número, crie a função no core, com teste.
- **Mudou fórmula?** Atualize juntos `src/core/pricing.js`, `tests/pricing.test.js` e `docs/02-regras-de-negocio.md`. O caso de ouro (R$ 38,82 · 21 unidades/mês) só muda de propósito; ele também é testado montado pelo caderno (`tests/catalog.test.js`).
- **`prototipo/` é referência congelada.** Não edite. A app fica em `src/app/` (React) sobre `src/core/` e `src/state/`.
- **Stack:** React 19 + Vite + Tailwind 4 + vite-plugin-pwa, em JavaScript (JSX) ([ADR-0003](docs/adr/0003-react-vite-tailwind.md)); Playwright para testes de interface ([ADR-0004](docs/adr/0004-playwright-testes-de-interface.md)). Pacote fora dessa lista pede uma ADR antes. Componente de biblioteca externa é copiado e adaptado, nunca vira dependência.
- **Orçamento:** JS inicial ≤ 100 KB gzip. O `npm run build` mostra o tamanho.
- **Computador primeiro, adapta no celular:** barra lateral no desktop, menu em gaveta abaixo de `lg`. Tabelas viram lista em cartões abaixo de `md`. Em ponteiro grosso (toque), controles com ≥ 44 px e campos com 16 px (já no `src/app/styles.css`). Respeite `safe-area-inset`. Ver [docs/04-design-system.md](docs/04-design-system.md).
- **Campo vazio não vira zero** (RN-15): números do caderno são `null` quando a pessoa não preencheu. Use `NumberInput` (aceita vírgula) e `productIssues` para dizer o que falta.
- **Nada sai do aparelho** ([ADR-0002](docs/adr/0002-dados-locais-no-aparelho.md)). O build põe uma CSP que só permite a própria origem; não adicione fonte, script ou chamada externa.
- Moeda e percentuais sempre com `src/core/format.js` (`toLocaleString('pt-BR')`).
- **CSS:** classes Tailwind no JSX; componentes base (`.card`, `.control`, `.btn`, `.table`) e tokens (`accent`, `series-1..7`) em `src/app/styles.css`. Não há passo manual de build de CSS.
- **Service worker:** gerado pelo vite-plugin-pwa no build (`registerType: 'prompt'`): a versão nova espera a pessoa tocar em "Atualizar" (BL-14). Não há lista de arquivos para manter à mão.
- **Mudou a interface?** Rode `npm run test:e2e`. Os testes ficam em `e2e/` e usam `getByRole`/`getByLabel`: se renomear um rótulo, atualize o teste. O CI roda esses testes antes de publicar.
- **Mudou o formato salvo?** Aumente `SCHEMA_VERSION` e escreva a migração em `src/state/storage.js`, com teste. Mudanças no caderno passam pelo reducer puro em `src/state/reducer.js`.

## Comandos

```bash
npm test         # node --test (core, state e rotas)
npm run test:e2e # Playwright: build + preview na porta 4174, perfis computador e celular (ADR-0004)
npm run dev      # Vite em http://localhost:3000
npm run build    # gera dist/ (app + service worker + manifest)
npm run preview  # serve o dist/ em http://localhost:4173 (testa offline e CSP)
```

## Onde está o trabalho

O roadmap fica em [docs/05-roadmap.md](docs/05-roadmap.md) e o backlog com critérios de aceite em [docs/06-backlog.md](docs/06-backlog.md). Ao concluir um item, marque o checkbox.
