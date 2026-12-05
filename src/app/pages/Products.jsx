import { useMemo, useState } from 'react';
import { formatBRL, formatPct, formatUnits, unitName, unitPluralName } from '../../core/format.js';
import { makeId } from '../../state/storage.js';
import { Badge, Button, Card, EmptyState, Icon, PageHeader } from '../components/ui.jsx';
import { useCreateProduct, usePricedProducts } from '../pricing.js';
import { href, navigate } from '../router.js';
import { useStore } from '../store.jsx';

const normalize = (s) => s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');

export function ProductStatus({ issues, result }) {
  if (issues.length > 0)
    return (
      <Badge tone="warning" icon="alert">
        {issues.length === 1 ? 'Falta 1 dado' : `Faltam ${issues.length} dados`}
      </Badge>
    );
  if (result.isLoss)
    return (
      <Badge tone="danger" icon="alert">
        Prejuízo
      </Badge>
    );
  return (
    <Badge tone="success" icon="check">
      Completo
    </Badge>
  );
}

/** Preço de cada outra forma de venda (RN-18), embaixo do produto. */
function FormPrices({ forms, complete }) {
  if (!complete || forms.length === 0) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-[13px] text-zinc-600">
      {forms.map(({ form, result: f, complete: ok }) => (
        <li key={form.id}>
          Em {unitPluralName(form.unit)}:{' '}
          {ok ? (
            <span className="tabular font-medium text-zinc-900">
              {formatBRL(f.finalPrice)}
              <span className="font-normal text-zinc-500">/{unitName(form.unit)}</span>
            </span>
          ) : (
            <span className="text-amber-800">falta dizer quanto rende</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Products() {
  const { withUndo, dispatch } = useStore();
  const priced = usePricedProducts();
  const create = useCreateProduct();
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = normalize(query.trim());
    return priced.filter(({ product }) => !q || normalize(product.name).includes(q));
  }, [priced, query]);

  const newProduct = () => navigate(href.product(create()));

  return (
    <>
      <PageHeader
        title="Produtos"
        description="Cada produto com a composição, o custo e o preço sugerido por unidade de venda."
        actions={
          <Button variant="primary" icon="plus" onClick={newProduct}>
            Novo produto
          </Button>
        }
      />

      <Card bodyClassName="">
        {priced.length === 0 ? (
          <EmptyState
            title="Nenhum produto ainda"
            text="Monte o primeiro: o que vai na produção, quanto ela rende e quanto tempo você leva. O preço aparece na hora."
            action={
              <Button variant="primary" icon="plus" onClick={newProduct}>
                Criar o primeiro produto
              </Button>
            }
          />
        ) : (
          <>
            <div className="border-b border-zinc-100 p-3">
              <label className="relative block max-w-xs">
                <span className="sr-only">Buscar produto</span>
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
                <input type="search" className="control pl-9" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>
            {/* Celular: lista em cartões. Computador: tabela completa. */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {rows.map(({ product: p, result: r, issues, complete, forms }) => (
                <li key={p.id}>
                  <a href={href.product(p.id)} className="block px-4 py-3.5 active:bg-zinc-50">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-medium text-zinc-900">{p.name || 'Produto sem nome'}</span>
                      <span className="tabular shrink-0 font-semibold text-zinc-900">
                        {complete ? formatBRL(r.finalPrice) : <span className="font-normal text-zinc-400">—</span>}
                      </span>
                    </div>
                    <FormPrices forms={forms} complete={complete} />
                    <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-zinc-500">
                      <ProductStatus issues={issues} result={r} />
                      {complete && (
                        <span className="tabular">
                          lucro {formatBRL(r.netProfit)} · {formatPct(r.effectiveMarginPct)}
                        </span>
                      )}
                    </div>
                  </a>
                </li>
              ))}
              {rows.length === 0 && <li className="py-10 text-center text-zinc-500">Nada encontrado para “{query}”.</li>}
            </ul>
            <div className="relative hidden overflow-x-auto md:block">
              <table className="table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">Produto</th>
                    <th scope="col" className="text-right">Custo</th>
                    <th scope="col" className="text-right">Preço sugerido</th>
                    <th scope="col" className="text-right">Lucro</th>
                    <th scope="col" className="text-right">Margem real</th>
                    <th scope="col">Situação</th>
                    <th scope="col">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ product: p, result: r, issues, complete, forms }) => (
                    <tr key={p.id} className="hover:bg-zinc-50/60">
                      <td>
                        <a href={href.product(p.id)} className="font-medium text-zinc-900 hover:text-accent-700">
                          {p.name || 'Produto sem nome'}
                        </a>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {p.yield.qty ? `Rende ${formatUnits(p.yield.qty, p.yield.unit)} por produção` : 'Rendimento não informado'}
                        </div>
                        <FormPrices forms={forms} complete={complete} />
                      </td>
                      <td className="tabular text-right text-zinc-600">{complete ? formatBRL(r.totalUnitCost) : '—'}</td>
                      <td className="tabular text-right font-semibold text-zinc-900">
                        {complete ? (
                          <>
                            {formatBRL(r.finalPrice)}
                            <span className="ml-1 text-xs font-normal text-zinc-500">/{unitName(r.saleUnit)}</span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={`tabular text-right ${complete && r.isLoss ? 'text-red-700' : 'text-zinc-600'}`}>
                        {complete ? formatBRL(r.netProfit) : '—'}
                      </td>
                      <td className="tabular text-right text-zinc-600">{complete ? formatPct(r.effectiveMarginPct) : '—'}</td>
                      <td>
                        <ProductStatus issues={issues} result={r} />
                      </td>
                      <td className="w-px whitespace-nowrap text-right">
                        <Button
                          variant="ghost"
                          iconOnly
                          icon="copy"
                          aria-label={`Duplicar ${p.name || 'produto'}`}
                          onClick={() => dispatch({ type: 'product/duplicate', id: p.id, newId: makeId('p') })}
                        />
                        <Button
                          variant="ghost"
                          iconOnly
                          icon="trash"
                          aria-label={`Excluir ${p.name || 'produto'}`}
                          onClick={() => withUndo({ type: 'product/delete', id: p.id }, `"${p.name || 'Produto'}" excluído.`)}
                        />
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-zinc-500">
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
    </>
  );
}
