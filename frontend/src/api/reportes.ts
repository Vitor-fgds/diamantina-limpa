/** Hooks dos reportes do cidadão: listar os próprios, ver um e enviar um novo (multipart com foto opcional). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Reporte, ReporteRequest } from '../tipos/api';
import { api } from './cliente';
import { chaves } from './chaves';

export function useMeusReportes() {
  return useQuery({ queryKey: chaves.reportesMeus, queryFn: ({ signal }) => api.get<Reporte[]>('/api/reportes/meus', signal) });
}

export function useReporte(id: string | undefined) {
  return useQuery({
    queryKey: [...chaves.reportesMeus, id],
    queryFn: ({ signal }) => api.get<Reporte>(`/api/reportes/${id}`, signal),
    enabled: !!id && /^\d+$/.test(id),
  });
}

/** Monta o corpo do POST /api/reportes: parte "dados" em JSON (Blob) e parte "foto" opcional. */
export function corpoReporte(dados: ReporteRequest, foto: File | null): FormData {
  const corpo = new FormData();
  corpo.append('dados', new Blob([JSON.stringify(dados)], { type: 'application/json' }));
  if (foto) corpo.append('foto', foto);
  return corpo;
}

export function useEnviarReporte() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ dados, foto }: { dados: ReporteRequest; foto: File | null }) => api.post<Reporte>('/api/reportes', corpoReporte(dados, foto)),
    onSuccess: (novo) => {
      cliente.setQueryData([...chaves.reportesMeus, String(novo.id)], novo);
      void cliente.invalidateQueries({ queryKey: chaves.reportesMeus, exact: true });
    },
  });
}
