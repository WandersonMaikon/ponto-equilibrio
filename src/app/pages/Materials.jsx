import { useMemo, useState } from 'react';
import { productsUsing, referencePrice } from '../../core/catalog.js';
import { formatBRL, formatInputNumber } from '../../core/format.js';
import { UNITS } from '../../core/units.js';
import MaterialDialog from '../components/MaterialDialog.jsx';
import { Badge, Button, Card, Confirm, EmptyState, Icon, PageHeader } from '../components/ui.jsx';
import { href } from '../router.js';
import { useStore } from '../store.jsx';

const normalize = (s) => s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');

export default function Materials() {
  const { state, withUndo } = useStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null fechado · {} nova · material
  const [removing, setRemoving] = useState(null);

  const rows = useMemo(() => {
    const q = normalize(query.trim());
    return state.materials
      .filter((m) => !q || normalize(m.name).includes(q))
      .map((m) => ({ material: m, reference: referencePrice(m), usedIn: productsUsing(m.id, state.products) }))
      .sort((a, b) => a.material.name.localeCompare(b.material.name, 'pt-BR'));
  }, [state.materials, state.products, query]);

  function remove(material) {
    withUndo({ type: 'material/delete', id: material.id }, `"${material.name}" excluída.`);
  }

  function askRemove(row) {
    if (row.usedIn.length === 0) remove(row.material);
    else setRemoving(row);
  }

  return (
    <>
      <PageHeader
        title="Matérias-primas"
        description="Tudo o que você compra para produzir, com o preço que você paga. Mudou o preço? Atualize aqui e todos os produtos recalculam."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setEditing({})}>
            Nova matéria-prima
          </Button>
        }
      />

      <Card bodyClassName="">
        {state.materials.length === 0 ? (
          <EmptyState
            icon="layers"
            title="Nenhuma matéria-prima ainda"
            text="Cadastre o que você compra: farinha, cera, essência, tecido, embalagem de vidro… Basta o nome e quanto paga pelo pacote."
            action={
              <Button variant="primary" icon="plus" onClick={() => setEditing({})}>
                Cadastrar a primeira
              </Button>
            }
          />
        ) : (
          <>
            <div className="border-b border-zinc-100 p-3">
              <label className="relative block max-w-xs">
                <span className="sr-only">Buscar matéria-prima</span>
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
                <input type="search" className="control pl-9" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>
            {/* Celular: lista em cartões. Computador: tabela completa. */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {rows.map(({ material: m, reference, usedIn }) => (
                <li key={m.id} className="flex items-center gap-2 py-1 pr-2">
                  <button type="button" className="min-w-0 flex-1 px-4 py-2.5 text-left" onClick={() => setEditing(m)}>
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-medium text-zinc-900">{m.name}</span>
                      <span className="tabular shrink-0 text-zinc-900">{reference ? `${formatBRL(reference.price)}/${reference.unit}` : '—'}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500">
                      {m.packPrice !== null && m.packQty !== null
                        ? `${formatBRL(m.packPrice)} · ${formatInputNumber(m.packQty)} ${UNITS[m.packUnit].label}`
                        : 'Falta o preço'}
                      {' · '}
                      {usedIn.length === 0 ? 'em nenhum produto' : usedIn.length === 1 ? 'em 1 produto' : `em ${usedIn.length} produtos`}
                    </span>
                  </button>
                  <Button variant="ghost" iconOnly icon="trash" aria-label={`Excluir ${m.name}`} onClick={() => askRemove({ material: m, usedIn })} />
                </li>
              ))}
              {rows.length === 0 && <li className="py-10 text-center text-zinc-500">Nada encontrado para “{query}”.</li>}
            </ul>
            <div className="relative hidden overflow-x-auto md:block">
              <table className="table min-w-[640px]">
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Pacote</th>
                    <th scope="col" className="text-right">Preço de referência</th>
                    <th scope="col">Usada em</th>
                    <th scope="col">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ material: m, reference, usedIn }) => (
                    <tr key={m.id} className="hover:bg-zinc-50/60">
                      <td>
                        <button type="button" className="text-left font-medium text-zinc-900 hover:text-accent-700" onClick={() => setEditing(m)}>
                          {m.name}
                        </button>
                      </td>
                      <td className="tabular text-zinc-600">
                        {m.packPrice !== null && m.packQty !== null ? (
                          `${formatBRL(m.packPrice)} · ${formatInputNumber(m.packQty)} ${UNITS[m.packUnit].label}`
                        ) : (
                          <Badge tone="warning" icon="alert">
                            Falta o preço
                          </Badge>
                        )}
                      </td>
                      <td className="tabular text-right text-zinc-900">
                        {reference ? `${formatBRL(reference.price)}/${reference.unit}` : '—'}
                      </td>
                      <td className="text-zinc-600">
                        {usedIn.length === 0 ? (
                          <span className="text-zinc-400">Nenhum produto</span>
                        ) : usedIn.length === 1 ? (
                          <a className="hover:text-accent-700 hover:underline" href={href.product(usedIn[0].id)}>
                            {usedIn[0].name || 'Produto sem nome'}
                          </a>
                        ) : (
                          `${usedIn.length} produtos`
                        )}
                      </td>
                      <td className="w-px whitespace-nowrap text-right">
                        <Button variant="ghost" iconOnly icon="pencil" aria-label={`Editar ${m.name}`} onClick={() => setEditing(m)} />
                        <Button variant="ghost" iconOnly icon="trash" aria-label={`Excluir ${m.name}`} onClick={() => askRemove({ material: m, usedIn })} />
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-zinc-500">
                        Nada encontrado para “{query}”.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <MaterialDialog open={editing !== null} material={editing?.id ? editing : null} onClose={() => setEditing(null)} />

      <Confirm
        open={removing !== null}
        title={`Excluir "${removing?.material.name}"?`}
        confirmLabel="Excluir mesmo assim"
        danger
        onConfirm={() => remove(removing.material)}
        onClose={() => setRemoving(null)}
      >
        <p>Ela está na composição destes produtos e vai sair deles. O preço deles muda:</p>
        <ul className="list-disc space-y-1 pl-5 text-zinc-900">
          {removing?.usedIn.map((p) => (
            <li key={p.id}>{p.name || 'Produto sem nome'}</li>
          ))}
        </ul>
      </Confirm>
    </>
  );
}
