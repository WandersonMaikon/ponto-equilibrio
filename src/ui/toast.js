import { $ } from './dom.js';

const ICONS = {
  success:
    '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>',
  warning:
    '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v5m0 3.5h.01"/></svg>',
};

let timer;

/**
 * @param {string} message
 * @param {{ warning?: boolean, action?: string, onAction?: () => void, duration?: number }} [opts]
 *   duration: em ms; 0 deixa o aviso na tela até a pessoa agir.
 */
export function showToast(message, opts = {}) {
  const toast = $('toast');
  const icon = $('toast-icon');
  const actionBtn = $('toast-action');
  const warning = Boolean(opts.warning);

  $('toast-message').textContent = message;
  icon.innerHTML = warning ? ICONS.warning : ICONS.success;
  icon.className = `flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${
    warning ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
  }`;

  if (opts.action && opts.onAction) {
    actionBtn.textContent = opts.action;
    actionBtn.hidden = false;
    actionBtn.onclick = () => {
      hide();
      opts.onAction();
    };
    toast.classList.remove('pointer-events-none');
  } else {
    actionBtn.hidden = true;
    actionBtn.onclick = null;
    toast.classList.add('pointer-events-none');
  }

  toast.classList.remove('translate-y-20', 'opacity-0');
  clearTimeout(timer);
  const duration = opts.duration ?? (opts.action ? 6000 : 3000);
  if (duration > 0) timer = setTimeout(hide, duration);
}

function hide() {
  const toast = $('toast');
  toast.classList.add('translate-y-20', 'opacity-0', 'pointer-events-none');
}
