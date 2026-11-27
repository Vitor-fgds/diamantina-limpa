import { createContext, useContext, type AnchorHTMLAttributes, type ReactNode } from 'react';

export type LigacaoProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode };

/** Desenha um link interno. O app troca pelo Link do React Router (ver ProvedorLink). */
export type RenderLigacao = (props: LigacaoProps) => ReactNode;

const linkNativo: RenderLigacao = ({ children, ...resto }) => <a {...resto}>{children}</a>;

const ContextoLink = createContext<RenderLigacao>(linkNativo);

/**
 * Diz aos componentes do design system como desenhar links internos, para não recarregar a página.
 * Na raiz do app:
 *   <ProvedorLink render={({ href, ...p }) => <Link to={href} {...p} />}>…</ProvedorLink>
 * Sem provedor, vira <a> comum.
 */
export function ProvedorLink({ render, children }: { render: RenderLigacao; children: ReactNode }) {
  return <ContextoLink.Provider value={render}>{children}</ContextoLink.Provider>;
}

/** Link usado por todos os componentes. Endereços externos, âncoras e downloads ficam com <a>. */
export function Ligacao(props: LigacaoProps) {
  const render = useContext(ContextoLink);
  const externo = /^(https?:|mailto:|tel:|#)/.test(props.href) || props.target === '_blank' || props.download !== undefined;
  return externo ? linkNativo(props) : render(props);
}
