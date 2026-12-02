import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Provedores } from '../../Provedores';
import { criarQueryClient } from '../../api/queryClient';
import { rotas as rotasApp } from '../../rotas';
import type { Ponto, Rota } from '../../tipos/api';

// O Leaflet não roda no jsdom: o mapa vira uma lista simples dos pinos.
vi.mock('./MapaLeaflet', () => ({
  default: ({ pontos }: { pontos: Ponto[] }) => <p data-testid="mapa">{pontos.length} pontos no mapa</p>,
}));

const horario = { dias: ['SEG' as const, 'QUA' as const], inicio: '07:00', fim: '19:00' };
const pontos: Ponto[] = [
  { id: 1, nome: 'Ecoponto Mercado Velho', endereco: 'Praça Barão de Guaicuí, s/n', bairro: 'Centro', lat: -18.247, lng: -43.6006,
    tipos: ['reciclavel', 'vidro'], horarios: [{ tipo: 'reciclavel', ...horario }, { tipo: 'vidro', ...horario }], acessibilidade: 'PLANO', ativo: true },
  { id: 2, nome: 'Contêiner do Bom Jesus', endereco: 'Rua do Bonfim, 48', bairro: 'Bom Jesus', lat: -18.24, lng: -43.595,
    tipos: ['comum'], horarios: [{ tipo: 'comum', ...horario }], acessibilidade: 'RAMPA', ativo: true },
  { id: 3, nome: 'Contêiner do Arraial', endereco: 'Rua do Arraial, 77', bairro: 'Arraial dos Forros', lat: -18.245, lng: -43.59,
    tipos: ['vidro'], horarios: [{ tipo: 'vidro', ...horario }], acessibilidade: 'PLANO', ativo: false },
];
const rotas: Rota[] = [
  { id: 7, nome: 'Coleta seletiva Centro', tipo: 'reciclavel', dias: ['TER', 'QUI'], inicio: '08:00', fim: '12:00', bairros: ['Centro', 'Palha'], trajeto: [[-18.25, -43.6], [-18.26, -43.6]] },
];

function abrir(caminho: string) {
  const dados: Record<string, unknown> = {
    '/api/pontos': pontos, '/api/rotas': rotas,
    '/api/enderecos?q=Rua%20do%20Bonfim': [{ nome: 'Rua do Bonfim, Bom Jesus, Diamantina', lat: -18.2401, lng: -43.5951 }],
    '/api/caminho?de=-18.24010,-43.59510&para=-18.24700,-43.60060&modo=pe': { metros: 1234, segundos: 900, trajeto: [[-18.2401, -43.5951], [-18.247, -43.6006]] },
  };
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(url in dados
    ? new Response(JSON.stringify(dados[url]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    : new Response(JSON.stringify({ title: 'Não autorizado', status: 401 }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } }))));
  const roteador = createMemoryRouter(rotasApp, { initialEntries: [caminho] });
  render(<Provedores cliente={criarQueryClient()}><RouterProvider router={roteador} /></Provedores>);
  return roteador;
}

const busca = (r: ReturnType<typeof abrir>) => r.state.location.search;

