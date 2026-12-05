# 07 · Requisitos

- **Status:** aprovado em 2026-12-03 (questões da seção 11 decididas)
- **Data:** 2026-12-03

Este documento junta, num lugar só, **o que o sistema deve fazer**, o que já existe na v0.3, o que falta e o que ainda precisa ser decidido. Ele é a base para o [backlog](06-backlog.md). A visão está em [01-visao-produto.md](01-visao-produto.md) e as fórmulas em [02-regras-de-negocio.md](02-regras-de-negocio.md).

## 1. O sistema em uma frase

O Ponto Equilíbrio ajuda quem produz em pequena escala a **cadastrar o que produz**, **descobrir quanto custa** cada unidade e **saber quanto cobrar** e quanto precisa vender por mês para pagar as contas.

**Todos os dados são informados pela própria pessoa.** O app não sugere produtos, matérias-primas, quantidades nem preços, e não usa IA. Ele orienta com exemplos e dicas ao lado de cada campo, e faz a conta.

## 2. Como a pessoa usa (jornada alvo)

1. **Primeiro acesso.** A pessoa abre o app pelo celular. Não há cadastro de conta nem produto de exemplo: o app explica em uma frase o que faz e leva ao primeiro passo.
2. **Configura o negócio uma vez:** quanto quer ganhar por mês, quantas horas trabalha, custos fixos (MEI, internet, aluguel), preço do gás, tarifa de energia e taxa de venda mais comum. Cada campo tem uma dica com um valor de referência.
3. **Cadastra as matérias-primas** que compra: nome, preço do pacote, quantidade e unidade. Pode cadastrar antes ou durante o cadastro do produto.
4. **Cadastra um produto:** nome, matérias-primas e quanto usa de cada uma em uma produção, quanto a produção rende, em que unidade vende, forno ou fogão, tempo de trabalho e embalagem.
5. **Vê o resultado:** preço sugerido, lucro, ponto de equilíbrio e para onde vai cada real. Ajusta margem e taxa.
6. **Cadastra outros produtos**, reaproveitando as matérias-primas já cadastradas.
7. **Atualiza preços** quando algo sobe ("a farinha subiu"), e todos os produtos que usam aquela matéria-prima são recalculados.
8. **Compartilha** a ficha de preço e **faz backup** dos dados.

## 3. Atores

| Ator | Papel |
|---|---|
| **Pessoa que produz** | Única usuária. Cadastra tudo, precifica e atualiza. Usa principalmente o celular. |
| **Cliente da pessoa** | Não usa o app. Só recebe o resumo compartilhado (WhatsApp). |

Não há sistema externo: nenhum servidor, nenhuma IA, nenhum serviço de terceiros. Tudo roda no aparelho ([ADR-0001](adr/0001-web-estatico-sem-framework.md), [ADR-0002](adr/0002-dados-locais-no-aparelho.md)).

## 4. Situação atual (v0.3) × alvo

| Área | Hoje (v0.3) | Alvo | O que falta |
|---|---|---|---|
| Produtos | 1 produto por aparelho | Vários produtos | Caderno de produtos |
| Primeiro uso | Abre com um bolo de exemplo já preenchido | Abre vazio, com orientação | Cadastro guiado (BL-16) |
| Matérias-primas | Digitadas dentro do produto | Cadastro único, reaproveitado entre produtos | Biblioteca de matérias-primas |
| Dados do negócio | Repetidos dentro do produto, com valores padrão preenchidos | Informados uma vez pela pessoa, valem para todos | Separar negócio de produto |
| Unidades | Pacote e uso na mesma unidade (g, ml, un) | Pacote em kg/L/dúzia, uso em g/ml/un | Conversão de unidades (BL-07) |
| Orientação | Dicas com a fórmula de cada custo | Exemplo e valor de referência em cada campo | Revisar textos e dicas |
| Publicação | Não publicado | Publicado em hospedagem estática | Fase 1 |
| Backup | Não existe | Exportar e importar | Fase 2 |
| Cálculo | Completo para 1 produto (RN-00 a RN-12) | Igual, por produto | Mix de produtos fica para a fase 3 |

