// Estrutura do painel: barra lateral no computador, menu em gaveta no celular.
import { useState } from 'react';
import { href } from '../router.js';
import { useStore } from '../store.jsx';
import { Button, Dialog, Icon } from './ui.jsx';

function Brand() {
  return (
    <a href={href.home} className="flex items-center gap-2.5 rounded-lg">
      <span className="grid size-8 place-items-center rounded-lg bg-accent-600 text-white">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M12 4v16M5 20h14M4 9h16M7 9l-3 6h6L7 9zM17 9l-3 6h6l-3-6z" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-tight text-zinc-900">Ponto Equilíbrio</span>
        <span className="block text-xs text-zinc-500">Precificação</span>
      </span>
    </a>
  );
}

function Nav({ active, onNavigate }) {
  const { state } = useStore();
  const items = [
    { key: 'home', label: 'Início', icon: 'home', to: href.home },
    { key: 'products', label: 'Produtos', icon: 'box', to: href.products, count: state.products.length },
    { key: 'materials', label: 'Matérias-primas', icon: 'layers', to: href.materials, count: state.materials.length },
    { key: 'business', label: 'Negócio', icon: 'store', to: href.business },
  ];
  return (
    <nav aria-label="Principal">
      <ul className="space-y-0.5">
        {items.map((item) => {
          const isActive = item.key === active || (active === 'notfound' && item.key === 'home');
          return (
            <li key={item.key}>
              <a
                href={item.to}
                onClick={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={`flex h-9 items-center gap-3 rounded-lg px-3 font-medium transition-colors pointer-coarse:h-11 ${
                  isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                <Icon name={item.icon} className={`size-[18px] ${isActive ? 'text-accent-600' : 'text-zinc-400'}`} />
                <span className="flex-1">{item.label}</span>
                {item.count > 0 && <span className="tabular text-xs text-zinc-400">{item.count}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PrivacyNote() {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-zinc-500">
      <Icon name="lock" className="mt-0.5 size-3.5" />
      Seus dados ficam só neste aparelho e são salvos sozinhos.
    </p>
  );
}

export default function Layout({ active, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Pular para o conteúdo
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-zinc-200 bg-white px-3 py-5 lg:flex">
        <div className="px-2 pb-6">
          <Brand />
        </div>
        <Nav active={active} />
        <div className="mt-auto px-2">
          <PrivacyNote />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-zinc-200 bg-white/90 px-2 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <Button variant="ghost" iconOnly icon="menu" aria-label="Abrir menu" onClick={() => setMenuOpen(true)} />
        <div className="py-3">
          <Brand />
        </div>
      </header>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" variant="drawer-left">
        <Nav active={active} onNavigate={() => setMenuOpen(false)} />
        <div className="mt-8">
          <PrivacyNote />
        </div>
      </Dialog>

      <main id="conteudo" className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-24 sm:px-6 lg:px-10 lg:pt-10">
        {children}
      </main>
    </div>
  );
}
