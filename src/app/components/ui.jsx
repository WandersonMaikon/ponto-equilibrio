// Componentes básicos do painel. Sem biblioteca externa (ADR-0003).
import { useEffect, useId, useRef, useState } from 'react';
import { formatInputNumber, parseDecimal } from '../../core/format.js';

const ICONS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9v12h14V9', 'M10 21v-6h4v6'],
  box: ['M21 8 12 3 3 8v8l9 5 9-5V8z', 'M3 8l9 5 9-5', 'M12 13v8'],
  layers: ['M12 3 2 8l10 5 10-5-10-5z', 'M2 13l10 5 10-5', 'M2 17.5l10 5 10-5'],
  store: ['M4 9h16v11H4z', 'M3 9l2-5h14l2 5', 'M10 20v-5h4v5'],
  plus: ['M12 5v14', 'M5 12h14'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  copy: ['M9 9h11v11H9z', 'M15 9V4H4v11h5'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  x: ['M6 6l12 12', 'M18 6 6 18'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 4.2 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  circle: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'],
  download: ['M12 4v11', 'M7 10.5l5 5 5-5', 'M4 20h16'],
  upload: ['M12 16V5', 'M7 9.5l5-5 5 5', 'M4 20h16'],
  chevronRight: ['M9 6l6 6-6 6'],
  arrowLeft: ['M19 12H5', 'M11 18l-6-6 6-6'],
  pencil: ['M4 20h4L19 9l-4-4L4 16v4z', 'M13.5 6.5l4 4'],
  share: ['M8 12h8', 'M12 8l4 4-4 4', 'M4 4v16'],
  clipboard: ['M9 4h6v3H9z', 'M9 5H6v16h12V5h-3', 'M9 12h6', 'M9 16h4'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  scale: ['M12 4v16', 'M8 20h8', 'M5 7h14', 'M6 7l-3 7h6L6 7z', 'M18 7l-3 7h6l-3-7z'],
  minus: ['M5 12h14'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3.5 2'],
  percent: ['M19 5 5 19', 'M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M17 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
};

export function Icon({ name, className = 'size-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {(ICONS[name] ?? []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function Button({ variant = 'secondary', icon, iconOnly = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${iconOnly ? 'btn-icon' : ''} ${className}`}
      title={iconOnly ? props['aria-label'] : undefined}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = 'secondary', icon, className = '', children, ...props }) {
  return (
    <a className={`btn btn-${variant} ${className}`} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </a>
  );
}

/** Rótulo + campo + dica. `children` recebe o id gerado. */
export function Field({ label, hint, error, id, className = '', children }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="label">
        {label}
      </label>
      {children(fieldId)}
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="hint">{hint}</p>
      )}
    </div>
  );
}

function Affix({ prefix, suffix, children }) {
  if (!prefix && !suffix) return children;
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-500">{prefix}</span>
      )}
      {children}
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-500">{suffix}</span>
      )}
    </div>
  );
}

/**
 * Campo numérico do jeito brasileiro (vírgula decimal). Vazio vira null, não zero (RN-15).
 * Guarda o texto digitado para não brigar com quem está escrevendo "5,".
 */
export function NumberInput({ value, onChange, prefix, suffix, max, invalid, className = '', ...props }) {
  const [text, setText] = useState(() => formatInputNumber(value));
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    if (parseDecimal(text) !== value) setText(formatInputNumber(value));
  }
  const parsed = parseDecimal(text);
  const bad = Number.isNaN(parsed);

  function handleChange(event) {
    const next = event.target.value;
    setText(next);
    const n = parseDecimal(next);
    if (!Number.isNaN(n)) {
      setSynced(n);
      onChange(n);
    }
  }

  function handleBlur() {
    if (max !== undefined && parsed !== null && parsed > max) {
      setText(formatInputNumber(max));
      setSynced(max);
      onChange(max);
    } else if (!bad) {
      setText(formatInputNumber(parsed));
    }
  }

  return (
    <Affix prefix={prefix} suffix={suffix}>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={`control tabular ${prefix ? 'pl-9' : ''} ${suffix ? 'pr-12' : ''} ${className}`}
        value={text}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-invalid={bad || invalid ? 'true' : undefined}
        {...props}
      />
    </Affix>
  );
}

