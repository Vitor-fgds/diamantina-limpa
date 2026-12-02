/** "Perto de mim": usa a posição que a página já acompanha (usePosicao). Nada vai ao servidor. */
import { useMemo } from 'react';
import { LOCAL_EXEMPLO } from '../../conteudo/cidade';
import type { FalhaLocalizacao } from '../../utils/localizacao';
import type { EstadoPosicao } from './usePosicao';

export type EstadoPerto =
  | { estado: 'pedindo' }
  | { estado: 'negada'; falha: FalhaLocalizacao }
  | { estado: 'ok'; lat: number; lng: number; longe: boolean; origem?: string };

/** Endereço escolhido na busca: vira o "você está aqui" no lugar do GPS. */
export interface LocalManual { nome: string; lat: number; lng: number }

/** Estado do "Perto de mim" enquanto `ativo` (perto=1 na URL). Com `manual`, vale o endereço buscado. Referência estável. */
export function usePertoDeMim(ativo: boolean, manual: LocalManual | null, posicao: EstadoPosicao): EstadoPerto | null {
  return useMemo((): EstadoPerto | null => {
    if (!ativo) return null;
    if (manual) return { estado: 'ok', lat: manual.lat, lng: manual.lng, longe: false, origem: manual.nome };
    switch (posicao.estado) {
      case 'pedindo': return { estado: 'pedindo' };
      case 'negada': return { estado: 'negada', falha: posicao.falha };
      case 'longe': return { estado: 'ok', ...LOCAL_EXEMPLO, longe: true };
      case 'ok': return { estado: 'ok', lat: posicao.lat, lng: posicao.lng, longe: false };
    }
  }, [ativo, manual, posicao]);
}
