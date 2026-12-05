# 02 · Regras de Negócio e Fórmulas

Fonte da verdade: [`src/core/pricing.js`](../src/core/pricing.js). Testes: [`tests/pricing.test.js`](../tests/pricing.test.js).
**Se uma regra mudar, mude o código, o teste e este documento juntos.**

As regras valem para **qualquer produto feito a partir de matéria-prima** (ver [01-visao-produto.md](01-visao-produto.md)). Nada aqui é específico de bolo: o bolo de laranja é só o exemplo do caso de ouro.

## RN-00 · Produção, rendimento e unidade de venda

Tudo gira em torno de **uma produção**: uma fornada, uma panela, uma forma de sabonete.

```
rendimento = quantas unidades de venda uma produção rende     (número > 0; aceita fração, ex.: 2,5 kg)
```

- **Unidade de venda:** `unidade`, `fatia`, `pedaço`, `pote`, `dúzia`, `cento` ou `kg` (`SALE_UNITS` em pricing.js). É só o nome: a conta é a mesma para todas.
- **Lançado por produção e dividido pelo rendimento:** matéria-prima (RN-01), forno ou fogão (RN-02), aparelhos elétricos (RN-03) e tempo de trabalho (RN-05).
- **Lançado direto por unidade de venda:** embalagem (RN-04).
- **Por mês, em unidades de venda:** volume estimado (RN-06), ponto de equilíbrio (RN-10) e projeção (RN-11).
- O preço sugerido, o lucro e o custo total são **por unidade de venda**. Quem vende coxinha por cento e produz 200 informa rendimento 2 e unidade `cento`.
- Rendimento inválido, zero ou negativo vira 1.

> Até a v0.2 o modelo era de bolo: ingredientes, batedeira e mão de obra eram lançados **por bolo**, e só o forno era dividido pelos "bolos na fornada". O formato salvo v1 é migrado para a v2 com rendimento 1 e o tempo de forno dividido pela fornada antiga, o que mantém o preço igual (`migrateV1toV2` em storage.js, com teste).

## RN-01 · Matéria-prima

```
custo_matéria_prima      = (preço_pacote ÷ qtd_pacote) × qtd_usada_na_produção
matéria_prima_produção   = Σ custo_matéria_prima
matéria_prima_unitária   = matéria_prima_produção ÷ rendimento
```

- `qtd_pacote` e `qtd_usada` estão **na mesma unidade** (g, ml ou un). Ainda não há conversão (ver BL-07).
- Se `qtd_pacote = 0`, o custo da matéria-prima é 0 (não dá erro).
- O produto precisa ter **pelo menos 1 matéria-prima**.

## RN-02 · Forno ou fogão (gás, elétrico ou não usa)

Opcional: produtos que não vão ao fogo (crochê, sabonete de processo a frio) escolhem **"Não uso"**, e o custo é 0. Os minutos são o tempo ligado **na produção inteira**.

**A gás (padrão):**
```
preço_kg        = preço_botijão ÷ 13          (botijão P13)
custo_hora      = preço_kg × consumo_kg_h
custo_produção  = custo_hora × (minutos ÷ 60)
custo_unitário  = custo_produção ÷ rendimento
```
Consumo de referência de um forno doméstico: 0,15 kg/h. Uma boca de fogão gasta valores parecidos; quem quiser pode ajustar.

**Elétrico:**
```
kWh_produção    = watts × (minutos ÷ 60) ÷ 1000
custo_produção  = kWh_produção × tarifa_kWh
custo_unitário  = custo_produção ÷ rendimento
```
A potência nominal é o pior caso. Com o termostato ligando e desligando, o consumo real costuma ser menor, e a interface avisa isso.

> Até a v0.1 (protótipo) o forno elétrico era lançado como "energia", sem dividir pela fornada (BL-05, corrigido na v0.2).

## RN-03 · Aparelhos elétricos (batedeira, liquidificador, máquina de costura…)

```
kWh             = watts × (minutos_na_produção ÷ 60) ÷ 1000
custo_unitário  = kWh × tarifa_kWh ÷ rendimento
```

A mesma `tarifa_kWh` vale para o forno ou fogão elétrico.

## RN-04 · Embalagem

Valor direto, em R$ **por unidade de venda** (caixa, pote, saquinho, etiqueta). Não divide pelo rendimento.

## RN-05 · Mão de obra

```
valor_hora      = ganho_mensal_desejado ÷ horas_trabalhadas_mês      (horas ≥ 1)
custo_produção  = valor_hora × (minutos_ativos_na_produção ÷ 60)
custo_unitário  = custo_produção ÷ rendimento
```

