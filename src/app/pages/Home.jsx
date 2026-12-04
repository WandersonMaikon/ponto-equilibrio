// Início: o painel do mês. Todo número vem do core (catalog.js); aqui só se formata.
import { useState } from 'react';
import { attentionItems, businessIssues, catalogSummary, hourlyRate, monthlyForecast, productLeftovers } from '../../core/catalog.js';
import { formatBRL, formatPct, formatUnits, unitName } from '../../core/format.js';
import { Badge, Button, Card, Icon, LinkButton, PageHeader, Select } from '../components/ui.jsx';
import { useCreateProduct, usePricedProducts } from '../pricing.js';
import { href, navigate } from '../router.js';
import { useStore } from '../store.jsx';

// Mesma ordem e cores da composição na ficha do produto (ResultPanel).
const PARTS = {
  materials: { label: 'Matéria-prima', color: 'bg-series-1', ink: 'text-white' },
  utilities: { label: 'Gás e energia', color: 'bg-series-2', ink: 'text-zinc-950' },
  packaging: { label: 'Embalagem', color: 'bg-series-3', ink: 'text-zinc-950' },
  labor: { label: 'Seu trabalho', color: 'bg-series-4', ink: 'text-zinc-950' },
  fixed: { label: 'Custos fixos', color: 'bg-series-5', ink: 'text-zinc-950' },
  fees: { label: 'Taxas de venda', color: 'bg-series-6', ink: 'text-white' },
  profit: { label: 'Lucro', color: 'bg-series-7', ink: 'text-white' },
};

