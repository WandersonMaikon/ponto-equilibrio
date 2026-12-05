# 04 · Design System

Painel administrativo claro e neutro (v0.4). Pensado primeiro para o computador; no celular ele se adapta. O protótipo serviu só para extrair a proposta: o visual é outro.

Tudo vive em `src/app/styles.css` (tokens no `@theme` do Tailwind 4 e componentes base) e em `src/app/components/ui.jsx`.

## Princípios

1. **Neutro e calmo.** Fundo cinza muito claro, cartões brancos, bordas finas. Cor só onde informa.
2. **Uma cor de destaque.** Índigo (`accent`) para a ação principal, o item ativo do menu e o foco. Nada mais é colorido por enfeite.
3. **Números são o conteúdo.** Algarismos tabulares (`.tabular`), preço grande, rótulos pequenos e cinza.
4. **O painel conta o que falta.** Campo vazio não vira zero: em vez de um preço errado, a lista do que falta, com atalho para cada campo.

## Ícone

Balança com o travessão nivelado (o equilíbrio entre custo e preço), branca sobre o `accent-600`. Vale para o app instalado, o favicon e o cabeçalho do painel. Versão *maskable* com o desenho dentro da área segura; a do iPhone (180 px) é quadrada e sem transparência. Para mudar, edite a geometria em `scripts/gerar-icones.py` e rode `python scripts/gerar-icones.py public/icons`.

## Tipografia

Uma família só: **Inter** variável (OFL), servida pelo próprio app.

| Uso | Tamanho / peso |
|---|---|
| Título da página | `text-2xl` semibold, `tracking-tight` |
| Título de cartão | 15 px semibold |
| Texto, campos | 14 px (`text-sm`); **16 px em tela de toque** |
| Rótulo de campo | 13 px medium, `zinc-700` |
| Dica | 12 px, `zinc-500` |
| Preço sugerido | `text-4xl` semibold |

## Cores

| Papel | Token | Hex |
|---|---|---|
| Fundo da página | `zinc-50` | `#fafafa` |
| Superfície (cartões, barra lateral) | `white` | `#ffffff` |
| Borda | `zinc-200` (campos: `zinc-300`) | `#e4e4e7` |
| Texto principal | `zinc-900` | `#18181b` |
| Texto secundário | `zinc-500` / `zinc-600` | |
| **Destaque** | `accent-600` (hover `accent-700`, fundo `accent-50`) | `#4f46e5` |
| Sucesso (selo "Completo") | `emerald-50/700` | |
| Atenção (falta dado) | `amber-50/600/800` | |
| Erro, prejuízo, excluir | `red-50/600/700` | |

Estado nunca é só cor: os selos têm ícone e texto.

### Composição do preço (gráfico)

Barra segmentada fina (8 px, pontas arredondadas, 2 px de espaço entre partes) + tabela com nome, R$ e %. A cor segue a parte, em ordem fixa; a paleta é categórica e foi validada (separação para daltonismo ΔE ≥ 11,8 entre vizinhas). Como quatro cores ficam abaixo de 3:1 sobre o branco, os valores aparecem sempre em texto na tabela ao lado.

| Parte | Token | Hex |
|---|---|---|
| Matéria-prima | `series-1` | `#257de0` |
| Gás e energia | `series-2` | `#f47230` |
| Embalagem | `series-3` | `#00b894` |
| Seu trabalho | `series-4` | `#f2a600` |
| Custos fixos | `series-5` | `#ee7fac` |
| Taxas de venda | `series-6` | `#008a17` |
| Lucro | `series-7` | `#6a4ce2` |

### Tela Início (painel)

Pensada para quem tem pouca intimidade com tecnologia: poucos números, rótulos curtos em palavras do dia a dia ("Vendas no mês", "Gastos no mês") e a explicação em texto embaixo de cada número, com letra de pelo menos 13 px.

