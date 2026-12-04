# ADR-0001 · Web estático, JavaScript sem framework e PWA

- **Status:** Proposta
- **Data:** 2026-12-03
- **Revisão:** o [ADR-0003](0003-react-vite-tailwind.md) (aceito em 2026-12-03) substitui os itens 2, 3 e 4 a partir da fase 2. Até a migração, a v0.3 segue esta ADR

## Contexto

O protótipo é um único HTML com JS puro e Tailwind compilado, e já funciona bem no celular. O público usa principalmente celular, às vezes com internet ruim. A equipe é pequena. A interface tem uma tela, cerca de 20 campos e um recálculo instantâneo.

## Decisão

1. **Web estático**, publicado em hospedagem gratuita (GitHub Pages, Netlify ou Cloudflare Pages).
2. **JavaScript puro com módulos ES**, sem framework e **sem etapa de build** no MVP. O navegador carrega `type="module"` direto.
3. **PWA** (manifest e service worker) para instalar e usar offline.
4. **Tailwind** continua só como gerador de CSS. O CSS compilado é versionado. Quando o build entrar, usar o Tailwind CLI.
5. **Regras de negócio em `src/core`**, puras e testadas com `node:test` (zero dependências).

## Alternativas consideradas

| Opção | Por que não agora |
|---|---|
| React/Vue + Vite | Mais peso e complexidade para uma tela. Fica para reavaliar na fase 2 se o caderno de produtos pedir roteamento e componentes reutilizáveis |
| App nativo / Flutter | Precisa de loja, ciclo de publicação e aparelho de teste. O PWA cobre a instalação |
| Backend + banco | Não há dado compartilhado entre pessoas no MVP. Custo e privacidade |

## Consequências

- ✅ Qualquer pessoa abre o projeto e roda com `npx serve .`
- ✅ O motor pode ser reaproveitado em qualquer framework futuro
- ⚠️ Sem build, não dá para usar TypeScript. O JSDoc dá tipagem básica no editor
- ⚠️ Gerenciar o DOM à mão pede disciplina: render por região e nunca `innerHTML` com texto do usuário sem `escapeHtml`
- 🔁 Reavaliar no início da fase 2