## 5. Requisitos funcionais

Prioridade: **Deve** (sem isso o produto não cumpre a proposta) · **Deveria** (importante, pode esperar uma versão) · **Poderia** (melhoria).
Situação: ✅ existe · 🔁 existe, mas muda · 🆕 novo.

### 5.1 Negócio (configuração geral)

| ID | Requisito | Prioridade | Fase | Situação |
|---|---|---|---|---|
| RF-01 | Informar os dados do negócio uma vez: ganho mensal desejado, horas por mês, custos fixos mensais, preço do botijão, tarifa de energia e taxa de venda padrão | Deve | 2 | ✅ v0.4 |
| RF-02 | Ao mudar um dado do negócio, todos os produtos são recalculados | Deve | 2 | ✅ v0.4 |
| RF-03 | Cada campo mostra um exemplo e um valor de referência como dica, sem preencher no lugar da pessoa | Deve | 2 | ✅ v0.4 |

### 5.2 Matérias-primas

| ID | Requisito | Prioridade | Fase | Situação |
|---|---|---|---|---|
| RF-04 | Cadastrar, editar e excluir matéria-prima: nome, preço do pacote, quantidade do pacote e unidade (g, kg, ml, L, un, dúzia) | Deve | 2 | ✅ v0.4 |
| RF-05 | Converter a unidade do pacote para a unidade de uso (kg → g, L → ml, dúzia → un) | Deve | 2 | ✅ v0.4 (BL-07) |
| RF-06 | Ao atualizar o preço de uma matéria-prima, todos os produtos que a usam são recalculados | Deve | 2 | ✅ v0.4 |
| RF-07 | Ao excluir uma matéria-prima em uso, mostrar em quais produtos ela aparece e pedir confirmação | Deve | 2 | ✅ v0.4 |
| RF-08 | Cadastrar uma matéria-prima nova sem sair do cadastro do produto | Deve | 2 | ✅ v0.4 |
| RF-09 | Mostrar a data da última atualização do preço e avisar quando ele estiver antigo | Deveria | 3 | 🆕 |
| RF-10 | Guardar o histórico de preços | Poderia | 3 | 🆕 |

### 5.3 Produtos

| ID | Requisito | Prioridade | Fase | Situação |
|---|---|---|---|---|
| RF-11 | Cadastrar produto: nome, composição (matéria-prima + quantidade por produção), rendimento, unidade de venda, forno ou fogão, aparelhos, tempo de trabalho, embalagem, margem e taxa | Deve | 1–2 | ✅ v0.4 |
| RF-12 | Listar os produtos com preço sugerido e lucro de cada um | Deve | 2 | ✅ v0.4 |
| RF-13 | Duplicar, renomear e excluir produto, com Desfazer | Deve | 2 | ✅ v0.4 (Desfazer na exclusão) |
| RF-14 | O primeiro uso começa vazio e guiado, sem produto de exemplo. O bolo de exemplo fica só nos testes (caso de ouro) | Deve | 2 | ✅ v0.4 (BL-16) |
| RF-15 | Margem e taxa por produto, partindo do padrão do negócio | Deveria | 2 | ✅ v0.4 |
| RF-16 | Enquanto faltar dado obrigatório, mostrar o que falta em vez de um preço incompleto | Deve | 2 | ✅ v0.4 |

### 5.4 Preço e resultados

| ID | Requisito | Prioridade | Fase | Situação |
|---|---|---|---|---|
| RF-17 | Calcular custo, preço sugerido "por dentro", lucro, markup e ponto de equilíbrio por unidade de venda (RN-00 a RN-12) | Deve | 1 | ✅ |
| RF-18 | Mostrar a composição do preço e a projeção mensal | Deve | 1 | ✅ |
| RF-28 | Tela do ponto de equilíbrio de cada produto, com gráfico de vendas × gastos e simulador de quantidade (RN-17, BL-18) | Deve | 2 | ✅ v0.4 |
| RF-29 | Vender o mesmo produto de outro jeito (inteiro e em fatias, unidade e cento), com preço de cada forma, comparação por produção e conferência do preço cobrado (RN-18, BL-19) | Deve | 2 | ✅ v0.4 |
| RF-19 | Avisar quando as horas do mês não comportam o volume estimado (BL-06) | Deveria | 3 | 🆕 |
| RF-20 | Ponto de equilíbrio do mix de produtos (pede ADR) | Deveria | 3 | 🆕 |
| RF-21 | Simular "e se": e se uma matéria-prima subir 20%? e se eu vender por aplicativo? | Poderia | 3 | 🆕 |

