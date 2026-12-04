# 02 · Regras de Negócio e Fórmulas

Fonte da verdade: [`src/core/pricing.js`](../src/core/pricing.js). Testes: [`tests/pricing.test.js`](../tests/pricing.test.js).
**Se uma regra mudar, mude o código, o teste e este documento juntos.**

## RN-01 · Ingredientes

```
custo_ingrediente = (preço_pacote ÷ qtd_pacote) × qtd_usada
subtotal_ingredientes = Σ custo_ingrediente
```

- `qtd_pacote` e `qtd_usada` estão **na mesma unidade** (g, ml ou un). Ainda não há conversão (ver BL-07).
- Se `qtd_pacote = 0`, o custo do ingrediente é 0 (não dá erro).
- A receita precisa ter **pelo menos 1 ingrediente**.

## RN-02 · Gás de cozinha

```
preço_kg     = preço_botijão ÷ 13          (botijão P13)
custo_hora   = preço_kg × consumo_kg_h
custo_gás    = custo_hora × (minutos_forno ÷ 60) ÷ bolos_na_fornada
```

- `bolos_na_fornada` é inteiro ≥ 1.
- Consumo de referência de um forno doméstico: 0,15 kg/h.

## RN-03 · Energia elétrica

```
kWh          = watts × (minutos ÷ 60) ÷ 1000
custo_energia = kWh × tarifa_kWh
```

- ⚠️ **No protótipo a energia NÃO é dividida pelos bolos da fornada**, e o gás é. Quem usa forno elétrico paga o forno inteiro em cada bolo. Isso está no backlog (BL-05).

## RN-04 · Embalagem

Valor direto, em R$ por bolo (forma, tampa e etiqueta).

## RN-05 · Mão de obra

```
valor_hora     = ganho_mensal_desejado ÷ horas_trabalhadas_mês      (horas ≥ 1)
custo_mão_obra = valor_hora × (minutos_ativos_por_bolo ÷ 60)
```

- "Tempo ativo" é o tempo de mão na massa. O tempo de forno não entra.

## RN-06 · Custos fixos

```
custo_fixo_unitário = despesas_fixas_mensais ÷ volume_estimado_mês   (volume inteiro ≥ 1)
```

## RN-07 · Custo total unitário

```
custo_total = ingredientes + gás + energia + embalagem + mão_de_obra + custo_fixo_unitário
```

## RN-08 · Preço sugerido (precificação por dentro)

```
divisor      = 1 − (margem% + taxa%) ÷ 100
se divisor ≤ 0,05 → divisor = 0,05 e mostra aviso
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
custo_variável_unit = ingredientes + gás + energia + embalagem + mão_de_obra + valor_taxa
margem_contribuição = preço_final − custo_variável_unit
ponto_equilíbrio    = teto(despesas_fixas_mensais ÷ margem_contribuição)
```

- Se `margem_contribuição ≤ 0`, o ponto de equilíbrio **não existe** (a UI mostra "N/A" e um aviso).
- A mão de obra conta como **custo variável**, porque é o pagamento por bolo produzido.

## RN-11 · Projeção mensal

```
faturamento_bruto = preço_final × volume_estimado
ganho_total       = (lucro_líquido + mão_de_obra) × volume_estimado
```

- ⚠️ O "ganho total" considera que **todas** as horas de mão de obra foram vendidas. O app não confere se `volume × tempo_ativo` cabe nas `horas_trabalhadas_mês` (BL-06).

## RN-12 · Composição do preço

Sete fatias, cuja soma é igual ao preço final: Ingredientes, Gás e Energia, Embalagem, Mão de Obra, Custos Fixos, Taxas de Venda, Lucro Líquido (mínimo 0 no gráfico).

## Cenário padrão (caso de ouro dos testes)

Bolo de Laranja Caseiro, médio, aro 22 cm.

| Item | Valor |
|---|---|
| Ingredientes | R$ 9,50 |
| Gás (R$ 117 · 0,15 kg/h · 50 min · 1 bolo) | R$ 1,13 |
| Energia (600 W · 6 min · R$ 0,95) | R$ 0,06 |
| Embalagem | R$ 2,50 |
| Mão de obra (R$ 2.640 ÷ 120 h = R$ 22/h · 30 min) | R$ 11,00 |
| Custos fixos (R$ 300 ÷ 100 bolos) | R$ 3,00 |
| **Custo total** | **R$ 27,18** |
| Margem 30%, taxa 0% → **preço** | **R$ 38,82** |
| Lucro líquido | R$ 11,65 (30,0%) |
| Markup | 1,43× |
| Margem de contribuição | R$ 14,65 |
| **Ponto de equilíbrio** | **21 bolos/mês** |
| Faturamento (100 bolos) | R$ 3.882,43 |
| Ganho total (salário + lucro) | R$ 2.264,73 |

> O HTML do protótipo traz "12 bolos" e "R$ 3.805,00" escritos como texto inicial. Esses valores estão **desatualizados** e o JS os substitui ao carregar (BL-09).

## Valores padrão e limites

| Campo | Padrão | Mín. | Máx. |
|---|---|---|---|
| Botijão P13 | R$ 117,00 | 0 | — |
| Consumo do forno | 0,15 kg/h | 0 | — |
| Tempo de forno | 50 min | 0 | — |
| Bolos na fornada | 1 | 1 | — |
| Potência | 600 W | 0 | — |
| Tempo de uso | 6 min | 0 | — |
| Tarifa | R$ 0,95/kWh | 0 | — |
| Embalagem | R$ 2,50 | 0 | — |
| Ganho mensal | R$ 2.640 | 0 | — |
| Horas/mês | 120 | 1 | — |
| Tempo ativo/bolo | 30 min | 0 | — |
| Custos fixos/mês | R$ 300 | 0 | — |
| Volume/mês | 100 | 1 | — |
| Margem | 30% | 0 | 85 (campo) / 80 (slider) ⚠️ |
| Taxa de venda | 0% | 0 | 50 (campo) / 40 (slider) |
| Atalhos de taxa | Pix 0% · Maquininha 4% · iFood 15% · App + entrega 27% | | |
