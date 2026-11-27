/** Sessão da pessoa: quem está conectado (GET /api/auth/me) e as ações entrar, cadastrar e sair. */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useAvisos } from '../avisos/useAvisos';
import type { CadastroRequest, LoginRequest, Usuario } from '../tipos/api';
import { api, ErroApi } from '../api/cliente';
import { chaves } from '../api/chaves';

async function buscarSessao(signal: AbortSignal): Promise<Usuario | null> {
  try {
    return await api.get<Usuario>('/api/auth/me', signal);
  } catch (e) {
    if (e instanceof ErroApi && e.status === 401) return null; // visitante
    throw e;
  }
}

/** `usuario` é null para visitante e undefined enquanto carrega. */
export function useSessao() {
  const consulta = useQuery({ queryKey: chaves.sessao, queryFn: ({ signal }) => buscarSessao(signal), staleTime: 5 * 60 * 1000, retry: false });
  return { ...consulta, usuario: consulta.data };
}

export function useEntrar() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (dados: LoginRequest) => api.post<Usuario>('/api/auth/login', dados),
    onSuccess: (usuario) => cliente.setQueryData(chaves.sessao, usuario),
  });
}

export function useCadastrar() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (dados: CadastroRequest) => api.post<Usuario>('/api/auth/cadastro', dados),
    onSuccess: (usuario) => cliente.setQueryData(chaves.sessao, usuario),
  });
}

/** Sai da conta e vai para /entrar?saiu=1. Navega antes de esquecer a sessão, senão a RotaProtegida da página atual
 * mandaria para /entrar?voltar=... */
export function useSair() {
  const cliente = useQueryClient();
  const navegar = useNavigate();
  const { avisar } = useAvisos();
  const saida = useMutation({ mutationFn: () => api.post<void>('/api/auth/logout') });
  const sair = () => saida.mutate(undefined, {
    onSuccess: async () => {
      // flushSync: a tela nova é aplicada já (o router usa transições), antes de a sessão virar null.
      await navegar('/entrar?saiu=1', { flushSync: true });
      limparSessao(cliente);
    },
    onError: () => avisar('erro', 'não foi possível sair agora. Tente de novo.'),
  });
  return { sair, saindo: saida.isPending };
}

/** Esquece a pessoa e tudo o que era só dela (reportes e área do administrador). */
export function limparSessao(cliente: QueryClient): void {
  cliente.setQueryData(chaves.sessao, null);
  cliente.removeQueries({ queryKey: ['reportes'] });
  cliente.removeQueries({ queryKey: chaves.admin });
}
