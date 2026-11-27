import type { ButtonHTMLAttributes } from 'react';
import { cx, type NomeIcone } from './tipos';
import { Icone } from './Icone';

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primario: a ação principal (uma por tela) · secundario: apoio · perigo: apagar, depois de um Dialogo · icone: só ícone, exige aria-label. */
  variante?: 'primario' | 'secundario' | 'perigo' | 'icone';
  /** Ícone à esquerda do texto (ou o único conteúdo, na variante icone). */
  icone?: NomeIcone;
  /** Ocupa a largura toda. Use no botão principal no celular. */
  bloco?: boolean;
  /** Mostra o giro e marca aria-busy. */
  carregando?: boolean;
}

/** Botão de 48 px, cantos retos, texto com verbo e sem ponto final. */
export function Botao({ variante = 'primario', icone, bloco, carregando, className, children, type = 'button', ...resto }: BotaoProps) {
  return (
    <button
      type={type}
      className={cx('botao', `botao--${variante}`, bloco && 'botao--bloco', className)}
      aria-busy={carregando || undefined}
      {...resto}
    >
      {carregando ? <span className="botao__giro" aria-hidden="true" /> : icone ? <Icone nome={icone} /> : null}
      {variante === 'icone' ? null : children}
    </button>
  );
}
