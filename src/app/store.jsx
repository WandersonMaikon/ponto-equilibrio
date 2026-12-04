// Estado do caderno + avisos. Salva sozinho no aparelho (ADR-0002), com pequena espera.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { load, makeId, save } from '../state/storage.js';
import { reduce } from '../state/reducer.js';

const StoreContext = createContext(null);
const ToastContext = createContext(null);

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null; // modo privado muito restrito
  }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (message, { tone = 'neutral', action, duration = 6000 } = {}) => {
      const id = makeId('t');
      setToasts((list) => [...list.slice(-2), { id, message, tone, action }]);
      if (duration) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-lg ${
              t.tone === 'error' ? 'bg-red-600 text-white' : 'bg-zinc-900 text-white'
            }`}
          >
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="btn h-8 rounded-md px-2.5 font-semibold text-accent-200 hover:bg-white/10"
                onClick={() => {
                  t.action.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Fechar aviso"
              className="btn btn-icon h-8 w-8 rounded-md text-zinc-400 hover:bg-white/10 hover:text-white"
              onClick={() => dismiss(t.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export function StoreProvider({ children }) {
  const [state, rawDispatch] = useReducer(reduce, undefined, () => load(storage()).state);
  const toast = useToast();
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const warned = useRef(false);

  // Toda ação ganha o horário da mudança.
  const dispatch = useCallback((action) => rawDispatch({ at: new Date().toISOString(), ...action }), []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const ok = save(storage(), state);
      if (!ok && !warned.current) {
        warned.current = true;
        toast.show('Não consegui salvar neste aparelho. Faça um backup na página Negócio.', { tone: 'error', duration: 0 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [state, toast]);

  // Fechou a aba no meio da espera? Salva na hora.
  useEffect(() => {
    const flush = () => save(storage(), latest.current);
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  /** Executa uma ação e oferece "Desfazer" por alguns segundos. */
  const withUndo = useCallback(
    (action, message) => {
      const before = latest.current;
      dispatch(action);
      toast.show(message, { action: { label: 'Desfazer', run: () => dispatch({ type: 'replace', state: before }) } });
    },
    [dispatch, toast],
  );

  const value = useMemo(() => ({ state, dispatch, withUndo }), [state, dispatch, withUndo]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
