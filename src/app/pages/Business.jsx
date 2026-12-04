import { useRef, useState } from 'react';
import { hourlyRate } from '../../core/catalog.js';
import { formatBRL } from '../../core/format.js';
import { LIMITS } from '../../core/pricing.js';
import { defaultState, exportBackup, parseBackup } from '../../state/storage.js';
import { Button, Card, Confirm, Field, NumberInput, PageHeader } from '../components/ui.jsx';
import { useStore, useToast } from '../store.jsx';

export default function Business() {
  const { state, dispatch, withUndo } = useStore();
  const toast = useToast();
  const b = state.business;
  const set = (patch) => dispatch({ type: 'business/update', patch });
  const rate = hourlyRate(b);
  const fileRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  function download() {
    const blob = new Blob([exportBackup(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ponto-equilibrio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.show('Backup baixado. Guarde o arquivo num lugar seguro.');
  }

  async function pickFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) toast.show(parsed.error, { tone: 'error' });
    else setPendingImport(parsed.state);
  }

  return (
    <>
      <PageHeader
        title="Negócio"
        description="Dados que valem para todos os produtos. Preencha uma vez e atualize quando mudar."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Seu trabalho" description="Seu tempo também é custo. É daqui que sai o valor da sua hora.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="f-monthlySalary" label="Quanto quer ganhar por mês" hint="O que você quer tirar para você com essa produção.">
              {(id) => <NumberInput id={id} prefix="R$" value={b.monthlySalary} onChange={(v) => set({ monthlySalary: v })} />}
            </Field>
            <Field id="f-monthlyHours" label="Horas de trabalho no mês" hint="Ex.: 6 h por dia × 20 dias = 120 h.">
              {(id) => <NumberInput id={id} suffix="h" value={b.monthlyHours} onChange={(v) => set({ monthlyHours: v })} />}
            </Field>
          </div>
          <p className="mt-5 rounded-lg bg-zinc-50 px-4 py-3 text-[13px] text-zinc-600">
            {rate === null ? (
              'Preencha os dois campos para ver quanto vale sua hora.'
            ) : (
              <>
                Sua hora vale <strong className="tabular font-semibold text-zinc-900">{formatBRL(rate)}</strong>.
              </>
            )}
          </p>
        </Card>

        <Card title="Custos fixos do mês" description="O que você paga todo mês, produzindo ou não.">
          <Field
            id="f-monthlyFixedCosts"
            label="Total dos custos fixos"
            hint="Some aluguel, internet, MEI, parte da conta de luz, aplicativos… Não tem? Coloque 0."
          >
            {(id) => <NumberInput id={id} prefix="R$" value={b.monthlyFixedCosts} onChange={(v) => set({ monthlyFixedCosts: v })} />}
          </Field>
          <p className="hint mt-4">Cada produto divide esse valor pelo quanto você vende dele no mês.</p>
        </Card>

        <Card title="Gás e energia" description="Só precisa se algum produto vai ao forno, ao fogão ou usa aparelho elétrico.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="f-gasCylinderPrice" label="Preço do botijão (13 kg)" hint="Quanto você pagou no último botijão.">
              {(id) => <NumberInput id={id} prefix="R$" value={b.gasCylinderPrice} onChange={(v) => set({ gasCylinderPrice: v })} />}
            </Field>
            <Field id="f-tariffKwh" label="Tarifa de energia" hint="Na conta de luz: valor total ÷ kWh consumidos. Costuma ficar perto de R$ 0,95.">
              {(id) => <NumberInput id={id} prefix="R$" suffix="/kWh" value={b.tariffKwh} onChange={(v) => set({ tariffKwh: v })} />}
            </Field>
          </div>
        </Card>

        <Card title="Padrões para produtos novos" description="Cada produto pode ter o seu; estes só preenchem o começo.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Margem de lucro" hint="Quanto do preço é lucro.">
              {(id) => (
                <NumberInput id={id} suffix="%" max={LIMITS.marginPct.max} value={b.defaultMarginPct} onChange={(v) => set({ defaultMarginPct: v ?? 0 })} />
              )}
            </Field>
            <Field label="Taxa de venda" hint="Maquininha, aplicativo ou marketplace.">
              {(id) => (
                <NumberInput id={id} suffix="%" max={LIMITS.salesFeePct.max} value={b.defaultSalesFeePct} onChange={(v) => set({ defaultSalesFeePct: v ?? 0 })} />
              )}
            </Field>
          </div>
        </Card>

        <Card title="Seus dados" description="Tudo fica só neste aparelho. Faça backup de vez em quando e para trocar de aparelho." className="xl:col-span-2">
          <div className="flex flex-wrap gap-2">
            <Button icon="download" onClick={download}>
              Baixar backup
            </Button>
            <Button icon="upload" onClick={() => fileRef.current?.click()}>
              Restaurar backup
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pickFile} />
            <Button variant="ghost" icon="trash" className="text-red-700 hover:bg-red-50 hover:text-red-800 sm:ml-auto" onClick={() => setConfirmWipe(true)}>
              Apagar tudo
            </Button>
          </div>
        </Card>
      </div>

      <Confirm
        open={pendingImport !== null}
        title="Restaurar este backup?"
        confirmLabel="Restaurar"
        onConfirm={() => withUndo({ type: 'replace', state: pendingImport }, 'Backup restaurado.')}
        onClose={() => setPendingImport(null)}
      >
        <p>
          O backup tem {pendingImport?.products.length ?? 0} produto(s) e {pendingImport?.materials.length ?? 0} matéria(s)-prima(s). Ele
          substitui o que está no painel agora.
        </p>
      </Confirm>

      <Confirm
        open={confirmWipe}
        title="Apagar todos os dados?"
        confirmLabel="Apagar tudo"
        danger
        onConfirm={() => withUndo({ type: 'replace', state: defaultState() }, 'Tudo apagado.')}
        onClose={() => setConfirmWipe(false)}
      >
        <p>Produtos, matérias-primas e dados do negócio saem deste aparelho. Você ainda pode desfazer logo em seguida; depois, só com um backup.</p>
      </Confirm>
    </>
  );
}