### 5.5 Dados, compartilhamento e app

| ID | Requisito | Prioridade | Fase | Situação |
|---|---|---|---|---|
| RF-22 | Salvar automaticamente no aparelho | Deve | 1 | ✅ (`localStorage` continua na v0.4, ver ADR-0002) |
| RF-23 | Compartilhar a ficha de preço de um produto | Deve | 1 | ✅ |
| RF-24 | Exportar e importar backup (arquivo) | Deve | 2 | ✅ v0.4 |
| RF-25 | O produto salvo na v0.3 vira o primeiro produto do caderno, sem perder nada | Deve | 2 | ✅ v0.4 (testado) |
| RF-26 | Instalar como app e usar sem internet | Deve | 1 | ✅ |
| RF-27 | Avisar quando há versão nova (BL-14) | Deveria | 1 | ✅ |

## 6. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | **Offline:** todas as funções funcionam sem internet depois do primeiro acesso. |
| RNF-02 | **Privacidade:** nenhum dado sai do aparelho. Não há servidor, conta, telemetria nem serviço de terceiros ([ADR-0002](adr/0002-dados-locais-no-aparelho.md)). |
| RNF-03 | **Segurança:** texto digitado pela pessoa só aparece como texto (o React escapa; `dangerouslySetInnerHTML` é proibido com texto do usuário). O backup importado é validado e saneado antes de entrar no app. CSP só com a própria origem. |
| RNF-04 | **Tempo de resposta:** recálculo instantâneo (< 16 ms), mesmo com 50 produtos e 200 matérias-primas. |
| RNF-05 | **Acessibilidade:** WCAG 2.1 AA; em tela de toque, área de toque ≥ 44 px e campos com 16 px. |
| RNF-06 | **Plataforma:** computador primeiro (Chrome, Edge, Safari, Firefox recentes), adaptado a Chrome Android e Safari iOS das duas últimas versões; português do Brasil, em reais. |
| RNF-07 | **Tamanho:** primeira carga de JavaScript até 100 KB comprimidos (ADR-0003). |
| RNF-08 | **Durabilidade:** pedir ao navegador para não apagar os dados e lembrar a pessoa de fazer backup. |

## 7. Regras de negócio novas

Incluídas em [02-regras-de-negocio.md](02-regras-de-negocio.md) na v0.4.

| ID | Regra |
|---|---|
| RN-13 | Não pode haver duas matérias-primas com o mesmo nome e a mesma unidade no cadastro. |
| RN-14 | Uma matéria-prima em uso só é excluída com confirmação, e os produtos afetados são listados. |
| RN-15 | Campo obrigatório vazio não vira zero no cálculo: o app mostra o que falta (RF-16). Campo opcional vazio (forno, aparelhos, embalagem) conta como zero. |

## 8. Ajustes no que já foi decidido

| Decisão atual | Ajuste |
|---|---|
| Visão: "tipos de produto como ponto de partida" e "padrões que ensinam" | Sai o modelo pronto por tipo de produto. A orientação vem de exemplos e dicas em cada campo |
| BL-16: modelos por tipo de produto | Vira "primeiro uso vazio e cadastro guiado" |
| App abre com um bolo de exemplo preenchido | Abre vazio (RF-14). O bolo continua só como caso de ouro dos testes |
| Campos do negócio vêm preenchidos (botijão R$ 117, tarifa R$ 0,95) | Campos vazios, com o valor de referência na dica (RF-03, decidido em Q1) |
| ADR-0001 e ADR-0002 | Continuam valendo: sem servidor e sem dados saindo do aparelho |

