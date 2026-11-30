import type { ButtonHTMLAttributes } from 'react';
import { cx, NOME_TIPO, type TipoColeta } from './tipos';
import { Icone } from './Icone';

export interface ChipFiltroProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  tipo: TipoColeta;
  /** Se o tipo está marcado (vira aria-pressed). */
  marcado: boolean;
  /** Chamado com o novo valor ao tocar. */
  onAlternar?: (marcado: boolean) => void;
  /** Borda de erro (o grupo mostra a mensagem: "Erro: escolha pelo menos um tipo."). */
  erro?: boolean;
}

/** Botão marcável que filtra mapa e listas por tipo de coleta: ícone, nome e visto quando marcado. */
export function ChipFiltro({ tipo, marcado, onAlternar, erro, className, onClick, ...resto }: ChipFiltroProps) {
  return (
    <button
      type="button"
      {...resto}
      className={cx('chip', `tipo-${tipo}`, erro && 'chip--erro', className)}
      aria-pressed={marcado}
      onClick={(e) => { onClick?.(e); onAlternar?.(!marcado); }}
    >
      <Icone nome={tipo} />
      {NOME_TIPO[tipo]}
      <Icone nome="check" tamanho={20} className="chip__marca" />
    </button>
  );
}

export interface SeloTipoProps {
  tipo: TipoColeta;
  className?: string;
}

/** Selo informativo do tipo de coleta: quadrado colorido com ícone e o nome escrito. */
export function SeloTipo({ tipo, className }: SeloTipoProps) {
  return (
    <span className={cx('selo-tipo', `tipo-${tipo}`, className)}>
      <span className="selo-tipo__icone"><Icone nome={tipo} tamanho={20} /></span>
      {NOME_TIPO[tipo]}
    </span>
  );
}

const STATUS = {
  aberto: { icone: 'relogio', texto: 'Aberto' },
  resolvido: { icone: 'sucesso', texto: 'Resolvido' },
  descartado: { icone: 'fechar', texto: 'Descartado' },
  ativo: { icone: 'ponto', texto: 'Ativo' },
  inativo: { icone: 'pausa', texto: 'Inativo' },
} as const;

export type Status = keyof typeof STATUS;

export interface SeloStatusProps {
  /** aberto/resolvido/descartado para reportes; ativo/inativo para pontos de coleta. */
  status: Status;
  className?: string;
}

/** Selo de status com ícone e palavra. */
export function SeloStatus({ status, className }: SeloStatusProps) {
  const s = STATUS[status];
  return (
    <span className={cx('selo-status', `selo-status--${status}`, className)}>
      <Icone nome={s.icone} tamanho={20} />
      {s.texto}
    </span>
  );
}