- **Previsão do mês:** o único cartão escuro do app (`zinc-900` com brilho `accent` desfocado, sem sombra, no mesmo plano dos outros). "Fica para você" em ≥ 44 px. Abaixo, três quadros com rótulo de uma linha, valor e explicação, para os valores ficarem alinhados: vendas, gastos e lucro do negócio (verde, ou vermelho se negativo, com a margem). Um medidor (`role="meter"`) mostra quanto as vendas já pagam dos custos fixos. Sem produto completo, mostra a pergunta e o atalho "Completar produto". No celular, rótulo e valor ficam na mesma linha.
- **Precisa da sua atenção:** até 6 itens (prejuízo, preço no mínimo, dado faltando, matéria-prima sem preço), cada um com selo e link. Vazio, mostra "Tudo em dia" centralizado na altura do cartão e explica que os avisos aparecem ali.
- **Números rápidos:** 3 cartões (produtos, sua hora vale, margem real média), na mesma grade de 3 colunas e com o mesmo espaço de 24 px do resto da tela; cada ícone tem um sentido só (caixa, relógio, porcentagem).
- **Quanto cada produto deixa no mês:** barras horizontais ordenadas, numa cor só (`accent-600`), com o valor em texto na ponta; a largura vem do core (`barPct`).
- **Para onde vai o preço:** barra segmentada alta (28 px, cantos de 4 px, 2 px entre partes) com o % escrito dentro quando cabe (≥ 11%) e legenda com R$; texto branco sobre `series-1/6/7` e `zinc-950` sobre as outras. Com mais de um produto completo, escolhe-se o produto numa lista.

### Ficha do produto: outras formas de venda

Cartão "Outras formas de venda", depois de "Venda", com exemplos de vários tipos de produto. Vazio, explica em uma frase o que faz e oferece "Adicionar forma de venda".

- Cada forma é um quadro com título ("Em fatias") e o botão "Tirar", que tem Desfazer. Quatro campos: "Uma produção rende" (número e unidade), "Embalagem por fatia", "Tempo a mais por produção" e "Quanto você cobra por fatia" (opcional).
- Embaixo, sobre fundo cinza-claro: preço sugerido em letras grandes, custo e lucro; a tabela "Uma produção vendida…" compara as fatias com o produto inteiro, seguida de uma frase com a diferença ("vende R$ 10,24 a mais"); a conferência do preço cobrado em verde com ✓ (lucro) ou vermelho com ⚠ e o preço mínimo (prejuízo); o ponto de equilíbrio se vendesse só assim.
- O painel de resultado mostra o preço de cada forma logo abaixo do preço principal, e a lista de produtos mostra "Em fatias: R$ 4,09/fatia" embaixo do nome.

### Tela Ponto de equilíbrio

Item próprio no menu (ícone de balança), entre Matérias-primas e Negócio. A ficha do produto mostra o número em destaque e o link "Ver gráfico e simular".

- **Resposta:** cartão escuro, igual ao do Início. "Para não ter prejuízo, venda pelo menos" e o número em ≥ 44 px ("21 unidades por mês"), com quanto isso dá em vendas e quanto cada unidade a mais deixa. Três quadros: preço de venda, gasto por unidade e custos fixos do mês. Um medidor compara o previsto com o necessário ("79 unidades a mais" em verde, ou "faltam 9" em vermelho).
- **E se eu vender…:** campo de quantidade com botões − e + (44 px no toque), vendas, gastos, resultado (lucro em verde ou prejuízo em vermelho, sempre com ícone e texto, no mesmo tamanho dos outros valores) e quanto fica para você. "Voltar ao previsto" aparece quando a quantidade muda.
- **Vendas e gastos no mês:** gráfico de duas linhas (vendas em `series-1`, gastos em `series-2`, 3 px) com legenda acima e um eixo só (R$). Área entre as linhas em vermelho claro antes do cruzamento e verde claro depois, com as palavras "Prejuízo" e "Lucro". O ponto de equilíbrio é um ponto escuro com anel branco e rótulo; o previsto é uma linha tracejada cinza e a simulação, uma linha `accent-600`, com rótulos no alto (o da simulação sobe uma linha quando os dois ficam perto). As posições vêm do core em % de um `viewBox` 0–100, com `vector-effect: non-scaling-stroke`. "Ver em tabela" troca o gráfico por uma tabela com algumas quantidades, o ponto de equilíbrio e o previsto; para leitor de tela, o gráfico tem um resumo em texto.

