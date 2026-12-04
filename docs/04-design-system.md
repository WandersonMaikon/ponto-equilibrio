# 04 · Design System

Extraído do protótipo. Base: Tailwind 3 (paleta `stone` + `amber`).

## Tipografia

| Uso | Fonte | Peso |
|---|---|---|
| Títulos, preços, números de destaque | **Plus Jakarta Sans** (`font-display`) | 700–800 |
| Texto, rótulos, campos | **Inter** | 400–600 |

Fallback: `-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif`.
⚠️ As fontes vêm do Google Fonts. Para ficar 100% offline, elas devem ser **servidas localmente** e entrar no cache do service worker.

| Token | Tamanho |
|---|---|
| Preço principal | `text-4xl` / `sm:text-5xl` |
| Título de seção | `text-base` bold |
| Rótulo de campo | `text-xs` medium |
| Dica de fórmula | `text-[11px]` |
| Campo no celular | **16 px fixo** (evita zoom no iOS) |

## Cores

### Base

| Papel | Token | Hex |
|---|---|---|
| Fundo da página | `stone-50` | `#fafaf9` |
| Superfície (cards) | `white` | `#ffffff` |
| Borda | `stone-200` | `#e7e5e4` |
| Texto principal | `stone-800` / `stone-900` | `#292524` / `#1c1917` |
| Texto secundário | `stone-500` | `#78716c` |
| **Primária (ação)** | `amber-600` | `#d97706` |
| Primária hover | `amber-700` | `#b45309` |
| Card de resultado | gradiente `stone-900 → stone-800` | |
| Sucesso / lucro | `emerald-400/700` | `#34d399` / `#047857` |
| Alerta | `rose-50/600/700` | |

### Categorias de custo (seções e gráfico)

A cor é **fixa por categoria** em toda a interface: seção, selo de subtotal e fatia do gráfico.

| Categoria | Cor do gráfico | Seção |
|---|---|---|
| Matéria-prima | `#f59e0b` amber | 1 |
| Gás e Energia | `#f97316` orange (energia: sky `#0ea5e9`) | 2 |
| Embalagem | `#06b6d4` cyan | 3 |
| Mão de Obra | `#6366f1` indigo | 3 |
| Custos Fixos | `#a855f7` purple | 3 |
| Taxas de Venda | `#f43f5e` rose | 4 |
| Lucro Líquido | `#10b981` emerald | 4 |

## Forma e espaçamento

| Token | Uso |
|---|---|
| `rounded-xl` (12 px) | campos e botões |
| `rounded-2xl` (16 px) | cards de seção, sub-blocos |
| `rounded-3xl` (24 px) | card de resultado e de composição |
| `shadow-sm` | cards claros |
| `shadow-xl` | card de resultado |
| Espaço entre seções | `space-y-6` (24 px) |
| Padding de card | `p-5` (20 px) no desktop, 12–16 px no celular |

## Pontos de quebra

| Faixa | Layout |
|---|---|
| < 360 px | métricas 2+1, barra mobile só com o preço |
| < 640 px (celular) | cabeçalho rola junto, matérias-primas em 2 colunas, campos de 44 px de altura |
| < 1024 px | resultado no fim da página + **barra de preço fixa** no rodapé |
| ≥ 1024 px | 2 colunas (7/5); resultado fixo (`sticky`) à direita |

## Componentes

| Componente | Descrição |
|---|---|
| **Card de seção** | cabeçalho com número (1–4) num quadrado colorido, título, subtítulo e **selo de subtotal** à direita; fundo do cabeçalho em gradiente leve com a cor da categoria |
| **Sub-bloco** | `bg-stone-50/80`, borda, título com bolinha colorida, valor em selo, **dica de fórmula** embaixo |
| **Linha de matéria-prima** | nome, preço do pacote, qtd + unidade (g/ml/un), qtd usada, custo e lixeira; vira um mini-formulário no celular |
| **Campo + slider** | número editável sincronizado com um `range`; polegar âmbar |
| **Atalhos (chips)** | botões de pílula; o selecionado fica âmbar cheio |
| **Card de preço** | escuro, preço grande, *toggle* de arredondamento, 3 métricas (Custo · Lucro · Ponto de equilíbrio), explicação do ponto de equilíbrio |
| **Rosca de composição** | SVG puro, 7 fatias, preço no centro, legenda com R$ e % |
| **Barra mobile** | fixa no rodapé com preço e lucro e o botão "Ver detalhes"; some quando o card de preço está visível |
| **Toast** | aviso escuro no rodapé, ícone verde (sucesso) ou âmbar (alerta), some em 3 s |

## Regras de acessibilidade

- Toda área de toque tem **pelo menos 44 × 44 px** no celular.
- Todo `input` tem um `label` associado. As linhas de matéria-prima geradas por JS usam `aria-label` (BL-10).
- Cor nunca é a única informação: cada fatia tem texto na legenda.
- Respeitar `env(safe-area-inset-*)` (iPhone com entalhe), como o protótipo já faz.
