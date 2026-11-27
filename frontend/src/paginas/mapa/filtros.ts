/**
 * Estado do mapa na URL (/mapa?modo=rotas&tipos=comum,vidro&ponto=3&rota=2&perto=1) e o que a tela mostra a partir dele.
 * Funções puras: a página só lê, transforma e escreve de volta (o voltar do navegador desfaz).
 */
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';
import { NOME_TIPO } from '../../design-system';
import type { Ponto, Rota, TipoColeta } from '../../tipos/api';
import { listarComE, plural } from '../../utils/formatar';

export type ModoMapa = 'pontos' | 'rotas';

export interface EstadoMapa {
  modo: ModoMapa;
  /** Tipos marcados, sempre na ordem comum → reciclável → vidro → eletrônico. */
  tipos: TipoColeta[];
  ponto: number | null;
  rota: number | null;
  perto: boolean;
}

function lerId(valor: string | null): number | null {
  if (!valor || !/^\d+$/.test(valor)) return null;
  const n = Number(valor);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Só os tipos conhecidos, na ordem de ORDEM_TIPOS. */
export function emOrdem(tipos: Iterable<string>): TipoColeta[] {
  const s = new Set(tipos);
  return ORDEM_TIPOS.filter((t) => s.has(t));
}

/** Sem `tipos` = todos; `tipos=` vazio = nenhum; valores desconhecidos são ignorados. */
export function lerFiltros(params: URLSearchParams): EstadoMapa {
  const brutoTipos = params.get('tipos');
  const tipos = brutoTipos === null ? [...ORDEM_TIPOS] : emOrdem(brutoTipos.split(','));
  const rota = lerId(params.get('rota'));
  // A rota vale mais que o ponto; um id escolhido define o modo (por isso nunca sobra ponto em rotas, nem rota em pontos).
  const ponto = rota === null ? lerId(params.get('ponto')) : null;
  let modo: ModoMapa;
  if (rota !== null) modo = 'rotas';
  else if (ponto !== null) modo = 'pontos';
  else modo = params.get('modo') === 'rotas' ? 'rotas' : 'pontos';
  const perto = modo === 'pontos' && params.get('perto') === '1';
  return { modo, tipos, ponto, rota, perto };
}

/** URL mínima: omite o que é padrão (modo pontos, todos os tipos). */
export function escreverFiltros(e: EstadoMapa): URLSearchParams {
  const p = new URLSearchParams();
  if (e.modo === 'rotas') p.set('modo', 'rotas');
  const tipos = emOrdem(e.tipos);
  if (tipos.length !== ORDEM_TIPOS.length) p.set('tipos', tipos.join(','));
  if (e.modo === 'pontos' && e.ponto !== null) p.set('ponto', String(e.ponto));
  if (e.modo === 'rotas' && e.rota !== null) p.set('rota', String(e.rota));
  if (e.modo === 'pontos' && e.perto) p.set('perto', '1');
  return p;
}

/** "/mapa?..." para usar em links. */
export function hrefMapa(e: EstadoMapa): string {
  const q = escreverFiltros(e).toString();
  return q ? `/mapa?${q}` : '/mapa';
}

/** id do link de um item da lista, para devolver o foco ao voltar do detalhe. */
export const idLinkPonto = (id: number) => `mapa-ponto-${id}`;
export const idLinkRota = (id: number) => `mapa-rota-${id}`;

/** Ponto e rota escolhidos na URL, se existem nos dados. */
export function pontoEscolhido(e: EstadoMapa, pontos: ReadonlyArray<Ponto>): Ponto | undefined {
  return e.ponto === null ? undefined : pontos.find((p) => p.id === e.ponto);
}

export function rotaEscolhida(e: EstadoMapa, rotas: ReadonlyArray<Rota>): Rota | undefined {
  return e.rota === null ? undefined : rotas.find((r) => r.id === e.rota);
}

/* ---------- transições (iguais ao protótipo) ---------- */

/** Abre o ponto (mantém o "Perto de mim", que dá a distância); se nenhum tipo dele está marcado, marca o primeiro. */
export function selecionarPonto(e: EstadoMapa, p: Pick<Ponto, 'id' | 'tipos'>): EstadoMapa {
  const tipos = p.tipos.some((t) => e.tipos.includes(t)) ? e.tipos : emOrdem([...e.tipos, p.tipos[0]]);
  return { ...e, modo: 'pontos', ponto: p.id, rota: null, tipos };
}

/** Abre a rota e marca o tipo dela. */
export function selecionarRota(e: EstadoMapa, r: Pick<Rota, 'id' | 'tipo'>): EstadoMapa {
  return { ...e, modo: 'rotas', rota: r.id, ponto: null, perto: false, tipos: emOrdem([...e.tipos, r.tipo]) };
}

export function mudarModo(e: EstadoMapa, modo: ModoMapa): EstadoMapa {
  return { ...e, modo, ponto: null, rota: null, perto: modo === 'rotas' ? false : e.perto };
}

/** Marca ou desmarca um tipo; fecha o ponto ou a rota que deixou de aparecer. */
export function alternarTipo(e: EstadoMapa, tipo: TipoColeta, marcado: boolean, dados: { pontos: ReadonlyArray<Ponto>; rotas: ReadonlyArray<Rota> }): EstadoMapa {
  const tipos = marcado ? emOrdem([...e.tipos, tipo]) : e.tipos.filter((t) => t !== tipo);
  const p = pontoEscolhido(e, dados.pontos);
  const r = rotaEscolhida(e, dados.rotas);
  return {
    ...e,
    tipos,
    ponto: p && p.tipos.some((t) => tipos.includes(t)) ? e.ponto : null,
    rota: r && tipos.includes(r.tipo) ? e.rota : null,
  };
}

export function voltarLista(e: EstadoMapa): EstadoMapa {
  return { ...e, ponto: null, rota: null };
}

export function alternarPerto(e: EstadoMapa): EstadoMapa {
  return e.perto ? { ...e, perto: false } : { ...e, modo: 'pontos', ponto: null, rota: null, perto: true };
}

/* ---------- o que aparece ---------- */

export function pontosVisiveis(pontos: ReadonlyArray<Ponto>, tipos: ReadonlyArray<TipoColeta>): Ponto[] {
  return pontos.filter((p) => p.tipos.some((t) => tipos.includes(t)));
}

/** Rotas dos tipos marcados; a escolhida fica por último (desenhada por cima). */
export function rotasVisiveis(rotas: ReadonlyArray<Rota>, tipos: ReadonlyArray<TipoColeta>, escolhida: number | null): Rota[] {
  const r = rotas.filter((x) => tipos.includes(x.tipo));
  return escolhida === null ? r : [...r.filter((x) => x.id !== escolhida), ...r.filter((x) => x.id === escolhida)];
}

export function nomesTipos(tipos: ReadonlyArray<TipoColeta>): string {
  return listarComE(tipos.map((t) => NOME_TIPO[t]));
}

/** Pino de um ponto: ícone do primeiro tipo marcado, "+N" com o resto e o rótulo do leitor de tela. */
export function pino(p: Ponto, tipos: ReadonlyArray<TipoColeta>, selecionado: boolean) {
  const ativos = ORDEM_TIPOS.filter((t) => p.tipos.includes(t) && tipos.includes(t));
  const usados = ativos.length ? ativos : emOrdem(p.tipos);
  const rotulo = `${nomesTipos(usados)}: ${p.nome}${p.ativo ? '' : ', inativo'}${selecionado ? ', selecionado' : ''}`;
  return { tipo: usados[0], extras: usados.length - 1, rotulo };
}

export function tituloLista(modo: ModoMapa, tipos: ReadonlyArray<TipoColeta>, pontos: ReadonlyArray<Ponto>, rotas: ReadonlyArray<Rota>): string {
  if (!tipos.length) return 'Nenhum tipo marcado';
  if (modo === 'rotas') {
    const n = rotasVisiveis(rotas, tipos, null).length;
    return plural(n, 'rota do caminhão', 'rotas do caminhão');
  }
  const n = pontosVisiveis(pontos, tipos).filter((p) => p.ativo).length;
  return plural(n, 'ponto de coleta', 'pontos de coleta');
}

export function resumoLista(tipos: ReadonlyArray<TipoColeta>): string | null {
  return tipos.length ? `Mostrando: ${nomesTipos(tipos)}.` : null;
}

export function resumoPerto(n: number, tipos: ReadonlyArray<TipoColeta>): string | null {
  return tipos.length ? `Os ${n} pontos mais próximos que aceitam: ${nomesTipos(tipos)}.` : null;
}

/** Coordenadas que o mapa enquadra (perto de mim → ponto escolhido → rota escolhida → o que está filtrado → tudo). */
export function coordenadasAlvo(
  e: EstadoMapa,
  pontos: ReadonlyArray<Ponto>,
  rotas: ReadonlyArray<Rota>,
  perto: { lat: number; lng: number } | null,
  pertoLista: ReadonlyArray<{ ponto: Ponto }>,
): Array<[number, number]> {
  let c: Array<[number, number]> = [];
  const pSel = pontoEscolhido(e, pontos);
  const rSel = rotaEscolhida(e, rotas);
  if (perto && e.perto) c = [[perto.lat, perto.lng], ...pertoLista.map(({ ponto }): [number, number] => [ponto.lat, ponto.lng])];
  else if (pSel) c = [[pSel.lat, pSel.lng]];
  else if (rSel) c = [...rSel.trajeto];
  else if (e.modo === 'rotas') c = rotasVisiveis(rotas, e.tipos, null).flatMap((r) => r.trajeto);
  else c = pontosVisiveis(pontos, e.tipos).map((p): [number, number] => [p.lat, p.lng]);
  if (!c.length) c = pontos.map((p): [number, number] => [p.lat, p.lng]);
  return c;
}
