// Ponto de equilíbrio de um produto: quanto vender por mês para não ter prejuízo, o gráfico
// de vendas × gastos e um simulador "e se eu vender…". Todo número vem do core (breakeven.js).
import { useState } from 'react';
import { breakEvenChart, breakEvenSummary, breakEvenTable, monthAt, stepUnits } from '../../core/breakeven.js';
import { formatBRL, formatUnits, unitName, unitPluralName } from '../../core/format.js';
import { Button, Card, EmptyState, Field, Icon, LinkButton, NumberInput, PageHeader, Select } from '../components/ui.jsx';
import { usePricedProducts } from '../pricing.js';
import { href, navigate } from '../router.js';

const ALIGN = { start: 'translate-x-0', center: '-translate-x-1/2', end: '-translate-x-full' };

/** Cartão escuro: a resposta principal, em letras grandes. */
function Answer({ name, s, saleUnit, productHref }) {
  return (
    <section
      aria-labelledby="equilibrio-titulo"
      className="relative overflow-hidden rounded-xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800 p-6 text-white ring-1 ring-zinc-900/5 lg:col-span-2"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-accent-500/25 blur-3xl" />
      <div className="relative">
        <h2 id="equilibrio-titulo" className="text-[15px] font-semibold">
          {name}
        </h2>

        {!s.reachable ? (
          <div className="mt-4 max-w-lg">
            <p className="text-2xl font-semibold tracking-tight">Com esse preço, não há ponto de equilíbrio</p>
            <p className="mt-2 text-base text-zinc-300">
              Cada venda custa mais do que rende, então vender mais só aumenta o prejuízo. Aumente a margem ou reveja os gastos do produto.
            </p>
            <a href={productHref} className="btn mt-5 bg-white text-zinc-900 hover:bg-zinc-100">
              Abrir o produto
            </a>
          </div>
        ) : (
          <>
            <p className="mt-4 text-base text-zinc-300">
              {s.units === 0 ? 'Sem custos fixos, qualquer venda já dá lucro.' : 'Para não ter prejuízo, venda pelo menos'}
            </p>
            {s.units > 0 && (
              <p className="text-[2.75rem] leading-tight font-semibold tracking-tight sm:text-5xl">
                {formatUnits(s.units, saleUnit)} <span className="text-2xl font-medium text-zinc-300 max-sm:block max-sm:leading-snug sm:text-3xl">por mês</span>
              </p>
            )}
            <p className="mt-2 text-base text-zinc-300">
              {s.units > 0 && <>Isso dá {formatBRL(s.revenue)} em vendas. </>}
              {s.units > 0 ? 'Depois disso, cada' : 'Cada'} {unitName(saleUnit)} a mais deixa <strong className="text-white">{formatBRL(s.perUnit)}</strong> de lucro.
            </p>

            <dl className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
              <Fact label="Preço de venda" value={formatBRL(s.price)} note="por unidade" />
              <Fact label="Gasto por unidade" value={formatBRL(s.variableCostUnit)} note="matéria-prima, gás, embalagem, taxas e seu trabalho" />
              <Fact label="Custos fixos do mês" value={formatBRL(s.fixedCosts)} note="pagos todo mês, vendendo ou não" />
            </dl>

            <Reach s={s} saleUnit={saleUnit} />
          </>
        )}
      </div>
    </section>
  );
}

function Fact({ label, value, note }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 rounded-lg bg-white/5 px-4 py-3 sm:block">
      <dt className="text-sm text-zinc-300">{label}</dt>
      <dd className="text-lg font-semibold sm:mt-1 sm:text-xl">{value}</dd>
      <dd className="col-span-2 mt-0.5 text-[13px] text-zinc-400">{note}</dd>
    </div>
  );
}

