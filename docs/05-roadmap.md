# 05 · Roadmap

## Fase 0: Fundação ✅ *(dez/2026)*

- [x] Protótipo funcional em HTML único (`prototipo/`)
- [x] Documentação: visão, regras, arquitetura, design system, backlog
- [x] Motor de cálculo extraído para `src/core/pricing.js`
- [x] Testes do motor com o caso de ouro (`npm test`)

## Fase 1: MVP utilizável no celular 🟡 *(v0.2 e v0.3, dez/2026)*

**Objetivo:** quem produz instala o app, cadastra um produto, fecha o navegador e, quando volta, está tudo lá.

- [x] Montar `index.html` a partir do protótipo, usando `src/core/pricing.js` (BL-01)
- [x] Salvamento automático no aparelho (BL-02)
- [x] PWA: manifest, ícones, service worker e fontes locais (BL-03)
- [x] Compartilhar resumo pelo WhatsApp (Web Share API) (BL-04)
- [x] Corrigir inconsistências do protótipo (BL-05, BL-08, BL-09, BL-11, BL-12)
- [x] Acessibilidade básica (BL-10)
- [x] Qualquer produto: rendimento por produção e unidade de venda (BL-15, v0.3)
- [x] Ajustes pequenos encontrados nos testes (BL-13, BL-14)
- [ ] Testar num Android e num iPhone de verdade (instalar, modo avião, compartilhar)
- [x] Publicar em hospedagem estática: GitHub Pages, https://wandersonmaikon.github.io/ponto-equilibrio/ (2026-12-03)
- [ ] **Teste com 3 a 5 pessoas reais de pelo menos 3 áreas** (ex.: confeitaria, salgados, sabonete) e entrevistas curtas

## Fase 2: Caderno de produtos 🟡 *(v0.4, painel em React, dez/2026)*

**Objetivo:** precificar vários produtos sem redigitar nada.

- [x] Migrar a interface para React + Vite + Tailwind ([ADR-0003](adr/0003-react-vite-tailwind.md)), como painel administrativo claro, computador primeiro
- [x] Ícone e logo sem bolo, que representem qualquer produção (BL-17): balança nivelada
- [x] Separar Negócio, Matérias-primas e Produtos (schema v3, ver [03-arquitetura.md](03-arquitetura.md#modelo-de-dados-schema-v3-caderno)), com a v0.3 migrada para o primeiro produto
- [x] Biblioteca de matérias-primas: atualizou a farinha (ou a glicerina), todos os produtos atualizam
- [x] Primeiro uso vazio e cadastro guiado, sem produto de exemplo (BL-16; falta medir o tempo com pessoas reais)
- [x] Conversão de unidades: kg↔g, L↔ml, dúzia↔un (BL-07)
- [x] Duplicar produto ("Sabonete de lavanda" → "Sabonete de alecrim")
- [x] Exportar e importar backup (arquivo JSON)
- [x] Publicar a v0.4: GitHub Actions gera o `dist/` e o Pages passa a servir o build (2026-12-04)
- [x] Testes de interface (Playwright) para os fluxos principais, rodando no CI antes de publicar (ADR-0004)
- [x] Início como painel do mês: previsão, avisos e gráficos (RN-16)
- [x] Tela do ponto de equilíbrio com gráfico e simulador (BL-18, RN-17)
- [x] Outras formas de venda do mesmo produto: inteiro ou em fatias, unidade ou cento, com conferência do preço cobrado (BL-19, RN-18)

## Fase 3: Visão do negócio

**Objetivo:** responder "quanto preciso vender este mês?".

- [ ] Ponto de equilíbrio do **mix de produtos** (ADR necessária)
- [ ] Alerta de capacidade: as horas do mês cabem no volume? (BL-06)
- [ ] Simulador "e se": e se uma matéria-prima subir 20%? e se eu vender por aplicativo?
- [ ] Histórico de preço das matérias-primas
- [ ] Preço da concorrência como referência (comparar com o preço sugerido)

## Fase 4: Opcional / a validar

- [ ] Conta e sincronização entre aparelhos
- [ ] Orçamento em PDF ou imagem para enviar ao cliente
- [ ] Catálogo/cardápio com preços
- [ ] Produtos sob encomenda: tamanhos, personalização, preço por kg

> Cada fase só começa depois que a anterior foi **usada por pessoas reais**. O que se aprender na fase 1 pode reordenar as fases 2 a 4.
