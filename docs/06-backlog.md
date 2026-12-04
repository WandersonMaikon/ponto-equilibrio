# 06 · Backlog

Prioridade: **P1** = necessário para o MVP · **P2** = importante · **P3** = melhoria.
Tipo: 🆕 funcionalidade · 🐞 defeito/inconsistência do protótipo · ♿ acessibilidade · 🔧 técnico.

| ID | Tipo | P | Título | Fase |
|---|---|---|---|---|
| BL-01 | 🔧 | P1 | App modular usando o motor `src/core` | 1 |
| BL-02 | 🆕 | P1 | Salvamento automático no aparelho | 1 |
| BL-03 | 🆕 | P1 | Instalável e offline (PWA) | 1 |
| BL-04 | 🆕 | P1 | Compartilhar resumo pelo WhatsApp | 1 |
| BL-05 | 🐞 | P2 | Energia não é dividida pela fornada | 1 |
| BL-06 | 🆕 | P2 | Alerta de capacidade de horas | 3 |
| BL-07 | 🆕 | P2 | Conversão de unidades | 2 |
| BL-08 | 🐞 | P2 | Limites e rótulos do slider de margem | 1 |
| BL-09 | 🐞 | P3 | Textos iniciais desatualizados no HTML | 1 |
| BL-10 | ♿ | P2 | Rótulos acessíveis nas linhas de ingrediente | 1 |
| BL-11 | 🐞 | P3 | Ícone do toast de alerta | 1 |
| BL-12 | 🆕 | P3 | Lucro negativo escondido no gráfico | 1 |

---

### BL-01 · App modular usando o motor `src/core`
**Como** desenvolvedor, **quero** que a interface use `calculatePricing()` **para** ter uma única fonte de verdade testada.

- [ ] `index.html` na raiz, com a marcação do protótipo e sem `oninput` inline (usar `addEventListener`)
- [ ] `src/main.js` como módulo ES; a UI só formata o resultado do motor
- [ ] Mesmos números do protótipo no cenário padrão (R$ 38,82, 21 bolos)
- [ ] `prototipo/` fica intacto, como referência

### BL-02 · Salvamento automático no aparelho
**Como** confeiteira, **quero** que minha receita continue lá quando eu reabrir o app **para** não digitar tudo de novo.

- [ ] Toda alteração salva em `localStorage` (debounce de ~300 ms)
- [ ] Ao abrir, carrega o estado salvo; se não houver, carrega o padrão
- [ ] Os dados levam `schemaVersion` e uma função de migração
- [ ] "Restaurar padrão" pede confirmação (sem `confirm()` nativo) e permite desfazer pelo toast

### BL-03 · Instalável e offline (PWA)
**Como** confeiteira, **quero** um ícone na tela do celular que funcione sem internet.

- [ ] `manifest.webmanifest` com nome, ícones (192 e 512, *maskable*), `theme_color` `#d97706` e `display: standalone`
- [ ] Service worker *cache-first* para HTML, CSS, JS e fontes
- [ ] Fontes Inter e Plus Jakarta Sans servidas localmente (woff2, só os pesos usados)
- [ ] Lighthouse PWA: instalável; funciona em modo avião

### BL-04 · Compartilhar resumo pelo WhatsApp
**Como** confeiteira, **quero** mandar a ficha de preço para mim ou para uma sócia.

- [ ] Botão "Compartilhar" usa `navigator.share` quando existe
- [ ] Sem ele, usa `navigator.clipboard.writeText`; o `execCommand('copy')` fica só como último recurso
- [ ] O texto é o mesmo do `copySummary()` atual, e o ponto de equilíbrio mostra "não atingível" quando for `null`

### BL-05 · Energia não é dividida pela fornada
O gás é dividido por `bolos_na_fornada`, a energia não. Quem usa **forno elétrico** paga o forno inteiro em cada bolo.

- [ ] Separar "forno" (gás **ou** elétrico, dividido pela fornada) de "eletrodomésticos" (batedeira/liquidificador, por bolo)
- [ ] Atualizar RN-02 e RN-03 e os testes

### BL-06 · Alerta de capacidade de horas
Com o padrão, 100 bolos × 30 min = 50 h, mas o valor/hora usa 120 h/mês. A projeção "Ganho total" (R$ 2.264,73) fica abaixo do ganho mensal desejado (R$ 2.640) sem nenhum aviso.

- [ ] Mostrar "Horas usadas: 50 h de 120 h"
- [ ] Avisar quando `volume × tempo_ativo > horas/mês` (não cabe) e quando sobra muita hora

### BL-07 · Conversão de unidades
- [ ] O pacote pode estar em kg/L/dúzia e o uso em g/ml/un
- [ ] Unidades: g, kg, ml, L, un, dúzia
- [ ] Testes com `src/core/units.js`

### BL-08 · Limites e rótulos do slider de margem
- [ ] O campo aceita até 85% e o slider vai até 80%. Unificar em 80%
- [ ] Os rótulos "25%" e "35% (Recomendado)" estão em `justify-between` e não ficam sob o valor real. Posicionar em %
- [ ] O slider de taxa (40%) e o campo (50%) também estão diferentes

### BL-09 · Textos iniciais desatualizados no HTML
O HTML traz "12 bolos", "R$ 3.805,00" e "R$ 3.883,00", mas os valores reais são 21, R$ 2.264,73 e R$ 3.882,43. Eles piscam antes do JS rodar.

- [ ] Gerar o primeiro render pelo JS, ou deixar os campos vazios/esqueleto

### BL-10 · Rótulos acessíveis nas linhas de ingrediente
- [ ] Campos gerados por JS ganham `aria-label` ("Preço do pacote de Farinha de trigo")
- [ ] O botão da lixeira ganha `aria-label` com o nome do ingrediente
- [ ] Os selos que mudam (preço) ficam em `aria-live="polite"` com debounce

### BL-11 · Ícone do toast de alerta
O toast de alerta só muda a cor e continua mostrando o "check".
- [ ] Ícone de alerta (!) quando `isWarning`

### BL-12 · Lucro negativo escondido no gráfico
Quando o lucro é negativo, o gráfico usa `max(0, lucro)` e a soma das fatias passa do preço.
- [ ] Mostrar o prejuízo em destaque (rosa) na legenda e na barra mobile
