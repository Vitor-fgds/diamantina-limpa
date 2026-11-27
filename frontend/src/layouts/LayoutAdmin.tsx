import { Outlet, useLocation } from 'react-router';
import { MenuAdmin, type NomeIcone } from '../design-system';
import { useSair, useSessao } from '../sessao/useSessao';

const ITENS: ReadonlyArray<{ rotulo: string; href: string; icone: NomeIcone }> = [
  { rotulo: 'Painel', href: '/admin', icone: 'painel' },
  { rotulo: 'Pontos de coleta', href: '/admin/pontos', icone: 'local' },
  { rotulo: 'Rotas', href: '/admin/rotas', icone: 'rota' },
  { rotulo: 'Reportes', href: '/admin/reportes', icone: 'megafone' },
];

/** Área do administrador: MenuAdmin à esquerda (barra com "Menu" no celular) e o conteúdo. */
export default function LayoutAdmin() {
  const { pathname } = useLocation();
  const { usuario } = useSessao();
  const { sair } = useSair();

  const itens = ITENS.map((i) => ({
    ...i,
    atual: i.href === '/admin' ? pathname === '/admin' : pathname === i.href || pathname.startsWith(`${i.href}/`),
  }));

  return (
    <div className="layout-admin">
      <MenuAdmin
        key={pathname}
        logoSrc="/marca/logo-horizontal-negativo.svg"
        itens={itens}
        usuario={{ nome: usuario?.nome ?? '', email: usuario?.email }}
        onSair={sair}
        hrefInicio="/admin"
        hrefSite="/"
      />
      <main className="layout-admin__conteudo" id="conteudo">
        <div className="layout-admin__miolo">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
