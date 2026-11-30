import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx, limparId, type NomeIcone } from './tipos';
import { Icone } from './Icone';
import { Botao } from './Botao';

const ESTADOS = {
  sucesso: { icone: 'sucesso', palavra: 'Sucesso' },
  info: { icone: 'info', palavra: 'Informação' },
  aviso: { icone: 'aviso', palavra: 'Atenção' },
  erro: { icone: 'erro', palavra: 'Erro' },
} as const;

export type EstadoAviso = keyof typeof ESTADOS;

export interface AvisoProps {
  estado: EstadoAviso;
  /** A mensagem, sem a palavra de estado (o componente põe "Sucesso:", "Erro:"...). Comece com minúscula. */
  children: ReactNode;
  /** Mostra o botão fechar. */
  onFechar?: () => void;
  className?: string;
}

/** Aviso (toast ou faixa) com ícone, palavra de estado e botão de fechar opcional. */
export function Aviso({ estado, children, onFechar, className }: AvisoProps) {
  const e = ESTADOS[estado];
  return (
    <div className={cx('aviso', `aviso--${estado}`, className)} role={estado === 'erro' ? 'alert' : 'status'}>
      <Icone nome={e.icone} className="aviso__icone" />
      <p className="aviso__texto"><strong>{e.palavra}:</strong> {children}</p>
      {onFechar ? <Botao variante="icone" icone="fechar" aria-label="Fechar aviso" onClick={onFechar} /> : null}
    </div>
  );
}

export interface DialogoProps {
  aberto: boolean;
  /** Pergunta: "Inativar este ponto?" */
  titulo: ReactNode;
  /** A consequência, em uma frase. */
  children: ReactNode;
  /** Texto do botão de ação, com verbo: "Inativar ponto". */
  confirmar: string;
  cancelar?: string;
  /** Ação destrutiva: botão de perigo. Padrão true. */
  perigo?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
  /** Desenha dentro do fluxo da página em vez de cobrir a tela (para documentação). */
  emLinha?: boolean;
  /** Campo de texto opcional dentro do diálogo (ex.: observação ao resolver um reporte). */
  campo?: { rotulo: string; valor: string; onMudar: (valor: string) => void; maxLength?: number; dica?: string; obrigatorio?: boolean; erro?: string };
}

/** Diálogo de confirmação: prende o foco, fecha com Esc e devolve o foco ao fechar. */
export function Dialogo({ aberto, titulo, children, confirmar, cancelar = 'Cancelar', perigo = true, onConfirmar, onCancelar, emLinha, campo }: DialogoProps) {
  const base = limparId(useId());
  const caixa = useRef<HTMLDivElement>(null);
  const botaoCancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    if (!emLinha) botaoCancelar.current?.focus();
    return () => { if (!emLinha) anterior?.focus?.(); };
  }, [aberto, emLinha]);

  function tecla(ev: KeyboardEvent<HTMLDivElement>) {
    if (emLinha) return;
    if (ev.key === 'Escape') { ev.preventDefault(); onCancelar(); }
    if (ev.key === 'Tab' && caixa.current) {
      const focaveis = caixa.current.querySelectorAll<HTMLElement>('button:not([disabled]),textarea,input');
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (ev.shiftKey && document.activeElement === primeiro) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primeiro.focus(); }
    }
  }

  if (!aberto) return null;
  return (
    // Prende o foco e fecha com Esc: o teclado chega aqui a partir dos botões do diálogo.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="veu" style={emLinha ? undefined : { position: 'fixed', inset: 0, zIndex: 1000 }} onKeyDown={tecla}>
      <div className="dialogo" ref={caixa} role="dialog" aria-modal={emLinha ? undefined : true} aria-labelledby={`${base}-t`} aria-describedby={`${base}-d`}>
        <h2 className="dialogo__titulo" id={`${base}-t`}>{titulo}</h2>
        <p className="dialogo__texto" id={`${base}-d`}>{children}</p>
        {campo ? (
          <div className="campo">
            <label className="campo__rotulo" htmlFor={`${base}-c`}>
              {campo.rotulo}{campo.obrigatorio ? null : <> <span className="campo__opcional">(opcional)</span></>}
            </label>
            <textarea
              id={`${base}-c`}
              className="campo__controle"
              rows={3}
              maxLength={campo.maxLength}
              value={campo.valor}
              required={campo.obrigatorio}
              aria-invalid={campo.erro ? true : undefined}
              onChange={(e) => campo.onMudar(e.target.value)}
              aria-describedby={[campo.dica ? `${base}-cd` : '', campo.erro ? `${base}-ce` : ''].join(' ').trim() || undefined}
            />
            {campo.dica ? <p className="campo__dica" id={`${base}-cd`}>{campo.dica}</p> : null}
            {campo.erro ? <p className="campo__erro" id={`${base}-ce`} role="alert"><Icone nome="erro" /><span>Erro: {campo.erro}</span></p> : null}
          </div>
        ) : null}
        <div className="dialogo__acoes">
          <button type="button" ref={botaoCancelar} className="botao botao--secundario" onClick={onCancelar}>{cancelar}</button>
          <Botao variante={perigo ? 'perigo' : 'primario'} onClick={onConfirmar}>{confirmar}</Botao>
        </div>
      </div>
    </div>
  );
}