/** O previsto chega ao ponto de equilíbrio? */
function Reach({ s, saleUnit }) {
  const ok = s.cushion >= 0;
  return (
    <div className="mt-5">
      <p className="text-sm text-zinc-300">
        Você prevê vender <strong className="text-white">{formatUnits(s.planned, saleUnit)}</strong>:{' '}
        {ok ? (
          s.cushion === 0 ? (
            'exatamente o necessário.'
          ) : (
            <>
              <strong className="text-emerald-300">{formatUnits(s.cushion, saleUnit)} a mais</strong> que o necessário.
            </>
          )
        ) : (
          <>
            <strong className="text-red-300">faltam {formatUnits(-s.cushion, saleUnit)}</strong> para chegar lá.
          </>
        )}
      </p>
      <div
        role="meter"
        aria-label="Previsto em relação ao ponto de equilíbrio"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s.reachedPct)}
        className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className={`h-full rounded-full ${ok ? 'bg-accent-500' : 'bg-red-400'}`} style={{ width: `${s.reachedPct}%` }} />
      </div>
    </div>
  );
}

/** "E se eu vender…": mexe na quantidade e vê o mês. Não muda o produto. */
function Simulator({ r, units, onUnits, saleUnit }) {
  const m = monthAt(r, units);
  const planned = r.fixed.monthlyVolume;
  return (
    <Card title="E se eu vender…" description="Mude a quantidade e veja como fica o mês. Só simula: não muda o produto." className="flex flex-col">
      <Field label={`Quantidade no mês (${unitPluralName(saleUnit)})`} id="sim-unidades">
        {(id) => (
          <div className="flex items-center gap-2">
            <Button iconOnly icon="minus" aria-label="Uma a menos" onClick={() => onUnits(stepUnits(units, -1))} />
            <NumberInput id={id} value={units} onChange={(v) => onUnits(v ?? 0)} max={100000} className="text-center text-lg font-semibold" />
            <Button iconOnly icon="plus" aria-label="Uma a mais" onClick={() => onUnits(stepUnits(units, 1))} />
          </div>
        )}
      </Field>
      {units !== planned && (
        <button type="button" onClick={() => onUnits(planned)} className="mt-2 self-start text-sm font-medium text-accent-700 hover:underline">
          Voltar ao previsto ({formatUnits(planned, saleUnit)})
        </button>
      )}

      <dl className="mt-5 divide-y divide-zinc-100 text-base" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-zinc-600">Vendas</dt>
          <dd className="tabular font-semibold text-zinc-900">{formatBRL(m.revenue)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-zinc-600">Gastos</dt>
          <dd className="tabular font-semibold text-zinc-900">{formatBRL(m.costs)}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5">
          <dt className="text-zinc-600">Resultado</dt>
          <dd>
            {m.isLoss ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                <Icon name="alert" className="size-4" />
                Prejuízo de {formatBRL(-m.result)}
              </span>
            ) : m.isProfit ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <Icon name="check" className="size-4" />
                Lucro de {formatBRL(m.result)}
              </span>
            ) : (
              <span className="font-semibold text-zinc-900">Empata</span>
            )}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-zinc-600">Fica para você</dt>
          <dd className="tabular font-semibold text-zinc-900">{formatBRL(m.forYou)}</dd>
        </div>
      </dl>
      <p className="hint">"Fica para você" soma o lucro (ou tira o prejuízo) e o pagamento do seu trabalho.</p>
    </Card>
  );
}

const points = (pts) => pts.map((p) => `${p.x},${p.y}`).join(' ');

