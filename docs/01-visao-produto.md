# 01 · Visão do Produto

> **Ponto Equilíbrio**: saber o preço certo de qualquer produto que você faz, em poucos minutos, pelo celular e sem planilha.

## 1. Problema

Quem transforma matéria-prima em produto para vender (bolo, brigadeiro, salgado, pão, marmita, sabonete, vela, peça de crochê) costuma decidir o preço de um destes jeitos:

- **copia o preço da concorrência**, sem saber se cobre os próprios custos;
- **multiplica o custo da matéria-prima por 2 ou 3**, e esquece energia, gás, embalagem, taxa da maquininha e, principalmente, **o próprio tempo**;
- **usa uma planilha** que dá trabalho para manter e não abre bem no celular.

O resultado é vender muito e ganhar pouco, ou trabalhar de graça sem perceber. O que falta não é saber fazer conta: falta **ver para onde vai cada real cobrado**.

O problema é o mesmo em qualquer tipo de produto. Muda o vocabulário (receita, fórmula, peça) e mudam os custos que pesam mais (forno na confeitaria, essência no sabonete, linha no crochê). A conta é a mesma.

## 2. Para quem

Pessoas no Brasil que **produzem em pequena escala, a partir de matéria-prima, para vender**: em casa, num ateliê ou numa cozinha pequena, quase sempre sozinhas ou com uma ou duas pessoas ajudando.

O que essas pessoas têm em comum:

- compram matéria-prima em pacote, quilo ou litro e usam só uma parte em cada produção;
- uma produção (um lote) rende uma ou várias unidades: um bolo, 50 brigadeiros, 12 sabonetes;
- vendem por unidade, dúzia, cento, quilo ou fatia;
- vendem por WhatsApp, Instagram, feira, encomenda ou aplicativo de entrega;
- são MEI ou informais, e usam principalmente o celular.

### Perfis (hipóteses a validar)

Estes perfis orientam as decisões até os testes com pessoas reais (ver [05-roadmap.md](05-roadmap.md)). Eles não descrevem pessoas reais e devem ser revistos depois das entrevistas.

| Perfil | Situação | O que precisa do app |
|---|---|---|
| **Já vende e cobra no "chute"** | Vende há algum tempo, tem clientela, acha que ganha pouco | Descobrir o custo real e um preço que pague o próprio trabalho |
| **Está começando** | Quer transformar um hobby em renda extra | Saber quanto precisa vender por mês para valer a pena: o ponto de equilíbrio |
| **Vende vários produtos** | Tem um cardápio ou catálogo com itens que dividem a mesma matéria-prima | Atualizar o preço de um insumo e ver todos os produtos recalculados |

### Exemplos de produtos que o app deve atender

| Área | Exemplos |
|---|---|
| Confeitaria e padaria | bolo, bolo de pote, brigadeiro, cupcake, pão, biscoito |
| Salgados e refeições | coxinha (por cento), empada, marmita, congelados |
| Bebidas e conservas | geleia, licor, molho, conserva |
| Cuidados pessoais e casa | sabonete, vela, sabão, aromatizador |
| Artesanato | crochê, bijuteria, costura, papelaria personalizada |

## 3. Proposta de valor

| A pessoa quer… | O app entrega… |
|---|---|
| Saber quanto cobrar | **Preço sugerido** calculado "por dentro", que garante a margem real mesmo com taxas |
| Entender se compensa | **Lucro por unidade** e **ponto de equilíbrio** mensal |
| Valorizar o próprio trabalho | **Mão de obra** como custo, a partir do quanto a pessoa quer ganhar por mês |
| Não esquecer nenhum custo | Matéria-prima, energia, gás, embalagem e custos fixos rateados, com uma dica em cada campo |
| Vender do jeito que já vende | Preço por unidade, dúzia, cento, quilo ou fatia, a partir do rendimento de cada produção |
| Explicar o preço ao cliente | **Composição visual** do preço e um resumo pronto para compartilhar |

## 4. Princípios do produto

1. **Um modelo de cálculo para qualquer produto.** Nada no cálculo é específico de bolo, de comida ou de artesanato.
2. **Custos que não se aplicam ficam fora do caminho.** Quem faz crochê não usa forno. Cada custo de produção (gás, energia, equipamento) é opcional e só aparece quando faz sentido.
3. **Computador primeiro, adapta no celular.** O caderno de produtos é um painel: cadastrar dezenas de matérias-primas e comparar produtos rende mais numa tela grande. No celular o mesmo painel se adapta (menu em gaveta, listas em cartões) para consultar e ajustar com uma mão: áreas de toque de pelo menos 44 px e campos de 16 px (para o iPhone não dar zoom). *(Mudou em 2026-12-04, na migração para o painel; até a v0.3 era "celular primeiro".)*
4. **Funciona sem internet.** Cozinha, ateliê e feira nem sempre têm sinal bom. Nenhuma função essencial depende de rede.
5. **Resposta imediata.** Cada número digitado atualiza o preço na hora. Não existe botão "Calcular".
6. **A pessoa informa, o app orienta.** Todos os dados (negócio, matérias-primas, produtos) são cadastrados pela própria pessoa. O app não sugere valores, não usa IA e não traz modelos prontos: cada campo tem um exemplo e uma dica com valor de referência, e cada fórmula aparece explicada. A pessoa aprende a precificar usando o app.
7. **Linguagem de quem produz, não do contador.** "Quanto você quer ganhar por mês", e não "pró-labore"; "quantas unidades rende", e não "lote econômico".
8. **Os dados são da pessoa.** Ficam no aparelho dela. Sem cadastro obrigatório ([ADR-0002](adr/0002-dados-locais-no-aparelho.md)).