- "Tempo ativo" é o tempo de mão na massa. O tempo em que o produto fica no forno, secando ou descansando não entra.

## RN-06 · Custos fixos

```
custo_fixo_unitário = despesas_fixas_mensais ÷ volume_estimado_mês   (em unidades de venda; inteiro ≥ 1)
```

- Numa **outra forma de venda** do mesmo produto (RN-18), o volume é convertido para a nova unidade e pode ser fracionado (`exactVolume`): 100 unidades por mês = 8,33 dúzias. Assim cada produção continua carregando o mesmo custo fixo.

## RN-07 · Custo total unitário

```
custo_total = matéria_prima + forno_ou_fogão + aparelhos + embalagem + mão_de_obra + custo_fixo_unitário
```

Tudo por unidade de venda.

## RN-08 · Preço sugerido (precificação por dentro)

```
divisor      = 1 − (margem% + taxa%) ÷ 100
se divisor ≤ 0,05 → divisor = 0,05 e mostra aviso   (com tolerância de 1e-9: 1 − 0,95 não dá 0,05 exato em ponto flutuante)
preço_exato  = custo_total ÷ divisor
preço_final  = arredondar ? teto(preço_exato) : preço_exato
```

- A margem pedida é sobre o **preço final**. Com 30% de margem e 15% de taxa, o divisor é 0,55.
- O arredondamento é sempre **para cima**, para o real inteiro seguinte (R$ 38,83 → R$ 39,00).

## RN-09 · Resultados derivados (sobre o preço praticado)

```
valor_taxa        = preço_final × taxa%
lucro_líquido     = preço_final − custo_total − valor_taxa
lucro_real%       = lucro_líquido ÷ preço_final
markup            = preço_final ÷ custo_total
```

Se houver arredondamento, `lucro_real%` fica **acima** da margem pedida.

## RN-10 · Ponto de equilíbrio

```
custo_variável_unit = matéria_prima + forno_ou_fogão + aparelhos + embalagem + mão_de_obra + valor_taxa
margem_contribuição = preço_final − custo_variável_unit
ponto_equilíbrio    = teto(despesas_fixas_mensais ÷ margem_contribuição)
```

- Se `margem_contribuição ≤ 0`, o ponto de equilíbrio **não existe**: a tela explica que, com esse preço, vender mais só aumenta o prejuízo.
- A mão de obra conta como **custo variável**, porque é o pagamento por unidade produzida.
- O resultado é em unidades de venda por mês (ex.: "21 unidades", "8 centos", "15 kg").

## RN-11 · Projeção mensal

```
faturamento_bruto = preço_final × volume_estimado
ganho_total       = (lucro_líquido + mão_de_obra) × volume_estimado
```

- ⚠️ O "ganho total" considera que **todas** as horas de mão de obra foram vendidas. O app não confere se `volume × tempo_ativo` cabe nas `horas_trabalhadas_mês` (BL-06).

## RN-12 · Composição do preço

Sete fatias, cuja soma é igual ao preço final: Matéria-Prima, Gás e Energia, Embalagem, Mão de Obra, Custos Fixos, Taxas de Venda, Lucro Líquido (mínimo 0 no gráfico).

Se o lucro for negativo (`isLoss`), a legenda, o card e a barra mobile mostram **"Prejuízo"** em rosa, com o valor negativo. Com os limites atuais (margem ≤ 80%, divisor ≥ 0,05) isso não deve acontecer; a proteção existe para quando as regras mudarem.

## Cenário padrão (caso de ouro dos testes)

Bolo de Laranja Caseiro, médio, aro 22 cm. **Uma produção rende 1 unidade**, então os valores por produção e por unidade são iguais. Os números são os mesmos desde a v0.1.

| Item | Valor |
|---|---|
| Matéria-prima | R$ 9,50 |
| Gás (R$ 117 · 0,15 kg/h · 50 min ÷ 1) | R$ 1,13 |
| Energia (600 W · 6 min · R$ 0,95) | R$ 0,06 |
| Embalagem | R$ 2,50 |
| Mão de obra (R$ 2.640 ÷ 120 h = R$ 22/h · 30 min) | R$ 11,00 |
| Custos fixos (R$ 300 ÷ 100 unidades) | R$ 3,00 |
| **Custo total** | **R$ 27,18** |
| Margem 30%, taxa 0% → **preço** | **R$ 38,82** |
| Lucro líquido | R$ 11,65 (30,0%) |
| Markup | 1,43× |
| Margem de contribuição | R$ 14,65 |
| **Ponto de equilíbrio** | **21 unidades/mês** |
| Faturamento (100 unidades) | R$ 3.882,43 |
| Ganho total (salário + lucro) | R$ 2.264,73 |

