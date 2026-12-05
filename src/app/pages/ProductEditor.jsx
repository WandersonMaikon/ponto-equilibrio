import { useEffect, useMemo, useState } from 'react';
import { itemCost, priceProduct, priceSaleForms } from '../../core/catalog.js';
import { formatBRL, unitPluralName } from '../../core/format.js';
import { LIMITS, SALE_UNITS } from '../../core/pricing.js';
import { UNITS, compatibleUnits } from '../../core/units.js';
import { makeId } from '../../state/storage.js';
import MaterialDialog from '../components/MaterialDialog.jsx';
import ResultPanel from '../components/ResultPanel.jsx';
import SaleForms from '../components/SaleForms.jsx';
import { Button, Card, EmptyState, Field, LinkButton, NumberInput, PageHeader, Segmented, Select, TextInput } from '../components/ui.jsx';
import { href, navigate } from '../router.js';
import { useStore } from '../store.jsx';

const SALE_UNIT_OPTIONS = Object.entries(SALE_UNITS).map(([value, u]) => ({ value, label: u.plural }));
const ITEM_GRID = 'sm:grid-cols-[minmax(0,1fr)_7.5rem_6.5rem_6.5rem_2.25rem] sm:gap-3';
const HEATING_OPTIONS = [
  { value: 'gas', label: 'Gás' },
  { value: 'electric', label: 'Elétrico' },
  { value: 'none', label: 'Não usa' },
];

/** Leva o foco a um campo da página (usado pela lista do que falta). */
function focusField(field) {
  const el = document.getElementById(`f-${field}`);
  if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.focus({ preventScroll: true });
}

function PercentField({ id, label, hint, value, max, onChange }) {
  return (
    <Field id={id} label={label} hint={hint}>
      {(fieldId) => (
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={max}
            step={1}
            value={value ?? 0}
            onChange={(e) => onChange(Number(e.target.value))}
            className="h-9 flex-1 accent-accent-600"
            aria-label={`${label} (controle deslizante)`}
          />
          <NumberInput id={fieldId} suffix="%" max={max} value={value} onChange={(v) => onChange(v ?? 0)} className="w-24" />
        </div>
      )}
    </Field>
  );
}

