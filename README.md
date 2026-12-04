# ⚖️ Ponto Equilíbrio

Calculadora de precificação para quem transforma matéria-prima em produto para vender: bolo, brigadeiro, salgado, pão, sabonete, vela, crochê. Com ela você sabe **quanto cobrar**, **quanto sobra** e **quanto precisa vender por mês** para pagar suas contas, tudo pelo celular e sem planilha.

O cálculo inclui matéria-prima, gás, energia, embalagem, **o valor do seu tempo**, custos fixos, taxas de maquininha e de aplicativo, e a margem de lucro real. Você informa quanto uma produção rende e em que unidade vende (unidade, fatia, pote, dúzia, cento ou kg), e o app calcula o preço nessa unidade.

## Status

🟡 **v0.3: MVP da Fase 1 pronto para testar.** O app é instalável, funciona offline, salva no aparelho e compartilha o resumo. Desde a v0.3 serve para qualquer produto, com rendimento e unidade de venda. Falta testar em celulares reais. Ver o [roadmap](docs/05-roadmap.md).

**Usar agora:** https://wandersonmaikon.github.io/ponto-equilibrio/ (GitHub Pages; cada push na `main` publica de novo).

## Rodar

```bash
npm test          # 39 testes (Node 20+, sem dependências)
npm run dev       # servidor local em http://localhost:3000
npm run build:css # regera assets/css/app.css depois de mudar classes ou src/styles/app.css
npm run sw:version # recalcula a versão do cache offline depois de mudar qualquer arquivo servido
```

O service worker só funciona em `localhost` ou `https`. Ele responde primeiro do cache. Quando há versão nova, o app mostra "Nova versão disponível · Atualizar". Para desenvolver sem esse passo, use DevTools → Application → "Update on reload".

Protótipo original (era só para bolo): `http://localhost:3000/prototipo/calculadora_bolo_mobile.html`.

## Estrutura

```
index.html, sw.js, manifest.webmanifest   o app (PWA)
src/core/      regras de negócio puras: TODA conta mora aqui
src/state/     persistência no aparelho
src/ui/        renderização e eventos
src/styles/    fonte do CSS (Tailwind)
assets/        CSS gerado, fontes e ícones
tests/         node:test
prototipo/     protótipo original (referência, não editar)
docs/          visão, regras, arquitetura, design, roadmap, backlog, ADRs
```

## Documentação

| Doc | Conteúdo |
|---|---|
| [01 · Visão do produto](docs/01-visao-produto.md) | problema, público, proposta de valor, princípios, escopo, glossário |
| [02 · Regras de negócio](docs/02-regras-de-negocio.md) | todas as fórmulas, valores padrão e o caso de ouro |
| [03 · Arquitetura](docs/03-arquitetura.md) | estado atual, arquitetura alvo, modelo de dados, requisitos não funcionais |
| [04 · Design system](docs/04-design-system.md) | tipografia, cores, componentes, pontos de quebra |
| [05 · Roadmap](docs/05-roadmap.md) | fases 0 a 4 |
| [06 · Backlog](docs/06-backlog.md) | histórias com critérios de aceite e defeitos encontrados no protótipo |
| [07 · Requisitos](docs/07-requisitos.md) | o que o sistema deve fazer, o que falta, conflitos e questões em aberto |
| [ADRs](docs/adr/) | decisões de arquitetura |
