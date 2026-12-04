// Preço de todos os produtos, recalculado só quando o caderno muda. A conta fica no core.
import { useMemo } from 'react';
import { emptyProduct, priceProduct } from '../core/catalog.js';
import { makeId } from '../state/storage.js';
import { useStore } from './store.jsx';

export function usePricedProducts() {
  const { state } = useStore();
  return useMemo(
    () => state.products.map((product) => ({ product, ...priceProduct(state.business, product, state.materials) })),
    [state.business, state.materials, state.products],
  );
}

/** Cria um produto vazio (com margem e taxa padrão) e devolve o id. */
export function useCreateProduct() {
  const { state, dispatch } = useStore();
  return () => {
    const id = makeId('p');
    dispatch({ type: 'product/add', product: emptyProduct(state.business, id) });
    return id;
  };
}
