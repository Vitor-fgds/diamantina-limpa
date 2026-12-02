import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Provedores } from '../../Provedores';
import { criarQueryClient } from '../../api/queryClient';
import { rotas } from '../../rotas';
import type { Ponto, ReporteAdmin, Usuario } from '../../tipos/api';

// O Leaflet não roda no jsdom: no lugar do mapa, um botão que marca um local no Centro.
vi.mock('../cidadao/MapaMiniSobDemanda', () => ({
  default: (p: { onMover?: (c: { lat: number; lng: number }) => void }) => (
    <button type="button" onClick={() => p.onMover?.({ lat: -18.2494, lng: -43.6006 })}>marcar local</button>
  ),
  LimiteMapa: ({ children }: { children: unknown }) => children,
}));

const admin: Usuario = { id: 1, nome: 'Equipe', email: 'admin@exemplo.com', perfil: 'ADMIN' };
const ponto: Ponto = {
  id: 3, nome: 'Ecoponto Mercado Velho', endereco: 'Praça Barão de Guaicuí, s/n', bairro: 'Centro', lat: -18.24705, lng: -43.60062,
  tipos: ['vidro'], horarios: [{ tipo: 'vidro', dias: ['SEX'], inicio: '13:00', fim: '16:00' }], acessibilidade: 'PLANO', ativo: true,
};
const reporte: ReporteAdmin = {
  id: 9, protocolo: 'DL-2026-0009', tipo: 'LIXO_ACUMULADO', descricao: 'Sacos de lixo na esquina.', lat: -18.2494, lng: -43.6006,
  fotoUrl: null, status: 'ABERTO', criadoEm: '2026-11-03T09:05:00-03:00', resolvidoEm: null, observacaoAdmin: null,
  autor: { nome: 'Maria Souza', email: 'maria@exemplo.com' },
};

type Resposta = { status: number; corpo?: unknown };
const json = ({ status, corpo }: Resposta) => new Response(corpo === undefined ? null : JSON.stringify(corpo), {
  status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
});

/** Abre o app como administrador em `caminho`, com respostas por "MÉTODO caminho". */
function abrir(caminho: string, respostas: Record<string, Resposta | (() => Resposta)>) {
  const chamadas: Array<{ chave: string; corpo?: unknown }> = [];
  const todas: Record<string, Resposta | (() => Resposta)> = { 'GET /api/auth/me': { status: 200, corpo: admin }, ...respostas };
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    const chave = `${init?.method ?? 'GET'} ${url}`;
    chamadas.push({ chave, corpo: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const r = todas[chave];
    return Promise.resolve(json(typeof r === 'function' ? r() : r ?? { status: 404, corpo: { title: 'Não encontrado', status: 404 } }));
  }));
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<Provedores cliente={criarQueryClient()}><RouterProvider router={roteador} /></Provedores>);
  return { roteador, chamadas };
}

