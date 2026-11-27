import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, definirAoExpirar, ErroApi } from './cliente';

function json(corpo: unknown, status = 200, tipo = 'application/json') {
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': tipo } });
}

function apagarCookies() {
  document.cookie.split('; ').filter(Boolean).forEach((c) => {
    document.cookie = `${c.split('=')[0]}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  });
}

describe('cliente da API', () => {
  beforeEach(apagarCookies);
  afterEach(() => { vi.unstubAllGlobals(); definirAoExpirar(null); });

  it('manda X-XSRF-TOKEN com o valor do cookie em POST', async () => {
    document.cookie = 'XSRF-TOKEN=abc123; path=/';
    const fetchMock = vi.fn(() => Promise.resolve(json({ id: 1 })));
    vi.stubGlobal('fetch', fetchMock);
    await api.post('/api/reportes', { tipo: 'OUTRO' });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const cabecalhos = new Headers(init.headers);
    expect(cabecalhos.get('X-XSRF-TOKEN')).toBe('abc123');
    expect(cabecalhos.get('Content-Type')).toBe('application/json');
    expect(init.credentials).toBe('same-origin');
  });

  it('depois de uma escrita, os GETs dos 5 minutos seguintes ignoram o cache HTTP', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2030-01-01T10:00:00Z'));
    document.cookie = 'XSRF-TOKEN=abc123; path=/';
    const fetchMock = vi.fn(() => Promise.resolve(json([])));
    vi.stubGlobal('fetch', fetchMock);
    const cacheDa = (n: number) => (fetchMock.mock.calls[n] as unknown as [string, RequestInit])[1].cache;
    await api.get('/api/pontos');
    await api.patch('/api/admin/pontos/1/situacao', { ativo: false });
    await api.get('/api/pontos');
    vi.setSystemTime(new Date('2030-01-01T10:06:00Z'));
    await api.get('/api/pontos');
    expect([cacheDa(0), cacheDa(1), cacheDa(2), cacheDa(3)]).toEqual([undefined, undefined, 'no-cache', undefined]);
    vi.useRealTimers();
  });

  it('sem cookie, pede /api/auth/csrf antes do POST', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/auth/csrf') { document.cookie = 'XSRF-TOKEN=novo; path=/'; return Promise.resolve(new Response(null, { status: 204 })); }
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    vi.stubGlobal('fetch', fetchMock);
    await api.post('/api/auth/logout');
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual(['/api/auth/csrf', '/api/auth/logout']);
    const [, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get('X-XSRF-TOKEN')).toBe('novo');
  });

  it('não põe CSRF nem Content-Type manual em GET e em FormData', async () => {
    document.cookie = 'XSRF-TOKEN=abc; path=/';
    const fetchMock = vi.fn(() => Promise.resolve(json([])));
    vi.stubGlobal('fetch', fetchMock);
    await api.get('/api/pontos');
    await api.post('/api/reportes', new FormData());
    const [, get] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const [, post] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(new Headers(get.headers).has('X-XSRF-TOKEN')).toBe(false);
    expect(new Headers(post.headers).has('Content-Type')).toBe(false);
  });

  it('transforma ProblemDetail em ErroApi com detail e erros por campo', async () => {
    document.cookie = 'XSRF-TOKEN=abc; path=/';
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json(
      { title: 'Dados inválidos', status: 422, detail: 'Corrija os campos marcados.', errors: { descricao: 'conte um pouco mais: pelo menos 10 letras.' } },
      422, 'application/problem+json',
    ))));
    const erro = await api.post('/api/reportes', {}).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ status: 422, message: 'Corrija os campos marcados.', errors: { descricao: 'conte um pouco mais: pelo menos 10 letras.' } });
  });

  it('401 fora de /api/auth avisa que a sessão expirou; em /api/auth não', async () => {
    const aoExpirar = vi.fn();
    definirAoExpirar(aoExpirar);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ title: 'Não autorizado', status: 401 }, 401, 'application/problem+json'))));
    await expect(api.get('/api/auth/me')).rejects.toBeInstanceOf(ErroApi);
    expect(aoExpirar).not.toHaveBeenCalled();
    await expect(api.get('/api/reportes/meus')).rejects.toMatchObject({ status: 401 });
    expect(aoExpirar).toHaveBeenCalledOnce();
  });

  it('com token CSRF velho, pede outro e tenta uma vez', async () => {
    document.cookie = 'XSRF-TOKEN=velho; path=/';
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/auth/csrf') { document.cookie = 'XSRF-TOKEN=novo; path=/'; return Promise.resolve(new Response(null, { status: 204 })); }
      return Promise.resolve(new Headers(init?.headers).get('X-XSRF-TOKEN') === 'novo'
        ? json({ id: 7 })
        : json({ title: 'Proibido', status: 403, detail: 'Sua sessão de segurança expirou. Recarregue a página.' }, 403, 'application/problem+json'));
    });
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.post('/api/reportes', {})).resolves.toEqual({ id: 7 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('falha de rede vira ErroApi com status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(api.get('/api/tipos')).rejects.toMatchObject({ status: 0 });
  });
});