## Forma e espaço

| Token | Uso |
|---|---|
| `rounded-lg` (8 px) | campos, botões, itens de menu |
| `rounded-xl` (12 px) | cartões |
| `shadow-xs` | campos e botões; cartões só com borda |
| Padding de cartão | `p-5` (20 px) |
| Espaço entre cartões | `gap-6` / `space-y-6` (24 px) |
| Largura máxima do conteúdo | 1200 px |

## Layout e pontos de quebra

| Faixa | Layout |
|---|---|
| ≥ 1024 px (`lg`) | barra lateral fixa de 248 px; ficha do produto em 2 colunas, resultado fixo (`sticky`) à direita (340–380 px) |
| < 1024 px | barra superior com botão de menu; menu em gaveta à esquerda; resultado do produto vem **antes** do formulário |
| < 768 px (`md`) | tabelas de produtos e matérias-primas viram lista em cartões |
| < 640 px (`sm`) | composição do produto: nome em cima, quantidade · unidade · custo embaixo |
| Ponteiro grosso (toque) | botões e campos com ≥ 44 px, campos com 16 px, `safe-area-inset` no topo e no rodapé |

## Componentes (`src/app/components/ui.jsx`)

| Componente | Descrição |
|---|---|
| `Button` / `LinkButton` | variantes `primary`, `secondary`, `ghost`, `danger`; `iconOnly` com `aria-label` (vira dica ao passar o mouse) |
| `Field` | rótulo + campo + dica ou erro; aceita `id` fixo (`f-<campo>`) para a lista do que falta levar o foco até ele |
| `NumberInput` | texto com teclado numérico; aceita "5,50" e "1.234,5"; vazio = `null`; prefixo (R$) e sufixo (%, min, W) |
| `Select`, `TextInput`, `Segmented` | controles básicos; `Segmented` é um grupo de rádio |
| `Card` | cartão com cabeçalho opcional (título, descrição, ações) |
| `Badge` | selo com ícone: neutro, sucesso, atenção, erro, destaque |
| `PageHeader` | voltar, título (recebe o foco ao trocar de página), descrição e ações |
| `EmptyState` | ícone, título, texto e ação para listas vazias |
| `Dialog` | `<dialog>` nativo (prende o foco, fecha com Esc e clique fora): gaveta lateral, gaveta de menu ou janela; o campo com `data-autofocus` recebe o foco |
| `Confirm` | janela de confirmação para ações que mudam outros dados |
| Avisos | barra escura no rodapé, com ação ("Desfazer", "Atualizar"); some em 6 s |
| `ResultPanel` | preço, custo/lucro/margem, alerta de prejuízo, composição, ponto de equilíbrio, projeção e "Copiar ficha"; ou a lista do que falta |

## Texto

- Fala com a pessoa ("você"), frases curtas, sem jargão contábil. Exemplos variados de produção (bolo, sabonete, vela), nunca só cozinha.
- Valor de referência aparece só como dica ("Costuma ficar perto de R$ 0,95"), nunca preenchido no campo.

## Acessibilidade

- Todo campo tem rótulo; controles só com ícone têm `aria-label`.
- Foco visível (contorno índigo de 2 px); ao trocar de página o foco vai para o título; link "Pular para o conteúdo".
- Gráfico com nome acessível e tabela com os valores; cor nunca é a única informação.
- Animações só com `prefers-reduced-motion: no-preference`.
