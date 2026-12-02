/** Opções comuns dos mapas (sem Leaflet em tempo de execução: só tipos). */
import type L from 'leaflet';

/** Opções comuns do MapContainer: zoom inteiro (blocos nítidos) e animado, sem os controles padrão do Leaflet. */
export const OPCOES_MAPA = {
  minZoom: 12,
  maxZoom: 19,
  zoomControl: false,
  attributionControl: false,
  zoomSnap: 1,
  zoomDelta: 1,
  wheelPxPerZoomLevel: 90,
} as const;

/** Caixa em volta de Diamantina: o mapa não "foge" da cidade ao arrastar. */
export const LIMITES_CIDADE: L.LatLngBoundsExpression = [[-18.33, -43.70], [-18.16, -43.50]];
