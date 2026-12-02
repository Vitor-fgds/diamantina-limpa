/**
 * Base de todos os mapas (público, reporte e editores do administrador): blocos do OpenStreetMap (coloridos, sem
 * filtro: o filtro cinza de antes pesava ao arrastar) e o crédito obrigatório. Só é importado por arquivos que já carregam o Leaflet sob demanda.
 */
import type L from 'leaflet';
import { TileLayer } from 'react-leaflet';

export { LIMITES_CIDADE, OPCOES_MAPA } from './opcoesMapa';

/** Blocos padrão do OpenStreetMap (sem chave; política de uso: crédito visível e nada de baixar em lote). A CSP libera o domínio. */
const URL_BLOCOS = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export function BlocosMapa() {
  return (
    <TileLayer
      url={URL_BLOCOS}
      maxZoom={19}
      maxNativeZoom={19}
      detectRetina={false}
      className="mapa-tiles"
      // Bloco que falhou some (fica o fundo); pinos e rotas continuam.
      eventHandlers={{ tileerror: (e) => { (e as L.TileErrorEvent).tile.style.visibility = 'hidden'; } }}
    />
  );
}

/** Crédito obrigatório do OpenStreetMap (fora do controle do Leaflet, com link acessível). */
export function CreditoMapa({ className = 'mapa-nota mapa-credito' }: { className?: string }) {
  return (
    <p className={className}>
      © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores do OpenStreetMap<span className="so-leitor"> (abre em outra aba)</span></a>
    </p>
  );
}