function FirstSteps({ steps, onCreate }) {
  return (
    <Card title="Primeiros passos" description="Três passos e você tem o preço certo do seu primeiro produto." className="mb-6">
      <ol className="divide-y divide-zinc-100">
        {steps.map((step, i) => (
          <li key={step.title} className="flex flex-wrap items-center gap-4 py-3.5 first:pt-0 last:pb-0">
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                step.done ? 'bg-emerald-50 text-emerald-700' : 'border border-zinc-300 text-zinc-500'
              }`}
            >
              {step.done ? <Icon name="check" className="size-4" /> : i + 1}
              <span className="sr-only">{step.done ? '(feito)' : '(a fazer)'}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className={`font-medium ${step.done ? 'text-zinc-500 line-through decoration-zinc-300' : 'text-zinc-900'}`}>{step.title}</p>
              <p className="text-[13px] text-zinc-500">{step.text}</p>
            </div>
            {!step.done && (step.to ? <LinkButton href={step.to}>{step.cta}</LinkButton> : <Button onClick={onCreate}>{step.cta}</Button>)}
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Cartão de destaque escuro (herdado do card de preço do protótipo): a previsão do mês. */
function ForecastCard({ forecast, firstProductHref }) {
  const empty = forecast.products === 0;
  return (
    <section
      aria-labelledby="previsao-titulo"
      className="relative overflow-hidden rounded-xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800 p-6 text-white shadow-lg ring-1 ring-zinc-900/5 lg:col-span-2"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-accent-500/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-accent-700/20 blur-3xl" />

      <div className="relative">
        <h2 id="previsao-titulo" className="text-xs font-semibold tracking-wider text-accent-200 uppercase">
          Previsão do mês
        </h2>

        {empty ? (
          <div className="mt-4 max-w-md">
            <p className="text-2xl font-semibold tracking-tight">Quanto sobra para você no mês?</p>
            <p className="mt-2 text-sm text-zinc-400">
              Assim que um produto estiver completo, aparece aqui o faturamento, os custos e quanto fica para você se vender o previsto.
            </p>
            {firstProductHref && (
              <a href={firstProductHref} className="btn mt-5 bg-white text-zinc-900 hover:bg-zinc-100">
                Completar produto
              </a>
            )}
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm text-zinc-400">Fica para você</p>
            <p className="text-[2.75rem] leading-tight font-semibold tracking-tight sm:text-5xl">{formatBRL(forecast.forYou)}</p>
            <p className="mt-2 text-sm text-zinc-400">
              seu trabalho + lucro, vendendo o previsto de {forecast.products === 1 ? '1 produto' : `${forecast.products} produtos`}
            </p>

            <dl className="mt-6 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-5 sm:grid-cols-3">
              <div className="rounded-lg bg-white/5 px-4 py-3 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3">
                <dt className="text-xs text-zinc-400">Faturamento</dt>
                <dd className="mt-1 shrink-0 text-lg font-semibold max-sm:mt-0">{formatBRL(forecast.revenue)}</dd>
              </div>
              <div className="rounded-lg bg-white/5 px-4 py-3 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3">
                <dt className="text-xs text-zinc-400">Custos<span className="max-sm:hidden"> (matéria-prima, gás, embalagem, taxas, fixos)</span></dt>
                <dd className="mt-1 shrink-0 text-lg font-semibold max-sm:mt-0">{formatBRL(forecast.costs)}</dd>
              </div>
              <div className={`rounded-lg px-4 py-3 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3 ${forecast.profit < 0 ? 'bg-red-500/15 ring-1 ring-red-400/30' : 'bg-emerald-500/10 ring-1 ring-emerald-400/20'}`}>
                <dt className={`text-xs ${forecast.profit < 0 ? 'text-red-200' : 'text-emerald-200'}`}>Lucro do negócio</dt>
                <dd className="mt-1 shrink-0 text-lg font-semibold max-sm:mt-0">
                  {formatBRL(forecast.profit)}
                  {forecast.marginPct !== null && <span className="ml-1.5 text-xs font-normal text-zinc-400">{formatPct(forecast.marginPct)}</span>}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <div className="flex items-baseline justify-between text-xs text-zinc-400">
                <span>Custos fixos do mês ({formatBRL(forecast.fixedCosts)}) cobertos</span>
                <span className="font-medium text-zinc-200">{formatPct(forecast.fixedCostsCoveredPct)}</span>
              </div>
              <div
                role="meter"
                aria-label="Custos fixos cobertos"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(forecast.fixedCostsCoveredPct)}
                className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
              >
                <div className="h-full rounded-full bg-accent-500" style={{ width: `${forecast.fixedCostsCoveredPct}%` }} />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

const ATTENTION = {
  loss: { tone: 'danger', icon: 'alert' },
  clamped: { tone: 'warning', icon: 'alert' },
  pending: { tone: 'warning', icon: 'alert' },
  material: { tone: 'warning', icon: 'layers' },
};

function AttentionCard({ items }) {
  return (
    <Card title="Precisa da sua atenção" bodyClassName="" className="flex flex-col">
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-emerald-50 text-emerald-700">
            <Icon name="check" className="size-5" />
          </span>
          <p className="mt-3 font-medium text-zinc-900">Tudo em dia</p>
          <p className="mt-0.5 text-[13px] text-zinc-500">Nenhum produto com dado faltando ou prejuízo.</p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {items.slice(0, 6).map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <a
                href={item.kind === 'material' ? href.materials : href.product(item.id)}
                className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-50/60 pointer-coarse:min-h-11"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-zinc-900">{item.name}</span>
                </span>
                <Badge tone={ATTENTION[item.kind].tone} icon={ATTENTION[item.kind].icon}>
                  {item.detail}
                </Badge>
                <Icon name="chevronRight" className="size-3.5 text-zinc-400" />
              </a>
            </li>
          ))}
          {items.length > 6 && <li className="px-5 py-3 text-[13px] text-zinc-500">e mais {items.length - 6}…</li>}
        </ul>
      )}
    </Card>
  );
}

function Stat({ icon, label, value, note, to }) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-accent-50 text-accent-600 max-sm:hidden">
          <Icon name={icon} className="size-4" />
        </span>
        <p className="text-[13px] font-medium text-zinc-500">{label}</p>
      </div>
      <p className="mt-3 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">{value}</p>
      {note && <p className="mt-0.5 text-xs text-zinc-500">{note}</p>}
    </>
  );
  return to ? (
    <a href={to} className="card block p-4 transition sm:p-5 hover:border-zinc-300 hover:shadow-sm">
      {body}
    </a>
  ) : (
    <div className="card p-4 sm:p-5">{body}</div>
  );
}

/** Barras ordenadas, uma cor só: quanto cada produto deixa no mês (RN-16). */
function LeftoverChart({ rows }) {
  return (
    <Card
      title="Quanto cada produto deixa no mês"
      description="Vendendo o previsto, depois de pagar matéria-prima, gás, embalagem, taxas e o seu trabalho. Os custos fixos saem do total, no cartão do mês."
      bodyClassName="px-5 py-4"
      className="lg:col-span-2"
    >
      {rows.length === 0 ? (
        <p className="py-6 text-center text-zinc-500">Nenhum produto completo ainda.</p>
      ) : (
        <ul className="space-y-1">
          {rows.slice(0, 8).map((row) => (
            <li key={row.id}>
              <a
                href={href.product(row.id)}
                title={`${row.name}: ${formatBRL(row.leftover)} no mês (${formatUnits(row.volume, row.saleUnit)} a ${formatBRL(row.price)})`}
                className="group -mx-2 block rounded-lg px-2 py-2 hover:bg-zinc-50"
              >
                <span className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="truncate font-medium text-zinc-800 group-hover:text-accent-700">{row.name || 'Produto sem nome'}</span>
                  <span className="shrink-0 text-zinc-500">
                    {formatUnits(row.volume, row.saleUnit)} × {formatBRL(row.price)}
                  </span>
                </span>
                <span className="mt-1.5 flex items-center gap-3">
                  <span className="h-3 flex-1">
                    <span className="block h-full rounded-r bg-accent-600 group-hover:bg-accent-700" style={{ width: `${row.barPct}%` }} />
                  </span>
                  <span className={`tabular w-28 shrink-0 text-right text-sm font-semibold ${row.leftover < 0 ? 'text-red-700' : 'text-zinc-900'}`}>
                    {formatBRL(row.leftover)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Barra segmentada alta: para onde vai o preço de um produto. */
function PriceSplit({ priced }) {
  const complete = priced.filter((p) => p.complete);
  const [selected, setSelected] = useState(null);
  const current = complete.find((p) => p.product.id === selected) ?? complete[0];

  return (
    <Card title="Para onde vai o preço" description="De cada real que o cliente paga." bodyClassName="px-5 py-4">
      {!current ? (
        <p className="py-6 text-center text-zinc-500">Complete um produto para ver.</p>
      ) : (
        <>
          {complete.length > 1 && (
            <Select
              aria-label="Produto"
              className="mb-4"
              value={current.product.id}
              onChange={setSelected}
              options={complete.map((p) => ({ value: p.product.id, label: p.product.name || 'Produto sem nome' }))}
            />
          )}
          <p className="text-[13px] text-zinc-500">
            {current.product.name} · <span className="font-medium text-zinc-900">{formatBRL(current.result.finalPrice)}</span> por{' '}
            {unitName(current.result.saleUnit)}
          </p>
          {(() => {
            const parts = current.result.breakdown.map((b) => ({ ...b, ...PARTS[b.key] }));
            const label = parts.map((p) => `${p.label} ${formatPct(p.pct)}`).join(', ');
            return (
              <>
                <div role="img" aria-label={`Composição do preço: ${label}`} className="mt-3 flex h-7 gap-0.5">
                  {parts
                    .filter((p) => p.pct > 0.05)
                    .map((p) => (
                      <div
                        key={p.key}
                        title={`${p.label}: ${formatBRL(p.value)} (${formatPct(p.pct)})`}
                        className={`${p.color} ${p.ink} flex items-center overflow-visible rounded px-1.5 text-[11px] font-semibold whitespace-nowrap`}
                        style={{ width: `${p.pct}%` }}
                      >
                        {p.pct >= 11 ? formatPct(p.pct) : ''}
                      </div>
                    ))}
                </div>
                <ul className="mt-4 space-y-1.5 text-[13px]">
                  {parts.map((p) => (
                    <li key={p.key} className="flex items-center gap-2">
                      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${p.color}`} />
                      <span className="flex-1 text-zinc-600">
                        {p.label}
                        {p.pct > 0.05 && p.pct < 11 && <span className="ml-1 text-zinc-400">{formatPct(p.pct)}</span>}
                      </span>
                      <span className="tabular text-zinc-900">{formatBRL(p.value)}</span>
                    </li>
                  ))}
                </ul>
              </>
            );
          })()}
        </>
      )}
    </Card>
  );
}

