# 06 · Backlog

Prioridade: **P1** = necessário para o MVP · **P2** = importante · **P3** = melhoria.
Tipo: 🆕 funcionalidade · 🐞 defeito/inconsistência do protótipo · ♿ acessibilidade · 🔧 técnico.

| ID | Tipo | P | Título | Fase | Status |
|---|---|---|---|---|---|
| BL-01 | 🔧 | P1 | App modular usando o motor `src/core` | 1 | ✅ v0.2 |
| BL-02 | 🆕 | P1 | Salvamento automático no aparelho | 1 | ✅ v0.2 |
| BL-03 | 🆕 | P1 | Instalável e offline (PWA) | 1 | ✅ v0.2 |
| BL-04 | 🆕 | P1 | Compartilhar resumo pelo WhatsApp | 1 | ✅ v0.2 (falta testar num celular de verdade) |
| BL-05 | 🐞 | P2 | Energia não é dividida pela fornada | 1 | ✅ v0.2 (substituído pelo BL-15) |
| BL-06 | 🆕 | P2 | Alerta de capacidade de horas | 3 | |
| BL-07 | 🆕 | P2 | Conversão de unidades | 2 | ✅ v0.4 |
| BL-08 | 🐞 | P2 | Limites e rótulos do slider de margem | 1 | ✅ v0.2 |
| BL-09 | 🐞 | P3 | Textos iniciais desatualizados no HTML | 1 | ✅ v0.2 |
| BL-10 | ♿ | P2 | Rótulos acessíveis nas linhas de matéria-prima | 1 | ✅ v0.2 |
| BL-11 | 🐞 | P3 | Ícone do toast de alerta | 1 | ✅ v0.2 |
| BL-12 | 🆕 | P3 | Lucro negativo escondido no gráfico | 1 | ✅ v0.2 |
| BL-13 | 🐞 | P3 | Botões do cabeçalho quebram linha no celular | 1 | ✅ v0.3 |
| BL-14 | 🔧 | P2 | Aviso de "nova versão disponível" do service worker | 1 | ✅ v0.3 |
| BL-15 | 🆕 | P1 | Qualquer produto: rendimento e unidade de venda | 1 | ✅ v0.3 |
| BL-16 | 🆕 | P2 | Primeiro uso vazio e cadastro guiado | 2 | |
| BL-17 | 🐞 | P3 | Ícone e logo ainda são um bolo | 2 | ✅ v0.4 |
| BL-18 | 🆕 | P1 | Tela do ponto de equilíbrio, com gráfico e simulador | 2 | ✅ v0.4 |
| BL-19 | 🆕 | P1 | Outras formas de venda do mesmo produto (inteiro e em fatias) | 2 | ✅ v0.4 |

---

### BL-01 · App modular usando o motor `src/core`
**Como** desenvolvedor, **quero** que a interface use `calculatePricing()` **para** ter uma única fonte de verdade testada.

- [x] `index.html` na raiz, com a marcação do protótipo e sem `oninput` inline (usar `addEventListener`)
- [x] `src/main.js` como módulo ES; a UI só formata o resultado do motor
- [x] Mesmos números do protótipo no cenário padrão (R$ 38,82, 21 por mês)
- [x] `prototipo/` fica intacto, como referência

### BL-02 · Salvamento automático no aparelho
**Como** quem produz para vender, **quero** que meu produto continue lá quando eu reabrir o app **para** não digitar tudo de novo.

- [x] Toda alteração salva em `localStorage` (debounce de ~300 ms, e na hora ao sair da página)
- [x] Ao abrir, carrega o estado salvo; se não houver, carrega o padrão
- [x] Os dados levam `schemaVersion` e uma função de migração que descarta campos desconhecidos e tipos errados
- [x] "Restaurar padrão" restaura na hora e oferece **Desfazer** no toast por 6 s. Escolhemos o desfazer em vez de uma confirmação antes: dá menos atrito e o mesmo efeito
- [x] Remover matéria-prima também tem Desfazer

### BL-03 · Instalável e offline (PWA)
**Como** quem produz para vender, **quero** um ícone na tela do celular que funcione sem internet.

- [x] `manifest.webmanifest` com nome, ícones (192 e 512, *maskable*), `theme_color` `#d97706` e `display: standalone`
- [x] Service worker *cache-first* para HTML, CSS, JS e fontes
- [x] Fontes Inter e Plus Jakarta Sans servidas localmente (woff2, só os pesos usados)
- [x] Lighthouse PWA: instalável; funciona em modo avião