/** Vendas × gastos conforme a quantidade: onde as linhas se cruzam é o ponto de equilíbrio. */
function Chart({ r, units, saleUnit }) {
  const [asTable, setAsTable] = useState(false);
  const c = breakEvenChart(r, { units });
  const s = breakEvenSummary(r);
  const summary = s.reachable
    ? `Abaixo de ${formatUnits(s.units, saleUnit)} por mês os gastos passam das vendas (prejuízo); a partir daí, as vendas passam dos gastos (lucro).`
    : 'Os gastos ficam acima das vendas em qualquer quantidade.';

  return (
    <Card
      title="Vendas e gastos no mês"
      description="Onde as duas linhas se cruzam é o ponto de equilíbrio. À esquerda dele, prejuízo; à direita, lucro."
      actions={
        <Button variant="ghost" icon={asTable ? 'circle' : 'clipboard'} onClick={() => setAsTable(!asTable)} aria-pressed={asTable}>
          {asTable ? 'Ver gráfico' : 'Ver em tabela'}
        </Button>
      }
      className="lg:col-span-3"
    >
      {asTable ? (
        <ChartTable r={r} saleUnit={saleUnit} />
      ) : (
        <>
          <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-700">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-1 w-5 rounded-full bg-series-1" /> Vendas
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-1 w-5 rounded-full bg-series-2" /> Gastos (com os custos fixos)
            </li>
          </ul>
          <p className="sr-only">{summary}</p>

          <div className="pt-14 pb-8 pl-16 sm:pl-20">
            <div className="relative h-64 sm:h-80" aria-hidden="true">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                {c.yTicks.map((t) => (
                  <line key={t.value} x1="0" x2="100" y1={t.pct} y2={t.pct} className="stroke-zinc-200" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                ))}
                <polygon points={points(c.lossArea)} className="fill-red-500/10" />
                {c.profitArea && <polygon points={points(c.profitArea)} className="fill-emerald-500/15" />}
                <line x1={c.planned.x} x2={c.planned.x} y1="0" y2="100" className="stroke-zinc-400" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
                {c.simulated && (
                  <line x1={c.simulated.x} x2={c.simulated.x} y1="0" y2="100" className="stroke-accent-600" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                )}
                <polyline points={points(c.costs)} fill="none" className="stroke-series-2" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <polyline points={points(c.revenue)} fill="none" className="stroke-series-1" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>

              {/* Eixos */}
              {c.yTicks.map((t) => (
                <span key={t.value} className="tabular absolute right-full mr-2 -translate-y-1/2 text-xs whitespace-nowrap text-zinc-500" style={{ top: `${t.pct}%` }}>
                  {formatBRL(t.value).replace(/,00$/, '')}
                </span>
              ))}
              {c.xTicks.map((t) => (
                <span key={t.value} className="tabular absolute top-full mt-2 -translate-x-1/2 text-xs text-zinc-500" style={{ left: `${t.pct}%` }}>
                  {t.value}
                </span>
              ))}

              {/* Áreas */}
              {c.lossLabel && (
                <span className="absolute -translate-y-full text-sm font-semibold text-red-700" style={{ left: `${c.lossLabel.x}%`, top: `${c.lossLabel.y}%` }}>
                  Prejuízo
                </span>
              )}
              {c.profitLabel && (
                <span className="absolute -translate-1/2 text-sm font-semibold text-emerald-800" style={{ left: `${c.profitLabel.x}%`, top: `${c.profitLabel.y}%` }}>
                  Lucro
                </span>
              )}

              {/* Previsto e simulação */}
              <span className={`absolute -top-1 -translate-y-full rounded bg-zinc-100 px-1.5 py-0.5 text-xs whitespace-nowrap text-zinc-700 ${ALIGN[c.planned.align]}`} style={{ left: `${c.planned.x}%` }}>
                Previsto: {c.planned.units}
              </span>
              {c.simulated && (
                <span
                  className={`absolute -translate-y-full rounded bg-accent-600 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-white ${ALIGN[c.simulated.align]} ${c.simulated.row ? '-top-8' : '-top-1'}`}
                  style={{ left: `${c.simulated.x}%` }}
                >
                  Simulação: {c.simulated.units}
                </span>
              )}

              {/* Ponto de equilíbrio */}
              {c.breakEven && (
                <>
                  <span
                    className="absolute size-3.5 -translate-1/2 rounded-full bg-zinc-900 ring-2 ring-white"
                    style={{ left: `${c.breakEven.x}%`, top: `${c.breakEven.y}%` }}
                  />
                  <span
                    className={`absolute mt-3 rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-sm ${ALIGN[c.breakEven.align]}`}
                    style={{ left: `${c.breakEven.x}%`, top: `${c.breakEven.y}%` }}
                  >
                    Ponto de equilíbrio: {formatUnits(c.breakEven.units, saleUnit)}
                  </span>
                </>
              )}
            </div>
            <p className="mt-9 text-center text-xs text-zinc-500">Quantidade vendida no mês ({unitPluralName(saleUnit)})</p>
          </div>
        </>
      )}
    </Card>
  );
}

