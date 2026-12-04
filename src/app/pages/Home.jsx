import { businessIssues, catalogSummary } from '../../core/catalog.js';
import { formatBRL, formatPct, unitName } from '../../core/format.js';
import { Button, Card, Icon, LinkButton, PageHeader } from '../components/ui.jsx';
import { useCreateProduct, usePricedProducts } from '../pricing.js';
import { href, navigate } from '../router.js';
import { useStore } from '../store.jsx';
import { ProductStatus } from './Products.jsx';

function Stat({ label, value, note, to }) {
  const body = (
    <>
      <p className="text-[13px] font-medium text-zinc-500">{label}</p>
      <p className="tabular mt-2 text-2xl font-semibold tracking-tight text-zinc-900">{value}</p>
      {note && <p className="mt-1 text-xs text-zinc-500">{note}</p>}
    </>
  );
  return to ? (
    <a href={to} className="card block p-5 transition-colors hover:border-zinc-300">
      {body}
    </a>
  ) : (
    <div className="card p-5">{body}</div>
  );
}

export default function Home() {
  const { state } = useStore();
  const priced = usePricedProducts();
  const create = useCreateProduct();

  const summary = catalogSummary(priced);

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
  const allDone = steps.every((s) => s.done);

  return (
    <>
      <PageHeader
        title="Início"
        description="Quanto custa produzir, quanto cobrar e quanto sobra para você, produto por produto."
        actions={
          <Button variant="primary" icon="plus" onClick={() => navigate(href.product(create()))}>
            Novo produto
          </Button>
        }
      />

      {!allDone && (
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
                {!step.done &&
                  (step.to ? (
                    <LinkButton href={step.to}>{step.cta}</LinkButton>
                  ) : (
                    <Button onClick={() => navigate(href.product(create()))}>{step.cta}</Button>
                  ))}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Produtos" value={priced.length} note={`${summary.complete} com preço completo`} to={href.products} />
        <Stat label="Matérias-primas" value={state.materials.length} note="cadastradas" to={href.materials} />
        <Stat label="Margem real média" value={summary.avgMarginPct === null ? '—' : formatPct(summary.avgMarginPct)} note="dos produtos completos" />
        <Stat
          label="Pendências"
          value={summary.pending}
          note={summary.pending === 0 ? 'Nenhum produto com dado faltando' : 'produtos com dado faltando'}
        />
      </div>

      {priced.length > 0 && (
        <Card
          title="Seus produtos"
          bodyClassName=""
          actions={
            <a href={href.products} className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:text-accent-600">
              Ver todos <Icon name="chevronRight" className="size-3.5" />
            </a>
          }
        >
          <ul className="divide-y divide-zinc-100">
            {priced.slice(0, 6).map(({ product: p, result: r, issues, complete: ok }) => (
              <li key={p.id}>
                <a href={href.product(p.id)} className="flex items-center gap-4 px-5 py-3.5 hover:bg-zinc-50/60">
                  <span className="min-w-0 flex-1 truncate font-medium text-zinc-900">{p.name || 'Produto sem nome'}</span>
                  <ProductStatus issues={issues} result={r} />
                  <span className="tabular w-36 text-right font-semibold text-zinc-900">
                    {ok ? (
                      <>
                        {formatBRL(r.finalPrice)}
                        <span className="ml-1 text-xs font-normal text-zinc-500">/{unitName(r.saleUnit)}</span>
                      </>
                    ) : (
                      <span className="font-normal text-zinc-400">—</span>
                    )}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
