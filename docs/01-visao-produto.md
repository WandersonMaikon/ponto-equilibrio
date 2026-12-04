# 01 · Visão do Produto

> **Ponto Equilíbrio**: saber o preço certo de um bolo em 2 minutos, pelo celular, sem planilha.

## 1. Problema

Quem faz bolo em casa para vender geralmente decide o preço de um destes jeitos:

- **copia o preço da concorrência**, sem saber se cobre os próprios custos;
- **multiplica o custo dos ingredientes por 2 ou 3**, e esquece gás, energia, embalagem, taxa da maquininha e, acima de tudo, **o próprio tempo**;
- **usa uma planilha** que dá trabalho para manter e não abre bem no celular.

O resultado é vender muito e ganhar pouco, ou trabalhar de graça sem perceber. O que falta não é fazer conta: falta **visibilidade** de para onde vai cada real cobrado.

## 2. Para quem

### Persona principal: Marta, 42 anos, confeiteira caseira

- Vende bolos caseiros e de festa por WhatsApp e Instagram, às vezes pelo iFood.
- É MEI ou está pensando em formalizar.
- Usa **só o celular** e não tem computador em casa.
- Sabe quanto paga em cada ingrediente, mas nunca calculou o valor da própria hora.
- O que ela pensa: *"Todo mundo diz que meu bolo está barato, mas tenho medo de subir o preço e perder cliente."*

### Persona secundária: Lucas, 28 anos, começando a vender

- Quer transformar um hobby em renda extra.
- Precisa saber **quantos bolos por mês** tem de vender para valer a pena: o ponto de equilíbrio.

## 3. Proposta de valor

| A pessoa quer… | O app entrega… |
|---|---|
| Saber quanto cobrar | **Preço sugerido** calculado "por dentro", que garante a margem real mesmo com taxas |
| Entender se compensa | **Lucro líquido por bolo** e **ponto de equilíbrio** mensal |
| Valorizar o próprio trabalho | **Mão de obra** como custo, a partir do ganho mensal que ela quer ter |
| Não esquecer nenhum custo | Gás, energia, embalagem e custos fixos rateados, com padrões realistas |
| Explicar o preço ao cliente | **Composição visual** do preço e um resumo pronto para compartilhar |

## 4. Princípios do produto

1. **Celular primeiro.** Cada tela é pensada para uma mão e um polegar. Áreas de toque de pelo menos 44 px e campos de 16 px (para o iPhone não dar zoom).
2. **Funciona sem internet.** Uma cozinha nem sempre tem sinal bom. Nenhuma função essencial depende de rede.
3. **Resposta imediata.** Cada número digitado atualiza o preço na hora. Não existe botão "Calcular".
4. **Padrões que ensinam.** Os valores iniciais são realistas e cada fórmula aparece em uma dica. A pessoa aprende a precificar usando o app.
5. **Linguagem da cozinha, não do contador.** "Quanto você quer ganhar por mês", e não "pró-labore"; "bolos na fornada", e não "lote".
6. **Os dados são da pessoa.** Ficam no aparelho dela. Sem cadastro obrigatório.

## 5. Escopo

### Dentro do escopo (MVP)

- Calcular o preço de **uma receita por vez** com ingredientes, gás, energia, embalagem, mão de obra, custos fixos, margem e taxas.
- Ponto de equilíbrio e projeção mensal.
- Salvar automaticamente no aparelho.
- Compartilhar o resumo (WhatsApp, área de transferência).
- Instalar como app (PWA) e usar sem internet.

### Fora do escopo (por enquanto)

- Controle de estoque, pedidos, agenda de entregas.
- Emissão de nota fiscal e controle financeiro completo.
- Conta de usuário e sincronização em nuvem (ver [05-roadmap.md](05-roadmap.md), fase 4).
- Produtos que não sejam bolo (o modelo já permite, mas a linguagem e os padrões são de bolo).

## 6. Como vamos medir sucesso

| Métrica | Meta inicial |
|---|---|
| Tempo até o primeiro preço calculado com dados próprios | < 3 minutos |
| Pessoas que voltam ao app na semana seguinte | > 30% |
| Pessoas que usam "Compartilhar resumo" | > 20% |
| Avaliação qualitativa: "agora sei quanto cobrar" | maioria das entrevistas |

> Sem servidor, as métricas de uso vêm de testes com usuárias reais e, se for o caso, de uma telemetria anônima e opcional decidida em ADR própria.

## 7. Glossário

| Termo | Significado no app |
|---|---|
| **Custo total unitário** | Tudo o que um bolo custa: ingredientes, gás, energia, embalagem, mão de obra e a parte dos custos fixos |
| **Precificação por dentro** | Preço = custo ÷ (1 − margem − taxa). Garante que a margem é sobre o **preço final**, não sobre o custo |
| **Markup** | Preço ÷ custo. Quantas vezes o preço é maior que o custo |
| **Margem de contribuição** | Preço − custos variáveis. Quanto cada bolo "sobra" para pagar os custos fixos |
| **Ponto de equilíbrio** | Quantos bolos por mês pagam todos os custos fixos. Acima disso, cada bolo vendido é lucro |
| **Custos fixos** | Despesas mensais que existem com ou sem venda: MEI, internet, água, aluguel |
