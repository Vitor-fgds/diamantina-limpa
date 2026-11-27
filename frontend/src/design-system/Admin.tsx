import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { cx, DIAS_SEMANA, limparId, NOME_TIPO, type CodigoDia, type NomeIcone, type TipoColeta } from './tipos';
import { Icone } from './Icone';
import { Botao } from './Botao';
import { SeloStatus, SeloTipo, type Status } from './Colecao';
import { Ligacao } from './Ligacao';

export interface MenuAdminProps {
  /** Caminho do logo-horizontal-negativo.svg. */
  logoSrc: string;
  itens: ReadonlyArray<{ rotulo: string; href: string; icone: NomeIcone; atual?: boolean }>;
  usuario: { nome: string; email?: string };
  onSair: () => void;
  hrefInicio?: string;
  /** Link "Ver o site público". */
  hrefSite?: string;
  abertoInicial?: boolean;
}

/** Menu do administrador: coluna à esquerda no computador, barra com "Menu" no celular. */
export function MenuAdmin({ logoSrc, itens, usuario, onSair, hrefInicio = '/admin', hrefSite, abertoInicial = false }: MenuAdminProps) {
  const [aberto, setAberto] = useState(abertoInicial);
  const id = `menu-admin-${limparId(useId())}`;
  return (
    // Esc fecha o menu: o teclado chega aqui a partir dos links e botões de dentro.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cx('menu-admin', aberto && 'menu-admin--aberto')} onKeyDown={(e) => { if (e.key === 'Escape') setAberto(false); }}>
      <div className="menu-admin__barra">
        <Ligacao className="menu-admin__marca" href={hrefInicio}>
          <img src={logoSrc} alt="Diamantina Limpa, painel do administrador" />
        </Ligacao>
        <button type="button" className="botao botao--secundario menu-admin__alternar" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}>
          <Icone nome={aberto ? 'fechar' : 'menu'} />
          <span>{aberto ? 'Fechar' : 'Menu'}</span>
        </button>
      </div>
      <nav className="menu-admin__nav" id={id} aria-label="Administração">
        <p className="menu-admin__rotulo">Administração</p>
        {/* O clique sobe dos links e do botão Sair (que já respondem ao teclado) e só fecha o menu. */}
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
        <ul className="menu-admin__lista" onClick={() => setAberto(false)}>
          {itens.map((i) => (
            <li key={i.href}>
              <Ligacao className="menu-admin__item" href={i.href} aria-current={i.atual ? 'page' : undefined}>
                <Icone nome={i.icone} />{i.rotulo}
              </Ligacao>
            </li>
          ))}
          <li>
            <button type="button" className="menu-admin__item" onClick={onSair}><Icone nome="sair" />Sair</button>
          </li>
        </ul>
        <div className="menu-admin__pe">
          <div className="menu-admin__pessoa">
            <span className="menu-admin__rotulo">Conectado como</span>
            <strong>{usuario.nome}</strong>
            {usuario.email ? <span className="menu-admin__email">{usuario.email}</span> : null}
          </div>
          {hrefSite ? <Ligacao className="menu-admin__site" href={hrefSite}>Ver o site público</Ligacao> : null}
        </div>
      </nav>
    </div>
  );
}

/** Conteúdo de uma célula: texto, texto com apoio, selos de tipo ou selo de status. */
export type CelulaTabela =
  | string
  | { texto: string; apoio?: string }
  | { tipos: ReadonlyArray<TipoColeta> }
  | { status: Status };

export interface ColunaTabela { chave: string; rotulo: string; principal?: boolean }
export interface AcaoTabela { id: string; rotulo: string; icone?: NomeIcone; variante?: 'primario' | 'secundario' | 'perigo'; href?: string; descricao?: string }
export interface LinhaTabela { id: string; celulas: Record<string, CelulaTabela | undefined>; acoes?: ReadonlyArray<AcaoTabela> }

function Celula({ c }: { c: CelulaTabela | undefined }) {
  if (c === undefined) return null;
  if (typeof c === 'string') return <>{c}</>;
  if ('tipos' in c) return <span className="tabela__tipos">{c.tipos.map((t) => <SeloTipo key={t} tipo={t} />)}</span>;
  if ('status' in c) return <SeloStatus status={c.status} />;
  return <><span className="tabela__texto">{c.texto}</span>{c.apoio ? <span className="tabela__apoio">{c.apoio}</span> : null}</>;
}

export interface TabelaProps {
  /** Legenda para o leitor de tela. */
  legenda: string;
  colunas: ReadonlyArray<ColunaTabela>;
  linhas: ReadonlyArray<LinhaTabela>;
  /** Chamado com (idDaAcao, idDaLinha) nas ações sem href. */
  onAcao?: (acao: string, linha: string) => void;
}

