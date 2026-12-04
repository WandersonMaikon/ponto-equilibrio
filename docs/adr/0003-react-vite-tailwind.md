# ADR-0003 · React + Vite + Tailwind para a fase 2

- **Status:** Aceita em 2026-12-03
- **Data:** 2026-12-03
- **Quando:** a migração começa depois de publicar a v0.3 (passo 1 do roteiro abaixo)
- **Substitui:** itens 2, 3 e 4 do [ADR-0001](0001-web-estatico-sem-framework.md) (sem framework, sem build, service worker escrito à mão). Os itens 1 e 5 continuam valendo.

## Contexto

O ADR-0001 escolheu JavaScript puro porque o MVP tem uma tela e cerca de 20 campos, e deixou para "reavaliar no início da fase 2". A fase 2 traz o caderno de produtos ([roadmap](../05-roadmap.md)):

- várias telas: Negócio, Matérias-primas, Produtos, detalhe do produto;
- listas que se repetem (matérias-primas, produtos) e formulários parecidos entre si;
- primeiro uso vazio e cadastro guiado (BL-16);
- estado compartilhado: atualizar o preço de uma matéria-prima recalcula todos os produtos.

Com o DOM gerenciado à mão, cada tela nova repete o trabalho de render por região, delegação de eventos e cuidado com `innerHTML`. Migrar **antes** de construir a fase 2 custa menos do que reescrever depois.

Ponto a favor: as regras de negócio já estão isoladas em `src/core/`, em funções puras e testadas. Elas passam para a nova base sem mudança.

## Decisão

1. **React** para a interface, escrito em **JavaScript (JSX)**. O `core` continua em JS com JSDoc. TypeScript fica para outra decisão, se fizer falta.
2. **Vite** como servidor de desenvolvimento e build. O resultado continua sendo um site estático, publicado em hospedagem gratuita, como no ADR-0001.
3. **Tailwind** pelo plugin do Vite (`@tailwindcss/vite`), na versão 4. O `tailwind.config.cjs` vira configuração em CSS (`@theme`), com os tokens do [design system](../04-design-system.md). O CSS deixa de ser versionado: o build gera.
4. **PWA com `vite-plugin-pwa`** (Workbox), no lugar do `sw.js` escrito à mão. A lista de arquivos para o modo offline passa a ser gerada no build. Usar `registerType: 'prompt'` para mostrar "Nova versão disponível · Atualizar", o que resolve o BL-14.
5. **`src/core/` não muda.** Continua sem DOM e sem React, testado com `node --test`. Os componentes só leem o resultado de `calculatePricing` e formatam com `src/core/format.js`.
6. **Armazenamento igual ao do ADR-0002.** Mesma chave (`pe:v1:recipe`), mesmo `schemaVersion` e mesma camada `src/state/storage.js`. Quem já usa a v0.2 abre a versão nova com os dados preservados, desde que o endereço de publicação seja o mesmo.
7. **Roteamento só quando a fase 2 pedir**, e de um jeito que funcione em hospedagem estática sem configuração de servidor (por exemplo, rotas com `#`).

### Dependências

| Pacote | Tipo | Para quê |
|---|---|---|
| `react`, `react-dom` | runtime | interface |
| `vite`, `@vitejs/plugin-react` | desenvolvimento | servidor local e build |
| `tailwindcss`, `@tailwindcss/vite` | desenvolvimento | CSS |
| `vite-plugin-pwa` | desenvolvimento | service worker e manifest |

Qualquer pacote fora desta lista pede uma nova ADR, como hoje. Componentes de bibliotecas externas (por exemplo, 21st.dev ou shadcn/ui) entram como código copiado para o projeto e adaptado ao design system, não como dependência.

### Orçamento de peso

O público usa celular, às vezes com internet ruim. O JavaScript da primeira carga deve ficar em **até 100 KB comprimido (gzip)**. O build mostra o tamanho, e passar do limite pede justificativa.

## Alternativas consideradas

| Opção | Por que não |
|---|---|
| Continuar sem framework | Funciona para uma tela. Para quatro telas com listas e estado compartilhado, o código de DOM cresce mais rápido que as funcionalidades |
| Next.js | Feito para renderizar no servidor. O app é offline, sem servidor e com dados só no aparelho (ADR-0002). A exportação estática somada ao PWA dá mais trabalho e não traz ganho |
| Preact | Mais leve (cerca de 4 KB), mas parte dos componentes e exemplos prontos do ecossistema React precisa de ajuste. Reavaliar se o orçamento de peso estourar |
| Vue ou Svelte | Atendem bem, mas o ecossistema de componentes que se quer aproveitar (Tailwind + React) é maior em React |
| Flutter ou app nativo | Mesmos motivos do ADR-0001: loja, ciclo de publicação, aparelho de teste |

## Consequências

- ✅ Telas e listas viram componentes reaproveitáveis, e o estado compartilhado fica explícito
- ✅ O React escapa texto por padrão, e a regra do `escapeHtml` fica mais simples: **proibido `dangerouslySetInnerHTML` com texto do usuário**
- ✅ O aviso de nova versão (BL-14) vem do plugin de PWA, e a lista de arquivos offline deixa de ser mantida à mão
- ✅ Dá para aproveitar componentes prontos de React com Tailwind, adaptados ao design system
- ⚠️ Passa a existir uma etapa de build: `npm install` e `npm run build` antes de publicar. Abrir o `index.html` direto deixa de funcionar
- ⚠️ O app fica mais pesado que a v0.2. O orçamento de 100 KB e o teste em celular de verdade servem de controle
- ⚠️ A interface da v0.2 (`src/ui/`, `src/main.js`) é reescrita. O comportamento atual vira o critério de aceite da migração

### O que muda no repositório durante a migração

- `CLAUDE.md`: trocar "sem dependências de runtime e sem build" pelas dependências acima; trocar a regra do `ASSETS` no `sw.js` pela configuração do `vite-plugin-pwa`; trocar `npm run build:css` por `npm run build`; acrescentar a regra do `dangerouslySetInnerHTML`.
- `docs/03-arquitetura.md`: nova estrutura de pastas e fluxo de dados.
- `tests/sw.test.js`: sai, porque a lista de arquivos passa a ser gerada.
- `assets/css/app.css`: deixa de ser versionado.
- `prototipo/` continua congelado.

## Como migrar

1. Publicar a v0.2 como está, para ter uma versão no ar durante a migração.
2. Criar a base com Vite e React na raiz, mantendo `src/core/`, `src/state/` e `tests/` como estão.
3. Reescrever a tela atual em componentes, com o mesmo comportamento da v0.2. *(Revisto em 2026-12-04: a migração já entregou o painel do caderno de produtos, com visual novo, claro e neutro, computador primeiro; o protótipo ficou só como fonte da proposta.)* O caso de ouro (R$ 38,82 · 21 unidades/mês) precisa aparecer igual. Aproveitar para trocar os nomes que ainda vêm da v0.2 (`ingredients.js`, `#ingredients-list`).
4. Ligar o PWA com o aviso de nova versão e conferir o modo offline e a instalação num Android e num iPhone.
5. Conferir o orçamento de peso e publicar no mesmo endereço da v0.2.
6. Só então começar as funcionalidades da fase 2.