## 5. Escopo

### Dentro do escopo

- Calcular o preço de um produto a partir de: matérias-primas (quanto se paga pelo pacote e quanto se usa), custos de produção opcionais (energia, gás, equipamento), embalagem, tempo de trabalho, custos fixos rateados, margem e taxas de venda.
- **Rendimento:** uma produção rende N unidades, e o preço sai por unidade e na forma de venda escolhida (dúzia, cento, quilo, fatia).
- **Cadastro feito pela pessoa:** negócio, matérias-primas e produtos. O primeiro uso começa vazio, com orientação.
- Ponto de equilíbrio e projeção mensal.
- Salvar automaticamente no aparelho.
- Compartilhar o resumo (WhatsApp, área de transferência).
- Instalar como app (PWA) e usar sem internet.

### Fora do escopo (por enquanto)

- Sugestão automática de produtos, matérias-primas, quantidades ou preços (por IA ou por modelos prontos). Os dados são sempre da pessoa.
- Revenda de produtos comprados prontos, sem transformação de matéria-prima.
- Precificação de serviços (manicure, aulas, consertos).
- Controle de estoque, pedidos, agenda de entregas.
- Emissão de nota fiscal e controle financeiro completo.
- Conta de usuário e sincronização em nuvem (ver [05-roadmap.md](05-roadmap.md), fase 4).
- Outros países, idiomas e moedas. O app é em português do Brasil, em reais, e considera MEI e informalidade.

### Mudança em relação à versão anterior desta visão

A primeira versão era sobre **bolo caseiro**, porque o público e os padrões vieram do protótipo (`prototipo/`). Esta versão deixa o protótipo de lado como definição de público e amplia para qualquer produção artesanal a partir de matéria-prima.

A estrutura da conta da v0.2 serve para qualquer produto (custo total, precificação por dentro, ponto de equilíbrio). O que ainda é de bolo:

- **Palavras na tela, nos documentos e no código:** "bolos na fornada", "lucro por bolo", `cakesPerBatch`.
- **Padrões iniciais:** de um bolo caseiro.
- **Forno como custo de produção fixo:** precisa virar opcional, ao lado de outros (energia de aparelhos, equipamento).
- **Rendimento só no forno:** hoje a matéria-prima é lançada por unidade e só o forno é dividido pela fornada. Para 50 brigadeiros ou 12 sabonetes, a pessoa precisa lançar a matéria-prima **da produção inteira** e dividir tudo pelo rendimento. Isso muda o modelo de cálculo e o caso de ouro, e pede atualização das regras de negócio e dos testes.

Na v0.3 essa adaptação foi feita: regras de negócio (RN-00), código, interface e documentos (BL-15). O primeiro uso vazio e guiado, sem o bolo de exemplo, fica para a fase 2 (BL-16).

## 6. Como vamos medir sucesso

| Métrica | Meta inicial |
|---|---|
| Tempo até o primeiro preço calculado com dados próprios | < 3 minutos |
| Nos testes, pessoas de pelo menos **3 áreas diferentes** (ex.: confeitaria, salgados, sabonete) precificam um produto sem ajuda | todas |
| Pessoas que voltam ao app na semana seguinte | > 30% |
| Pessoas que usam "Compartilhar resumo" | > 20% |
| Avaliação qualitativa: "agora sei quanto cobrar" | maioria das entrevistas |

> Sem servidor, as métricas de uso vêm de testes com pessoas reais e, se for o caso, de uma telemetria anônima e opcional decidida em ADR própria.

## 7. Glossário

| Termo | Significado no app |
|---|---|
| **Produto** | O que a pessoa vende: um bolo, um cento de coxinhas, um sabonete |
| **Matéria-prima** | O que é comprado e transformado: farinha, glicerina, linha, essência. Tem preço de pacote e quantidade usada por produção |
| **Produção (lote)** | Uma rodada de fabricação: uma fornada, uma panela, uma forma de sabonete |
| **Rendimento** | Quantas unidades uma produção rende: 1 bolo, 50 brigadeiros, 12 sabonetes |
| **Forma de venda** | Como o produto é vendido: unidade, dúzia, cento, quilo ou fatia |
| **Custos de produção** | Gastos para produzir além da matéria-prima: energia, gás, uso de equipamento. Opcionais, conforme o produto |
| **Custo total unitário** | Tudo o que uma unidade custa: matéria-prima, custos de produção, embalagem, mão de obra e a parte dos custos fixos |
| **Precificação por dentro** | Preço = custo ÷ (1 − margem − taxa). Garante que a margem é sobre o **preço final**, não sobre o custo |
| **Markup** | Preço ÷ custo. Quantas vezes o preço é maior que o custo |
| **Margem de contribuição** | Preço − custos variáveis. Quanto cada unidade vendida "sobra" para pagar os custos fixos |
| **Ponto de equilíbrio** | Quantas unidades por mês pagam todos os custos fixos. Acima disso, cada unidade vendida dá lucro |
| **Custos fixos** | Despesas mensais que existem com ou sem venda: MEI, internet, água, aluguel |
