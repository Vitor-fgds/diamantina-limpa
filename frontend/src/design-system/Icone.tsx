import type { CSSProperties } from 'react';
import { cx, type NomeIcone } from './tipos';

export interface IconeProps {
  /** Nome do ícone: tipos de coleta, interface ou estados. */
  nome: NomeIcone;
  /** Tamanho em px. Padrão 24. */
  tamanho?: 20 | 24 | 32 | 48;
  className?: string;
  style?: CSSProperties;
}

/** Ícone de traço de 2 px que herda a cor do texto. Sempre decorativo (aria-hidden). */
export function Icone({ nome, tamanho = 24, className, style }: IconeProps) {
  return (
    <span
      className={cx('icone', tamanho !== 24 && `icone--${tamanho}`, `i-${nome}`, className)}
      style={style}
      aria-hidden="true"
    />
  );
}
