# ADR-0004 · Playwright para os testes de interface

- **Status:** Aceita em 2026-12-04 (pedido do dono do projeto)
- **Data:** 2026-12-04
- **Complementa:** [ADR-0003](0003-react-vite-tailwind.md) (acrescenta um pacote de desenvolvimento à lista)

## Contexto

Com a v0.4 o painel tem cinco telas, gavetas, confirmações, backup e migração de dados. Os 54 testes de `node --test` cobrem as contas, o caderno e o salvamento, mas não a interface: a v0.4 foi conferida à mão no Chrome, e foi aí que apareceram o estouro de largura no celular e o foco roubado pela gaveta. Cada push na `main` publica sozinho (GitHub Actions), então um erro de interface vai direto para o ar.

## Decisão

- **`@playwright/test`** como dependência de **desenvolvimento**. Não entra no app publicado.
- Os testes ficam em `e2e/` (`*.spec.js`, fora do alcance do `node --test`) e rodam contra o **build de produção** (`vite build` + `vite preview` na porta 4174), o mesmo que vai para o ar, com CSP e service worker.
- Dois perfis: **computador** (1280 × 800) e **celular** (390 × 844, toque).
- Localmente usa o **Chrome instalado** (`channel: 'chrome'`), sem baixar navegador. No CI, o workflow instala o Chromium do Playwright e roda os testes **antes** de publicar: se falhar, nada vai para o ar.
- Seletores por papel e rótulo (`getByRole`, `getByLabel`): o teste também confere que cada controle tem nome acessível.

## Alternativas consideradas

| Opção | Por que não |
|---|---|
| Só teste manual | Já deixou passar dois defeitos na v0.4; não roda a cada push |
| Vitest + Testing Library (jsdom) | Não tem layout, CSS nem service worker: não pegaria o estouro de largura nem o modo offline |
| Cypress | Mais pesado, e sem perfil de celular com toque tão simples |

## Consequências

- ✅ O caso de ouro (R$ 38,82 · 21 por mês) passa a ser conferido também de ponta a ponta, digitado pela interface
- ✅ A publicação automática só acontece com os testes de interface passando
- ⚠️ O CI fica uns minutos mais lento (instala o Chromium a cada execução)
- ⚠️ Testes de interface quebram quando textos mudam; por isso os seletores usam rótulos estáveis