### BL-04 · Compartilhar resumo pelo WhatsApp
**Como** quem produz para vender, **quero** mandar a ficha de preço para mim ou para uma sócia.

- [x] Botão "Compartilhar" usa `navigator.share` quando existe
- [x] Sem ele, usa `navigator.clipboard.writeText`; o `execCommand('copy')` fica só como último recurso
- [x] O texto é o mesmo do `copySummary()` atual, e o ponto de equilíbrio mostra "não atingível" quando for `null`

### BL-05 · Energia não é dividida pela fornada
> Substituído na v0.3 pelo BL-15: agora tudo o que é lançado por produção é dividido pelo rendimento.

O gás é dividido por `bolos_na_fornada`, a energia não. Quem usa **forno elétrico** paga o forno inteiro em cada bolo.

- [x] Separar "forno" (gás **ou** elétrico, dividido pela fornada) de "eletrodomésticos" (batedeira/liquidificador, por bolo)
- [x] Atualizar RN-02 e RN-03 e os testes

### BL-06 · Alerta de capacidade de horas
Com o padrão, 100 unidades × 30 min = 50 h, mas o valor/hora usa 120 h/mês. A projeção "Ganho total" (R$ 2.264,73) fica abaixo do ganho mensal desejado (R$ 2.640) sem nenhum aviso.

- [ ] Mostrar "Horas usadas: 50 h de 120 h"
- [ ] Avisar quando `(volume ÷ rendimento) × tempo_ativo_na_produção > horas/mês` (não cabe) e quando sobra muita hora

### BL-07 · Conversão de unidades
- [x] O pacote pode estar em kg/L/dúzia e o uso em g/ml/un
- [x] Unidades: g, kg, ml, L, un, dúzia
- [x] Testes com `src/core/units.js` (em `tests/catalog.test.js`)

### BL-08 · Limites e rótulos do slider de margem
- [x] O campo aceita até 85% e o slider vai até 80%. Unificar em 80%
- [x] Os rótulos "25%" e "35% (Recomendado)" estão em `justify-between` e não ficam sob o valor real. Posicionar em %
- [x] O slider de taxa (40%) e o campo (50%) também estão diferentes

### BL-09 · Textos iniciais desatualizados no HTML
O HTML traz "12 bolos", "R$ 3.805,00" e "R$ 3.883,00", mas os valores reais são 21, R$ 2.264,73 e R$ 3.882,43. Eles piscam antes do JS rodar.

- [x] Gerar o primeiro render pelo JS, ou deixar os campos vazios/esqueleto

### BL-10 · Rótulos acessíveis nas linhas de matéria-prima
- [x] Campos gerados por JS ganham `aria-label` ("Preço do pacote de Farinha de trigo")
- [x] O botão da lixeira ganha `aria-label` com o nome da matéria-prima
- [x] Os selos que mudam (preço) ficam em `aria-live="polite"` com debounce

### BL-11 · Ícone do toast de alerta
O toast de alerta só muda a cor e continua mostrando o "check".
- [x] Ícone de alerta (!) quando `isWarning`

### BL-12 · Lucro negativo escondido no gráfico
Quando o lucro é negativo, o gráfico usa `max(0, lucro)` e a soma das fatias passa do preço.
- [x] Mostrar o prejuízo em destaque (rosa) na legenda e na barra mobile

### BL-13 · Botões do cabeçalho quebram linha no celular
Em 390 px, os três botões ("Instalar app", "Restaurar padrão", "Compartilhar") quebram o texto em duas linhas.
- [x] Usar só ícone no "Restaurar" no celular (com `aria-label`) ou levá-lo para um menu "⋯". Feito com só ícone: em 390 px os três botões cabem em uma linha, com 44 px de altura

### BL-14 · Aviso de "nova versão disponível"
O service worker usa *stale-while-revalidate*: uma versão nova só aparece no **segundo** carregamento.
- [x] Quando um SW novo for instalado, mostrar um toast "Nova versão disponível · Atualizar". O SW novo espera; o aviso fica na tela até a pessoa agir; ao tocar, recarrega com a versão nova. O app procura versão nova ao voltar a ficar visível
- [x] `VERSION` gerada pelo conteúdo dos arquivos (`npm run sw:version`); o teste falha se ela não corresponder

### BL-15 · Qualquer produto: rendimento e unidade de venda
**Como** quem produz qualquer coisa a partir de matéria-prima (50 brigadeiros, 12 sabonetes, 2 centos de coxinha), **quero** lançar a produção inteira e ver o preço na unidade em que vendo.