export interface EstadoVazioProps {
  icone?: NomeIcone;
  titulo: ReactNode;
  texto?: ReactNode;
  /** Um botão ou link que resolve a situação. */
  acao?: ReactNode;
  nivelTitulo?: 2 | 3;
}

/** Lista sem itens: figura em Pedra, título, texto e uma ação. */
export function EstadoVazio({ icone = 'busca', titulo, texto, acao, nivelTitulo = 2 }: EstadoVazioProps) {
  const H = `h${nivelTitulo}` as 'h2' | 'h3';
  return (
    <div className="vazio">
      <div className="vazio__figura" aria-hidden="true"><Icone nome={icone} tamanho={48} /></div>
      <H className="vazio__titulo">{titulo}</H>
      {texto ? <p className="vazio__texto">{texto}</p> : null}
      {acao}
    </div>
  );
}

export interface CarregandoProps {
  texto?: string;
  /** Quantos cartões-esqueleto mostrar. */
  cartoes?: number;
}

/** Esqueleto de carregamento com texto anunciado ao leitor de tela. */
export function Carregando({ texto = 'Carregando…', cartoes = 2 }: CarregandoProps) {
  return (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--espaco-3)' }}>
      <p className="campo__dica" role="status" style={{ color: 'var(--cor-texto)' }}>{texto}</p>
      {Array.from({ length: cartoes }, (_, i) => (
        <div className="cartao" aria-hidden="true" key={i}>
          <span className="esqueleto" style={{ width: i % 2 ? 104 : 128, height: 40 }} />
          <span className="esqueleto esqueleto--titulo" style={i % 2 ? { width: '45%' } : undefined} />
          <span className="esqueleto esqueleto--linha" style={{ width: i % 2 ? '75%' : '90%' }} />
        </div>
      ))}
    </div>
  );
}

export interface MensagemErroProps {
  /** O que houve, sem "Erro:" (o componente acrescenta). */
  titulo: ReactNode;
  /** O que fazer agora. */
  children?: ReactNode;
  onTentarDeNovo?: () => void;
}

/** Bloco de erro com ação "Tentar de novo". */
export function MensagemErro({ titulo, children, onTentarDeNovo }: MensagemErroProps) {
  return (
    <div className="mensagem-erro" role="alert">
      <Icone nome="erro" tamanho={32} />
      <div className="mensagem-erro__corpo">
        <p className="mensagem-erro__titulo">Erro: {titulo}</p>
        {children ? <p className="mensagem-erro__texto">{children}</p> : null}
        {onTentarDeNovo ? <Botao variante="secundario" onClick={onTentarDeNovo}>Tentar de novo</Botao> : null}
      </div>
    </div>
  );
}
