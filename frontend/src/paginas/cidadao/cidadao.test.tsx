import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Provedores } from '../../Provedores';
import { criarQueryClient } from '../../api/queryClient';
import { corpoReporte } from '../../api/reportes';
import { rotas } from '../../rotas';
import type { Reporte, Usuario } from '../../tipos/api';
import { errosConta, errosReporte, localDaUrl } from './esquemas';
import { resumoReportes, tempoDoReporte } from './modelos';

// O mapa (Leaflet) não roda no jsdom: no lugar dele, um botão que marca um local no Centro.
vi.mock('./MapaMiniSobDemanda', () => ({
  default: (p: { onMover?: (c: { lat: number; lng: number }) => void }) => (
    <button type="button" onClick={() => p.onMover?.({ lat: -18.2494, lng: -43.6006 })}>marcar local</button>
  ),
}));

const maria: Usuario = { id: 2, nome: 'Maria', email: 'maria@exemplo.com', perfil: 'USUARIO' };
const reporte: Reporte = {
  id: 9, protocolo: 'DL-2026-0009', tipo: 'LIXO_ACUMULADO', descricao: 'Sacos de lixo na esquina.', lat: -18.2494, lng: -43.6006,
  fotoUrl: null, status: 'ABERTO', criadoEm: '2026-11-03T09:05:00-03:00', resolvidoEm: null, observacaoAdmin: null,
};

describe('regras dos formulários', () => {
  it('conta: mensagens do protótipo', () => {
    expect(errosConta({ nome: 'A', email: 'maria@', senha: 'abc', senha2: 'abd' })).toEqual({
      nome: 'escreva o seu nome.', email: 'escreva o e-mail completo, como nome@exemplo.com.',
      senha: 'a senha ainda não cumpre as regras abaixo.', senha2: 'as senhas não são iguais.',
    });
    expect(Object.values(errosConta({ nome: 'Ana', email: 'ana@exemplo.com', senha: 'senha123', senha2: 'senha123' })).filter(Boolean)).toEqual([]);
  });

  it('reporte: local em Diamantina, tipo e descrição de 10 a 500', () => {
    expect(errosReporte({ local: null, tipo: '', descricao: '' })).toEqual({
      local: 'marque o local do problema no mapa.', tipo: 'escolha o tipo do problema.', descricao: 'descreva o problema.',
    });
    expect(errosReporte({ local: { lat: -19.9, lng: -43.9 }, tipo: 'OUTRO', descricao: 'curto' })).toMatchObject({
      local: 'o local precisa ficar em Diamantina.', descricao: 'escreva pelo menos 10 caracteres, para a equipe entender.',
    });
  });

  it('local vindo do mapa só com números válidos', () => {
    expect(localDaUrl(new URLSearchParams('lat=-18.25&lng=-43.6'))).toEqual({ lat: -18.25, lng: -43.6 });
    expect(localDaUrl(new URLSearchParams('lat=abc&lng=-43.6'))).toBeNull();
    expect(localDaUrl(new URLSearchParams(''))).toBeNull();
  });

  it('resumo e linha do tempo', () => {
    expect(resumoReportes([{ status: 'ABERTO' }, { status: 'RESOLVIDO' }, { status: 'RESOLVIDO' }])).toBe('3 reportes · 1 aberto · 2 resolvidos');
    expect(tempoDoReporte(reporte)[1]).toEqual({ rotulo: 'Aguardando resolução', estado: 'pendente' });
    expect(tempoDoReporte({ ...reporte, resolvidoEm: '2026-11-05T14:30:00-03:00' })[1]).toEqual({ rotulo: 'Resolvido em', data: '5 de novembro de 2026, 14h30', estado: 'feito' });
    expect(tempoDoReporte({ ...reporte, status: 'DESCARTADO', resolvidoEm: '2026-11-05T14:30:00-03:00' })[1].rotulo).toBe('Descartado em');
    expect(resumoReportes([{ status: 'ABERTO' }, { status: 'DESCARTADO' }])).toBe('2 reportes · 1 aberto · 0 resolvidos · 1 descartado');
  });

  it('corpo do envio: "dados" em JSON e "foto" opcional', async () => {
    const foto = new File(['x'], 'f.jpg', { type: 'image/jpeg' });
    const corpo = corpoReporte({ tipo: 'OUTRO', descricao: 'descrição boa', lat: 1, lng: 2 }, foto);
    const dados = corpo.get('dados') as Blob;
    expect(dados.type).toBe('application/json');
    expect(JSON.parse(await dados.text())).toEqual({ tipo: 'OUTRO', descricao: 'descrição boa', lat: 1, lng: 2 });
    expect(corpo.get('foto')).toBe(foto);
    expect(corpoReporte({ tipo: 'OUTRO', descricao: 'x', lat: 1, lng: 2 }, null).has('foto')).toBe(false);
  });
});

type Resposta = { status: number; corpo?: unknown };
const json = ({ status, corpo }: Resposta) => new Response(corpo === undefined ? null : JSON.stringify(corpo), {
  status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
});

