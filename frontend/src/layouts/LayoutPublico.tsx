import type { ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Cabecalho, Rodape, type UsuarioConta } from '../design-system';
import { useSair, useSessao } from '../sessao/useSessao';

const LINKS = [
  { rotulo: 'Início', href: '/' },
  { rotulo: 'Tipos de coleta', href: '/#tipos' },
  { rotulo: 'Mapa', href: '/mapa' },
  { rotulo: 'Onde descarto?', href: '/onde-descartar' },
  { rotulo: 'Reportar', href: '/reportar' },
] as const;

const LINKS_RODAPE = [
  { rotulo: 'Tipos de coleta', href: '/#tipos' },
  { rotulo: 'Mapa da coleta', href: '/mapa' },
  { rotulo: 'Onde descarto isso?', href: '/onde-descartar' },
  { rotulo: 'Reportar problema', href: '/reportar' },
  { rotulo: 'Meus reportes', href: '/meus-reportes' },
] as const;

/** Página atual no menu: o Início só em "/", as outras também nas subpáginas. */
function ehAtual(href: string, pathname: string): boolean {
  if (href.includes('#')) return false;
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Cabeçalho + conteúdo + rodapé do site público. `children` substitui o Outlet (ex.: 404 fora das rotas). */
export default function LayoutPublico({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation();
  const { usuario } = useSessao();
  const { sair } = useSair();

  const conta: { usuario?: UsuarioConta; hrefEntrar?: string } = usuario
    ? {
        usuario: {
          nome: usuario.nome,
          itens: usuario.perfil === 'ADMIN'
            ? [{ rotulo: 'Painel do administrador', href: '/admin' }, { rotulo: 'Meus reportes', href: '/meus-reportes' }]
            : [{ rotulo: 'Meus reportes', href: '/meus-reportes' }, { rotulo: 'Reportar problema', href: '/reportar' }],
          aoSair: sair,
        },
      }
    : { hrefEntrar: '/entrar' };

  return (
    <>
      {/* key: o menu do celular fecha ao trocar de página. */}
      <Cabecalho
        key={pathname}
        logoSrc="/marca/logo-horizontal.svg"
        links={LINKS.map((l) => ({ ...l, atual: ehAtual(l.href, pathname) }))}
        conta={usuario === undefined ? undefined : conta}
      />
      <main id="conteudo">{children ?? <Outlet />}</main>
      <Rodape logoSrc="/marca/logo-horizontal-negativo.svg" links={LINKS_RODAPE} />
    </>
  );
}
