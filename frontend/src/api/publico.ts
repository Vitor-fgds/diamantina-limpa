/** Hooks dos dados públicos (sem login): tipos, pontos, rotas e itens de descarte. */
import { useQuery } from '@tanstack/react-query';
import type { Caminho, Endereco, ItemDescarte, ModoCaminho, Ponto, Rota, TipoColetaDto } from '../tipos/api';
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

/** Busca de endereços em Diamantina (o servidor consulta o OpenStreetMap). Só busca quando há termo enviado. */
export function useBuscaEndereco(termo: string) {
  return useQuery({
    queryKey: ['enderecos', termo.toLowerCase()],
    queryFn: ({ signal }) => api.get<Endereco[]>(`/api/enderecos?q=${encodeURIComponent(termo)}`, signal),
    enabled: termo.length >= 3,
    staleTime: Infinity,
    retry: false,
  });
}

/** Pedido de caminho: de onde, para onde e como. */
export interface PedidoCaminho { de: { lat: number; lng: number }; para: { lat: number; lng: number }; modo: ModoCaminho }

const coord = (c: { lat: number; lng: number }) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;

/** Busca o caminho pelas ruas (o servidor consulta o OSRM). A posição vai arredondada a ~1 m e não é guardada. */
export function buscarCaminho({ de, para, modo }: PedidoCaminho, signal?: AbortSignal) {
  return api.get<Caminho>(`/api/caminho?de=${coord(de)}&para=${coord(para)}&modo=${modo}`, signal);
}

/** Caminho até um ponto: só busca quando há pedido. A origem vai arredondada a ~10 m na chave para não refazer a cada passo. */
export function useCaminho(pedido: PedidoCaminho | null) {
  const chave = pedido ? [pedido.modo, pedido.de.lat.toFixed(4), pedido.de.lng.toFixed(4), pedido.para.lat, pedido.para.lng] : [];
  return useQuery({
    queryKey: ['caminho', ...chave],
    queryFn: ({ signal }) => (pedido ? buscarCaminho(pedido, signal) : Promise.reject(new Error('sem pedido'))),
    enabled: pedido !== null,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

/** Junta o estado de várias listas: carregando se alguma carrega, erro se alguma falhou, e um "Tentar de novo" só para as que falharam. */
export function estadoDe(...consultas: ReadonlyArray<{ isPending: boolean; isError: boolean; refetch: () => unknown }>) {
  return {
    carregando: consultas.some((c) => c.isPending && !c.isError),
    erro: consultas.some((c) => c.isError),
    tentar: () => { for (const c of consultas) if (c.isError) void c.refetch(); },
  };
}
