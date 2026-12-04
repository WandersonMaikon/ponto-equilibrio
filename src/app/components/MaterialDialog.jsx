// Cadastro e edição de matéria-prima, numa gaveta lateral. Usado na página
// Matérias-primas e direto da ficha do produto.
import { useState } from 'react';
import { isDuplicateMaterial, productsUsing, referencePrice } from '../../core/catalog.js';
import { formatBRL } from '../../core/format.js';
import { UNITS, UNIT_KEYS } from '../../core/units.js';
import { makeId } from '../../state/storage.js';
import { useStore, useToast } from '../store.jsx';
import { Button, Dialog, Field, NumberInput, Select, TextInput } from './ui.jsx';

export const UNIT_LABELS = {
  g: 'g (grama)',
  kg: 'kg (quilo)',
  ml: 'ml (mililitro)',
  L: 'L (litro)',
  un: 'un (unidade)',
  duzia: 'dúzia',
};

const UNIT_OPTIONS = UNIT_KEYS.map((key) => ({ value: key, label: UNIT_LABELS[key] }));

function MaterialForm({ material, onClose, onSaved }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState(
    () => material ?? { name: '', packPrice: null, packQty: null, packUnit: 'g' },
  );
  const [tried, setTried] = useState(false);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const name = draft.name.trim();
  const duplicate = name && isDuplicateMaterial({ ...draft, name }, state.materials);
  const nameError = tried && !name ? 'Dê um nome para encontrar depois.' : duplicate ? `Já existe "${name}" medida em ${UNITS[draft.packUnit].base}. Edite a que já existe.` : null;
  const reference = referencePrice(draft);
  const usedIn = material ? productsUsing(material.id, state.products) : [];
  const baseChanged = material && UNITS[material.packUnit].base !== UNITS[draft.packUnit].base;

  function submit(event) {
    event.preventDefault();
    setTried(true);
    if (!name || duplicate) return;
    const saved = { ...draft, name, id: material?.id ?? makeId('m') };
    dispatch({ type: 'material/save', material: saved });
    toast.show(material ? 'Matéria-prima atualizada.' : `"${name}" cadastrada.`);
    onSaved?.(saved);
    onClose();
  }

  return (
    <form id="material-form" onSubmit={submit} noValidate className="space-y-5">
      <Field label="Nome" error={nameError} hint="Como você chama no dia a dia. Ex.: Farinha de trigo, Cera de soja, Essência de lavanda.">
        {(id) => (
          <TextInput id={id} value={draft.name} onChange={(v) => set({ name: v })} maxLength={120} data-autofocus aria-invalid={nameError ? 'true' : undefined} />
        )}
      </Field>

      <fieldset>
        <legend className="label">Como você compra</legend>
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <Field label="Preço pago" hint="Do pacote inteiro.">
            {(id) => <NumberInput id={id} prefix="R$" value={draft.packPrice} onChange={(v) => set({ packPrice: v })} />}
          </Field>
          <Field label="Tamanho do pacote" hint="Quanto vem nele.">
            {(id) => (
              <div className="flex gap-2">
                <NumberInput id={id} value={draft.packQty} onChange={(v) => set({ packQty: v })} className="min-w-0" />
              </div>
            )}
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Unidade do pacote">
            {(id) => <Select id={id} value={draft.packUnit} onChange={(v) => set({ packUnit: v })} options={UNIT_OPTIONS} />}
          </Field>
        </div>
      </fieldset>

      <div className="rounded-lg bg-zinc-50 px-4 py-3 text-[13px] text-zinc-600">
        {reference ? (
          <>
            Sai por <strong className="tabular font-semibold text-zinc-900">{formatBRL(reference.price)}</strong> por {reference.unit}.
          </>
        ) : (
          'Preencha preço e tamanho do pacote para o custo entrar na conta. Dá para salvar e completar depois.'
        )}
      </div>

      {usedIn.length > 0 && (
        <p className={`text-[13px] ${baseChanged ? 'text-amber-800' : 'text-zinc-500'}`}>
          {baseChanged
            ? `Atenção: mudar de ${UNITS[material.packUnit].base} para ${UNITS[draft.packUnit].base} pede revisar a quantidade em `
            : 'Usada em '}
          {usedIn.map((p) => p.name || 'Produto sem nome').join(', ')}.
        </p>
      )}
    </form>
  );
}

export default function MaterialDialog({ open, material, onClose, onSaved }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={material ? 'Editar matéria-prima' : 'Nova matéria-prima'}
      description="O que você compra para produzir. O preço muda aqui e vale para todos os produtos."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit" form="material-form">
            Salvar
          </Button>
        </>
      }
    >
      <MaterialForm material={material} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  );
}
