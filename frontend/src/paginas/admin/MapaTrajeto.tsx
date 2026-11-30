/**
 * Mapa do editor de rota (Leaflet; carrega sob demanda). Cada clique acrescenta um ponto ao trajeto; Enter com o mapa
 * focado acrescenta o centro. Linha ao vivo com as três camadas do tipo (contorno, tinta e cor) e vértices numerados.
 * Protótipo: linhas 3355–3372 e 3925–3946.
 */
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useReducer, useRef, useState } from 'react';
import { MapContainer, Polyline, TileLayer } from 'react-leaflet';
import { Botao, cx } from '../../design-system';
import { CENTRO } from '../../conteudo/cidade';
import type { TipoColeta } from '../../tipos/api';

export interface MapaTrajetoProps {
  trajeto: ReadonlyArray<[number, number]>;
  tipo: TipoColeta | '';
  onSomar: (lat: number, lng: number) => void;
  /** Entrega o mapa à página (para "Adicionar ponto no centro do mapa"). */
  onMapa?: (mapa: L.Map | null) => void;
}

/**
 * Classe e "não clicável" vão como props da Polyline (entram no construtor do Leaflet). Em `pathOptions` elas
 * só chegam via setStyle, que não aplica className: em produção as rotas ficavam no azul padrão.
 */
const opcoes = (className: string): L.PolylineOptions => ({ className, interactive: false });

export default function MapaTrajeto({ trajeto, tipo, onSomar, onMapa }: MapaTrajetoProps) {
  const [mapa, setMapa] = useState<L.Map | null>(null);
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);
  const somar = useRef(onSomar);
  useEffect(() => { somar.current = onSomar; });
  const inicial = useRef(trajeto);

  useEffect(() => {
    onMapa?.(mapa);
    return () => onMapa?.(null);
  }, [mapa, onMapa]);

  useEffect(() => {
    if (!mapa) return undefined;
    // Rota já desenhada: enquadra o trajeto inteiro ao abrir.
    if (inicial.current.length > 1) mapa.fitBounds(L.latLngBounds(inicial.current.map(([a, b]) => L.latLng(a, b))), { padding: [32, 32], maxZoom: 18, animate: false });
    mapa.on('move zoom resize viewreset', redesenhar);
    const clicar = (e: L.LeafletMouseEvent) => somar.current(e.latlng.lat, e.latlng.lng);
    mapa.on('click', clicar);
    const caixa = mapa.getContainer();
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.target !== caixa) return;
      e.preventDefault();
      const c = mapa.getCenter();
      somar.current(c.lat, c.lng);
    };
    caixa.addEventListener('keydown', tecla);
    const area = caixa.parentElement;
    const obs = area ? new ResizeObserver(() => mapa.invalidateSize({ pan: false })) : null;
    if (area) obs?.observe(area);
    return () => { mapa.off('move zoom resize viewreset', redesenhar); mapa.off('click', clicar); caixa.removeEventListener('keydown', tecla); obs?.disconnect(); };
  }, [mapa]);

  // O Leaflet só lê className ao criar a linha: a chave muda junto com o tipo.
  const cls = tipo ? `r-${tipo}` : 'r-neutro';
  const n = trajeto.length;
  const pontos = trajeto as Array<[number, number]>;

  return (
    <>
      <MapContainer
        ref={setMapa}
        className="mapa-leaflet"
        center={[CENTRO.lat, CENTRO.lng]}
        zoom={15}
        minZoom={12}
        maxZoom={19}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        zoomSnap={0.25}
        zoomDelta={0.5}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          className="mapa-tiles"
          eventHandlers={{ tileerror: (e) => { (e as L.TileErrorEvent).tile.style.visibility = 'hidden'; } }}
        />
        {n > 1 ? [
          <Polyline key="casca" positions={pontos} {...opcoes('rota rota-casca')} />,
          <Polyline key={`tinta-${cls}`} positions={pontos} {...opcoes(`rota rota-tinta ${cls}`)} />,
          <Polyline key={`cor-${cls}`} positions={pontos} {...opcoes(`rota rota-cor ${cls}`)} />,
        ] : null}
      </MapContainer>
      <div className="mapa-camada">
        {mapa ? pontos.map(([lat, lng], i) => {
          const p = mapa.latLngToContainerPoint([lat, lng]);
          return (
            <div key={i} className="pino pino--vertice" style={{ left: Math.round(p.x), top: Math.round(p.y), zIndex: 3 }}>
              <span className={cx('vertice', i === 0 && 'vertice--inicio', i === n - 1 && n > 1 && 'vertice--fim')} aria-hidden="true">{i + 1}</span>
            </div>
          );
        }) : null}
      </div>
      {mapa ? (
        <div className="mapa-controles">
          <Botao variante="icone" icone="mais" aria-label="Aproximar o mapa" onClick={() => mapa.zoomIn(1, { animate: false })} />
          <Botao variante="icone" icone="menos" aria-label="Afastar o mapa" onClick={() => mapa.zoomOut(1, { animate: false })} />
        </div>
      ) : null}
      <p className="mapa-mini__credito">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores do OpenStreetMap<span className="so-leitor"> (abre em outra aba)</span></a>
      </p>
    </>
  );
}
