/** Hooks da área do administrador: painel, salvar e inativar pontos, salvar e excluir rotas, ver e resolver reportes. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Painel, Ponto, PontoRequest, ReporteAdmin, Rota, RotaRequest, StatusReporte, TipoReporte } from '../tipos/api';
import { api } from './cliente';
import { chaves } from './chaves';

const idValido = (id: string | undefined): id is string => !!id && /^\d+$/.test(id);

export function usePainel() {
  return useQuery({ queryKey: chaves.painel, queryFn: ({ signal }) => api.get<Painel>('/api/admin/painel', signal) });
}

export interface FiltrosReportes { status: StatusReporte | ''; tipo: TipoReporte | '' }

/** Monta "?status=ABERTO&tipo=PONTO_CHEIO" só com os filtros preenchidos. */
export function consultaReportes({ status, tipo }: FiltrosReportes): string {
  const q = new URLSearchParams();
  if (status) q.set('status', status);
  if (tipo) q.set('tipo', tipo);
  const s = q.toString();
  return s ? `?${s}` : '';
}

export function useReportesAdmin(filtros: FiltrosReportes) {
  return useQuery({
    queryKey: [...chaves.reportesAdmin, 'lista', filtros.status, filtros.tipo],
    queryFn: ({ signal }) => api.get<ReporteAdmin[]>(`/api/admin/reportes${consultaReportes(filtros)}`, signal),
  });
}

export function useReporteAdmin(id: string | undefined) {
  return useQuery({
    queryKey: [...chaves.reportesAdmin, id],
    queryFn: ({ signal }) => api.get<ReporteAdmin>(`/api/admin/reportes/${id}`, signal),
    enabled: idValido(id),
  });
}

/** Ponto e rota mudam o mapa público e o painel. */
function useInvalidar() {
  const cliente = useQueryClient();
  return (...chavesAfetadas: ReadonlyArray<readonly unknown[]>) =>
    Promise.all(chavesAfetadas.map((queryKey) => cliente.invalidateQueries({ queryKey })));
}

export function useSalvarPonto() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number | null; dados: PontoRequest }) =>
      id === null ? api.post<Ponto>('/api/admin/pontos', dados) : api.put<Ponto>(`/api/admin/pontos/${id}`, dados),
    onSuccess: () => invalidar(chaves.pontos, chaves.painel),
  });
}

export function useSituacaoPonto() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) => api.patch<Ponto>(`/api/admin/pontos/${id}/situacao`, { ativo }),
    onSuccess: () => invalidar(chaves.pontos, chaves.painel),
  });
}

export function useSalvarRota() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number | null; dados: RotaRequest }) =>
      id === null ? api.post<Rota>('/api/admin/rotas', dados) : api.put<Rota>(`/api/admin/rotas/${id}`, dados),
    onSuccess: () => invalidar(chaves.rotas, chaves.painel),
  });
}

/** Exclusão definitiva do ponto (os horários saem junto). Para tirar do uso sem apagar, use a situação. */
export function useExcluirPonto() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/api/admin/pontos/${id}`),
    onSuccess: () => invalidar(chaves.pontos, chaves.painel),
  });
}

export function useExcluirRota() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/api/admin/rotas/${id}`),
    onSuccess: () => invalidar(chaves.rotas, chaves.painel),
  });
}

export function useResolverReporte() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, observacao }: { id: number; observacao: string }) =>
      api.patch<ReporteAdmin>(`/api/admin/reportes/${id}/resolver`, { observacao: observacao.trim() || null }),
    onSuccess: () => invalidar(chaves.admin, chaves.reportesMeus),
  });
}

/** Reporte falso, golpe ou fake news: sai da lista padrão e a foto é apagada. */
export function useDescartarReporte() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      api.patch<ReporteAdmin>(`/api/admin/reportes/${id}/descartar`, { motivo: motivo.trim() }),
    onSuccess: () => invalidar(chaves.admin, chaves.reportesMeus),
  });
}
