/** Distâncias calculadas no próprio aparelho ("Perto de mim" não manda a localização ao servidor). */
import { BAIRROS, CENTRO, RAIO_CIDADE_METROS } from '../conteudo/cidade';
import type { Ponto, TipoColeta } from '../tipos/api';

export interface Coordenada { lat: number; lng: number }

/** Distância em metros (fórmula de haversine). */
export function distanciaMetros(a: Coordenada, b: Coordenada): number {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Os n pontos ativos mais próximos que aceitam algum dos tipos marcados. */
export function pontosMaisPerto(origem: Coordenada, pontos: ReadonlyArray<Ponto>, tipos: ReadonlyArray<TipoColeta>, n = 3) {
  return pontos
    .filter((p) => p.ativo && p.tipos.some((t) => tipos.includes(t)))
    .map((p) => ({ ponto: p, metros: distanciaMetros(origem, p) }))
    .sort((a, b) => a.metros - b.metros)
    .slice(0, n);
}

/** Pontos ativos que aceitam um tipo. */
export function pontosQueAceitam(pontos: ReadonlyArray<Ponto>, tipo: TipoColeta): Ponto[] {
  return pontos.filter((p) => p.ativo && p.tipos.includes(tipo));
}

/** true se a coordenada fica a até 15 km do centro de Diamantina. */
export function emDiamantina(c: Coordenada): boolean {
  return distanciaMetros(c, CENTRO) <= RAIO_CIDADE_METROS;
}

/** Nome do bairro de referência mais próximo ("Perto do bairro Centro"). */
export function bairroMaisProximo(c: Coordenada): string {
  let melhor = BAIRROS[0];
  let menor = Infinity;
  for (const b of BAIRROS) {
    const d = distanciaMetros(c, b);
    if (d < menor) { menor = d; melhor = b; }
  }
  return melhor.nome;
}

/** Link "Como chegar" no OpenStreetMap, a pé (abre em outra aba). Com a origem ("Perto de mim"), já traça o caminho. */
export function linkComoChegar(destino: Coordenada, origem?: Coordenada | null): string {
  const de = origem ? `${origem.lat}%2C${origem.lng}` : '';
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${de}%3B${destino.lat}%2C${destino.lng}`;
}
