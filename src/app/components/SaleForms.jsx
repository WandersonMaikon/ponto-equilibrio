// Outras formas de venda do mesmo produto (RN-18): o bolo inteiro ou em fatias, o
// salgado por unidade ou por cento. Só mostra números que o core calculou.
import { emptySaleForm, suggestedFormYield } from '../../core/catalog.js';
import { formatBRL, formatPct, formatUnits, unitName, unitPluralName } from '../../core/format.js';
import { SALE_UNITS } from '../../core/pricing.js';
import { makeId } from '../../state/storage.js';
import { Button, Card, Field, Icon, NumberInput, Select } from './ui.jsx';

const UNIT_OPTIONS = Object.entries(SALE_UNITS).map(([value, u]) => ({ value, label: u.plural }));

function focusForm(id) {
  setTimeout(() => document.getElementById(`f-form-${id}`)?.focus(), 0);
}

/** Confere o preço que a pessoa cobra: lucro ou prejuízo, sempre com ícone e texto. */
function PriceCheck({ check, unit }) {
  const per = unitName(unit);
  if (check.isLoss) {
    return (
      <p className="flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-800">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
        <span>
          Cobrando <strong className="tabular">{formatBRL(check.price)}</strong>, você tem <strong>prejuízo</strong> de{' '}
          <strong className="tabular">{formatBRL(-check.profit)}</strong> por {per}.
          {check.minPrice !== null && (
            <>
              {' '}
              Para não perder, cobre pelo menos <strong className="tabular">{formatBRL(check.minPrice)}</strong>.
            </>
          )}
        </span>
      </p>
    );
  }
  const diff = check.vsSuggested;
  return (
    <p className="flex gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-900">
      <Icon name="check" className="mt-0.5 size-4 shrink-0" />
      <span>
        Cobrando <strong className="tabular">{formatBRL(check.price)}</strong>, você lucra{' '}
        <strong className="tabular">{formatBRL(check.profit)}</strong> por {per} ({formatPct(check.marginPct)}).{' '}
        {Math.abs(diff) < 0.005
          ? 'É o preço sugerido.'
          : diff > 0
            ? `Está ${formatBRL(diff)} acima do sugerido.`
            : `Está ${formatBRL(-diff)} abaixo do sugerido, mas ainda dá lucro.`}
      </span>
    </p>
  );
}

function FormResult({ priced, main, mainComplete }) {
  const { form, result: r, complete, comparison: c, check, issues } = priced;
  const plural = unitPluralName(form.unit);

  if (!mainComplete) {
    return <p className="text-[13px] text-zinc-600">O preço aparece quando o produto estiver completo (veja o que falta no resultado).</p>;
  }
  if (!complete) {
    return (
      <p className="flex items-center gap-2 text-[13px] text-zinc-600">
        <Icon name="alert" className="size-4 shrink-0 text-amber-600" />
        Falta: {issues[0].message.toLocaleLowerCase('pt-BR')}.
      </p>
    );
  }

  const more = c.revenueDiff > 0.005;
  const less = c.revenueDiff < -0.005;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="text-[13px] font-medium text-zinc-600">Preço sugerido</p>
          <p className="tabular text-3xl font-semibold tracking-tight text-zinc-900">{formatBRL(r.finalPrice)}</p>
          <p className="text-[13px] text-zinc-600">por {unitName(form.unit)}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 pb-1 text-[13px]">
          <dt className="text-zinc-600">Custo</dt>
          <dd className="tabular text-right font-semibold text-zinc-900">{formatBRL(r.totalUnitCost)}</dd>
          <dt className="text-zinc-600">Lucro</dt>
          <dd className={`tabular text-right font-semibold ${r.isLoss ? 'text-red-700' : 'text-zinc-900'}`}>{formatBRL(r.netProfit)}</dd>
        </dl>
      </div>

      <div>
        <table className="w-full text-[13px]">
          <caption className="mb-1.5 text-left font-medium text-zinc-700">Uma produção vendida…</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Forma</th>
              <th scope="col">Vendas</th>
              <th scope="col">Lucro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 border-y border-zinc-200">
            <tr>
              <th scope="row" className="py-2 text-left font-medium text-zinc-900">
                em {formatUnits(r.yieldQty, form.unit)}
              </th>
              <td className="tabular py-2 text-right text-zinc-900">
                <span className="sr-only">vendas </span>
                {formatBRL(c.formRevenue)}
              </td>
              <td className="tabular w-32 py-2 text-right text-zinc-600">lucro {formatBRL(c.formProfit)}</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 text-left font-normal text-zinc-700">
                como {formatUnits(main.yieldQty, main.saleUnit)}
              </th>
              <td className="tabular py-2 text-right text-zinc-900">
                <span className="sr-only">vendas </span>
                {formatBRL(c.mainRevenue)}
              </td>
              <td className="tabular w-32 py-2 text-right text-zinc-600">lucro {formatBRL(c.mainProfit)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-1.5 text-[13px] text-zinc-600">
          {more && (
            <>
              Em {plural}, cada produção vende <strong className="tabular text-zinc-900">{formatBRL(c.revenueDiff)} a mais</strong>.
            </>
          )}
          {less && (
            <>
              Em {plural}, cada produção vende <strong className="tabular text-zinc-900">{formatBRL(-c.revenueDiff)} a menos</strong>.
            </>
          )}
          {!more && !less && <>Dos dois jeitos, cada produção vende o mesmo.</>}{' '}
          {c.extraCost > 0.005 && <>A embalagem e o tempo a mais custam {formatBRL(c.extraCost)} por produção, e já estão no preço.</>}
        </p>
      </div>

      {check && <PriceCheck check={check} unit={form.unit} />}

      <p className="text-[13px] text-zinc-600">
        {r.breakEvenUnits === null ? (
          <>Vendendo só em {plural}, com esse preço não dá para pagar os custos fixos.</>
        ) : (
          <>
            Vendendo só em {plural}, para pagar os custos fixos são pelo menos{' '}
            <strong className="tabular text-zinc-900">{formatUnits(r.breakEvenUnits, form.unit)} por mês</strong>.
          </>
        )}
      </p>
    </div>
  );
}

