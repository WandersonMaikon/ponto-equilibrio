// Mudanças no caderno. Puro: recebe estado + ação e devolve um estado novo.
// Ids e horários vêm na ação, para o reducer continuar determinístico e testável.

export function reduce(state, action) {
  const at = action.at ?? null;
  switch (action.type) {
    case 'replace':
      return action.state;

    case 'business/update':
      return { ...state, business: { ...state.business, ...action.patch } };

    case 'material/save': {
      const material = { ...action.material, updatedAt: at };
      const exists = state.materials.some((m) => m.id === material.id);
      return {
        ...state,
        materials: exists
          ? state.materials.map((m) => (m.id === material.id ? material : m))
          : [...state.materials, material],
      };
    }

    // RN-14: sai do cadastro e da composição de todos os produtos que a usavam.
    case 'material/delete':
      return {
        ...state,
        materials: state.materials.filter((m) => m.id !== action.id),
        products: state.products.map((p) =>
          p.items.some((i) => i.materialId === action.id)
            ? { ...p, items: p.items.filter((i) => i.materialId !== action.id), updatedAt: at }
            : p,
        ),
      };

    case 'product/add':
      return { ...state, products: [...state.products, { ...action.product, createdAt: at, updatedAt: at }] };

    case 'product/update':
      return {
        ...state,
        products: state.products.map((p) => (p.id === action.id ? { ...p, ...action.patch, updatedAt: at } : p)),
      };

    case 'product/duplicate': {
      const index = state.products.findIndex((p) => p.id === action.id);
      if (index < 0) return state;
      const source = state.products[index];
      const copy = {
        ...structuredClone(source),
        id: action.newId,
        name: `${source.name || 'Produto'} (cópia)`,
        createdAt: at,
        updatedAt: at,
      };
      const products = [...state.products];
      products.splice(index + 1, 0, copy);
      return { ...state, products };
    }

    case 'product/delete':
      return { ...state, products: state.products.filter((p) => p.id !== action.id) };

    default:
      return state;
  }
}