describe('área do administrador', () => {
  beforeEach(() => { document.cookie = 'XSRF-TOKEN=teste'; });
  afterEach(() => vi.unstubAllGlobals());

  it('pontos: inativar pede confirmação e só então chama o servidor', async () => {
    let ativo = true;
    const { chamadas } = abrir('/admin/pontos', {
      'GET /api/pontos': () => ({ status: 200, corpo: [{ ...ponto, ativo }] }),
      'PATCH /api/admin/pontos/3/situacao': () => { ativo = false; return { status: 200, corpo: { ...ponto, ativo } }; },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Inativar Ecoponto Mercado Velho' }));
    const dialogo = screen.getByRole('dialog', { name: 'Inativar Ecoponto Mercado Velho?' });
    expect(chamadas.some((c) => c.chave.startsWith('PATCH'))).toBe(false);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Inativar ponto' }));
    expect(await screen.findByText(/ponto inativado/)).toBeInTheDocument();
    expect(chamadas.find((c) => c.chave.startsWith('PATCH'))?.corpo).toEqual({ ativo: false });
    // O botão "Inativar" virou "Reativar": o foco vai para ele, e não se perde.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reativar Ecoponto Mercado Velho' })).toHaveFocus());
  });

  it('pontos: excluir de vez pede confirmação, chama DELETE e tira o ponto da lista', async () => {
    let existe = true;
    const { chamadas } = abrir('/admin/pontos', {
      'GET /api/pontos': () => ({ status: 200, corpo: existe ? [ponto] : [] }),
      'DELETE /api/admin/pontos/3': () => { existe = false; return { status: 204 }; },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Ecoponto Mercado Velho' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir Ecoponto Mercado Velho de vez?' });
    expect(within(dialogo).getByText(/Não dá para desfazer/)).toBeInTheDocument();
    expect(chamadas.some((c) => c.chave.startsWith('DELETE'))).toBe(false);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir ponto' }));
    expect(await screen.findByText(/foi excluído de vez/)).toBeInTheDocument();
    expect(chamadas.some((c) => c.chave === 'DELETE /api/admin/pontos/3')).toBe(true);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Excluir Ecoponto Mercado Velho' })).toBeNull());
  });

  it('formulário com mudanças pergunta antes de sair', async () => {
    const { roteador } = abrir('/admin/rotas/nova', { 'GET /api/rotas': { status: 200, corpo: [] } });
    fireEvent.change(await screen.findByLabelText('Nome da rota'), { target: { value: 'Rota nova' } });
    fireEvent.click(screen.getByRole('link', { name: 'Cancelar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Sair sem salvar?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Continuar editando' }));
    expect(roteador.state.location.pathname).toBe('/admin/rotas/nova');
    fireEvent.click(screen.getByRole('link', { name: 'Cancelar' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair sem salvar' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/admin/rotas'));
  });

  it('pontos: busca na URL e estado vazio com "Limpar filtros"', async () => {
    const { roteador } = abrir('/admin/pontos?q=xyz', { 'GET /api/pontos': { status: 200, corpo: [ponto] } });
    expect(await screen.findByRole('heading', { name: 'Nenhum ponto encontrado' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await waitFor(() => expect(roteador.state.location.search).toBe(''));
    expect(screen.getByRole('status')).toHaveTextContent('1 ponto cadastrados');
  });

  it('novo ponto: resumo de erros com foco; 422 do servidor aparece no campo', async () => {
    const { chamadas } = abrir('/admin/pontos/novo', {
      'GET /api/pontos': { status: 200, corpo: [] },
      'POST /api/admin/pontos': { status: 422, corpo: { title: 'Dados inválidos', status: 422, detail: 'Corrija os campos marcados.', errors: { nome: 'já existe um ponto com este nome.' } } },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Cadastrar ponto' }));
    const resumo = (await screen.findByRole('heading', { name: 'Corrija 5 campos para salvar' })).closest('.resumo-erros');
    await waitFor(() => expect(resumo).toHaveFocus());

    fireEvent.click(screen.getByRole('button', { name: 'marcar local' }));
    fireEvent.change(screen.getByLabelText('Nome do ponto'), { target: { value: 'Ecoponto Novo' } });
    fireEvent.change(screen.getByLabelText(/Endereço/), { target: { value: 'Rua A, 10' } });
    fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: 'Centro' } });
    fireEvent.click(screen.getByLabelText('Vidro'));
    fireEvent.click(screen.getByRole('button', { name: 'Sexta-feira' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar ponto' }));

    await waitFor(() => expect(screen.getByLabelText('Nome do ponto')).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByText('Erro: já existe um ponto com este nome.')).toBeInTheDocument();
    expect(chamadas.find((c) => c.chave === 'POST /api/admin/pontos')?.corpo).toMatchObject({
      nome: 'Ecoponto Novo', bairro: 'Centro', horarios: [{ tipo: 'vidro', dias: ['SEX'], inicio: '08:00', fim: '17:00' }],
    });
  });

  it('reporte: mostra o autor e resolve com a observação', async () => {
    const { chamadas } = abrir('/admin/reportes/9', {
      'GET /api/admin/reportes/9': { status: 200, corpo: reporte },
      'PATCH /api/admin/reportes/9/resolver': { status: 200, corpo: { ...reporte, status: 'RESOLVIDO' } },
    });
    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como resolvido' }));
    const dialogo = screen.getByRole('dialog');
    fireEvent.change(within(dialogo).getByLabelText(/Observação/), { target: { value: 'Equipe recolheu.' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Marcar como resolvido' }));
    expect(await screen.findByText(/reporte marcado como resolvido/)).toBeInTheDocument();
    expect(chamadas.find((c) => c.chave.startsWith('PATCH'))?.corpo).toEqual({ observacao: 'Equipe recolheu.' });
  });

  it('reporte: descartar exige o motivo e avisa', async () => {
    const { chamadas } = abrir('/admin/reportes/9', {
      'GET /api/admin/reportes/9': { status: 200, corpo: reporte },
      'PATCH /api/admin/reportes/9/descartar': { status: 200, corpo: { ...reporte, status: 'DESCARTADO', observacaoAdmin: 'Golpe.' } },
    });
    fireEvent.click(await screen.findByRole('button', { name: /Descartar \(falso ou golpe\)/ }));
    const dialogo = screen.getByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Descartar reporte' }));
    expect(within(dialogo).getByText('Erro: escreva o motivo do descarte.')).toBeInTheDocument();
    expect(chamadas.some((c) => c.chave.startsWith('PATCH'))).toBe(false);
    fireEvent.change(within(dialogo).getByLabelText(/Motivo do descarte/), { target: { value: ' Golpe. ' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Descartar reporte' }));
    expect(await screen.findByText(/reporte descartado/)).toBeInTheDocument();
    expect(chamadas.find((c) => c.chave.startsWith('PATCH'))?.corpo).toEqual({ motivo: 'Golpe.' });
  });

  it('id que não existe mostra a 404 do administrador', async () => {
    abrir('/admin/rotas/77', { 'GET /api/rotas': { status: 200, corpo: [] } });
    expect(await screen.findByRole('heading', { name: 'Esta página não existe' })).toBeInTheDocument();
  });
});
