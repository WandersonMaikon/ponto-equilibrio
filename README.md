# ⚖️ Ponto Equilíbrio

Painel de precificação para quem transforma matéria-prima em produto para vender: bolo, brigadeiro, salgado, pão, sabonete, vela, crochê. Com ele você sabe **quanto cobrar**, **quanto sobra** e **quanto precisa vender por mês** para pagar suas contas, produto por produto e sem planilha.

O cálculo inclui matéria-prima, gás, energia, embalagem, **o valor do seu tempo**, custos fixos, taxas de maquininha e de aplicativo, e a margem de lucro real. Você informa quanto uma produção rende e em que unidade vende (unidade, fatia, pote, dúzia, cento ou kg), e o app calcula o preço nessa unidade.

## Status

🟡 **v0.4: caderno de produtos (fase 2), em React.** Painel pensado para o computador que se adapta ao celular:

- **Início:** primeiros passos e resumo.
- **Produtos:** lista com preço, lucro e o que falta.
- **Ficha do produto:** composição e cálculo ao vivo.
- **Matérias-primas:** cadastro único com conversão kg↔g, L↔ml e dúzia↔un.
- **Negócio:** dados gerais e backup.

Os dados da v0.3 viram o primeiro produto, com o mesmo preço. O painel funciona offline e os dados ficam só no aparelho.

A v0.3 continua publicada em https://wandersonmaikon.github.io/ponto-equilibrio/. Para a v0.4 ir ao ar, o Pages precisa publicar o build por GitHub Actions. Ver o [roadmap](docs/05-roadmap.md).

## Rodar

```bash
npm install
npm test          # 54 testes (Node 20+)
npm run test:e2e  # 19 testes de interface (Playwright, usa o Chrome instalado)
npm run dev       # Vite em http://localhost:3000
npm run build     # gera dist/ (app, service worker, manifest)
npm run preview   # serve o dist/ em http://localhost:4173
```

O service worker só existe no build (`npm run build` + `npm run preview`). Quando há versão nova, o painel mostra "Tem uma versão nova · Atualizar".

## Estrutura

```
src/core/      regras de negócio puras: TODA conta mora aqui
src/state/     salvar no aparelho, migração, backup, reducer do caderno
src/app/       interface React (páginas, componentes, rotas, estilos)
public/icons/  ícones do app
tests/         node:test
e2e/           testes de interface (Playwright)
prototipo/     protótipo original (referência, não editar)
docs/          visão, regras, arquitetura, design, roadmap, backlog, ADRs
```

## Documentação

| Doc | Conteúdo |
|---|---|
| [01 · Visão do produto](docs/01-visao-produto.md) | problema, público, proposta de valor, princípios, escopo, glossário |
| [02 · Regras de negócio](docs/02-regras-de-negocio.md) | todas as fórmulas, o caderno de produtos e o caso de ouro |
| [03 · Arquitetura](docs/03-arquitetura.md) | estrutura, fluxo de dados, modelo de dados (schema v3), requisitos não funcionais |
| [04 · Design system](docs/04-design-system.md) | painel claro e neutro: tipografia, cores, componentes, pontos de quebra |
| [05 · Roadmap](docs/05-roadmap.md) | fases 0 a 4 |
| [06 · Backlog](docs/06-backlog.md) | histórias com critérios de aceite |
| [07 · Requisitos](docs/07-requisitos.md) | o que o sistema deve fazer, situação de cada requisito, decisões |
| [ADRs](docs/adr/) | decisões de arquitetura |