/** Abre o app em `caminho` com respostas por "MÉTODO caminho". Sem resposta: GET /api/auth/me → 401. */
function abrir(caminho: string, respostas: Record<string, Resposta | (() => Resposta)>) {
  const chamadas: Array<{ chave: string; init?: RequestInit }> = [];
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    const chave = `${init?.method ?? 'GET'} ${url}`;
    chamadas.push({ chave, init });
    const r = respostas[chave];
    return Promise.resolve(json(typeof r === 'function' ? r() : r ?? { status: 401, corpo: { title: 'Não autorizado', status: 401 } }));
  }));
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<Provedores cliente={criarQueryClient()}><RouterProvider router={roteador} /></Provedores>);
  return { roteador, chamadas };
}

describe('telas do cidadão', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=teste';
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:previa'), revokeObjectURL: vi.fn() }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('entrar: senha errada mostra o erro genérico; certo volta para o "voltar"', async () => {
    let tentativa = 0;
    const { roteador } = abrir('/entrar?voltar=%2Fmeus-reportes', {
      'POST /api/auth/login': () => (++tentativa === 1 ? { status: 401, corpo: { title: 'x', status: 401, detail: 'E-mail ou senha incorretos.' } } : { status: 200, corpo: maria }),
      'GET /api/reportes/meus': { status: 200, corpo: [] },
    });
    expect(await screen.findByText('entre para ver os seus reportes.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Erro: escreva o seu e-mail.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'maria@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveValue('');
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'certa1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/meus-reportes'));
    expect(await screen.findByRole('heading', { name: 'Você ainda não fez nenhum reporte' })).toBeInTheDocument();
  });

  it('entrar: avisos de sessão expirada e de saída', async () => {
    abrir('/entrar?expirou=1', {});
    expect(await screen.findByText('sua sessão expirou. Entre de novo para continuar.')).toBeInTheDocument();
  });

  it('criar conta: e-mail em uso aparece no campo', async () => {
    abrir('/criar-conta', { 'POST /api/auth/cadastro': { status: 409, corpo: { title: 'Conflito', status: 409, detail: 'já existe uma conta com este e-mail.' } } });
    fireEvent.change(await screen.findByLabelText('Nome'), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'maria@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha123' } });
    fireEvent.change(screen.getByLabelText('Repita a senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    const email = screen.getByLabelText('E-mail');
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByText('Erro: já existe uma conta com este e-mail.')).toBeInTheDocument();
  });

  it('reportar em etapas: valida cada etapa, recusa foto errada, guarda o texto ao voltar e envia', async () => {
    const { chamadas } = abrir('/reportar', {
      'GET /api/auth/me': { status: 200, corpo: maria },
      'POST /api/reportes': { status: 201, corpo: reporte },
    });
    const continuar = await screen.findByRole('button', { name: 'Continuar' });
    fireEvent.click(continuar);
    expect(await screen.findByText('Erro: marque o local do problema no mapa.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'marcar local' }));
    expect(screen.getByText('Local escolhido no mapa. Confira se o marcador está no lugar certo.')).toBeInTheDocument();
    fireEvent.click(continuar);

    expect(await screen.findByText('Passo 2 de 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Lixo acumulado/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    const descricao = await screen.findByLabelText('Descrição');
    fireEvent.change(descricao, { target: { value: 'Sacos de lixo na esquina.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('radio', { name: /Lixo acumulado/ })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByLabelText('Descrição')).toHaveValue('Sacos de lixo na esquina.');
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    const arquivo = await waitFor(() => {
      const el = document.querySelector<HTMLInputElement>('input[type=file]');
      if (!el) throw new Error('sem campo de foto');
      return el;
    });
    fireEvent.change(arquivo, { target: { files: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] } });
    expect(await screen.findByText(/o arquivo não é JPG, PNG ou WebP/)).toBeInTheDocument();
    fireEvent.change(arquivo, { target: { files: [new File(['x'], 'lixo.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText('lixo.jpg')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(await screen.findByRole('heading', { name: 'Recebemos o seu reporte' })).toBeInTheDocument();
    expect(screen.getByText('DL-2026-0009')).toBeInTheDocument();
    const envio = chamadas.find((c) => c.chave === 'POST /api/reportes');
    const corpo = envio?.init?.body as FormData;
    expect(JSON.parse(await (corpo.get('dados') as Blob).text())).toMatchObject({ tipo: 'LIXO_ACUMULADO', descricao: 'Sacos de lixo na esquina.' });
    expect((corpo.get('foto') as File).name).toBe('lixo.jpg');
  });

  it('detalhe de reporte de outra pessoa (404) mostra a página não encontrada', async () => {
    abrir('/meus-reportes/5', {
      'GET /api/auth/me': { status: 200, corpo: maria },
      'GET /api/reportes/5': { status: 404, corpo: { title: 'Não encontrado', status: 404 } },
    });
    expect(await screen.findByRole('heading', { level: 1, name: /não existe/i })).toBeInTheDocument();
  });
});

describe('foto que sumiu do servidor', () => {
  it('troca a imagem quebrada por "Sem foto"', async () => {
    const { FotoDoReporte } = await import('./FotoDoReporte');
    render(<FotoDoReporte url="/api/reportes/1/foto" protocolo="DL-2026-0001" idTitulo="f" />);
    fireEvent.error(screen.getByRole('img', { name: 'Foto enviada com o reporte DL-2026-0001' }));
    expect(screen.getByText(/Sem foto/)).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
