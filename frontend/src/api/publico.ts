/** Hooks dos dados públicos (sem login): tipos, pontos, rotas e itens de descarte. */
import { useQuery } from '@tanstack/react-query';
import type { ItemDescarte, Ponto, Rota, TipoColetaDto } from '../tipos/api';
import { api } from './cliente';
import { chaves, CINCO_MINUTOS } from './chaves';

export function useTipos() {
  return useQuery({ queryKey: chaves.tipos, queryFn: ({ signal }) => api.get<TipoColetaDto[]>('/api/tipos', signal), staleTime: CINCO_MINUTOS });
}

export function usePontos() {
  return useQuery({ queryKey: chaves.pontos, queryFn: ({ signal }) => api.get<Ponto[]>('/api/pontos', signal), staleTime: CINCO_MINUTOS });
}

export function useRotas() {
  return useQuery({ queryKey: chaves.rotas, queryFn: ({ signal }) => api.get<Rota[]>('/api/rotas', signal), staleTime: CINCO_MINUTOS });
}

export function useItens() {
  return useQuery({ queryKey: chaves.itens, queryFn: ({ signal }) => api.get<ItemDescarte[]>('/api/itens', signal), staleTime: CINCO_MINUTOS });
}