- [x] Rendimento por produção (número > 0, aceita fração) e unidade de venda: unidade, fatia, pote, dúzia, cento, kg (RN-00)
- [x] Matéria-prima, forno ou fogão, aparelhos e tempo de trabalho divididos pelo rendimento; embalagem por unidade de venda
- [x] Forno ou fogão com a opção "Não uso"
- [x] Textos da tela, do resumo e do código sem "bolo"
- [x] Formato salvo v2, com migração v1 → v2 que mantém o preço (teste)
- [x] Caso de ouro igual: R$ 38,82 · 21 por mês

### BL-16 · Primeiro uso vazio e cadastro guiado
**Como** quem produz qualquer coisa, **quero** começar com o app vazio e ter orientação no cadastro **para** não precisar apagar um produto de exemplo que não é o meu.

- [x] Primeiro acesso sem produto de exemplo: uma frase explica o app e leva ao primeiro passo
- [x] Ordem guiada: dados do negócio → matérias-primas → produto (pode pular e voltar). Feito com o cartão "Primeiros passos" na tela Início
- [x] Cada campo tem exemplo e dica com valor de referência; nada vem preenchido no lugar da pessoa
- [x] Enquanto faltar dado obrigatório, o app mostra o que falta em vez de um preço incompleto (RF-16, RN-15), com atalho para cada campo
- [x] O app não sugere produtos, matérias-primas, quantidades nem preços (sem IA, sem modelos prontos)
- [ ] Meta no teste com pessoas reais: primeiro preço com os próprios dados em < 3 minutos

### BL-17 · Ícone e logo ainda são um bolo
O ícone do app (`public/icons/`) desenha um bolo (o painel já usa uma balança no cabeçalho), mas o app serve para qualquer produto ([visão](01-visao-produto.md)).
- [x] Novo símbolo neutro, ligado a preço ou equilíbrio: balança com o travessão nivelado, branca sobre o índigo do painel; o cabeçalho usa o mesmo ícone
- [x] Gerar de novo os PNGs (32, 180, 192, 512 e *maskable*) e o `icon.svg`, todos pelo `scripts/gerar-icones.py` (Python + Pillow), a partir de uma geometria só

### BL-18 · Tela do ponto de equilíbrio, com gráfico e simulador
**Como** quem produz para vender, **quero** ver quantas unidades preciso vender por mês para não ter prejuízo, e o que acontece se eu vender mais ou menos, **para** saber se o negócio se paga. No protótipo, o ponto de equilíbrio era um dos três números do cartão de preço; na v0.4 tinha virado uma linha de texto na ficha.

- [x] Item "Ponto de equilíbrio" no menu (`#/equilibrio`), escolhendo o produto entre os completos
- [x] Resposta em letras grandes: "venda pelo menos 21 unidades por mês", quanto isso dá em vendas e quanto cada unidade a mais deixa (RN-17)
- [x] Comparação com o previsto: folga ou quanto falta, com medidor
- [x] Gráfico de vendas × gastos com as áreas de prejuízo e lucro, o ponto marcado, o previsto e a simulação; tabela como alternativa
- [x] Simulador "E se eu vender…" com − e +, que não muda o produto
- [x] Preço que não cobre o custo variável: explica que não há ponto de equilíbrio; sem custos fixos: qualquer venda dá lucro
- [x] Ficha do produto com o número em destaque e o link "Ver gráfico e simular"
- [x] Números só do core (`src/core/breakeven.js`), com testes; teste de interface no computador, no celular e sem internet

### BL-19 · Outras formas de venda do mesmo produto
**Como** quem vende o mesmo produto de mais de um jeito (o bolo inteiro e em fatias, o salgado por unidade e por cento), **quero** ver o preço de cada jeito a partir da mesma produção, **para** saber quanto cobrar pela fatia e se vale a pena vender assim. Antes era preciso duplicar o produto e refazer as contas à mão.

- [x] Cartão "Outras formas de venda" na ficha: quanto uma produção rende nessa forma, embalagem própria, tempo a mais e, se quiser, quanto já cobra (RN-18)
- [x] Preço sugerido, custo e lucro por fatia; uma produção vendida em fatias × inteira, com a diferença
- [x] Conferir o preço cobrado: lucro e margem, ou prejuízo com o preço mínimo
- [x] Entre unidade, dúzia e cento o rendimento já vem calculado
- [x] Preço de cada forma no painel de resultado, na ficha para enviar e na lista de produtos
- [x] Tirar uma forma tem Desfazer; formato salvo v4, com migração e saneamento
- [x] Números só do core, com testes; teste de interface no computador
