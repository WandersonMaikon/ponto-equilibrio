# 🎂 Ponto Equilíbrio

Calculadora de precificação para quem faz bolo em casa para vender. Com ela você sabe **quanto cobrar**, **quanto sobra** e **quantos bolos por mês** pagam suas contas, tudo pelo celular e sem planilha.

O cálculo inclui ingredientes, gás, energia, embalagem, **o valor do seu tempo**, custos fixos, taxas de maquininha e de aplicativo, e a margem de lucro real.

## Status

🟡 **Fase 0: Fundação concluída.** Já existem o protótipo funcional, a documentação e o motor de cálculo testado. Próximo passo: [Fase 1, MVP](docs/05-roadmap.md).

## Rodar

```bash
npm test         # testes do motor de cálculo (Node 20+, sem dependências)
npm run dev      # servidor local em http://localhost:3000
```

Protótipo: abra `http://localhost:3000/prototipo/calculadora_bolo_mobile.html` (ou dê dois cliques no arquivo).

## Estrutura

```
prototipo/            protótipo original em HTML único (referência, não editar)
src/core/pricing.js   motor de cálculo puro: TODA regra de negócio mora aqui
tests/                testes do motor (node:test)
docs/                 visão, regras, arquitetura, design, roadmap, backlog, ADRs
```

## Documentação

| Doc | Conteúdo |
|---|---|
| [01 · Visão do produto](docs/01-visao-produto.md) | problema, personas, proposta de valor, princípios, escopo, glossário |
| [02 · Regras de negócio](docs/02-regras-de-negocio.md) | todas as fórmulas, valores padrão e o caso de ouro |
| [03 · Arquitetura](docs/03-arquitetura.md) | estado atual, arquitetura alvo, modelo de dados, requisitos não funcionais |
| [04 · Design system](docs/04-design-system.md) | tipografia, cores, componentes, pontos de quebra |
| [05 · Roadmap](docs/05-roadmap.md) | fases 0 a 4 |
| [06 · Backlog](docs/06-backlog.md) | histórias com critérios de aceite e defeitos encontrados no protótipo |
| [ADRs](docs/adr/) | decisões de arquitetura |
