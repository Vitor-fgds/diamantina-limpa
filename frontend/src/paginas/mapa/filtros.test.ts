import { describe, expect, it } from 'vitest';
import type { Ponto, Rota } from '../../tipos/api';
import {
  alternarPerto, alternarTipo, coordenadasAlvo, escreverFiltros, hrefMapa, lerFiltros, mudarModo, pino, resumoLista, resumoPerto,
  rotasVisiveis, selecionarPonto, selecionarRota, tituloLista, voltarLista,
} from './filtros';

const ler = (q: string) => lerFiltros(new URLSearchParams(q));
const TODOS = ['comum', 'reciclavel', 'vidro', 'eletronico'];

const ponto = (id: number, tipos: Ponto['tipos'], ativo = true): Ponto => ({
  id, nome: `P${id}`, endereco: 'Rua A, 1', bairro: 'Centro', lat: -18.25 + id / 1000, lng: -43.6, tipos, horarios: [], acessibilidade: 'PLANO', ativo,
});
const rota = (id: number, tipo: Rota['tipo']): Rota => ({
  id, nome: `R${id}`, tipo, dias: ['SEG'], inicio: '07:00', fim: '11:00', bairros: ['Centro'], trajeto: [[-18.25, -43.6], [-18.26, -43.61]],
});
const pontos = [ponto(1, ['reciclavel', 'vidro']), ponto(2, ['comum']), ponto(3, ['vidro'], false)];
const rotas = [rota(7, 'comum'), rota(8, 'vidro')];

describe('filtros do mapa na URL', () => {
  it('padrões: pontos, todos os tipos, nada escolhido', () => {
    expect(ler('')).toEqual({ modo: 'pontos', tipos: TODOS, ponto: null, rota: null, perto: false });
    expect(escreverFiltros(ler('')).toString()).toBe('');
    expect(hrefMapa(ler(''))).toBe('/mapa');
  });

  it('lê os links das páginas de tipo e volta igual', () => {
    expect(ler('modo=rotas&tipos=comum&rota=7')).toEqual({ modo: 'rotas', tipos: ['comum'], ponto: null, rota: 7, perto: false });
    expect(escreverFiltros(ler('modo=rotas&tipos=comum&rota=7')).toString()).toBe('modo=rotas&tipos=comum&rota=7');
    expect(escreverFiltros(ler('modo=pontos&tipos=vidro')).toString()).toBe('tipos=vidro');
  });

  it('tipos vazio é nenhum; inválidos são ignorados; ordem fixa', () => {
    expect(ler('tipos=').tipos).toEqual([]);
    expect(ler('tipos=vidro,xyz,comum').tipos).toEqual(['comum', 'vidro']);
    expect(escreverFiltros(ler('tipos=')).toString()).toBe('tipos=');
  });

  it('ponto e rota decidem o modo; ids inválidos somem; perto só em pontos', () => {
    expect(ler('modo=rotas&ponto=3')).toMatchObject({ modo: 'pontos', ponto: 3 });
    expect(ler('rota=2')).toMatchObject({ modo: 'rotas', rota: 2 });
    expect(ler('ponto=abc').ponto).toBeNull();
    expect(ler('ponto=-1').ponto).toBeNull();
    expect(ler('modo=rotas&perto=1').perto).toBe(false);
    expect(ler('perto=1&ponto=2')).toMatchObject({ perto: true, ponto: 2 });
  });
});

