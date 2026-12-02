/**
 * Lógica pura da área do administrador (com testes): estado e validação dos formulários de ponto e de rota,
 * filtros na URL e dados das tabelas. Portado do protótipo (linhas 3760–4323), com as mesmas mensagens.
 */
import { NOME_TIPO, type CelulaTabela, type LinhaTabela, type NomeIcone, type Status } from '../../design-system';
import { seloDoReporte } from '../cidadao/modelos';
import { BAIRROS, CENTRO, tipoReporte, TIPOS_REPORTE } from '../../conteudo/cidade';
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';
import type {
  Acessibilidade, CodigoDia, Painel, Ponto, PontoRequest, Reporte, ReporteAdmin, Rota, RotaRequest, StatusReporte, TipoColeta, TipoReporte,
} from '../../tipos/api';
import { normalizar } from '../../utils/busca';
import { formatarDataLonga, formatarDias, formatarFaixa, listarComE, maiuscula, ORDEM_DIAS, plural } from '../../utils/formatar';

export interface ErroCampo { id: string; mensagem: string }

/** 5 casas decimais (~1 m), como o protótipo grava. */
const r5 = (x: number) => Math.round(x * 100000) / 100000;
const ordenarDias = (dias: ReadonlyArray<CodigoDia>) => ORDEM_DIAS.filter((d) => dias.includes(d));
const nomeTipo = (t: TipoColeta) => NOME_TIPO[t];

/** Opção para ponto fora dos bairros da lista; o admin pode escrever o nome (opcional). */
export const BAIRRO_OUTRO = 'Outro';

