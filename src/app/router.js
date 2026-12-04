// Rotas com # escritas à mão (ADR-0003): funcionam no GitHub Pages sem servidor.
import { useEffect, useState } from 'react';

/** "#/produtos/p1" → { name: 'product', id: 'p1' } */
export function parseRoute(hash) {
  const parts = String(hash ?? '')
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);
  const [first, second] = parts;
  if (!first) return { name: 'home' };
  if (first === 'produtos') return second ? { name: 'product', id: second } : { name: 'products' };
  if (first === 'materias-primas') return { name: 'materials' };
  if (first === 'negocio') return { name: 'business' };
  if (first === 'equilibrio') return second ? { name: 'breakeven', id: second } : { name: 'breakeven' };
  return { name: 'notfound' };
}

export const href = {
  home: '#/',
  products: '#/produtos',
  product: (id) => `#/produtos/${encodeURIComponent(id)}`,
  materials: '#/materias-primas',
  business: '#/negocio',
  breakEven: (id) => (id ? `#/equilibrio/${encodeURIComponent(id)}` : '#/equilibrio'),
};

export function navigate(to) {
  window.location.hash = to;
}

export function useRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parseRoute(hash);
}
