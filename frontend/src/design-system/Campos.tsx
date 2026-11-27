import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cx, limparId } from './tipos';
import { Icone } from './Icone';

interface BaseCampo {
  /** Rótulo visível acima do campo (obrigatório). */
  rotulo: ReactNode;
  /** Texto de ajuda abaixo do campo. */
  dica?: ReactNode;
  /** Mensagem de erro sem a palavra "Erro:" (o componente acrescenta). Liga aria-invalid e aria-describedby. */
  erro?: ReactNode;
  /** Acrescenta "(opcional)" ao rótulo. */
  opcional?: boolean;
}

type Ids = { id: string; dica: string; erro: string };

function useIds(id?: string): Ids {
  const gerado = useId();
  const base = id ?? `campo-${limparId(gerado)}`;
  return { id: base, dica: `${base}-dica`, erro: `${base}-erro` };
}

function Rotulo({ htmlFor, rotulo, opcional }: { htmlFor: string; rotulo: ReactNode; opcional?: boolean }) {
  return (
    <label className="campo__rotulo" htmlFor={htmlFor}>
      {rotulo}
      {opcional ? <> <span className="campo__opcional">(opcional)</span></> : null}
    </label>
  );
}

function RodapeCampo({ ids, dica, erro }: { ids: Ids; dica?: ReactNode; erro?: ReactNode }) {
  return (
    <>
      {dica ? <p className="campo__dica" id={ids.dica}>{dica}</p> : null}
      {erro ? (
        <p className="campo__erro" id={ids.erro}>
          <Icone nome="erro" />
          <span>Erro: {erro}</span>
        </p>
      ) : null}
    </>
  );
}

function descrito(ids: Ids, dica?: ReactNode, erro?: ReactNode, extra?: string) {
  return [dica ? ids.dica : '', erro ? ids.erro : '', extra ?? ''].filter(Boolean).join(' ') || undefined;
}

export interface CampoTextoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>, BaseCampo {
  type?: 'text' | 'search' | 'tel' | 'email' | 'number' | 'url' | 'password' | 'time';
  /** Variante de busca, com ícone de lupa à esquerda. */
  busca?: boolean;
}

/** Campo de uma linha com rótulo, dica e erro; `busca` para o "Onde descarto isso?". */
export function CampoTexto({ rotulo, dica, erro, opcional, busca, id, className, type, 'aria-describedby': outraDescricao, ...resto }: CampoTextoProps) {
  const ids = useIds(id);
  const input = (
    <input
      {...resto}
      id={ids.id}
      type={type ?? (busca ? 'search' : 'text')}
      className={cx('campo__controle', className)}
      aria-invalid={erro ? true : undefined}
      aria-describedby={descrito(ids, dica, erro, outraDescricao)}
    />
  );
  return (
    <div className="campo">
      <Rotulo htmlFor={ids.id} rotulo={rotulo} opcional={opcional} />
      {busca ? (
        <div className="campo__caixa campo__caixa--busca">
          <Icone nome="busca" />
          {input}
        </div>
      ) : input}
      <RodapeCampo ids={ids} dica={dica} erro={erro} />
    </div>
  );
}

export interface AreaTextoProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, BaseCampo {
  /** Mostra "N de M caracteres." na dica (precisa de maxLength e value). */
  contador?: boolean;
}

/** Texto de várias linhas, com contador opcional. */
export function AreaTexto({ rotulo, dica, erro, opcional, contador, id, className, ...resto }: AreaTextoProps) {
  const ids = useIds(id);
  const total = String(resto.value ?? '').length;
  const textoDica = contador && resto.maxLength
    ? <>{dica ? <>{dica} </> : null}{total} de {resto.maxLength} caracteres.</>
    : dica;
  return (
    <div className="campo">
      <Rotulo htmlFor={ids.id} rotulo={rotulo} opcional={opcional} />
      <textarea
        {...resto}
        id={ids.id}
        className={cx('campo__controle', className)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descrito(ids, textoDica, erro)}
      />
      <RodapeCampo ids={ids} dica={textoDica} erro={erro} />
    </div>
  );
}

export interface OpcaoSelect { valor: string; rotulo: string; desabilitada?: boolean }

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, BaseCampo {
  opcoes: ReadonlyArray<OpcaoSelect>;
  /** Primeira opção vazia ("Escolha..."). */
  placeholder?: string;
}

/** Lista de escolha nativa com a seta do sistema. */
export function Select({ rotulo, dica, erro, opcional, opcoes, placeholder, id, className, ...resto }: SelectProps) {
  const ids = useIds(id);
  return (
    <div className="campo">
      <Rotulo htmlFor={ids.id} rotulo={rotulo} opcional={opcional} />
      <div className="campo__caixa campo__caixa--select">
        <select
          {...resto}
          id={ids.id}
          className={cx('campo__controle', className)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descrito(ids, dica, erro)}
        >
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {opcoes.map((o) => <option key={o.valor} value={o.valor} disabled={o.desabilitada}>{o.rotulo}</option>)}
        </select>
        <Icone nome="chevron" />
      </div>
      <RodapeCampo ids={ids} dica={dica} erro={erro} />
    </div>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  children: ReactNode;
  erro?: ReactNode;
}

/** Caixa de marcar com o texto clicável. */
export function Checkbox({ children, erro, id, className, disabled, ...resto }: CheckboxProps) {
  const ids = useIds(id);
  return (
    <div>
      <label className={cx('caixa', disabled && 'caixa--desabilitada')} htmlFor={ids.id}>
        <input
          {...resto}
          id={ids.id}
          type="checkbox"
          className={cx('i-check', className)}
          disabled={disabled}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? ids.erro : undefined}
        />
        <span>{children}</span>
      </label>
      <RodapeCampo ids={ids} erro={erro} />
    </div>
  );
}