describe('transições', () => {
  it('abrir ponto marca um tipo dele se nenhum estava marcado e mantém o perto de mim', () => {
    const e = selecionarPonto({ ...ler('tipos=comum'), perto: true }, pontos[0]);
    expect(e).toMatchObject({ ponto: 1, tipos: ['comum', 'reciclavel'], perto: true });
  });

  it('abrir rota marca o tipo e sai do perto de mim', () => {
    expect(selecionarRota(ler('perto=1&tipos=comum'), rotas[1])).toMatchObject({ modo: 'rotas', rota: 8, tipos: ['comum', 'vidro'], perto: false });
  });

  it('desmarcar o tipo fecha o que deixou de aparecer', () => {
    const dados = { pontos, rotas };
    expect(alternarTipo(ler('ponto=1'), 'vidro', false, dados).ponto).toBe(1);
    expect(alternarTipo(ler('tipos=vidro&ponto=1'), 'vidro', false, dados)).toMatchObject({ ponto: null, tipos: [] });
    expect(alternarTipo(ler('rota=7'), 'comum', false, dados).rota).toBeNull();
    expect(alternarTipo(ler('tipos=vidro'), 'comum', true, dados).tipos).toEqual(['comum', 'vidro']);
  });

  it('modo, perto e voltar', () => {
    expect(mudarModo(ler('perto=1&ponto=1'), 'rotas')).toMatchObject({ modo: 'rotas', ponto: null, perto: false });
    expect(alternarPerto(ler('modo=rotas&rota=7'))).toMatchObject({ modo: 'pontos', rota: null, perto: true });
    expect(alternarPerto(ler('perto=1')).perto).toBe(false);
    expect(voltarLista(ler('ponto=1'))).toMatchObject({ ponto: null, rota: null });
  });
});

describe('o que a tela mostra', () => {
  it('pino usa o primeiro tipo marcado e diz o resto', () => {
    expect(pino(pontos[0], TODOS as Ponto['tipos'], false)).toEqual({ tipo: 'reciclavel', extras: 1, rotulo: 'Reciclável e Vidro: P1' });
    expect(pino(pontos[0], ['vidro'], true)).toEqual({ tipo: 'vidro', extras: 0, rotulo: 'Vidro: P1, selecionado' });
    expect(pino(pontos[2], ['vidro'], false).rotulo).toBe('Vidro: P3, inativo');
  });

  it('títulos e resumos do painel', () => {
    expect(tituloLista('pontos', ['vidro'], pontos, rotas)).toBe('1 ponto de coleta');
    expect(tituloLista('pontos', TODOS as Ponto['tipos'], pontos, rotas)).toBe('2 pontos de coleta');
    expect(tituloLista('rotas', TODOS as Ponto['tipos'], pontos, rotas)).toBe('2 rotas do caminhão');
    expect(tituloLista('rotas', [], pontos, rotas)).toBe('Nenhum tipo marcado');
    expect(resumoLista(TODOS as Ponto['tipos'])).toBe('Mostrando: Comum, Reciclável, Vidro e Eletrônico.');
    expect(resumoLista([])).toBeNull();
    expect(resumoPerto(3, ['vidro'])).toBe('Os 3 pontos mais próximos que aceitam: Vidro.');
  });

  it('rota escolhida é desenhada por último', () => {
    expect(rotasVisiveis(rotas, ['comum', 'vidro'], 7).map((r) => r.id)).toEqual([8, 7]);
  });

  it('enquadramento: perto de mim, ponto, rota, filtro e reserva', () => {
    const perto = { lat: -18.2, lng: -43.5 };
    expect(coordenadasAlvo(ler('perto=1'), pontos, rotas, perto, [{ ponto: pontos[1] }])).toEqual([[-18.2, -43.5], [pontos[1].lat, -43.6]]);
    expect(coordenadasAlvo(ler('ponto=2'), pontos, rotas, null, [])).toEqual([[pontos[1].lat, -43.6]]);
    expect(coordenadasAlvo(ler('rota=7'), pontos, rotas, null, [])).toEqual(rotas[0].trajeto);
    expect(coordenadasAlvo(ler('tipos=comum'), pontos, rotas, null, [])).toHaveLength(1);
    expect(coordenadasAlvo(ler('tipos='), pontos, rotas, null, [])).toHaveLength(3);
  });
});
