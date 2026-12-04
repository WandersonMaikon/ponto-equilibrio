import { useEffect } from 'react';
import { useRoute } from './router.js';
import Layout from './components/Layout.jsx';
import UpdatePrompt from './components/UpdatePrompt.jsx';
import Home from './pages/Home.jsx';
import Products from './pages/Products.jsx';
import ProductEditor from './pages/ProductEditor.jsx';
import Materials from './pages/Materials.jsx';
import Business from './pages/Business.jsx';

const TITLES = {
  home: 'Início',
  products: 'Produtos',
  product: 'Produto',
  materials: 'Matérias-primas',
  business: 'Negócio',
  notfound: 'Início',
};

export default function App() {
  const route = useRoute();
  const key = route.name === 'product' ? `product:${route.id}` : route.name;

  // Troca de página: volta ao topo e leva o foco para o título (leitor de tela).
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${TITLES[route.name]} · Ponto Equilíbrio`;
    document.querySelector('[data-page-title]')?.focus({ preventScroll: true });
  }, [key, route.name]);

  return (
    <Layout active={route.name === 'product' ? 'products' : route.name}>
      {route.name === 'products' && <Products />}
      {route.name === 'product' && <ProductEditor id={route.id} />}
      {route.name === 'materials' && <Materials />}
      {route.name === 'business' && <Business />}
      {(route.name === 'home' || route.name === 'notfound') && <Home />}
      <UpdatePrompt />
    </Layout>
  );
}