## 9. O que será necessário

### Decisões e documentos
- [x] Responder às questões da seção 11
- [x] Decidir o ADR-0003 (React): aceito, começa depois de publicar a v0.3
- [x] Incluir RN-13 a RN-15 nas regras de negócio
- [ ] ADR para o ponto de equilíbrio do mix de produtos (antes da fase 3)

### Construção
- [x] Caderno de produtos: modelo Negócio / Matéria-prima / Produto e migração da v0.3 (em `localStorage`, ver ADR-0002)
- [x] Conversão de unidades (BL-07)
- [x] Primeiro uso vazio e guiado, com exemplos e dicas em cada campo (BL-16)
- [x] Tratamento de dado faltando (RF-16, RN-15)
- [x] Backup: exportar, importar e validar o arquivo
- [x] Testes: motor, caderno, migração, backup, reducer
- [x] Testes de interface (Playwright, ADR-0004)

### Publicação
- [x] Hospedagem estática gratuita: GitHub Pages (a v0.4 precisa de um GitHub Actions para publicar o build)
- [ ] Domínio próprio (opcional)
- [x] Aviso de privacidade curto: "seus dados ficam só neste aparelho" (rodapé da barra lateral e página Negócio)

### Validação com pessoas
- [ ] Teste com 3 a 5 pessoas de pelo menos 3 áreas
- [ ] Medir quanto tempo levam até o primeiro preço com os próprios dados e em que campo travam

## 10. Riscos

| Risco | Efeito | Como reduzir |
|---|---|---|
| Começar vazio dá trabalho e a pessoa desiste antes do primeiro preço | Abandono | Cadastro guiado, poucos campos obrigatórios, resultado parcial aparecendo cedo, meta de < 3 min no teste |
| A pessoa não sabe um valor (consumo do forno, tarifa) | Campo vazio ou chute | Dica com valor de referência e onde encontrar (conta de luz, etiqueta do aparelho) |
| Unidades confusas (pacote em kg, uso em g) | Custo errado em 1.000× | Conversão de unidades (RF-05) e aviso quando o custo de um item parecer fora do normal |
| Trocar de celular ou limpar o navegador apaga tudo | Perda de dados | Backup (RF-24), lembrete periódico, pedir armazenamento persistente |
| Escopo grande ao mesmo tempo (React + caderno) | Atraso e nada publicado | Publicar a v0.3 antes e fatiar na ordem da seção 12 |

## 11. Decisões tomadas (2026-12-03)

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Os dados do negócio (preço do botijão, tarifa, consumo do forno) começam vazios ou com valor de referência preenchido? | **Vazios**, com o valor de referência só na dica. Entra no cadastro guiado da fase 2 (BL-16); a v0.3 continua como está |
| Q2 | Publicar a v0.3 antes do caderno de produtos? | **Sim.** BL-13 e BL-14 feitos; faltam o teste em celular e a publicação |
| Q3 | Quantos produtos e matérias-primas uma pessoa costuma ter? | Projetar para **até 50 produtos e 200 matérias-primas** (RNF-04); confirmar no teste com pessoas reais |
| — | ADR-0003 (React + Vite + Tailwind) | **Aceito.** A migração começa depois de publicar a v0.3 |

## 12. Ordem sugerida

1. **Fechar a fase 1 e publicar a v0.3** (BL-13 ✅, BL-14 ✅, publicado ✅, falta o teste em celular). No teste com pessoas reais, observar como elas cadastram e onde travam.
2. ~~Decidir as questões em aberto e o ADR-0003.~~ Feito em 2026-12-03.
3. ~~**Migrar para React** (ADR-0003).~~ Feito na v0.4, já como painel.
4. ~~**Caderno de produtos:**~~ Feito na v0.4: negócio, matérias-primas, produtos, conversão de unidades, primeiro uso guiado, backup e migração da v0.3.
5. **Fase 3:** mix de produtos, capacidade de horas, simulador.