describe('página do mapa', () => {
  beforeEach(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
  afterEach(() => vi.unstubAllGlobals());

  it('lista os pontos com o título, o resumo e o inativo sem link', async () => {
    abrir('/mapa');
    expect(await screen.findByRole('heading', { name: '2 pontos de coleta' })).toBeInTheDocument();
    expect(screen.getByText('Mostrando: Comum, Reciclável, Vidro e Eletrônico.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ecoponto Mercado Velho' })).toHaveAttribute('href', '/mapa?ponto=1');
    expect(screen.queryByRole('link', { name: 'Contêiner do Arraial' })).toBeNull();
    expect(screen.getByText('Em manutenção. Use outro ponto por perto.')).toBeInTheDocument();
    expect(await screen.findByTestId('mapa')).toHaveTextContent('3 pontos no mapa');
  });

  it('chips mudam a URL; nenhum tipo mostra o erro; voltar desfaz', async () => {
    const r = abrir('/mapa?tipos=comum');
    expect(await screen.findByRole('heading', { name: '1 ponto de coleta' })).toBeInTheDocument();
    // No celular (sem matchMedia no teste), os tipos ficam atrás do botão "Tipos".
    fireEvent.click(screen.getByRole('button', { name: /^Tipos/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Comum' }));
    expect(busca(r)).toBe('?tipos=');
    expect(screen.getByText('Erro: escolha pelo menos um tipo.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nenhum tipo marcado', level: 2 })).toBeInTheDocument();
    await act(() => r.navigate(-1));
    expect(busca(r)).toBe('?tipos=comum');
    expect(await screen.findByRole('heading', { name: '1 ponto de coleta' })).toBeInTheDocument();
  });

  it('detalhe do ponto: horários, abrir no OpenStreetMap em outra aba e reportar aqui', async () => {
    const r = abrir('/mapa?ponto=1');
    expect(await screen.findByRole('heading', { name: 'Ecoponto Mercado Velho', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dias e horários' })).toBeInTheDocument();
    const chegar = screen.getByRole('link', { name: /Abrir no OpenStreetMap/ });
    expect(chegar).toHaveAttribute('target', '_blank');
    expect(chegar.getAttribute('href')).toContain('route=%3B-18.247%2C-43.6006');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à lista' }));
    expect(busca(r)).toBe('');
    fireEvent.click(await screen.findByRole('link', { name: 'Ecoponto Mercado Velho' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reportar problema aqui' }));
    // Visitante: o reporte pede para entrar e depois volta com o local.
    await waitFor(() => expect(r.state.location.pathname).toBe('/entrar'));
    expect(decodeURIComponent(busca(r))).toContain('voltar=/reportar?lat=-18.247&lng=-43.6006');
  });

  it('link de rota abre o detalhe da rota', async () => {
    abrir('/mapa?modo=rotas&tipos=reciclavel&rota=7');
    expect(await screen.findByRole('heading', { name: 'Coleta seletiva Centro', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Terça e quinta-feira')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver pontos de Reciclável' })).toHaveAttribute('href', '/mapa?tipos=reciclavel');
  });

  const erroGeo = (code: number) => ({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  type Ok = (p: unknown) => void;
  type Erro = (e: unknown) => void;
  /** GPS simulado: o mapa acompanha a posição com watchPosition desde que abre. */
  const gpsFalso = (responder: (ok: Ok, erro: Erro) => void) => ({ watchPosition: vi.fn((ok: Ok, erro: Erro) => { responder(ok, erro); return 1; }), clearWatch: vi.fn() });
  const aqui = (ok: Ok) => ok({ coords: { latitude: -18.2401, longitude: -43.5951, accuracy: 12 } });

  it('com a sua posição, cada ponto mostra a distância e os mais perto vêm primeiro', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso(aqui) });
    abrir('/mapa');
    expect(await screen.findAllByText('de você')).toHaveLength(2);
    const links = screen.getAllByRole('link').filter((a) => a.id.startsWith('mapa-ponto-'));
    expect(links.map((a) => a.textContent)).toEqual(['Contêiner do Bom Jesus', 'Ecoponto Mercado Velho']);
  });

  it('sem a localização, a lista avisa e oferece ativar', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso((_ok, erro) => erro(erroGeo(1))) });
    abrir('/mapa');
    expect(await screen.findByText(/Ative a localização para ver a distância/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ativar localização' })).toBeInTheDocument();
    expect(screen.queryByText('de você')).toBeNull();
  });

  it('traçar rota a pé mostra o tempo e a distância pelas ruas, e limpar tira', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso(aqui) });
    abrir('/mapa?ponto=1');
    expect(await screen.findByRole('heading', { name: 'Como chegar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'A pé' }));
    expect(await screen.findByText('15 min')).toBeInTheDocument();
    expect(screen.getByText(/1,2 km pelas ruas, a pé/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar rota' }));
    expect(screen.queryByText('15 min')).toBeNull();
  });

  it('perto de mim com a permissão negada avisa e mantém a lista', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso((_ok, erro) => erro(erroGeo(1))) });
    abrir('/mapa?perto=1');
    expect(await screen.findByText(/o navegador está bloqueando a sua localização/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver todos os pontos' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Ecoponto Mercado Velho' })).toBeInTheDocument();
  });

  it('perto de mim sem GPS não diz que é falta de permissão', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso((_ok, erro) => erro(erroGeo(2))) });
    abrir('/mapa?perto=1');
    expect(await screen.findByText(/o aparelho não conseguiu descobrir onde você está/)).toBeInTheDocument();
    expect(screen.queryByText(/bloqueando/)).not.toBeInTheDocument();
  });

  it('buscar um endereço liga o Perto de mim a partir dele, mesmo sem GPS', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso(() => {}) });
    const r = abrir('/mapa');
    const campo = await screen.findByRole('searchbox', { name: 'Buscar endereço' });
    fireEvent.change(campo, { target: { value: 'ab' } });
    fireEvent.keyDown(campo, { key: 'Enter' });
    expect(screen.getByText('Erro: digite pelo menos 3 letras do endereço.')).toBeInTheDocument();
    fireEvent.change(campo, { target: { value: 'Rua do Bonfim' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Rua do Bonfim, Bom Jesus, Diamantina' }));
    expect(await screen.findByText(/distâncias a partir do endereço buscado/)).toBeInTheDocument();
    expect(busca(r)).toBe('?perto=1');
    expect(await screen.findByText(/Os 2 pontos mais próximos/)).toBeInTheDocument();
  });

  it('perto de mim longe de Diamantina usa o Centro e mostra as distâncias', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: gpsFalso((ok) => ok({ coords: { latitude: -19.9, longitude: -43.9, accuracy: 20 } })) });
    abrir('/mapa?perto=1');
    expect(await screen.findByText(/você parece estar longe de Diamantina/)).toBeInTheDocument();
    expect(screen.getByText('Os 2 pontos mais próximos que aceitam: Comum, Reciclável, Vidro e Eletrônico.')).toBeInTheDocument();
    expect(screen.getAllByText('de você')).toHaveLength(2);
  });
});
