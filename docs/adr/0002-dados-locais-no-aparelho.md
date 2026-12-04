# ADR-0002 · Dados ficam no aparelho (sem conta no MVP)

- **Status:** Proposta
- **Data:** 2026-12-03

## Contexto

Os produtos e os valores de custo são dados do negócio da pessoa. Um cadastro afasta quem só quer "testar rapidinho". O MVP tem um produto só.

## Decisão

- MVP: **`localStorage`**, uma chave (`pe:v1:recipe`) com o JSON do estado e um `schemaVersion`. O nome da chave vem da v0.1 e foi mantido para não perder dados; a versão do formato fica no `schemaVersion`.
- Fase 2 (vários produtos e matérias-primas): migrar para **IndexedDB**, por meio de uma camada `src/state/storage.js` com a mesma interface (`load`, `save`, `migrate`).
- Backup: exportar e importar arquivo JSON (fase 2).
- Nenhum dado é enviado a servidor.

## Consequências

- ✅ Privacidade por padrão, zero custo de infraestrutura, funciona offline
- ⚠️ Trocar de celular ou limpar os dados do navegador apaga os produtos. Por isso o backup em JSON e, na fase 4, uma sincronização opcional
- ⚠️ O Safari pode apagar o armazenamento de sites não instalados depois de 7 dias sem uso. Incentivar a instalação do PWA e chamar `navigator.storage.persist()`