Os testes também conferem um caso com rendimento maior que 1 (brigadeiro, 50 unidades por panela) e que dobrar a produção e o rendimento juntos não muda o preço.

> O HTML do protótipo traz "12 bolos" e "R$ 3.805,00" escritos como texto inicial. Esses valores estão **desatualizados** (BL-09, corrigido: o app novo começa com "—" e o JS preenche).

## Caderno de produtos (v0.4)

Com vários produtos, os dados do **negócio** (ganho mensal, horas, custos fixos, botijão, tarifa) e as **matérias-primas** (preço e tamanho do pacote) ficam num cadastro só e valem para todos os produtos. `src/core/catalog.js` monta, para cada produto, a mesma entrada de `calculatePricing`; as fórmulas RN-00 a RN-12 não mudam. O caso de ouro montado pelo caderno dá o mesmo R$ 38,82 · 21 por mês (`tests/catalog.test.js`).

- **Unidades (RF-05):** o pacote pode estar em g, kg, ml, L, un ou dúzia, e o uso em qualquer unidade da mesma base (kg e g; L e ml; dúzia e un). A conta é feita na unidade base. Unidade incompatível (pacote em kg, uso em un) é apontada como pendência e o item conta 0.
- **RN-13 · Sem matéria-prima repetida:** não pode haver duas com o mesmo nome (sem diferença de maiúsculas e espaços) na mesma unidade base. "Farinha" em kg e "Farinha" em un são diferentes.
- **RN-14 · Excluir matéria-prima em uso:** pede confirmação e lista os produtos afetados. Ao confirmar, ela sai do cadastro e da composição desses produtos (dá para desfazer logo em seguida).
- **RN-15 · Campo vazio não é zero:** campo obrigatório vazio não entra como 0; o app lista o que falta e só mostra o preço quando a lista está vazia. Zero digitado é resposta válida. São obrigatórios: ganho mensal, horas por mês (≥ 1), custos fixos (pode ser 0), nome, rendimento (> 0), pelo menos uma matéria-prima com preço, tamanho e quantidade usada, tempo de trabalho, volume mensal (≥ 1). Só quando usados: tempo e consumo/potência do forno ou fogão, preço do botijão (gás), tarifa (forno elétrico ou aparelhos). Opcionais (vazio = 0): aparelhos, embalagem.
- **RN-16 · Previsão do mês (tela Início):** soma só os produtos completos. Faturamento = Σ preço × volume. Cada produto deixa a sua margem de contribuição (preço − matéria-prima, gás e energia, embalagem, taxas e seu trabalho) × volume; os **custos fixos do mês saem uma vez só**, do total. Lucro do negócio = Σ margens de contribuição − custos fixos; "fica para você" = lucro + Σ seu trabalho × volume; custos = faturamento − fica para você. "Custos fixos cobertos" = Σ margens ÷ custos fixos, até 100%. Com um produto só, a previsão bate com a projeção da ficha (caso de ouro: R$ 3.882,43 de faturamento e R$ 2.264,73 para você). Os preços **não** mudam: cada produto continua com o rateio próprio de RN-06; preço pelo mix exige uma ADR (fase 3). `monthlyForecast`, `productLeftovers` e `attentionItems` em `src/core/catalog.js`.
- **RN-17 · Tela do ponto de equilíbrio (por produto):** usa os números de RN-10 sobre o preço praticado. Para uma quantidade `q` vendida no mês:
  ```
  vendas(q)        = preço_final × q
  gastos(q)        = custo_variável_unit × q + despesas_fixas_mensais
  resultado(q)     = vendas(q) − gastos(q)          (lucro se > 0, prejuízo se < 0)
  fica_para_você(q) = resultado(q) + mão_de_obra × q
  ```
  - O ponto de equilíbrio é onde `vendas = gastos`; a tela mostra o número inteiro de RN-10 (arredondado para cima) e o quanto ele dá em vendas.
  - "Cada unidade a mais deixa" = margem de contribuição.
  - **Folga** = volume previsto − ponto de equilíbrio (negativa = quanto falta vender); o medidor mostra previsto ÷ ponto de equilíbrio, até 100%.
  - Com `q` igual ao volume previsto, `resultado` é o lucro do negócio e `fica_para_você` bate com a projeção (RN-11) e com a previsão do Início (RN-16): caso de ouro, R$ 1.164,73 e R$ 2.264,73.
  - Sem custos fixos, o ponto de equilíbrio é 0: qualquer venda já dá lucro.
  - O **simulador** ("E se eu vender…") só muda `q` na tela; não altera o produto nem o volume previsto.
  - O gráfico desenha `vendas(q)` e `gastos(q)` de 0 até um número redondo um pouco acima do maior entre previsto, ponto de equilíbrio e simulação. A área entre as linhas antes do cruzamento é o prejuízo; depois, o lucro. Funções em `src/core/breakeven.js` (`monthAt`, `breakEvenSummary`, `breakEvenChart`, `breakEvenTable`).
  - O ponto de equilíbrio de **vários produtos juntos** (mix) continua pendente (RF-20, pede ADR).