export default function Home() {
  const { state } = useStore();
  const priced = usePricedProducts();
  const create = useCreateProduct();
  const newProduct = () => navigate(href.product(create()));

  const summary = catalogSummary(priced);
  const forecast = monthlyForecast(state.business, priced);
  const leftovers = productLeftovers(priced);
  const attention = attentionItems(priced, state.materials, state.products);
  const rate = hourlyRate(state.business);
  const month = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const steps = [
    {
      done: businessIssues(state.business).length === 0,
      title: 'Conte sobre o seu negócio',
      text: 'Quanto quer ganhar, quantas horas trabalha e os custos fixos do mês.',
      to: href.business,
      cta: 'Preencher',
    },
    {
      done: state.materials.length > 0,
      title: 'Cadastre as matérias-primas',
      text: 'O que você compra para produzir e quanto paga pelo pacote.',
      to: href.materials,
      cta: 'Cadastrar',
    },
    {
      done: summary.complete > 0,
      title: 'Monte o primeiro produto',
      text: 'O que vai na produção, quanto rende e seu tempo. O preço aparece na hora.',
      to: priced[0] ? href.product(priced[0].product.id) : null,
      cta: priced[0] ? 'Continuar' : 'Criar produto',
    },
  ];
  const firstIncomplete = priced.find((p) => !p.complete);

  return (
    <>
      <PageHeader
        title="Início"
        description={`Seu negócio em ${month}: quanto entra, quanto custa e quanto fica para você.`}
        actions={
          <Button variant="primary" icon="plus" onClick={newProduct}>
            Novo produto
          </Button>
        }
      />

      {!steps.every((s) => s.done) && <FirstSteps steps={steps} onCreate={newProduct} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <ForecastCard forecast={forecast} firstProductHref={firstIncomplete ? href.product(firstIncomplete.product.id) : null} />
        <AttentionCard items={attention} />
      </div>

      <div className="my-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat icon="box" label="Produtos" value={summary.total} note={`${summary.complete} com preço completo`} to={href.products} />
        <Stat icon="layers" label="Matérias-primas" value={state.materials.length} note="no cadastro" to={href.materials} />
        <Stat icon="store" label="Sua hora vale" value={rate === null ? '—' : formatBRL(rate)} note="pelo que quer ganhar no mês" to={href.business} />
        <Stat
          icon="check"
          label="Margem real média"
          value={summary.avgMarginPct === null ? '—' : formatPct(summary.avgMarginPct)}
          note="dos produtos completos"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <LeftoverChart rows={leftovers} />
        <PriceSplit priced={priced} />
      </div>
    </>
  );
}
