// Resultado do produto: preço, composição, equilíbrio e projeção. Só mostra números
// que o core calculou; com dado faltando, mostra o que falta (RF-16, RN-15).
import { buildSummary } from '../../core/summary.js';
import { formatBRL, formatPct, formatUnits, unitName, unitPluralName } from '../../core/format.js';
import { href } from '../router.js';
import { useToast } from '../store.jsx';
import { Button, Icon } from './ui.jsx';

// Ordem fixa da paleta categórica: a cor segue a parte, nunca a posição.
const PARTS = {
  materials: { label: 'Matéria-prima', color: 'bg-series-1' },
  utilities: { label: 'Gás e energia', color: 'bg-series-2' },
  packaging: { label: 'Embalagem', color: 'bg-series-3' },
  labor: { label: 'Seu trabalho', color: 'bg-series-4' },
  fixed: { label: 'Custos fixos', color: 'bg-series-5' },
  fees: { label: 'Taxas de venda', color: 'bg-series-6' },
  profit: { label: 'Lucro', color: 'bg-series-7' },
};

function Composition({ breakdown }) {
  const parts = breakdown.map((b) => ({ ...b, ...PARTS[b.key] }));
  const description = parts.map((p) => `${p.label} ${formatPct(p.pct)}`).join(', ');
  return (
    <div>
      <h3 className="mb-3 text-[13px] font-medium text-zinc-700">Para onde vai o preço</h3>
      <div role="img" aria-label={`Composição do preço: ${description}`} className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {parts
          .filter((p) => p.pct > 0.05)
          .map((p) => (
            <div key={p.key} className={`${p.color} first:rounded-l-full last:rounded-r-full`} style={{ width: `${p.pct}%` }} title={`${p.label}: ${formatBRL(p.value)} (${formatPct(p.pct)})`} />
          ))}
      </div>
      <table className="mt-3 w-full text-[13px]">
        <caption className="sr-only">Composição do preço por parte</caption>
        <tbody>
          {parts.map((p) => (
            <tr key={p.key}>
              <th scope="row" className="py-1 text-left font-normal text-zinc-600">
                <span className={`mr-2 inline-block size-2 rounded-full align-middle ${p.color}`} aria-hidden="true" />
                {p.label}
              </th>
              <td className="tabular py-1 text-right text-zinc-900">{formatBRL(p.value)}</td>
              <td className="tabular w-14 py-1 text-right text-zinc-500">{formatPct(p.pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pending({ issues, onIssue }) {
  return (
    <div className="card">
      <div className="border-b border-zinc-100 px-5 py-4">
        <p className="flex items-center gap-2 font-semibold text-zinc-900">
          <Icon name="alert" className="size-4 text-amber-600" />
          {issues.length === 1 ? 'Falta 1 dado para o preço' : `Faltam ${issues.length} dados para o preço`}
        </p>
        <p className="mt-1 text-[13px] text-zinc-500">Campo vazio não vira zero: o preço só aparece quando estiver tudo aqui.</p>
      </div>
      <ul className="p-2">
        {issues.map((issue, i) => (
          <li key={`${issue.field}-${i}`}>
            <button type="button" onClick={() => onIssue(issue)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-zinc-700 hover:bg-zinc-50 pointer-coarse:min-h-11">
              <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
              <span className="flex-1">{issue.message}</span>
              <span className="text-xs text-zinc-400">{issue.area === 'negocio' ? 'Negócio' : issue.area === 'materia' ? 'Matéria-prima' : ''}</span>
              <Icon name="chevronRight" className="size-3.5 text-zinc-400" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ResultPanel({ product, result: r, issues, onIssue, forms = [] }) {
  const toast = useToast();
  if (issues.length > 0) return <Pending issues={issues} onIssue={onIssue} />;

  const per = unitName(r.saleUnit);

  async function share() {
    const text = buildSummary(product.name, r, forms);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.show('Ficha copiada. É só colar no WhatsApp ou onde quiser.');
      }
    } catch (error) {
      if (error?.name !== 'AbortError') toast.show('Não consegui copiar. Tente de novo.', { tone: 'error' });
    }
  }

  return (
    <div className="card divide-y divide-zinc-100">
      <div className="p-5">
        <p className="text-[13px] font-medium text-zinc-500">Preço sugerido</p>
        <p className="tabular mt-1 text-4xl font-semibold tracking-tight text-zinc-900">{formatBRL(r.finalPrice)}</p>
        <p className="mt-1 text-[13px] text-zinc-500">
          por {per}
          {product.roundUp && r.exactPrice !== r.finalPrice && <> · exato {formatBRL(r.exactPrice)}</>}
        </p>

        <dl className="mt-5 grid grid-cols-3 gap-3">
          <div>
            <dt className="text-xs text-zinc-500">Custo</dt>
            <dd className="tabular mt-0.5 font-semibold text-zinc-900">{formatBRL(r.totalUnitCost)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Lucro</dt>
            <dd className={`tabular mt-0.5 font-semibold ${r.isLoss ? 'text-red-700' : 'text-zinc-900'}`}>{formatBRL(r.netProfit)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Margem real</dt>
            <dd className="tabular mt-0.5 font-semibold text-zinc-900">{formatPct(r.effectiveMarginPct)}</dd>
          </div>
        </dl>

        {forms.some((f) => f.complete) && (
          <ul aria-label="Outras formas de venda" className="mt-4 space-y-1 rounded-lg bg-zinc-50 px-3 py-2.5 text-[13px]">
            {forms
              .filter((f) => f.complete)
              .map(({ form, result: f }) => (
                <li key={form.id} className="flex justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => document.getElementById('formas-de-venda')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="text-left text-zinc-700 hover:text-accent-700 hover:underline"
                  >
                    Em {unitPluralName(f.saleUnit)}
                  </button>
                  <span className="tabular font-semibold text-zinc-900">
                    {formatBRL(f.finalPrice)}
                    <span className="font-normal text-zinc-500"> por {unitName(f.saleUnit)}</span>
                  </span>
                </li>
              ))}
          </ul>
        )}

        {r.isLoss && (
          <p role="alert" className="mt-4 flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-800">
            <Icon name="alert" className="mt-0.5 size-4" />
            Com esse preço você paga para vender. Aumente a margem ou reveja os custos.
          </p>
        )}
        {r.divisorClamped && (
          <p className="mt-4 flex gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
            <Icon name="alert" className="mt-0.5 size-4" />
            Margem + taxa passaram de 95%. A conta usou o limite de 95%.
          </p>
        )}
      </div>

      <div className="p-5">
        <Composition breakdown={r.breakdown} />
      </div>

      <div className="space-y-4 p-5 text-[13px]">
        <div>
          <p className="font-medium text-zinc-700">Ponto de equilíbrio</p>
          {r.breakEvenUnits === null ? (
            <p className="mt-0.5 text-zinc-600">Com esse preço não dá para cobrir os custos fixos. Reveja o preço ou os custos.</p>
          ) : (
            <>
              <p className="tabular mt-0.5 text-lg font-semibold text-zinc-900">{formatUnits(r.breakEvenUnits, r.saleUnit)} por mês</p>
              <p className="text-zinc-600">É o mínimo para pagar os custos fixos. Daí para cima, é lucro.</p>
            </>
          )}
          {product && (
            <a href={href.breakEven(product.id)} className="mt-1.5 inline-flex items-center gap-1 font-medium text-accent-700 hover:underline">
              Ver gráfico e simular
              <Icon name="chevronRight" className="size-3.5" />
            </a>
          )}
        </div>
        <div>
          <p className="font-medium text-zinc-700">Vendendo {formatUnits(r.fixed.monthlyVolume, r.saleUnit)} por mês</p>
          <dl className="mt-1.5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-zinc-50 px-3 py-2.5">
              <dt className="text-xs text-zinc-500">Faturamento</dt>
              <dd className="tabular mt-0.5 font-semibold text-zinc-900">{formatBRL(r.projectedRevenue)}</dd>
            </div>
            <div className="rounded-lg bg-zinc-50 px-3 py-2.5">
              <dt className="text-xs text-zinc-500">Fica para você</dt>
              <dd className="tabular mt-0.5 font-semibold text-zinc-900">{formatBRL(r.projectedTotalGain)}</dd>
            </div>
          </dl>
          <p className="hint">“Fica para você” soma o lucro e o pagamento do seu trabalho.</p>
        </div>
      </div>

      <div className="p-4">
        <Button icon="clipboard" className="w-full" onClick={share}>
          Copiar ficha para enviar
        </Button>
      </div>
    </div>
  );
}
