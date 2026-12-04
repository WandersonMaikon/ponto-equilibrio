// Versão nova publicada: avisa e deixa a pessoa decidir quando atualizar (BL-14).
import { useEffect, useRef } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useToast } from '../store.jsx';

export default function UpdatePrompt() {
  const toast = useToast();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const updateSW = registerSW({
      onNeedRefresh() {
        toast.show('Tem uma versão nova do Ponto Equilíbrio.', {
          duration: 0,
          action: { label: 'Atualizar', run: () => updateSW(true) },
        });
      },
      onOfflineReady() {
        toast.show('Pronto: o painel agora funciona sem internet.');
      },
    });
  }, [toast]);

  return null;
}
