/**
 * Único lugar do app com fetch. Cuida do CSRF, transforma ProblemDetail em ErroApi e avisa quando a sessão expira.
 * Contrato: docs/API.md (seção Convenções).
 */
import type { Problema } from '../tipos/api';

/** Erro da API com a mensagem pronta para a tela (detail) e os erros por campo (errors). */
export class ErroApi extends Error {
  readonly status: number;
  readonly detail?: string;
  readonly errors: Record<string, string>;

  constructor(readonly problema: Problema) {
    super(problema.detail ?? problema.title);
    this.name = 'ErroApi';
    this.status = problema.status;
    this.detail = problema.detail;
    this.errors = problema.errors ?? {};
  }
}

const MENSAGEM_CSRF = 'Sua sessão de segurança expirou. Recarregue a página.';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

let aoExpirar: (() => void) | null = null;

/**
 * As listas públicas vêm com Cache-Control de 5 minutos. Depois de uma escrita (salvar ponto, excluir rota...),
 * este navegador ignora a cópia guardada por 5 minutos, para quem mudou ver a mudança na hora.
 */
const CACHE_HTTP_MS = 5 * 60 * 1000;
const CHAVE_REVALIDAR = 'dl-revalidar-ate';

/** Guardado no localStorage (só um horário) para valer também depois de recarregar e em outras abas. */
function revalidarAte(): number {
  try { return Number(localStorage.getItem(CHAVE_REVALIDAR)) || 0; } catch { return 0; }
}
function marcarEscrita(): void {
  try { localStorage.setItem(CHAVE_REVALIDAR, String(Date.now() + CACHE_HTTP_MS)); } catch { /* sem armazenamento: vale o cache normal */ }
}

/** O App registra aqui o que fazer quando uma chamada fora de /api/auth recebe 401 (limpar a sessão e ir para /entrar). */
export function definirAoExpirar(fn: (() => void) | null): void {
  aoExpirar = fn;
}

function lerCookie(nome: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nome}=`));
  return par ? decodeURIComponent(par.slice(nome.length + 1)) : null;
}

let pedindoCsrf: Promise<void> | null = null;

/** Garante o cookie XSRF-TOKEN; chamadas simultâneas esperam o mesmo pedido. */
async function garantirCsrf(forcar = false): Promise<string | null> {
  if (!forcar) {
    const atual = lerCookie('XSRF-TOKEN');
    if (atual) return atual;
  }
  pedindoCsrf ??= fetch('/api/auth/csrf', { credentials: 'same-origin' })
    .then(() => undefined)
    .finally(() => { pedindoCsrf = null; });
  await pedindoCsrf;
  return lerCookie('XSRF-TOKEN');
}

async function lerProblema(resposta: Response): Promise<Problema> {
  const tipo = resposta.headers.get('Content-Type') ?? '';
  if (tipo.includes('json')) {
    try {
      const corpo = (await resposta.json()) as Partial<Problema>;
      return { ...corpo, title: corpo.title ?? 'Erro', status: resposta.status };
    } catch { /* corpo inválido: cai na mensagem genérica */ }
  }
  return { title: 'Erro', status: resposta.status, detail: 'o servidor não respondeu como esperado. Tente de novo.' };
}

export interface OpcoesRequisicao {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Objeto (vira JSON) ou FormData (o navegador põe o Content-Type com o boundary). */
  corpo?: unknown;
  signal?: AbortSignal;
}

/** Faz a chamada e devolve o JSON (ou undefined em 204). Lança ErroApi se a resposta não for ok. */
export async function requisitar<T>(caminho: string, { metodo = 'GET', corpo, signal }: OpcoesRequisicao = {}): Promise<T> {
  const montar = async (forcarCsrf: boolean): Promise<RequestInit> => {
    const cabecalhos = new Headers({ Accept: 'application/json' });
    let body: BodyInit | undefined;
    if (corpo instanceof FormData) body = corpo;
    else if (corpo !== undefined) {
      cabecalhos.set('Content-Type', 'application/json');
      body = JSON.stringify(corpo);
    }
    if (!METODOS_SEGUROS.has(metodo)) {
      const token = await garantirCsrf(forcarCsrf);
      if (token) cabecalhos.set('X-XSRF-TOKEN', token);
    }
    const cache: RequestCache | undefined = METODOS_SEGUROS.has(metodo) && Date.now() < revalidarAte() ? 'no-cache' : undefined;
    return { method: metodo, headers: cabecalhos, body, credentials: 'same-origin', signal, ...(cache ? { cache } : {}) };
  };

  let resposta: Response;
  try {
    resposta = await fetch(caminho, await montar(false));
    if (resposta.status === 403 && !METODOS_SEGUROS.has(metodo)) {
      // Token CSRF velho (ex.: trocado no login): pede outro e tenta uma única vez.
      const problema = await lerProblema(resposta.clone());
      if (problema.detail === MENSAGEM_CSRF) resposta = await fetch(caminho, await montar(true));
    }
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ErroApi({ title: 'Sem conexão', status: 0, detail: 'não foi possível falar com o servidor. Confira sua internet e tente de novo.' });
  }

  if (!resposta.ok) {
    if (resposta.status === 401 && !caminho.startsWith('/api/auth/')) aoExpirar?.();
    throw new ErroApi(await lerProblema(resposta));
  }
  if (!METODOS_SEGUROS.has(metodo)) marcarEscrita();
  if (resposta.status === 204) return undefined as T;
  const tipo = resposta.headers.get('Content-Type') ?? '';
  return (tipo.includes('json') ? await resposta.json() : undefined) as T;
}

export const api = {
  get: <T>(caminho: string, signal?: AbortSignal) => requisitar<T>(caminho, { signal }),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'POST', corpo }),
  put: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'PUT', corpo }),
  patch: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'PATCH', corpo }),
  delete: <T>(caminho: string) => requisitar<T>(caminho, { metodo: 'DELETE' }),
};
