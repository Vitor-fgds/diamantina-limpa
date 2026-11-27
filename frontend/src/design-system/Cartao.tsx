import type { ReactNode } from 'react';
import { cx, type NomeIcone } from './tipos';
import { Icone } from './Icone';
import { Ligacao } from './Ligacao';

export interface CartaoProps {
  titulo: ReactNode;
  /** Se houver, o título vira link e o cartão inteiro responde ao toque. */
  href?: string;
  /** Nível do título (padrão h3). */
  nivelTitulo?: 2 | 3 | 4;
  /** Linha de selos acima do título, como SeloTipo e SeloStatus. */
  selos?: ReactNode;
  /** Metadados com ícone na frente. */
  linhas?: ReadonlyArray<{ icone: NomeIcone; texto: ReactNode }>;
  /** Botões ao pé do cartão (ficam clicáveis acima do link). */
  acoes?: ReactNode;
  /** Ponto inativo: fundo baixo, título suave, sem link. */
  desabilitado?: boolean;
  /** Mensagem de erro sem "Erro:", com o ícone. */
  erro?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Cartão branco de cantos retos para pontos, reportes e resultados da busca. */
export function Cartao({ titulo, href, nivelTitulo = 3, selos, linhas, acoes, desabilitado, erro, children, className }: CartaoProps) {
  const H = `h${nivelTitulo}` as 'h2' | 'h3' | 'h4';
  const comLink = href && !desabilitado;
  return (
    <article
      className={cx('cartao', comLink && 'cartao--link', className)}
      style={desabilitado ? { background: 'var(--cor-superficie-baixa)' } : undefined}
    >
      {selos ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--espaco-2)', justifyContent: 'space-between' }}>{selos}</div> : null}
      <H className="cartao__titulo" style={desabilitado ? { color: 'var(--cor-texto-suave)' } : undefined}>
        {comLink ? <Ligacao href={href}>{titulo}</Ligacao> : titulo}
      </H>
      {linhas?.map((l, i) => (
        <p className="cartao__linha" key={i}><Icone nome={l.icone} tamanho={20} /><span>{l.texto}</span></p>
      ))}
      {children}
      {erro ? <p className="campo__erro"><Icone nome="erro" /><span>Erro: {erro}</span></p> : null}
      {acoes ? <div className="cartao__acoes">{acoes}</div> : null}
    </article>
  );
}