function SaleFormItem({ priced, product, main, mainComplete, onChange, onRemove }) {
  const { form } = priced;
  const singular = unitName(form.unit);
  const plural = unitPluralName(form.unit);
  const set = (patch) => onChange({ ...form, ...patch });

  function changeUnit(unit) {
    const suggested = suggestedFormYield(product, unit);
    set({ unit, yieldQty: suggested ?? form.yieldQty });
  }

  return (
    <li className="overflow-hidden rounded-xl border border-zinc-200">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2.5">
        <h3 className="font-semibold text-zinc-900">Em {plural}</h3>
        <Button variant="ghost" icon="trash" className="text-red-700 hover:bg-red-50 hover:text-red-800" aria-label={`Tirar a venda em ${plural}`} onClick={onRemove}>
          Tirar
        </Button>
      </div>
      <div className="grid gap-5 p-4 sm:grid-cols-2">
        <Field id={`f-form-${form.id}`} label="Uma produção rende" hint="Ex.: um bolo rende 12 fatias; 100 salgados são 1 cento.">
          {(fid) => (
            <div className="flex gap-2">
              <NumberInput id={fid} value={form.yieldQty} invalid={form.yieldQty === null} onChange={(yieldQty) => set({ yieldQty })} className="min-w-0" />
              <Select aria-label="Vendido em" value={form.unit} onChange={changeUnit} options={UNIT_OPTIONS} className="w-32" />
            </div>
          )}
        </Field>
        <Field label={`Embalagem por ${singular}`} hint="Saquinho, potinho, guardanapo… Não usa? Deixe vazio.">
          {(fid) => <NumberInput id={fid} prefix="R$" value={form.packaging} onChange={(packaging) => set({ packaging })} />}
        </Field>
        <Field label="Tempo a mais por produção" hint="Para cortar, separar e embalar. Não tem? Deixe vazio.">
          {(fid) => <NumberInput id={fid} suffix="min" value={form.extraMinutes} onChange={(extraMinutes) => set({ extraMinutes })} />}
        </Field>
        <Field label={`Quanto você cobra por ${singular}`} hint="Se quiser, para conferir o seu preço. Pode deixar vazio.">
          {(fid) => <NumberInput id={fid} prefix="R$" value={form.chargedPrice} onChange={(chargedPrice) => set({ chargedPrice })} />}
        </Field>
      </div>
      <section aria-label={`Resultado em ${plural}`} className="border-t border-zinc-100 bg-zinc-50/70 p-4">
        <FormResult priced={priced} main={main} mainComplete={mainComplete} />
      </section>
    </li>
  );
}

export default function SaleForms({ product, main, mainComplete, forms, onChange, onRemove }) {
  const list = product.saleForms ?? [];

  function add() {
    const form = emptySaleForm(product, makeId('f'));
    onChange([...list, form]);
    focusForm(form.id);
  }

  return (
    <Card
      id="formas-de-venda"
      title="Outras formas de venda"
      description="Vende o mesmo produto de outro jeito? Ex.: o bolo inteiro ou em fatias, o salgado por unidade ou por cento, o sabonete em barra ou em pedaços."
      actions={
        list.length > 0 && (
          <Button icon="plus" onClick={add}>
            Adicionar outra
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-[13px] text-zinc-600">
            O app divide a mesma produção do jeito que você vende e mostra o preço de cada pedaço, quanto cada produção vende e se o seu preço dá lucro.
          </p>
          <Button icon="plus" onClick={add}>
            Adicionar forma de venda
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {forms.map((priced) => (
            <SaleFormItem
              key={priced.form.id}
              priced={priced}
              product={product}
              main={main}
              mainComplete={mainComplete}
              onChange={(next) => onChange(list.map((f) => (f.id === next.id ? next : f)))}
              onRemove={() => onRemove(list.filter((f) => f.id !== priced.form.id), priced.form)}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
