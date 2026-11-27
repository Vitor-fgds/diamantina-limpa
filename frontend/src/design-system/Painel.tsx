import type { ReactNode } from 'react';
import { cx, NOME_TIPO, type NomeIcone, type TipoColeta } from './tipos';
import { Icone } from './Icone';

export interface OpcaoAlternancia<V extends string> { valor: V; rotulo: string; icone?: NomeIcone }

export interface AlternanciaProps<V extends string> {
  /** Nome do grupo (vira aria-label, ou rótulo visível com rotuloVisivel). */
  rotulo: string;
  rotuloVisivel?: boolean;
  opcoes: ReadonlyArray<OpcaoAlternancia<V>>;
  valor: V;
  onMudar?: (valor: V) => void;
  /** Ocupa a largura toda (celular). */
  bloco?: boolean;
  className?: string;
}

/** 2 ou 3 opções exclusivas (ex.: Pontos / Rotas). Botões com aria-pressed. */
export function Alternancia<V extends string>({ rotulo, rotuloVisivel, opcoes, valor, onMudar, bloco, className }: AlternanciaProps<V>) {
  const idRotulo = `alt-${rotulo.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`;
  return (
    <div className={cx('alternancia-grupo', className)}>
      {rotuloVisivel ? <span className="campo__rotulo" id={idRotulo}>{rotulo}</span> : null}
      <div
        className={cx('alternancia', bloco && 'alternancia--bloco')}
        role="group"
        aria-label={rotuloVisivel ? undefined : rotulo}
        aria-labelledby={rotuloVisivel ? idRotulo : undefined}
      >
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            className="alternancia__opcao"
            aria-pressed={o.valor === valor}
            onClick={() => { if (o.valor !== valor) onMudar?.(o.valor); }}
          >
            {o.icone ? <Icone nome={o.icone} /> : null}
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

export type EstadoPainel = 'recolhido' | 'meio' | 'aberto';
const PROXIMO: Record<EstadoPainel, EstadoPainel> = { recolhido: 'meio', meio: 'aberto', aberto: 'recolhido' };
const ROTULO_ALCA: Record<EstadoPainel, string> = { recolhido: 'Mostrar lista', meio: 'Ver mais', aberto: 'Recolher' };

export interface PainelMapaProps {
  titulo: ReactNode;
  /** Altura no celular (painel inferior). No computador vira coluna lateral e o estado não muda nada. */
  estado?: EstadoPainel;
  onMudarEstado?: (estado: EstadoPainel) => void;
  /** Mostra "Voltar à lista" (no detalhe de um ponto ou rota). */
  onVoltar?: () => void;
  rotuloVoltar?: string;
  /** Linha de resumo anunciada ao mudar ("8 pontos"). */
  resumo?: ReactNode;
  children?: ReactNode;
  id?: string;
  className?: string;
}

/** Painel do mapa: painel inferior (bottom sheet) no celular, coluna lateral no computador. */
export function PainelMapa({ titulo, estado = 'meio', onMudarEstado, onVoltar, rotuloVoltar = 'Voltar à lista', resumo, children, id, className }: PainelMapaProps) {
  const idTitulo = `${id ?? 'painel-mapa'}-titulo`;
  return (
    <section id={id} className={cx('painel-mapa', `painel-mapa--${estado}`, className)} aria-labelledby={idTitulo}>
      <button
        type="button"
        className="painel-mapa__alca"
        aria-expanded={estado !== 'recolhido'}
        aria-controls={id ? `${id}-corpo` : undefined}
        onClick={() => onMudarEstado?.(PROXIMO[estado])}
      >
        <span className="painel-mapa__pega" aria-hidden="true" />
        <span className="painel-mapa__alca-texto">
          {ROTULO_ALCA[estado]}
          <Icone nome="chevron" tamanho={20} className={estado === 'aberto' ? undefined : 'painel-mapa__seta-cima'} />
        </span>
      </button>
      <div className="painel-mapa__cabeca">
        {onVoltar ? (
          <button type="button" className="painel-mapa__voltar" onClick={onVoltar}>
            <Icone nome="seta" className="painel-mapa__seta-voltar" />{rotuloVoltar}
          </button>
        ) : null}
        <h2 className="painel-mapa__titulo" id={idTitulo}>{titulo}</h2>
        {resumo ? <p className="painel-mapa__resumo" aria-live="polite">{resumo}</p> : null}
      </div>
      <div className="painel-mapa__corpo" id={id ? `${id}-corpo` : undefined}>{children}</div>
    </section>
  );
}

export interface ItemSugestao { id: string; rotulo: string; detalhe?: string; tipo: TipoColeta }

export interface SugestoesProps {
  /** id da lista (o campo usa aria-controls com ele; cada opção recebe `${id}-${item.id}`). */
  id: string;
  itens: ReadonlyArray<ItemSugestao>;
  /** id do item ativo (setas do teclado); o campo usa aria-activedescendant. */
  ativo?: string;
  onEscolher?: (item: ItemSugestao) => void;
  rotulo?: string;
  className?: string;
}

/** Lista de sugestões da busca (combobox): tipo com ícone, nome e o sinônimo que casou. */
export function Sugestoes({ id, itens, ativo, onEscolher, rotulo = 'Sugestões', className }: SugestoesProps) {
  if (!itens.length) return null;
  return (
    <ul className={cx('sugestoes', className)} id={id} role="listbox" aria-label={rotulo}>
      {itens.map((it) => (
        // Opção de combobox: o teclado fica no campo (setas + Enter + aria-activedescendant).
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events
        <li
          key={it.id}
          id={`${id}-${it.id}`}
          role="option"
          aria-selected={ativo === it.id}
          className={cx('sugestoes__item', `tipo-${it.tipo}`, ativo === it.id && 'sugestoes__item--ativo')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onEscolher?.(it)}
        >
          <span className="sugestoes__tipo" aria-hidden="true"><Icone nome={it.tipo} tamanho={20} /></span>
          <span className="sugestoes__texto">
            <span className="sugestoes__nome">{it.rotulo}</span>
            {it.detalhe ? <span className="sugestoes__detalhe">{it.detalhe}</span> : null}
          </span>
          <span className="sugestoes__nome-tipo">{NOME_TIPO[it.tipo]}</span>
        </li>
      ))}
    </ul>
  );
}