function ChartTable({ r, saleUnit }) {
  const rows = breakEvenTable(r);
  return (
    <div className="relative overflow-x-auto">
      <table className="table">
        <caption className="sr-only">Vendas, gastos e resultado do mês conforme a quantidade vendida</caption>
        <thead>
          <tr>
            <th scope="col">Vendendo</th>
            <th scope="col" className="text-right">Vendas</th>
            <th scope="col" className="text-right">Gastos</th>
            <th scope="col" className="text-right">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.units} className={row.isBreakEven ? 'bg-zinc-50 font-medium' : ''}>
              <th scope="row" className="text-left font-normal">
                {formatUnits(row.units, saleUnit)}
                {row.isBreakEven && ' '}
                {row.isBreakEven && <span className="ml-2 text-xs text-zinc-500">ponto de equilíbrio</span>}
                {row.isPlanned && ' '}
                {row.isPlanned && <span className="ml-2 text-xs text-zinc-500">previsto</span>}
              </th>
              <td className="tabular text-right">{formatBRL(row.revenue)}</td>
              <td className="tabular text-right">{formatBRL(row.costs)}</td>
              <td className={`tabular text-right ${row.isLoss ? 'text-red-700' : row.isProfit ? 'text-emerald-700' : ''}`}>
                {row.isLoss ? `− ${formatBRL(-row.result)}` : formatBRL(row.result)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductBreakEven({ item }) {
  const r = item.result;
  const [units, setUnits] = useState(r.fixed.monthlyVolume);
  const s = breakEvenSummary(r);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Answer name={item.product.name} s={s} saleUnit={r.saleUnit} productHref={href.product(item.product.id)} />
      <Simulator r={r} units={units} onUnits={setUnits} saleUnit={r.saleUnit} />
      <Chart r={r} units={units} saleUnit={r.saleUnit} />
    </div>
  );
}

export default function BreakEven({ id }) {
  const priced = usePricedProducts();
  const complete = priced.filter((p) => p.complete);
  const chosen = priced.find((p) => p.product.id === id) ?? complete[0] ?? null;

  const header = (
    <PageHeader
      title="Ponto de equilíbrio"
      description="Quantas unidades você precisa vender por mês para pagar todos os gastos. Daí para cima, é lucro."
    />
  );

  if (!chosen) {
    return (
      <>
        {header}
        <div className="card">
          <EmptyState
            icon="scale"
            title="Nenhum produto com preço completo"
            text="Quando um produto tiver todos os dados, aparece aqui quanto você precisa vender dele por mês."
            action={<LinkButton href={href.products}>Ver produtos</LinkButton>}
          />
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      {complete.length > 1 && (
        <div className="mb-6 max-w-sm">
          <Field label="Produto" id="equilibrio-produto">
            {(fieldId) => (
              <Select
                id={fieldId}
                value={chosen.product.id}
                onChange={(next) => navigate(href.breakEven(next))}
                options={complete.map((p) => ({ value: p.product.id, label: p.product.name }))}
              />
            )}
          </Field>
        </div>
      )}
      {chosen.complete ? (
        <ProductBreakEven key={chosen.product.id} item={chosen} />
      ) : (
        <div className="card">
          <EmptyState
            icon="alert"
            title={`${chosen.product.name} ainda não tem preço`}
            text="Complete os dados do produto para ver o ponto de equilíbrio."
            action={<LinkButton href={href.product(chosen.product.id)}>Completar produto</LinkButton>}
          />
        </div>
      )}
    </>
  );
}