function Composition({ product, materials, onChange, onEditMaterial, onNewMaterial, materialsPerBatch }) {
  const byId = new Map(materials.map((m) => [m.id, m]));
  const used = new Set(product.items.map((i) => i.materialId));
  const available = materials.filter((m) => !used.has(m.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const setItem = (index, patch) => onChange(product.items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const removeItem = (index) => onChange(product.items.filter((_, i) => i !== index));

  function addItem(materialId) {
    const material = byId.get(materialId);
    if (!material) return;
    onChange([...product.items, { materialId, qty: null, unit: UNITS[material.packUnit].base }]);
    setTimeout(() => document.getElementById(`qty-${materialId}`)?.focus(), 0);
  }

  return (
    <Card
      id="composicao"
      title="Composição"
      description="O que vai em uma produção e quanto de cada coisa."
      bodyClassName=""
      actions={
        <Button variant="ghost" icon="plus" onClick={onNewMaterial}>
          Cadastrar matéria-prima
        </Button>
      }
    >
      {product.items.length > 0 && (
        <div>
          {/* Computador: colunas alinhadas. Celular: nome em cima, campos embaixo. */}
          <div aria-hidden="true" className={`hidden border-b border-zinc-200 bg-zinc-50/60 px-4 py-2.5 text-xs font-medium text-zinc-500 sm:grid ${ITEM_GRID}`}>
            <span>Matéria-prima</span>
            <span>Quantidade</span>
            <span>Unidade</span>
            <span className="text-right">Custo</span>
            <span />
          </div>
          <ul className="divide-y divide-zinc-100">
            {product.items.map((item, index) => {
              const material = byId.get(item.materialId);
              if (!material) return null;
              const cost = itemCost(item, material);
              const units = compatibleUnits(material.packUnit);
              const unitOk = units.includes(item.unit);
              return (
                <li key={item.materialId} className={`grid gap-2 px-4 py-3 sm:items-center ${ITEM_GRID}`}>
                  <button type="button" className="text-left font-medium text-zinc-900 hover:text-accent-700" onClick={() => onEditMaterial(material)}>
                    {material.name}
                  </button>
                  <div className="flex items-center gap-2 sm:contents">
                    <NumberInput
                      id={`qty-${item.materialId}`}
                      aria-label={`Quantidade de ${material.name}`}
                      value={item.qty}
                      invalid={item.qty === null}
                      onChange={(qty) => setItem(index, { qty })}
                      className="w-24 sm:w-full"
                    />
                    <Select
                      aria-label={`Unidade de ${material.name}`}
                      value={unitOk ? item.unit : ''}
                      aria-invalid={unitOk ? undefined : 'true'}
                      onChange={(unit) => setItem(index, { unit })}
                      className="w-24 sm:w-full"
                      options={[
                        ...(unitOk ? [] : [{ value: '', label: 'Escolha', disabled: true }]),
                        ...units.map((u) => ({ value: u, label: UNITS[u].label })),
                      ]}
                    />
                    <span className="tabular ml-auto text-right text-zinc-700 sm:ml-0">
                      {cost === null ? <span className="text-zinc-400">—</span> : formatBRL(cost)}
                    </span>
                    <Button variant="ghost" iconOnly icon="x" aria-label={`Tirar ${material.name} da composição`} onClick={() => removeItem(index)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className={`flex flex-wrap items-center gap-3 p-4 ${product.items.length > 0 ? 'border-t border-zinc-100' : ''}`}>
        {materials.length === 0 ? (
          <p className="text-zinc-500">
            Você ainda não cadastrou matérias-primas.{' '}
            <button type="button" id="f-items" className="font-medium text-accent-700 hover:underline" onClick={onNewMaterial}>
              Cadastre a primeira
            </button>{' '}
            para montar a composição.
          </p>
        ) : (
          <Select
            id="f-items"
            className="max-w-xs"
            value=""
            onChange={addItem}
            aria-label="Adicionar matéria-prima à composição"
            options={[
              { value: '', label: available.length ? '+ Adicionar matéria-prima…' : 'Todas já estão na composição', disabled: true },
              ...available.map((m) => ({ value: m.id, label: m.name })),
            ]}
            disabled={available.length === 0}
          />
        )}
        {product.items.length > 0 && (
          <p className="ml-auto text-[13px] text-zinc-500">
            Matéria-prima da produção: <strong className="tabular font-semibold text-zinc-900">{formatBRL(materialsPerBatch)}</strong>
          </p>
        )}
      </div>
    </Card>
  );
}

export default function ProductEditor({ id }) {
  const { state, dispatch, withUndo } = useStore();
  const product = state.products.find((p) => p.id === id);
  const [materialDialog, setMaterialDialog] = useState(null); // null · { material?, addToProduct? }

  const priced = useMemo(
    () => (product ? priceProduct(state.business, product, state.materials) : null),
    [product, state.business, state.materials],
  );
  const forms = useMemo(
    () => (product && priced ? priceSaleForms(state.business, product, state.materials, priced) : []),
    [product, priced, state.business, state.materials],
  );

  // Produto novo: já começa no nome.
  useEffect(() => {
    if (product && !product.name) setTimeout(() => document.getElementById('f-name')?.focus(), 0);
  }, [id]);

  if (!product) {
    return (
      <>
        <PageHeader title="Produto não encontrado" back={{ href: href.products, label: 'Produtos' }} />
        <div className="card">
          <EmptyState title="Esse produto não existe mais" text="Ele pode ter sido excluído." action={<LinkButton href={href.products}>Ver produtos</LinkButton>} />
        </div>
      </>
    );
  }

  const update = (patch) => dispatch({ type: 'product/update', id, patch });
  const setHeating = (patch) => update({ heating: { ...product.heating, ...patch } });
  const setAppliances = (patch) => update({ appliances: { ...product.appliances, ...patch } });
  const unit = SALE_UNITS[product.yield.unit] ?? SALE_UNITS.un;
  const { result, issues } = priced;

  function onIssue(issue) {
    if (issue.area === 'negocio') {
      navigate(href.business);
      setTimeout(() => focusField(issue.field), 60);
    } else if (issue.area === 'materia') {
      setMaterialDialog({ material: state.materials.find((m) => m.id === issue.field) });
    } else {
      focusField(issue.field);
    }
  }

  function duplicate() {
    const newId = makeId('p');
    dispatch({ type: 'product/duplicate', id, newId });
    navigate(href.product(newId));
  }

  function remove() {
    withUndo({ type: 'product/delete', id }, `"${product.name || 'Produto'}" excluído.`);
    navigate(href.products);
  }

  return (
    <>
      <PageHeader
        title={product.name || 'Novo produto'}
        back={{ href: href.products, label: 'Produtos' }}
        actions={
          <>
            <Button icon="copy" onClick={duplicate}>
              Duplicar
            </Button>
            <Button variant="ghost" icon="trash" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={remove}>
              Excluir
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card title="Identificação">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
              <Field id="f-name" label="Nome do produto" hint="Ex.: Bolo de cenoura, Sabonete de lavanda, Vela aromática 150 g.">
                {(fid) => <TextInput id={fid} value={product.name} onChange={(name) => update({ name })} maxLength={120} />}
              </Field>
              <Field id="f-yield" label="Uma produção rende" hint="Quantas unidades de venda saem de uma vez.">
                {(fid) => (
                  <div className="flex gap-2">
                    <NumberInput id={fid} value={product.yield.qty} onChange={(qty) => update({ yield: { ...product.yield, qty } })} className="min-w-0" />
                    <Select
                      aria-label="Unidade de venda"
                      value={product.yield.unit}
                      onChange={(u) => update({ yield: { ...product.yield, unit: u } })}
                      options={SALE_UNIT_OPTIONS}
                      className="w-32"
                    />
                  </div>
                )}
              </Field>
            </div>
          </Card>

          <Composition
            product={product}
            materials={state.materials}
            materialsPerBatch={result.materialsPerBatch}
            onChange={(items) => update({ items })}
            onEditMaterial={(material) => setMaterialDialog({ material })}
            onNewMaterial={() => setMaterialDialog({ addToProduct: true })}
          />

          <Card title="Forno, fogão e aparelhos" description="Gás e energia gastos em uma produção.">
            <div className="space-y-5">
              <div>
                <p className="label">Vai ao forno ou fogão?</p>
                <Segmented label="Tipo de forno ou fogão" value={product.heating.type} onChange={(type) => setHeating({ type })} options={HEATING_OPTIONS} />
              </div>
              {product.heating.type !== 'none' && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="f-heating" label="Tempo ligado por produção" hint="Só o tempo em que fica aceso.">
                    {(fid) => <NumberInput id={fid} suffix="min" value={product.heating.minutes} onChange={(minutes) => setHeating({ minutes })} />}
                  </Field>
                  {product.heating.type === 'gas' ? (
                    <Field label="Consumo de gás" hint="Forno doméstico gasta perto de 0,15 kg/h; boca grande do fogão, cerca de 0,25 kg/h.">
                      {(fid) => (
                        <NumberInput id={fid} suffix="kg/h" value={product.heating.gasConsumptionKgH} onChange={(v) => setHeating({ gasConsumptionKgH: v })} />
                      )}
                    </Field>
                  ) : (
                    <Field label="Potência" hint="Na etiqueta ou no manual. Forno elétrico comum: 1.500 a 2.000 W.">
                      {(fid) => <NumberInput id={fid} suffix="W" value={product.heating.electricWatts} onChange={(v) => setHeating({ electricWatts: v })} />}
                    </Field>
                  )}
                </div>
              )}
              <div className="grid gap-5 border-t border-zinc-100 pt-5 sm:grid-cols-2">
                <Field label="Aparelhos elétricos (potência)" hint="Batedeira, liquidificador, pistola de cola… Some os que usa. Não usa? Deixe vazio.">
                  {(fid) => <NumberInput id={fid} suffix="W" value={product.appliances.watts} onChange={(watts) => setAppliances({ watts })} />}
                </Field>
                <Field label="Tempo de uso dos aparelhos" hint="Por produção.">
                  {(fid) => <NumberInput id={fid} suffix="min" value={product.appliances.minutes} onChange={(minutes) => setAppliances({ minutes })} />}
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Trabalho e embalagem">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="f-laborMinutes"
                label="Seu tempo de trabalho por produção"
                hint="Só o tempo em que você está trabalhando nela: separar, preparar, montar, embalar. Espera não conta."
              >
                {(fid) => <NumberInput id={fid} suffix="min" value={product.laborMinutes} onChange={(laborMinutes) => update({ laborMinutes })} />}
              </Field>
              <Field label={`Embalagem por ${unit.singular}`} hint="Caixa, saquinho, etiqueta, fita… Não usa? Deixe vazio.">
                {(fid) => <NumberInput id={fid} prefix="R$" value={product.packaging} onChange={(packaging) => update({ packaging })} />}
              </Field>
            </div>
          </Card>

          <Card title="Venda">
            <div className="grid gap-5 sm:grid-cols-2">
              <PercentField
                id="f-marginPct"
                label="Margem de lucro"
                hint="Quanto do preço é lucro, depois de pagar tudo."
                value={product.marginPct}
                max={LIMITS.marginPct.max}
                onChange={(marginPct) => update({ marginPct })}
              />
              <PercentField
                id="f-salesFeePct"
                label="Taxa de venda"
                hint="Maquininha, aplicativo ou marketplace. Venda direta? 0%."
                value={product.salesFeePct}
                max={LIMITS.salesFeePct.max}
                onChange={(salesFeePct) => update({ salesFeePct })}
              />
              <Field id="f-monthlyVolume" label="Quanto você vende por mês" hint="Uma estimativa serve. É por ela que os custos fixos são divididos.">
                {(fid) => (
                  <NumberInput id={fid} suffix={unit.plural} value={product.monthlyVolume} onChange={(monthlyVolume) => update({ monthlyVolume })} className="pr-20" />
                )}
              </Field>
              <label className="flex items-start gap-3 self-center rounded-lg pt-2 sm:pt-6">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-accent-600 pointer-coarse:size-6"
                  checked={product.roundUp}
                  onChange={(e) => update({ roundUp: e.target.checked })}
                />
                <span>
                  <span className="block font-medium text-zinc-800">Arredondar o preço para cima</span>
                  <span className="text-xs text-zinc-500">Ex.: R$ 38,82 vira R$ 39,00.</span>
                </span>
              </label>
            </div>
          </Card>

          <SaleForms
            product={product}
            main={result}
            mainComplete={priced.complete}
            forms={forms}
            onChange={(saleForms) => update({ saleForms })}
            onRemove={(saleForms, form) =>
              withUndo({ type: 'product/update', id, patch: { saleForms } }, `Venda em ${unitPluralName(form.unit)} tirada.`)
            }
          />
        </div>

        <aside aria-label="Resultado" className="order-first lg:sticky lg:top-8 lg:order-none">
          <ResultPanel product={product} result={result} issues={issues} onIssue={onIssue} forms={forms} />
        </aside>
      </div>

      <MaterialDialog
        open={materialDialog !== null}
        material={materialDialog?.material ?? null}
        onClose={() => setMaterialDialog(null)}
        onSaved={(material) => {
          if (materialDialog?.addToProduct && !product.items.some((i) => i.materialId === material.id)) {
            update({ items: [...product.items, { materialId: material.id, qty: null, unit: UNITS[material.packUnit].base }] });
            setTimeout(() => document.getElementById(`qty-${material.id}`)?.focus(), 50);
          }
        }}
      />
    </>
  );
}