/* eslint-disable jsx-a11y/no-interactive-element-to-noninteractive-role -- os papéis row/cell são os da própria tabela; ficam explícitos para o leitor de tela não perder a semântica quando o CSS vira cartões */
/** Tabela do administrador; vira cartões em telas estreitas (rótulo de cada célula via data-rotulo). */
export function Tabela({ legenda, colunas, linhas, onAcao }: TabelaProps) {
  const temAcoes = linhas.some((l) => l.acoes && l.acoes.length);
  return (
    <div className="tabela-caixa">
      {/* Papéis explícitos: mantêm a semântica de tabela quando o CSS a transforma em cartões. */}
      <table className="tabela" role="table">
        <caption className="so-leitor">{legenda}</caption>
        <thead>
          <tr role="row">
            {colunas.map((c) => <th key={c.chave} scope="col">{c.rotulo}</th>)}
            {temAcoes ? <th scope="col" className="tabela__acoes-cab"><span className="so-leitor">Ações</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id} role="row">
              {colunas.map((c) => (
                <td key={c.chave} role="cell" data-rotulo={c.rotulo} className={cx(c.principal && 'tabela__principal')}>
                  <Celula c={l.celulas[c.chave]} />
                </td>
              ))}
              {temAcoes ? (
                <td role="cell" className="tabela__acoes">
                  <div className="tabela__acoes-grupo">
                    {(l.acoes ?? []).map((a) => a.href ? (
                      <Ligacao key={a.id} className={cx('botao', `botao--${a.variante ?? 'secundario'}`)} href={a.href} aria-label={a.descricao}>
                        {a.icone ? <Icone nome={a.icone} /> : null}{a.rotulo}
                      </Ligacao>
                    ) : (
                      <button key={a.id} type="button" className={cx('botao', `botao--${a.variante ?? 'secundario'}`)} aria-label={a.descricao} onClick={() => onAcao?.(a.id, l.id)}>
                        {a.icone ? <Icone nome={a.icone} /> : null}{a.rotulo}
                      </button>
                    ))}
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* eslint-enable jsx-a11y/no-interactive-element-to-noninteractive-role */

export interface ContadorProps { valor: number | string; rotulo: string; icone: NomeIcone; apoio?: string; href?: string }

/** Número grande do painel do administrador. */
export function Contador({ valor, rotulo, icone, apoio, href }: ContadorProps) {
  const conteudo = (
    <>
      <span className="contador__icone" aria-hidden="true"><Icone nome={icone} /></span>
      <span className="contador__valor">{valor}</span>
      <span className="contador__rotulo">{rotulo}</span>
      {apoio ? <span className="contador__apoio">{apoio}</span> : null}
    </>
  );
  return href ? <Ligacao className="contador contador--link" href={href}>{conteudo}</Ligacao> : <div className="contador">{conteudo}</div>;
}

export interface DiasSemanaProps {
  legenda: string;
  valor: ReadonlyArray<CodigoDia>;
  onMudar: (dias: CodigoDia[]) => void;
  erro?: string;
  id?: string;
  opcional?: boolean;
}

/** Sete chips de dia da semana (devolve sempre na ordem SEG→DOM). */
export function DiasSemana({ legenda, valor, onMudar, erro, id, opcional }: DiasSemanaProps) {
  const gerado = limparId(useId());
  const base = id ?? `dias-${gerado}`;
  const alternar = (codigo: CodigoDia) => {
    const novo = valor.includes(codigo) ? valor.filter((d) => d !== codigo) : [...valor, codigo];
    onMudar(DIAS_SEMANA.map((d) => d.codigo).filter((c) => novo.includes(c)));
  };
  return (
    <fieldset className={cx('dias-semana', erro ? 'dias-semana--erro' : false)} id={base} aria-describedby={erro ? `${base}-erro` : undefined}>
      <legend className="campo__rotulo">
        {legenda}
        {opcional ? <> <span className="campo__opcional">(opcional)</span></> : null}
      </legend>
      <div className="dias-semana__chips">
        {DIAS_SEMANA.map((d) => (
          <button key={d.codigo} type="button" className="chip-dia" aria-pressed={valor.includes(d.codigo)} aria-label={d.longo} title={d.longo} onClick={() => alternar(d.codigo)}>
            {d.curto}
          </button>
        ))}
      </div>
      {erro ? <p className="campo__erro" id={`${base}-erro`}><Icone nome="erro" /><span>Erro: {erro}</span></p> : null}
    </fieldset>
  );
}

export interface LinhaHorario { id: string; dias: CodigoDia[]; inicio: string; fim: string; erro?: string }

export interface GrupoHorariosProps {
  tipo: TipoColeta;
  linhas: ReadonlyArray<LinhaHorario>;
  erro?: string;
  id?: string;
  onMudar: <K extends 'dias' | 'inicio' | 'fim'>(idLinha: string, campo: K, valor: LinhaHorario[K]) => void;
  onAdicionar: () => void;
  onRemover: (idLinha: string) => void;
}

/** Horários de um tipo num ponto de coleta: linhas repetíveis de dias + início + fim. */
export function GrupoHorarios({ tipo, linhas, erro, id, onMudar, onAdicionar, onRemover }: GrupoHorariosProps) {
  const gerado = limparId(useId());
  const base = id ?? `horarios-${tipo}-${gerado}`;
  const nome = NOME_TIPO[tipo];
  return (
    <fieldset className={cx('grupo-horarios', `tipo-${tipo}`, erro ? 'grupo-horarios--erro' : false)} id={base} tabIndex={-1} aria-describedby={erro ? `${base}-erro` : undefined}>
      <legend className="grupo-horarios__legenda"><SeloTipo tipo={tipo} /><span>Horários</span></legend>
      {linhas.map((l, n) => (
        <div className="grupo-horarios__linha" key={l.id} role="group" aria-label={`Horário ${n + 1} de ${nome}`}>
          <DiasSemana legenda="Dias" id={`${base}-${l.id}-dias`} valor={l.dias} onMudar={(v) => onMudar(l.id, 'dias', v)} />
          <div className="grupo-horarios__horas">
            <div className="campo">
              <label className="campo__rotulo" htmlFor={`${base}-${l.id}-inicio`}>Início</label>
              <input id={`${base}-${l.id}-inicio`} type="time" className="campo__controle" value={l.inicio} onChange={(e) => onMudar(l.id, 'inicio', e.target.value)} />
            </div>
            <div className="campo">
              <label className="campo__rotulo" htmlFor={`${base}-${l.id}-fim`}>Fim</label>
              <input id={`${base}-${l.id}-fim`} type="time" className="campo__controle" value={l.fim} onChange={(e) => onMudar(l.id, 'fim', e.target.value)} />
            </div>
            <Botao variante="icone" icone="excluir" aria-label={`Remover horário ${n + 1} de ${nome}`} onClick={() => onRemover(l.id)} />
          </div>
          {l.erro ? <p className="campo__erro"><Icone nome="erro" /><span>Erro: {l.erro}</span></p> : null}
        </div>
      ))}
      {erro ? <p className="campo__erro" id={`${base}-erro`}><Icone nome="erro" /><span>Erro: {erro}</span></p> : null}
      <div><Botao variante="secundario" icone="mais" onClick={onAdicionar}>Adicionar horário</Botao></div>
    </fieldset>
  );
}

export interface ResumoErrosProps {
  /** id = id do campo com erro (o link leva o foco até ele). */
  erros: ReadonlyArray<{ id: string; mensagem: string }>;
  /** Aumente a cada tentativa de salvar: o resumo recebe o foco. */
  tentativa?: number;
}

/** Caixa no topo do formulário com links para os campos com erro. */
export function ResumoErros({ erros, tentativa = 0 }: ResumoErrosProps) {
  const raiz = useRef<HTMLDivElement>(null);
  const temErros = erros.length > 0;
  useEffect(() => {
    if (temErros && tentativa > 0) raiz.current?.focus();
  }, [tentativa, temErros]);
  if (!temErros) return null;
  const ir = (e: MouseEvent<HTMLAnchorElement>, alvo: string) => {
    e.preventDefault();
    const el = document.getElementById(alvo);
    if (!el) return;
    const foco = el.matches('input,select,textarea,button,a[href],[tabindex]') ? el : el.querySelector<HTMLElement>('input,select,textarea,button');
    el.scrollIntoView({ block: 'center' });
    foco?.focus({ preventScroll: true });
  };
  return (
    <div className="resumo-erros" role="alert" tabIndex={-1} ref={raiz}>
      <h2 className="resumo-erros__titulo">
        <Icone nome="erro" />
        {erros.length === 1 ? 'Corrija 1 campo para salvar' : `Corrija ${erros.length} campos para salvar`}
      </h2>
      <ul className="resumo-erros__lista">
        {erros.map((e) => <li key={e.id}><a href={`#${e.id}`} onClick={(ev) => ir(ev, e.id)}>{e.mensagem}</a></li>)}
      </ul>
    </div>
  );
}
