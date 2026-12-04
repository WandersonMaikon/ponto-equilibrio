# CLAUDE.md

Guia para agentes de IA que trabalham neste repositório.

## Projeto

**Ponto Equilíbrio**: calculadora de precificação para **qualquer produto feito a partir de matéria-prima** (bolo, salgado, sabonete, vela, artesanato), pensada primeiro para celular e para funcionar offline. Público: quem produz em pequena escala para vender, no Brasil. Não use linguagem só de bolo ou de cozinha. **Todo dado é informado pela própria pessoa:** o app não sugere produtos, matérias-primas nem preços, não usa IA e não traz modelos prontos; ele orienta com exemplos e dicas. Leia [docs/01-visao-produto.md](docs/01-visao-produto.md) e [docs/07-requisitos.md](docs/07-requisitos.md) antes de propor funcionalidades.

## Regras

- **Idioma:** a interface, os documentos e as mensagens de commit ficam em **português do Brasil**. Os identificadores de código ficam em inglês, como no protótipo (`packPrice`, `calculatePricing`).
- **Regras de negócio só em `src/core/`**: funções puras, sem DOM. A UI nunca faz conta.
- **Mudou fórmula?** Atualize juntos `src/core/pricing.js`, `tests/pricing.test.js` e `docs/02-regras-de-negocio.md`. O caso de ouro (R$ 38,82 · 21 unidades/mês) só muda de propósito.
- **`prototipo/` é referência congelada.** Não edite. A app nova nasce na raiz e em `src/`.
- **Sem dependências de runtime** e **sem build** até a migração para React + Vite + Tailwind ([ADR-0003](docs/adr/0003-react-vite-tailwind.md), aceito; começa depois de publicar a v0.3). Antes de adicionar um pacote fora da lista do ADR-0003, proponha uma ADR.
- **Celular primeiro:** área de toque ≥ 44 px, `input` com 16 px no celular, `safe-area-inset`. Ver [docs/04-design-system.md](docs/04-design-system.md).
- **Texto do usuário em `innerHTML`** sempre passa por `escapeHtml`.
- **Nada sai do aparelho** ([ADR-0002](docs/adr/0002-dados-locais-no-aparelho.md)).
- Moeda e percentuais sempre com `toLocaleString('pt-BR')` (use `src/core/format.js`).
- **CSS:** edite `src/styles/app.css` ou as classes no HTML/JS e rode `npm run build:css`. Nunca edite `assets/css/app.css` à mão. Classe nova que não aparece no CSS significa que faltou rodar o build.
- **Mudou ou criou arquivo servido ao navegador?** Se for novo, acrescente-o em `ASSETS` no `sw.js`. Depois rode `npm run sw:version`, que recalcula a `VERSION` pelo conteúdo dos arquivos. O `tests/sw.test.js` falha se faltar uma das duas coisas.
- **Mudou o formato salvo?** Aumente `SCHEMA_VERSION` e escreva a migração em `src/state/storage.js`, com teste.

## Comandos

```bash
npm test           # node --test
npm run dev        # servidor estático local (porta 3000)
npm run build:css  # Tailwind CLI via npx → assets/css/app.css
npm run sw:version # recalcula a VERSION do sw.js (rode depois de mudar qualquer arquivo servido)
```

## Onde está o trabalho

O roadmap fica em [docs/05-roadmap.md](docs/05-roadmap.md) e o backlog com critérios de aceite em [docs/06-backlog.md](docs/06-backlog.md). Ao concluir um item, marque o checkbox.