export function TextInput({ value, onChange, className = '', ...props }) {
  return (
    <input
      type="text"
      className={`control ${className}`}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    />
  );
}

export function Select({ value, onChange, options, className = '', ...props }) {
  return (
    <select className={`control pr-8 ${className}`} value={value} onChange={(e) => onChange(e.target.value)} {...props}>
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Escolha entre poucas opções, lado a lado. */
export function Segmented({ value, onChange, options, label, id }) {
  return (
    <div role="radiogroup" aria-label={label} id={id} className="inline-flex rounded-lg border border-zinc-300 bg-zinc-50 p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`btn h-8 rounded-md px-3 ${active ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200' : 'text-zinc-600 hover:text-zinc-900'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Card({ title, description, actions, className = '', bodyClassName = 'p-5', id, children }) {
  // id do título sem espaços: aria-labelledby separa ids por espaço.
  const titleId = `${useId()}-titulo`;
  return (
    <section className={`card ${className}`} id={id} aria-labelledby={title ? titleId : undefined}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 id={titleId} className="text-[15px] font-semibold text-zinc-900">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-[13px] text-zinc-500">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

const BADGE_TONES = {
  neutral: 'bg-zinc-100 text-zinc-700',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  accent: 'bg-accent-50 text-accent-700 ring-accent-600/20',
};

export function Badge({ tone = 'neutral', icon, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-transparent ring-inset ${BADGE_TONES[tone]}`}>
      {icon && <Icon name={icon} className="size-3.5" />}
      {children}
    </span>
  );
}

export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-6">
      {back && (
        <a href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900">
          <Icon name="arrowLeft" className="size-3.5" />
          {back.label}
        </a>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 tabIndex={-1} data-page-title className="truncate text-2xl font-semibold tracking-tight text-zinc-900 outline-none">
            {title}
          </h1>
          {description && <p className="mt-1 max-w-2xl text-zinc-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon = 'box', title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-11 place-items-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-500">
        <Icon name={icon} className="size-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-zinc-900">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-zinc-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/**
 * Janela nativa (<dialog>): prende o foco e fecha com Esc.
 * variant: 'drawer' (lateral direita), 'drawer-left' (menu) ou 'modal'.
 * O conteúdo só existe aberto, então formulários começam limpos a cada vez.
 */
export function Dialog({ open, onClose, title, description, footer, variant = 'drawer', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() põe o foco no primeiro botão (o "Fechar"); leva para o campo certo.
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const className = variant === 'modal' ? 'modal' : variant === 'drawer-left' ? 'drawer drawer-left' : 'drawer';
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {open && (
        <div className={`flex flex-col ${variant === 'modal' ? '' : 'h-full'}`}>
          <header className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
              {description && <p className="mt-0.5 text-[13px] text-zinc-500">{description}</p>}
            </div>
            <Button variant="ghost" iconOnly icon="x" aria-label="Fechar" onClick={onClose} className="-mr-2 -mt-1" />
          </header>
          <div className={`px-5 py-5 ${variant === 'modal' ? '' : 'flex-1 overflow-y-auto'}`}>{children}</div>
          {footer && (
            <footer className="flex flex-wrap justify-end gap-2 border-t border-zinc-100 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}

/** Pergunta antes de algo que não dá para desfazer pelo próprio botão. */
export function Confirm({ open, title, children, confirmLabel = 'Confirmar', danger = false, onConfirm, onClose }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      variant="modal"
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-zinc-600">{children}</div>
    </Dialog>
  );
}
