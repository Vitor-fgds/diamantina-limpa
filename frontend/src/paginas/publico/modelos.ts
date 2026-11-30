/**
 * Dados prontos para as telas públicas (Início, Tipo de coleta, Onde descarto isso?), a partir da API.
 * Mesmo cálculo do renderVals do protótipo (docs/prototipo/index.html, linhas 5172–5232).
 */
import { NOME_TIPO } from '../../design-system';
import { TEXTOS_TIPOS, type TextoTipo } from '../../conteudo/tipos-coleta';
import type { CodigoDia, ItemDescarte, Ponto, Rota, TipoColeta, TipoColetaDto } from '../../tipos/api';
import { buscarItens } from '../../utils/busca';
import { comFeira, formatarDias, formatarFaixa, listarComE, maiuscula } from '../../utils/formatar';
import { pontosQueAceitam } from '../../utils/geo';

/** A primeira rota do tipo (cada tipo tem no máximo uma rota no cadastro de exemplo). */
export function rotaDoTipo(rotas: ReadonlyArray<Rota>, tipo: TipoColeta): Rota | null {
  return rotas.find((r) => r.tipo === tipo) ?? null;
}

/** Link do mapa já filtrado: pontos do tipo, ou a rota do tipo aberta. */
export function hrefMapaTipo(tipo: TipoColeta, modo: 'pontos' | 'rotas', rota: Rota | null): string {
  return modo === 'rotas' && rota
    ? `/mapa?modo=rotas&tipos=${tipo}&rota=${rota.id}`
    : `/mapa?modo=pontos&tipos=${tipo}`;
}

export function textoPontosDeEntrega(n: number): string {
  return `${n} ${n === 1 ? 'ponto de entrega' : 'pontos de entrega'}`;
}

// ---------- Início ----------

export interface RotaDeHoje { id: number; tipo: TipoColeta; faixa: string; bairros: string; href: string }

export function caminhaoDeHoje(rotas: ReadonlyArray<Rota>, dia: CodigoDia): { titulo: string; rotas: RotaDeHoje[] } {
  return {
    titulo: `Hoje, ${comFeira(dia)}`,
    rotas: rotas.filter((r) => r.dias.includes(dia)).map((r) => ({
      id: r.id,
      tipo: r.tipo,
      faixa: maiuscula(formatarFaixa(r.inicio, r.fim)),
      bairros: listarComE(r.bairros),
      href: `/mapa/rota/${r.id}`,
    })),
  };
}

export interface CartaoTipoModelo { id: TipoColeta; nome: string; resumo: string; href: string; pontos: string; caminhao: string }

export function cartoesTipos(tipos: ReadonlyArray<TipoColetaDto>, pontos: ReadonlyArray<Ponto>, rotas: ReadonlyArray<Rota>): CartaoTipoModelo[] {
  return tipos.map((t) => {
    const r = rotaDoTipo(rotas, t.id);
    return {
      id: t.id,
      nome: t.nome,
      resumo: t.resumo,
      href: `/coleta/${t.id}`,
      pontos: textoPontosDeEntrega(pontosQueAceitam(pontos, t.id).length),
      caminhao: r ? `Caminhão: ${formatarDias(r.dias)}` : 'Sem caminhão: leve a um ponto',
    };
  });
}

// ---------- Tipo de coleta ----------

export interface TipoModelo {
  id: TipoColeta;
  nome: string;
  resumo: string;
  oQueE: string;
  comoFunciona: string;
  paraOndeVai: string;
  porQueSeparar: string;
  cuidados: TextoTipo['cuidados'];
  rota: { dias: string; faixa: string; bairros: string } | null;
  pontosTexto: string;
  pode: string[];
  naoPode: Array<{ nome: string; vaiEm: TipoColeta; href: string }>;
  preparo: ReadonlyArray<string>;
  hrefPontos: string;
  hrefRota: string;
}

export function modeloTipo(
  tipo: TipoColeta, tipos: ReadonlyArray<TipoColetaDto>, pontos: ReadonlyArray<Ponto>,
  rotas: ReadonlyArray<Rota>, itens: ReadonlyArray<ItemDescarte>,
): TipoModelo {
  const t = tipos.find((x) => x.id === tipo);
  const tx = TEXTOS_TIPOS[tipo];
  const rt = rotaDoTipo(rotas, tipo);
  const nome = t?.nome ?? NOME_TIPO[tipo];
  const np = pontosQueAceitam(pontos, tipo).length;
  return {
    id: tipo,
    nome,
    resumo: t?.resumo ?? '',
    oQueE: tx.oQueE,
    comoFunciona: tx.comoFunciona,
    paraOndeVai: tx.paraOndeVai,
    porQueSeparar: tx.porQueSeparar,
    cuidados: tx.cuidados,
    rota: rt
      ? { dias: maiuscula(formatarDias(rt.dias)), faixa: maiuscula(formatarFaixa(rt.inicio, rt.fim)), bairros: listarComE(rt.bairros) }
      : null,
    pontosTexto: `${np}${np === 1 ? ' ponto aceita ' : ' pontos aceitam '}${nome}. Cada ponto tem o seu horário: veja no mapa.`,
    // Ordem do cadastro (id), como no protótipo; a API devolve por nome.
    pode: itens.filter((i) => i.tipo === tipo).sort((a, b) => a.id - b.id).map((i) => i.nome),
    naoPode: tx.naoPode.map((n) => ({ nome: n.nome, vaiEm: n.vaiEm, href: `/coleta/${n.vaiEm}` })),
    preparo: tx.preparo,
    hrefPontos: hrefMapaTipo(tipo, 'pontos', rt),
    hrefRota: hrefMapaTipo(tipo, 'rotas', rt),
  };
}

// ---------- Onde descarto isso? ----------

export function hrefBusca(termo: string): string {
  return `/onde-descartar?q=${encodeURIComponent(termo)}`;
}

/** Até 6 sugestões para o combobox, com o sinônimo que casou. */
export function sugestoesBusca(itens: ReadonlyArray<ItemDescarte>, termo: string) {
  return buscarItens(itens, termo).slice(0, 6).map((r) => ({
    id: String(r.item.id),
    rotulo: r.item.nome,
    tipo: r.item.tipo,
    detalhe: r.sinonimo ? `Também chamado de ${r.sinonimo}` : undefined,
  }));
}

export interface ResultadoModelo {
  nome: string;
  tipo: TipoColeta;
  dica: string;
  sinonimos: string | null;
  hrefMapa: string;
  rotuloMapa: string;
  hrefTipo: string;
  rotuloTipo: string;
}

export function modeloResultado(item: ItemDescarte, pontos: ReadonlyArray<Ponto>): ResultadoModelo {
  const n = pontosQueAceitam(pontos, item.tipo).length;
  return {
    nome: item.nome,
    tipo: item.tipo,
    dica: item.dica,
    sinonimos: item.sinonimos.length ? `Também chamado de ${listarComE(item.sinonimos)}.` : null,
    hrefMapa: `/mapa?modo=pontos&tipos=${item.tipo}`,
    rotuloMapa: n === 1 ? 'Ver o ponto que aceita' : `Ver os ${n} pontos que aceitam`,
    hrefTipo: `/coleta/${item.tipo}`,
    rotuloTipo: `Como funciona a coleta ${item.tipo === 'comum' ? 'comum' : `de ${NOME_TIPO[item.tipo]}`}`,
  };
}
