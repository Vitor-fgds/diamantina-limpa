import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Provedores } from '../Provedores';
import { criarQueryClient } from '../api/queryClient';
import { rotas } from '../rotas';
import type { Usuario } from '../tipos/api';

function abrir(caminho: string, usuario: Usuario | null) {
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(
    url === '/api/auth/me' && usuario
      ? new Response(JSON.stringify(usuario), { status: 200, headers: { 'Content-Type': 'application/json' } })
      : new Response(JSON.stringify({ title: 'Não autorizado', status: 401 }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } }),
  )));
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<Provedores cliente={criarQueryClient()}><RouterProvider router={roteador} /></Provedores>);
  return roteador;
}

const cidadao: Usuario = { id: 2, nome: 'Ana', email: 'ana@exemplo.com', perfil: 'USUARIO' };
const admin: Usuario = { id: 1, nome: 'Admin', email: 'admin@exemplo.com', perfil: 'ADMIN' };

describe('RotaProtegida', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('visitante em /admin vai para /entrar?voltar=%2Fadmin', async () => {
    const r = abrir('/admin', null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(r.state.location.pathname + r.state.location.search).toBe('/entrar?voltar=%2Fadmin');
  });

  it('visitante em /reportar vai para o /entrar e guarda a rota', async () => {
    const r = abrir('/reportar', null);
    await screen.findByRole('heading', { level: 1, name: 'Entrar' });
    expect(r.state.location.search).toBe('?voltar=%2Freportar');
  });

  it('cidadão em rota de admin vê a 404, sem revelar a área', async () => {
    abrir('/admin/pontos', cidadao);
    expect(await screen.findByRole('heading', { level: 1, name: 'Esta página não existe' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('cidadão abre Meus reportes', async () => {
    abrir('/meus-reportes', cidadao);
    expect(await screen.findByRole('heading', { level: 1, name: 'Meus reportes' })).toBeInTheDocument();
  });

  it('administrador vê o painel com o menu da administração', async () => {
    abrir('/admin', admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Painel' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Administração' })).toBeInTheDocument();
  });
});

describe('Rotas públicas', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('endereço desconhecido mostra a 404 com rodapé e "Pular para o conteúdo"', async () => {
    abrir('/nao-existe', null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Esta página não existe' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#conteudo');
    expect(screen.getByText(/Projeto Diamantina Inteligente/)).toBeInTheDocument();
  });

  it('tipo de coleta inexistente é 404', async () => {
    abrir('/coleta/plastico', null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Esta página não existe' })).toBeInTheDocument();
  });

  it('/mapa/rota/3 vira /mapa?modo=rotas&rota=3', async () => {
    const r = abrir('/mapa/rota/3', null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Mapa da coleta' })).toBeInTheDocument();
    expect(r.state.location.search).toBe('?modo=rotas&rota=3');
  });
});