- **RN-18 · Outras formas de venda do mesmo produto:** o bolo inteiro ou em fatias, o salgado por unidade ou por cento, o sabonete em barra ou em pedaços. É **a mesma produção**, dividida de outro jeito; cada forma informa:
  - quantas unidades dessa forma saem de uma produção (obrigatório; entre unidade, dúzia e cento o app já sugere a conta: 100 unidades = 8,33 dúzias = 1 cento);
  - a embalagem por unidade dessa forma (opcional; **troca** a embalagem do produto);
  - o tempo a mais por produção para cortar, separar e embalar (opcional; **soma** ao tempo de trabalho do produto);
  - quanto a pessoa cobra (opcional, só para conferir).

  A conta é a de sempre (RN-00 a RN-12), com o rendimento, a embalagem e o tempo da forma, a mesma margem e taxa do produto e os custos fixos por produção (RN-06):
  ```
  vendas_por_produção  = preço_da_forma × rendimento_da_forma
  lucro_por_produção   = lucro_unitário_da_forma × rendimento_da_forma
  diferença            = vendas_por_produção(forma) − vendas_por_produção(produto)
  custo_a_mais         = custo_total_da_forma × rendimento_da_forma − custo_total × rendimento   (embalagem e tempo a mais)
  ```
  - Sem embalagem nem tempo a mais diferentes, as fatias somam exatamente o preço do bolo inteiro (testado).
  - Caso de ouro em 12 fatias, com embalagem de R$ 0,50 por fatia e 10 minutos a mais: **R$ 4,09 por fatia**; uma produção vende R$ 49,06 em fatias contra R$ 38,82 inteira.
  - **Conferir o preço cobrado:** `taxa = preço × taxa_de_venda`, `lucro = preço − custo_total − taxa`, margem = lucro ÷ preço. Prejuízo aparece com o **preço mínimo** `custo_total ÷ (1 − taxa_de_venda)`.
  - O ponto de equilíbrio da forma diz quantas unidades dela pagariam os custos fixos **se o produto fosse vendido só assim**.
  - A forma só tem preço quando o produto está completo. A previsão do mês (RN-16) e a tela do ponto de equilíbrio continuam usando a forma principal e o volume do produto.
  - Funções em `src/core/catalog.js`: `emptySaleForm`, `suggestedFormYield`, `saleFormIssues`, `buildSaleFormInput`, `checkPrice`, `compareSaleForm`, `priceSaleForms`. Testes em `tests/saleforms.test.js`.
- **Padrões do negócio:** margem e taxa de um produto novo partem dos padrões do negócio (30% e 0%); depois, cada produto tem a sua.

## Valores padrão e limites

> Desde a v0.4 o app começa vazio (RF-14, decisão Q1): estes valores são o caso de ouro dos testes (`DEFAULT_INPUT`) e as referências que aparecem nas dicas. Só margem (30%) e taxa (0%) vêm preenchidas, como padrão do negócio.

| Campo | Padrão | Mín. | Máx. |
|---|---|---|---|
| Rendimento | 1 | > 0 | — |
| Unidade de venda | unidade | | |
| Forno ou fogão | gás | | (gás, elétrico, não uso) |
| Botijão P13 | R$ 117,00 | 0 | — |
| Consumo do forno a gás | 0,15 kg/h | 0 | — |
| Potência do forno/fogão elétrico | 2.000 W | 0 | — |
| Tempo ligado na produção | 50 min | 0 | — |
| Potência dos aparelhos | 600 W | 0 | — |
| Tempo de uso dos aparelhos na produção | 6 min | 0 | — |
| Tarifa | R$ 0,95/kWh | 0 | — |
| Embalagem | R$ 2,50 | 0 | — |
| Ganho mensal | R$ 2.640 | 0 | — |
| Horas/mês | 120 | 1 | — |
| Tempo ativo na produção | 30 min | 0 | — |
| Custos fixos/mês | R$ 300 | 0 | — |
| Volume/mês (unidades de venda) | 100 | 1 | — |
| Margem | 30% | 0 | 80 (campo e slider; `LIMITS` em pricing.js) |
| Taxa de venda | 0% | 0 | 50 (campo e slider) |
| Atalhos de taxa | Pix 0% · Maquininha 4% · iFood 15% · App + entrega 27% | | |