export function nomesDeBairros(): string[] {
  return BAIRROS.map((b) => b.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function minutos(h: string): number {
  const m = /^(\d{2}):(\d{2})/.exec(h || '');
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : -1;
}

/** '' se a faixa é válida; senão a mensagem. */
export function erroDeFaixa(inicio: string, fim: string): string {
  const a = minutos(inicio);
  const b = minutos(fim);
  if (a < 0 || b < 0) return 'preencha o início e o fim.';
  if (b <= a) return 'o fim precisa ser depois do início.';
  return '';
}

// ---------------------------------------------------------------- Formulário de ponto

export interface HorarioForm { id: string; tipo: TipoColeta; dias: CodigoDia[]; inicio: string; fim: string }

export interface FormPonto {
  id: number | null;
  nome: string;
  endereco: string;
  bairro: string;
  /** Nome escrito quando o bairro é "Outro" (pode ficar vazio). */
  bairroOutro: string;
  lat: number;
  lng: number;
  /** O local já foi marcado (no ponto novo, começa no centro sem marcação). */
  posOk: boolean;
  tipos: Record<TipoColeta, boolean>;
  horarios: HorarioForm[];
  seq: number;
  acess: Acessibilidade;
  ativo: boolean;
  /** Erros 422 do servidor (chaves do JSON); some na próxima mudança. */
  servidor: Record<string, string>;
}

export function formularioPonto(p?: Ponto | null): FormPonto {
  const tipos = { comum: false, reciclavel: false, vidro: false, eletronico: false };
  const horarios: HorarioForm[] = [];
  if (p) {
    p.tipos.forEach((t) => { tipos[t] = true; });
    p.horarios.forEach((h, i) => horarios.push({ id: `h${i + 1}`, tipo: h.tipo, dias: [...h.dias], inicio: h.inicio, fim: h.fim }));
  }
  // Bairro fora da lista (escrito à mão antes) volta como "Outro" + o nome no campo.
  const conhecido = !p || nomesDeBairros().includes(p.bairro);
  return {
    id: p?.id ?? null, nome: p?.nome ?? '', endereco: p?.endereco ?? '',
    bairro: !p ? '' : conhecido ? p.bairro : BAIRRO_OUTRO,
    bairroOutro: p && !conhecido && p.bairro !== BAIRRO_OUTRO ? p.bairro : '',
    lat: p?.lat ?? CENTRO.lat, lng: p?.lng ?? CENTRO.lng, posOk: !!p,
    tipos, horarios, seq: horarios.length, acess: p?.acessibilidade ?? 'PLANO', ativo: p?.ativo ?? true, servidor: {},
  };
}

export type AcaoPonto =
  | { t: 'campo'; campo: 'nome' | 'endereco' | 'bairro' | 'bairroOutro'; valor: string }
  | { t: 'acess'; valor: Acessibilidade }
  | { t: 'ativo'; valor: boolean }
  | { t: 'local'; lat: number; lng: number }
  | { t: 'tipo'; tipo: TipoColeta; marcado: boolean }
  | { t: 'horario'; linha: string; campo: 'dias' | 'inicio' | 'fim'; valor: CodigoDia[] | string }
  | { t: 'adicionar'; tipo: TipoColeta }
  | { t: 'remover'; linha: string }
  | { t: 'servidor'; erros: Record<string, string> };

const novaLinha = (pf: FormPonto, tipo: TipoColeta) => ({
  seq: pf.seq + 1,
  horarios: [...pf.horarios, { id: `h${pf.seq + 1}`, tipo, dias: [], inicio: '08:00', fim: '17:00' }],
});

export function redutorPonto(pf: FormPonto, a: AcaoPonto): FormPonto {
  if (a.t === 'servidor') return { ...pf, servidor: a.erros };
  const s = { ...pf, servidor: {} };
  switch (a.t) {
    case 'campo': return { ...s, [a.campo]: a.valor };
    case 'acess': return { ...s, acess: a.valor };
    case 'ativo': return { ...s, ativo: a.valor };
    case 'local': return { ...s, lat: r5(a.lat), lng: r5(a.lng), posOk: true };
    case 'tipo': {
      const n = { ...s, tipos: { ...s.tipos, [a.tipo]: a.marcado } };
      // Ao marcar um tipo, já aparece uma linha de horário para preencher.
      return a.marcado && !s.horarios.some((h) => h.tipo === a.tipo) ? { ...n, ...novaLinha(s, a.tipo) } : n;
    }
    case 'horario': return { ...s, horarios: s.horarios.map((h) => (h.id === a.linha ? { ...h, [a.campo]: a.valor } : h)) };
    case 'adicionar': return { ...s, ...novaLinha(s, a.tipo) };
    case 'remover': return { ...s, horarios: s.horarios.filter((h) => h.id !== a.linha) };
  }
}

export interface CamposPonto {
  local?: string; nome?: string; endereco?: string; bairro?: string; tipos?: string; acess?: string;
  grupos: Partial<Record<TipoColeta, string>>;
  linhas: Record<string, string>;
}
export interface Validacao<C> { campos: C; lista: ErroCampo[]; ok: boolean }

const tiposMarcados = (pf: FormPonto) => ORDEM_TIPOS.filter((t) => pf.tipos[t]);

/** Monta a lista do ResumoErros na ordem da página. */
function listaPonto(c: CamposPonto, extraGrupo: Partial<Record<TipoColeta, string>>): ErroCampo[] {
  const lista: ErroCampo[] = [];
  const poe = (id: string, m?: string) => { if (m) lista.push({ id, mensagem: maiuscula(m) }); };
  poe('ponto-mapa', c.local);
  poe('ponto-nome', c.nome);
  poe('ponto-endereco', c.endereco);
  poe('ponto-bairro', c.bairro);
  poe('ponto-tipos', c.tipos);
  ORDEM_TIPOS.forEach((t) => poe(`horarios-${t}`, c.grupos[t] ?? extraGrupo[t]));
  poe('ponto-acess', c.acess);
  return lista;
}

/** Erros 422 do servidor no mesmo formato (chaves de docs/API.md: nome, endereco, lat, horarios, horarios.<tipo>). */
function errosServidorPonto(e: Record<string, string>): Validacao<CamposPonto> {
  const c: CamposPonto = {
    local: e.lat ?? e.lng, nome: e.nome, endereco: e.endereco, bairro: e.bairro, tipos: e.horarios, acess: e.acessibilidade,
    grupos: {}, linhas: {},
  };
  const lista: Partial<Record<TipoColeta, string>> = {};
  ORDEM_TIPOS.forEach((t) => {
    const m = e[`horarios.${t}`];
    if (m) { c.grupos[t] = m; lista[t] = `horários de ${nomeTipo(t)}: ${m}`; }
  });
  const l = listaPonto({ ...c, grupos: {} }, lista);
  return { campos: c, lista: l, ok: l.length === 0 };
}

export function validarPonto(pf: FormPonto): Validacao<CamposPonto> {
  const c: CamposPonto = { grupos: {}, linhas: {} };
  const linhasErradas: Partial<Record<TipoColeta, string>> = {};
  if (!pf.posOk) c.local = 'marque o local do ponto no mapa.';
  if (pf.nome.trim().length < 3) c.nome = pf.nome.trim() ? 'escreva o nome completo do ponto.' : 'escreva o nome do ponto.';
  if (pf.endereco.trim().length < 3) c.endereco = 'escreva o endereço do ponto.';
  if (!pf.bairro) c.bairro = 'escolha o bairro.';
  const marcados = tiposMarcados(pf);
  if (!marcados.length) c.tipos = 'escolha pelo menos um tipo de coleta.';
  marcados.forEach((t) => {
    const linhas = pf.horarios.filter((h) => h.tipo === t);
    if (!linhas.length) { c.grupos[t] = `inclua pelo menos um horário de ${nomeTipo(t)}.`; return; }
    let primeiro = '';
    linhas.forEach((h) => {
      const e = !h.dias.length ? 'escolha pelo menos um dia.' : erroDeFaixa(h.inicio, h.fim);
      if (e) { c.linhas[h.id] = e; primeiro ||= e; }
    });
    if (primeiro) linhasErradas[t] = `horários de ${nomeTipo(t)}: ${primeiro}`;
  });
  const lista = listaPonto(c, linhasErradas);
  if (lista.length === 0 && Object.keys(pf.servidor).length) return errosServidorPonto(pf.servidor);
  return { campos: c, lista, ok: lista.length === 0 };
}

export function paraPontoRequest(pf: FormPonto): PontoRequest {
  const marcados = tiposMarcados(pf);
  return {
    nome: pf.nome.trim(), endereco: pf.endereco.trim(), bairro: pf.bairro === BAIRRO_OUTRO ? pf.bairroOutro.trim().replace(/\s+/g, ' ') || BAIRRO_OUTRO : pf.bairro, lat: r5(pf.lat), lng: r5(pf.lng),
    acessibilidade: pf.acess, ativo: pf.ativo,
    horarios: pf.horarios
      .filter((h) => marcados.includes(h.tipo))
      .sort((x, y) => ORDEM_TIPOS.indexOf(x.tipo) - ORDEM_TIPOS.indexOf(y.tipo))
      .map((h) => ({ tipo: h.tipo, dias: ordenarDias(h.dias), inicio: h.inicio, fim: h.fim })),
  };
}

export function textoLocalPonto(pf: Pick<FormPonto, 'posOk' | 'lat' | 'lng'>): string {
  return pf.posOk ? 'Local marcado no mapa. Confira se o marcador está no lugar certo.' : 'Local ainda não marcado. Toque no mapa ou arraste o marcador.';
}

// ---------------------------------------------------------------- Formulário de rota

export interface FormRota {
  id: number | null;
  nome: string;
  tipo: TipoColeta | '';
  dias: CodigoDia[];
  inicio: string;
  fim: string;
  bairros: string[];
  trajeto: Array<[number, number]>;
  /** Quantos vértices cada toque acrescentou (1 em linha reta, vários pelas ruas): o "desfazer" tira o trecho inteiro. */
  trechos: number[];
  servidor: Record<string, string>;
}

export function formularioRota(r?: Rota | null): FormRota {
  return {
    id: r?.id ?? null, nome: r?.nome ?? '', tipo: r?.tipo ?? '', dias: r ? [...r.dias] : [],
    inicio: r?.inicio ?? '08:00', fim: r?.fim ?? '12:00', bairros: r ? [...r.bairros] : [],
    trajeto: r ? r.trajeto.map(([la, ln]) => [la, ln] as [number, number]) : [], trechos: [], servidor: {},
  };
}

export type AcaoRota =
  | { t: 'campo'; campo: 'nome' | 'inicio' | 'fim'; valor: string }
  | { t: 'tipo'; valor: TipoColeta | '' }
  | { t: 'dias'; valor: CodigoDia[] }
  | { t: 'somar'; lat: number; lng: number }
  /** Trecho pelas ruas do último ponto até o toque (o primeiro vértice é o último ponto e não se repete). */
  | { t: 'trecho'; pontos: ReadonlyArray<[number, number]> }
  | { t: 'desfazer' }
  | { t: 'limpar' }
  | { t: 'bairro'; nome: string; marcado: boolean }
  | { t: 'servidor'; erros: Record<string, string> };

export function redutorRota(rf: FormRota, a: AcaoRota): FormRota {
  if (a.t === 'servidor') return { ...rf, servidor: a.erros };
  const s = { ...rf, servidor: {} };
  const todos = nomesDeBairros();
  switch (a.t) {
    case 'campo': return { ...s, [a.campo]: a.valor };
    case 'tipo': return { ...s, tipo: a.valor };
    case 'dias': return { ...s, dias: ordenarDias(a.valor) };
    case 'somar': return { ...s, trajeto: [...s.trajeto, [r5(a.lat), r5(a.lng)]], trechos: [...s.trechos, 1] };
    case 'trecho': {
      const novos = (s.trajeto.length ? a.pontos.slice(1) : a.pontos).map(([la, ln]): [number, number] => [r5(la), r5(ln)]);
      return novos.length ? { ...s, trajeto: [...s.trajeto, ...novos], trechos: [...s.trechos, novos.length] } : s;
    }
    case 'desfazer': {
      // Rota que veio do servidor não tem trechos: desfaz um vértice por vez.
      const k = s.trechos.length ? s.trechos[s.trechos.length - 1] : 1;
      return { ...s, trajeto: s.trajeto.slice(0, -k), trechos: s.trechos.slice(0, -1) };
    }
    case 'limpar': return { ...s, trajeto: [], trechos: [] };
    case 'bairro': {
      const outros = s.bairros.filter((b) => b !== a.nome);
      return { ...s, bairros: todos.filter((b) => (b === a.nome ? a.marcado : outros.includes(b))) };
    }
  }
}

export interface CamposRota { trajeto?: string; nome?: string; tipo?: string; dias?: string; horas?: string; bairros?: string }

function listaRota(c: CamposRota): ErroCampo[] {
  const lista: ErroCampo[] = [];
  const poe = (id: string, m?: string) => { if (m) lista.push({ id, mensagem: maiuscula(m) }); };
  // A ordem da lista é a ordem da página: mapa, nome, tipo, dias, horas, bairros.
  poe('rota-mapa', c.trajeto);
  poe('rota-nome', c.nome);
  poe('rota-tipo', c.tipo);
  poe('rota-dias', c.dias);
  poe('rota-fim', c.horas);
  poe('rota-bairros', c.bairros);
  return lista;
}

export function validarRota(rf: FormRota): Validacao<CamposRota> {
  const c: CamposRota = {};
  if (rf.trajeto.length < 2) {
    c.trajeto = rf.trajeto.length === 0 ? 'desenhe o trajeto no mapa: toque em pelo menos 2 pontos.' : 'falta pelo menos mais 1 ponto para formar o trajeto.';
  }
  if (rf.nome.trim().length < 3) c.nome = rf.nome.trim() ? 'escreva o nome completo da rota.' : 'escreva o nome da rota.';
  if (!rf.tipo) c.tipo = 'escolha o tipo de coleta da rota.';
  if (!rf.dias.length) c.dias = 'escolha pelo menos um dia.';
  c.horas = erroDeFaixa(rf.inicio, rf.fim) || undefined;
  if (!rf.bairros.length) c.bairros = 'escolha pelo menos um bairro atendido.';
  let lista = listaRota(c);
  if (lista.length === 0 && Object.keys(rf.servidor).length) {
    const e = rf.servidor;
    const s: CamposRota = { trajeto: e.trajeto, nome: e.nome, tipo: e.tipo, dias: e.dias, horas: e.fim ?? e.inicio, bairros: e.bairros };
    lista = listaRota(s);
    return { campos: s, lista, ok: lista.length === 0 };
  }
  return { campos: c, lista, ok: lista.length === 0 };
}

export function paraRotaRequest(rf: FormRota): RotaRequest {
  return {
    nome: rf.nome.trim(), tipo: rf.tipo as TipoColeta, dias: ordenarDias(rf.dias), inicio: rf.inicio, fim: rf.fim,
    bairros: [...rf.bairros], trajeto: rf.trajeto.map(([la, ln]) => [la, ln]),
  };
}

/** Índices dos pontos escolhidos (os toques), para numerar no mapa: o começo, o fim do trajeto que veio salvo e o fim de cada trecho. */
export function marcosTrajeto(rf: Pick<FormRota, 'trajeto' | 'trechos'>): number[] {
  const n = rf.trajeto.length;
  if (!n) return [];
  const base = n - rf.trechos.reduce((a, b) => a + b, 0);
  const marcos = new Set<number>([0]);
  if (base > 0) marcos.add(base - 1);
  let fim = base - 1;
  for (const k of rf.trechos) { fim += k; marcos.add(fim); }
  return [...marcos].sort((a, b) => a - b);
}

export function textoTrajeto(n: number, tipo: TipoColeta | ''): string {
  if (n === 0) return 'Nenhum ponto no trajeto ainda. Toque no mapa para começar.';
  if (n === 1) return '1 ponto no trajeto. Falta pelo menos mais 1.';
  return `${plural(n, 'ponto', 'pontos')} no trajeto${tipo ? `, linha de ${nomeTipo(tipo).toLowerCase()}` : ''}.`;
}

// ---------------------------------------------------------------- Filtros na URL

export type Situacao = 'todos' | 'ativo' | 'inativo';
export interface FiltrosPontos { busca: string; tipo: TipoColeta | ''; sit: Situacao }

export function lerFiltrosPontos(p: URLSearchParams): FiltrosPontos {
  const tipo = p.get('tipo') ?? '';
  const sit = p.get('situacao') ?? '';
  return {
    busca: p.get('q') ?? '',
    tipo: (ORDEM_TIPOS as ReadonlyArray<string>).includes(tipo) ? (tipo as TipoColeta) : '',
    sit: sit === 'ativo' || sit === 'inativo' ? sit : 'todos',
  };
}

export function escreverFiltrosPontos(f: FiltrosPontos): URLSearchParams {
  const p = new URLSearchParams();
  if (f.busca) p.set('q', f.busca);
  if (f.tipo) p.set('tipo', f.tipo);
  if (f.sit !== 'todos') p.set('situacao', f.sit);
  return p;
}

export function filtrarPontos(pontos: ReadonlyArray<Ponto>, f: FiltrosPontos): Ponto[] {
  const termo = normalizar(f.busca);
  return pontos.filter((p) => {
    if (termo && !normalizar(`${p.nome} ${p.endereco}`).includes(termo)) return false;
    if (f.tipo && !p.tipos.includes(f.tipo)) return false;
    if (f.sit === 'ativo' && !p.ativo) return false;
    if (f.sit === 'inativo' && p.ativo) return false;
    return true;
  });
}

export interface FiltrosReportesUrl { status: StatusReporte | ''; tipo: TipoReporte | '' }

export function lerFiltrosReportes(p: URLSearchParams): FiltrosReportesUrl {
  const status = p.get('status') ?? '';
  const tipo = p.get('tipo') ?? '';
  return {
    status: status === 'ABERTO' || status === 'RESOLVIDO' || status === 'DESCARTADO' ? status : '',
    tipo: TIPOS_REPORTE.some((t) => t.valor === tipo) ? (tipo as TipoReporte) : '',
  };
}

export function escreverFiltrosReportes(f: FiltrosReportesUrl): URLSearchParams {
  const p = new URLSearchParams();
  if (f.status) p.set('status', f.status);
  if (f.tipo) p.set('tipo', f.tipo);
  return p;
}

// ---------------------------------------------------------------- Dados das telas

/** "de segunda a sábado" → "Segunda a sábado"; "das 6h às 11h" → "6h às 11h" (células de tabela). */
export function semPrefixo(t: string): string {
  return maiuscula(t.replace(/^(de|das|do|dos|da)\s+/i, ''));
}

const statusReporte = (r: Pick<Reporte, 'status'>): Extract<Status, 'aberto' | 'resolvido' | 'descartado'> => seloDoReporte(r.status);

export interface ContadorPainel { valor: number; rotulo: string; icone: NomeIcone; apoio: string; href: string }

export function contadoresPainel(p: Painel, agora: Date = new Date()): ContadorPainel[] {
  const mes = agora.toLocaleString('pt-BR', { month: 'long', timeZone: 'America/Sao_Paulo' });
  return [
    { valor: p.pontosAtivos, rotulo: 'Pontos ativos', icone: 'local', apoio: `de ${plural(p.pontosTotal, 'cadastrado', 'cadastrados')}`, href: '/admin/pontos' },
    { valor: p.rotas, rotulo: p.rotas === 1 ? 'Rota' : 'Rotas', icone: 'rota', apoio: 'no mapa público', href: '/admin/rotas' },
    { valor: p.reportesAbertos, rotulo: p.reportesAbertos === 1 ? 'Reporte aberto' : 'Reportes abertos', icone: 'megafone', apoio: 'esperando a equipe', href: '/admin/reportes?status=ABERTO' },
    { valor: p.resolvidosNoMes, rotulo: 'Resolvidos no mês', icone: 'sucesso', apoio: `em ${mes}`, href: '/admin/reportes?status=RESOLVIDO' },
  ];
}

export function itemReporte(r: Reporte) {
  const tr = tipoReporte(r.tipo);
  return {
    href: `/admin/reportes/${r.id}`, protocolo: r.protocolo, tipo: tr.rotulo, icone: tr.icone,
    data: formatarDataLonga(r.criadoEm), status: statusReporte(r), miniatura: r.fotoUrl,
  };
}

export const COLUNAS_PONTOS = [
  { chave: 'nome', rotulo: 'Nome e endereço', principal: true }, { chave: 'bairro', rotulo: 'Bairro' },
  { chave: 'tipos', rotulo: 'Tipos' }, { chave: 'situacao', rotulo: 'Situação' },
];

export function linhasPontos(pontos: ReadonlyArray<Ponto>): LinhaTabela[] {
  return pontos.map((p) => ({
    id: String(p.id),
    celulas: { nome: { texto: p.nome, apoio: p.endereco }, bairro: p.bairro, tipos: { tipos: p.tipos }, situacao: { status: p.ativo ? 'ativo' : 'inativo' } },
    acoes: [
      { id: 'editar', rotulo: 'Editar', icone: 'editar', href: `/admin/pontos/${p.id}`, descricao: `Editar ${p.nome}` },
      p.ativo
        ? { id: 'inativar', rotulo: 'Inativar', icone: 'pausa', descricao: `Inativar ${p.nome}` }
        : { id: 'reativar', rotulo: 'Reativar', icone: 'reativar', descricao: `Reativar ${p.nome}` },
      { id: 'excluir', rotulo: 'Excluir', icone: 'excluir', variante: 'perigo', descricao: `Excluir ${p.nome}` },
    ],
  }));
}

export const COLUNAS_ROTAS = [
  { chave: 'nome', rotulo: 'Nome e bairros', principal: true }, { chave: 'tipo', rotulo: 'Tipo' },
  { chave: 'dias', rotulo: 'Dias' }, { chave: 'horario', rotulo: 'Horário' },
];

export function linhasRotas(rotas: ReadonlyArray<Rota>): LinhaTabela[] {
  return rotas.map((r) => ({
    id: String(r.id),
    celulas: {
      nome: { texto: r.nome, apoio: listarComE(r.bairros) }, tipo: { tipos: [r.tipo] },
      dias: semPrefixo(formatarDias(r.dias)), horario: semPrefixo(formatarFaixa(r.inicio, r.fim)),
    },
    acoes: [
      { id: 'editar', rotulo: 'Editar', icone: 'editar', href: `/admin/rotas/${r.id}`, descricao: `Editar ${r.nome}` },
      { id: 'excluir', rotulo: 'Excluir', icone: 'excluir', variante: 'perigo', descricao: `Excluir ${r.nome}` },
    ],
  }));
}

export const COLUNAS_REPORTES = [
  { chave: 'tipo', rotulo: 'Reporte', principal: true },
  { chave: 'data', rotulo: 'Enviado em' }, { chave: 'situacao', rotulo: 'Situação' },
];

export function linhasReportes(reportes: ReadonlyArray<ReporteAdmin>): LinhaTabela[] {
  return reportes.map((r) => {
    const celulas: Record<string, CelulaTabela> = {
      tipo: { texto: tipoReporte(r.tipo).rotulo, apoio: r.protocolo },
      data: formatarDataLonga(r.criadoEm), situacao: { status: statusReporte(r) },
    };
    return {
      id: String(r.id), celulas,
      acoes: [{ id: 'abrir', rotulo: 'Abrir', icone: 'seta', href: `/admin/reportes/${r.id}`, descricao: `Abrir o reporte ${r.protocolo}` }],
    };
  });
}

export { statusReporte };
