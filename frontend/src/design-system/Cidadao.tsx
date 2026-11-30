import { useId, useRef, useState, type ChangeEvent } from 'react';
import { cx, limparId, type NomeIcone } from './tipos';
import { Icone } from './Icone';
import { Botao } from './Botao';
import { SeloStatus, type Status } from './Colecao';
import { Ligacao } from './Ligacao';

export interface EtapasProps {
  /** Etapa atual, começando em 1. */
  atual: number;
  rotulos: ReadonlyArray<string>;
  rotuloLista?: string;
}

/** "Passo 2 de 4" com barra de progresso (reportar no celular). */
export function Etapas({ atual, rotulos, rotuloLista = 'Etapas' }: EtapasProps) {
  return (
    <nav className="etapas" aria-label={rotuloLista}>
      <p className="etapas__texto">
        <span className="etapas__passo">Passo {atual} de {rotulos.length}</span>
        <span className="etapas__nome">{rotulos[atual - 1]}</span>
      </p>
      <ol className="etapas__barra">
        {rotulos.map((r, i) => {
          const n = i + 1;
          const estado = n < atual ? 'feita' : n === atual ? 'atual' : 'futura';
          return (
            <li key={r} className={cx('etapas__item', `etapas__item--${estado}`)} aria-current={n === atual ? 'step' : undefined}>
              <span className="so-leitor">{r}: {estado === 'feita' ? 'concluída' : estado === 'atual' ? 'etapa atual' : 'ainda não feita'}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface OpcaoCartao { valor: string; rotulo: string; descricao?: string; icone: NomeIcone }

export interface OpcoesCartaoProps {
  legenda: string;
  opcoes: ReadonlyArray<OpcaoCartao>;
  valor?: string;
  onMudar: (valor: string) => void;
  erro?: string;
  nome?: string;
  dica?: string;
}

/** Rádios em forma de cartão com ícone (tipo de reporte). */
export function OpcoesCartao({ legenda, opcoes, valor, onMudar, erro, nome, dica }: OpcoesCartaoProps) {
  const id = limparId(useId());
  const grupo = nome ?? `opcoes-${id}`;
  return (
    <fieldset className="opcoes-cartao" aria-describedby={erro ? `${grupo}-erro` : undefined}>
      <legend className="campo__rotulo">{legenda}</legend>
      {dica ? <p className="campo__dica">{dica}</p> : null}
      <div className="opcoes-cartao__grade">
        {opcoes.map((o) => (
          <label key={o.valor} className={cx('opcao-cartao', valor === o.valor && 'opcao-cartao--marcada')}>
            <input type="radio" name={grupo} value={o.valor} checked={valor === o.valor} onChange={() => onMudar(o.valor)} />
            <span className="opcao-cartao__icone" aria-hidden="true"><Icone nome={o.icone} /></span>
            <span className="opcao-cartao__texto">
              <span className="opcao-cartao__rotulo">{o.rotulo}</span>
              {o.descricao ? <span className="opcao-cartao__descricao">{o.descricao}</span> : null}
            </span>
            <span className="opcao-cartao__marca" aria-hidden="true"><Icone nome="check" /></span>
          </label>
        ))}
      </div>
      {erro ? (
        <p className="campo__erro" id={`${grupo}-erro`} role="alert"><Icone nome="erro" /><span>Erro: {erro}</span></p>
      ) : null}
    </fieldset>
  );
}

export interface RequisitosSenhaProps {
  requisitos: ReadonlyArray<{ texto: string; ok: boolean }>;
  titulo?: string;
  id?: string;
}

/** Lista dos requisitos da senha, marcando os cumpridos enquanto a pessoa digita. */
export function RequisitosSenha({ requisitos, titulo = 'A senha precisa ter:', id }: RequisitosSenhaProps) {
  return (
    <div className="requisitos" id={id}>
      <p className="requisitos__titulo">{titulo}</p>
      <ul className="requisitos__lista">
        {requisitos.map((r) => (
          <li key={r.texto} className={cx('requisito', r.ok ? 'requisito--ok' : 'requisito--falta')}>
            <Icone nome={r.ok ? 'sucesso' : 'ponto'} />
            <span><span className="so-leitor">{r.ok ? 'Cumprido: ' : 'Falta: '}</span>{r.texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface CampoFotoProps {
  rotulo: string;
  dica?: string;
  erro?: string;
  /** Foto escolhida (URL de objeto para a prévia, nome e detalhe "1,8 MB · JPG"). */
  previa?: { url: string; nome: string; detalhe?: string } | null;
  aceita?: string;
  opcional?: boolean;
  onEscolher: (arquivo: File) => void;
  onRemover?: () => void;
  id?: string;
}

/** Escolher ou tirar foto, com prévia, trocar e remover. A validação de tipo e tamanho é de quem usa. */
export function CampoFoto({ rotulo, dica, erro, previa, aceita = 'image/jpeg,image/png,image/webp', opcional, onEscolher, onRemover, id }: CampoFotoProps) {
  const gerado = limparId(useId());
  const base = id ?? `foto-${gerado}`;
  const galeria = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const ao = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (f) onEscolher(f);
    e.target.value = '';
  };
  return (
    <div className={cx('campo-foto', !!erro && 'campo-foto--erro')}>
      <p className="campo__rotulo" id={`${base}-rotulo`}>
        {rotulo}
        {opcional ? <> <span className="campo__opcional">(opcional)</span></> : null}
      </p>
      {dica ? <p className="campo__dica" id={`${base}-dica`}>{dica}</p> : null}
      <input ref={galeria} type="file" accept={aceita} className="so-leitor" tabIndex={-1} aria-hidden="true" onChange={ao} />
      <input ref={camera} type="file" accept={aceita} capture="environment" className="so-leitor" tabIndex={-1} aria-hidden="true" onChange={ao} />
      {previa ? (
        <div className="campo-foto__previa">
          <img src={previa.url} alt="Prévia da foto escolhida" />
          <div className="campo-foto__info">
            <p className="campo-foto__nome">{previa.nome}</p>
            {previa.detalhe ? <p className="campo-foto__detalhe">{previa.detalhe}</p> : null}
            <div className="campo-foto__acoes">
              <Botao variante="secundario" icone="camera" onClick={() => galeria.current?.click()}>Trocar foto</Botao>
              {onRemover ? <Botao variante="secundario" icone="excluir" onClick={onRemover}>Remover foto</Botao> : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="campo-foto__acoes campo-foto__acoes--vazio">
          <Botao variante="secundario" icone="mais" aria-describedby={dica ? `${base}-dica` : undefined} onClick={() => galeria.current?.click()}>Escolher foto</Botao>
          <Botao variante="secundario" icone="camera" onClick={() => camera.current?.click()}>Tirar foto</Botao>
        </div>
      )}
      {erro ? <p className="campo__erro" role="alert"><Icone nome="erro" /><span>Erro: {erro}</span></p> : null}
    </div>
  );
}

export interface ItemTempo { rotulo: string; data?: string; estado: 'feito' | 'pendente' }

/** Linha do tempo do reporte (Aberto em…, Resolvido em…). */
export function LinhaDoTempo({ itens, rotuloLista = 'Andamento' }: { itens: ReadonlyArray<ItemTempo>; rotuloLista?: string }) {
  return (
    <ol className="tempo" aria-label={rotuloLista}>
      {itens.map((i) => (
        <li key={i.rotulo} className={cx('tempo__item', `tempo__item--${i.estado}`)}>
          <span className="tempo__marca" aria-hidden="true"><Icone nome={i.estado === 'feito' ? 'check' : 'relogio'} /></span>
          <span className="tempo__texto">
            <span className="tempo__rotulo">{i.rotulo}</span>
            {i.data ? <span className="tempo__data">{i.data}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

export interface ItemReporteProps {
  href: string;
  protocolo: string;
  /** Nome do tipo de reporte ("Lixo acumulado"). */
  tipo: string;
  icone: NomeIcone;
  /** Data por extenso. */
  data: string;
  status: Extract<Status, 'aberto' | 'resolvido' | 'descartado'>;
  /** URL da miniatura da foto, se houver. */
  miniatura?: string | null;
}

/** Linha da lista "Meus reportes" e da lista do administrador. */
export function ItemReporte({ href, protocolo, tipo, icone, data, status, miniatura }: ItemReporteProps) {
  // Foto que não carrega (arquivo apagado) volta para o ícone do tipo.
  const [semFoto, setSemFoto] = useState(false);
  return (
    <article className="item-reporte">
      <div className="item-reporte__miniatura" aria-hidden="true">
        {miniatura && !semFoto ? <img src={miniatura} alt="" onError={() => setSemFoto(true)} /> : <Icone nome={icone} />}
      </div>
      <div className="item-reporte__corpo">
        <p className="item-reporte__protocolo">{protocolo}</p>
        <h3 className="item-reporte__tipo"><Ligacao className="item-reporte__link" href={href}>{tipo}</Ligacao></h3>
        <p className="item-reporte__data">{data}</p>
      </div>
      <div className="item-reporte__selo"><SeloStatus status={status} /></div>
    </article>
  );
}
