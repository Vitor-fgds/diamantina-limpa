import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Provedores } from '../../Provedores';
import { criarQueryClient } from '../../api/queryClient';
import { rotas } from '../../rotas';
import type { ItemDescarte, Ponto, Rota, TipoColetaDto } from '../../tipos/api';
import { caminhaoDeHoje, cartoesTipos, modeloResultado, modeloTipo, sugestoesBusca } from './modelos';

const tipos: TipoColetaDto[] = [
  { id: 'comum', nome: 'Comum', resumo: 'Resto de comida.' },
  { id: 'vidro', nome: 'Vidro', resumo: 'Garrafas e potes.' },
];
const horario = { dias: ['SEG' as const], inicio: '08:00', fim: '12:00' };
const pontos: Ponto[] = [
  { id: 1, nome: 'P1', endereco: '', bairro: 'Centro', lat: -18.25, lng: -43.6, tipos: ['vidro', 'eletronico'], horarios: [{ tipo: 'vidro', ...horario }], acessibilidade: 'PLANO', ativo: true },
  { id: 2, nome: 'P2', endereco: '', bairro: 'Centro', lat: -18.25, lng: -43.6, tipos: ['vidro', 'comum'], horarios: [], acessibilidade: 'PLANO', ativo: true },
  { id: 3, nome: 'P3', endereco: '', bairro: 'Centro', lat: -18.25, lng: -43.6, tipos: ['vidro'], horarios: [], acessibilidade: 'PLANO', ativo: false },
];
const rotasDados: Rota[] = [
  { id: 7, nome: 'Comum', tipo: 'comum', dias: ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'], inicio: '07:00', fim: '11:30', bairros: ['Centro', 'Palha'], trajeto: [] },
];
const itens: ItemDescarte[] = [
  { id: 1, nome: 'Pilha', sinonimos: ['pilhas', 'bateria de relógio'], tipo: 'eletronico', dica: 'Leve a um ponto.', destaque: true },
  { id: 2, nome: 'Garrafa de vidro', sinonimos: [], tipo: 'vidro', dica: 'Sem tampa.', destaque: true },
  { id: 3, nome: 'Lâmpada', sinonimos: ['lampada fluorescente'], tipo: 'eletronico', dica: 'Embrulhe.', destaque: false },
];

describe('modelos das telas públicas', () => {
  it('cartões contam só pontos ativos e dizem os dias do caminhão', () => {
    const [comum, vidro] = cartoesTipos(tipos, pontos, rotasDados);
    expect(comum).toMatchObject({ pontos: '1 ponto de entrega', caminhao: 'Caminhão: de segunda a sábado', href: '/coleta/comum' });
    expect(vidro).toMatchObject({ pontos: '2 pontos de entrega', caminhao: 'Sem caminhão: leve a um ponto' });
  });

  it('caminhão de hoje filtra pelo dia', () => {
    expect(caminhaoDeHoje(rotasDados, 'SEG').rotas).toHaveLength(1);
    expect(caminhaoDeHoje(rotasDados, 'SEG').rotas[0]).toMatchObject({ faixa: 'Das 7h às 11h30', bairros: 'Centro e Palha', href: '/mapa/rota/7' });
    expect(caminhaoDeHoje(rotasDados, 'DOM')).toEqual({ titulo: 'Hoje, domingo', rotas: [] });
  });

  it('página de tipo: links do mapa, "Pode descartar" vindo dos itens', () => {
    const tp = modeloTipo('comum', tipos, pontos, rotasDados, itens);
    expect(tp.hrefRota).toBe('/mapa?modo=rotas&tipos=comum&rota=7');
    expect(tp.pontosTexto).toBe('1 ponto aceita Comum. Cada ponto tem o seu horário: veja no mapa.');
    const vidro = modeloTipo('vidro', tipos, pontos, rotasDados, itens);
    expect(vidro.rota).toBeNull();
    expect(vidro.hrefRota).toBe('/mapa?modo=pontos&tipos=vidro');
    expect(vidro.pode).toEqual(['Garrafa de vidro']);
  });

  it('busca: sugestões com sinônimo e resultado com rótulos do protótipo', () => {
    expect(sugestoesBusca(itens, 'pilhas')[0]).toMatchObject({ rotulo: 'Pilha', tipo: 'eletronico' });
    expect(sugestoesBusca(itens, 'fluorescente')[0]).toMatchObject({ rotulo: 'Lâmpada', detalhe: 'Também chamado de lampada fluorescente' });
    const r = modeloResultado(itens[1], pontos);
    expect(r).toMatchObject({ rotuloMapa: 'Ver os 2 pontos que aceitam', rotuloTipo: 'Como funciona a coleta de Vidro', sinonimos: null });
  });
});

function abrir(caminho: string) {
  const dados: Record<string, unknown> = { '/api/tipos': tipos, '/api/pontos': pontos, '/api/rotas': rotasDados, '/api/itens': itens };
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(url in dados
    ? new Response(JSON.stringify(dados[url]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    : new Response(JSON.stringify({ title: 'Não autorizado', status: 401 }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } }))));
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<Provedores cliente={criarQueryClient()}><RouterProvider router={roteador} /></Provedores>);
  return roteador;
}

describe('busca com teclado', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('setas escolhem, Esc fecha e Enter abre a sugestão ativa', async () => {
    const r = abrir('/');
    const campo = await screen.findByRole('combobox', { name: 'Onde descarto isso?' });
    fireEvent.change(campo, { target: { value: 'la' } });
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    expect(campo).toHaveAttribute('aria-activedescendant', 'sug-inicio-3');
    fireEvent.keyDown(campo, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    fireEvent.keyDown(campo, { key: 'Enter' });
    expect(r.state.location.pathname + r.state.location.search).toBe('/onde-descartar?q=L%C3%A2mpada');
  });

  it('/onde-descartar?q=pilhas mostra o resultado; termo desconhecido mostra "Nada encontrado"', async () => {
    const r = abrir('/onde-descartar?q=pilhas');
    expect(await screen.findByRole('heading', { level: 2, name: 'Pilha' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver o ponto que aceita' }).getAttribute('href')).toBe('/mapa?modo=pontos&tipos=eletronico');
    await r.navigate('/onde-descartar?q=geladeira');
    expect(await screen.findByRole('heading', { name: 'Nada encontrado para “geladeira”' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pilha' })).toBeInTheDocument();
  });
});
