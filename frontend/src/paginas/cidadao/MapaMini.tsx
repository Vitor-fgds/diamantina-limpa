/**
 * Mapa pequeno do reporte (Leaflet; carrega sob demanda). modo "editar": pino arrastável, toque no mapa move o pino,
 * setas do teclado movem ~10 m (Shift: ~40 m). modo "ver": pino fixo, sem arrastar o mapa.
 * Vai dentro de um `.mapa-mini` (a página põe o papel e o rótulo do grupo). Protótipo: linhas 4885–5035.
 */
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { Botao, Icone, PinReporte, type NomeIcone } from '../../design-system';
import type { Coordenada } from '../../utils/geo';

export interface MapaMiniProps {
  modo: 'editar' | 'ver';
  /** Onde o pino está (no "editar" sem local escolhido, o centro sugerido). */
  posicao: Coordenada;
  zoom: number;
  onMover?: (c: Coordenada) => void;
  rotuloPin?: string;
  /** Muda quando o mapa deve ir até a posição (ex.: "Usar minha localização"). */
  centralizar?: number;
  /** Ícone do pino (o editor de ponto do administrador usa "local"). */
  icone?: NomeIcone;
}

/** Pixels por passo das setas: 16 px ≈ 10 m no zoom 17, como no protótipo. */
const PASSO = 16;
const PASSO_LONGO = 64;

export default function MapaMini({ modo, posicao, zoom, onMover, rotuloPin, centralizar = 0, icone = 'megafone' }: MapaMiniProps) {
  const editar = modo === 'editar';
  const [mapa, setMapa] = useState<L.Map | null>(null);
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);
  const [arrastando, setArrastando] = useState(false);
  const arrasto = useRef<{ dx: number; dy: number } | null>(null);
  const aoMover = useRef(onMover);
  useEffect(() => { aoMover.current = onMover; });

  useEffect(() => {
    if (!mapa) return undefined;
    mapa.on('move zoom resize viewreset', redesenhar);
    const clicar = (e: L.LeafletMouseEvent) => aoMover.current?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    if (editar) mapa.on('click', clicar);
    const area = mapa.getContainer().parentElement;
    const obs = area ? new ResizeObserver(() => mapa.invalidateSize({ pan: false })) : null;
    if (area) obs?.observe(area);
    return () => { mapa.off('move zoom resize viewreset', redesenhar); mapa.off('click', clicar); obs?.disconnect(); };
  }, [mapa, editar]);

  // Leva o mapa até o pino quando pedem (a posição inicial já vem no center do MapContainer).
  const { lat, lng } = posicao;
  useEffect(() => {
    if (mapa && centralizar > 0) mapa.setView([lat, lng], Math.max(mapa.getZoom(), 17), { animate: false });
    // Só ao pedir: arrastar o pino não deve mover o mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapa, centralizar]);

  const aplicar = (x: number, y: number) => {
    if (!mapa) return;
    const ll = mapa.containerPointToLatLng([x, y]);
    aoMover.current?.({ lat: ll.lat, lng: ll.lng });
  };

  const apertar = (e: PointerEvent<HTMLButtonElement>) => {
    if (!mapa) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const caixa = mapa.getContainer().getBoundingClientRect();
    const ponta = mapa.latLngToContainerPoint([lat, lng]);
    arrasto.current = { dx: ponta.x - (e.clientX - caixa.left), dy: ponta.y - (e.clientY - caixa.top) };
    setArrastando(true);
  };
  const mover = (e: PointerEvent<HTMLButtonElement>) => {
    if (!arrasto.current || !mapa) return;
    const caixa = mapa.getContainer().getBoundingClientRect();
    // Mantém o pino inteiro dentro do mapa (48 px de largura, 66 px de altura com a ponta).
    const x = Math.max(24, Math.min(caixa.width - 24, e.clientX - caixa.left + arrasto.current.dx));
    const y = Math.max(66, Math.min(caixa.height - 4, e.clientY - caixa.top + arrasto.current.dy));
    aplicar(x, y);
  };
  const soltar = () => { arrasto.current = null; setArrastando(false); };
  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    const passo = e.shiftKey ? PASSO_LONGO : PASSO;
    const delta: Record<string, [number, number]> = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
    const d = delta[e.key];
    if (!d || !mapa) return;
    e.preventDefault();
    const p = mapa.latLngToContainerPoint([lat, lng]);
    aplicar(p.x + d[0], p.y + d[1]);
  };

  const ponto = mapa ? mapa.latLngToContainerPoint([lat, lng]) : null;

  return (
    <>
      <MapContainer
        ref={setMapa}
        className="mapa-leaflet"
        center={[lat, lng]}
        zoom={zoom}
        minZoom={12}
        maxZoom={19}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={false}
        zoomSnap={0.25}
        zoomDelta={0.5}
        dragging={editar}
        touchZoom={editar}
        doubleClickZoom={editar}
        keyboard={false}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          className="mapa-tiles"
          eventHandlers={{ tileerror: (e) => { (e as L.TileErrorEvent).tile.style.visibility = 'hidden'; } }}
        />
      </MapContainer>
      <div className="mapa-camada">
        {ponto ? (
          <div className="pino" style={{ left: Math.round(ponto.x), top: Math.round(ponto.y), zIndex: 4 }}>
            {editar ? (
              <PinReporte
                aria-label={rotuloPin}
                icone={icone}
                arrastando={arrastando}
                onPointerDown={apertar}
                onPointerMove={mover}
                onPointerUp={soltar}
                onPointerCancel={soltar}
                onKeyDown={tecla}
              />
            ) : (
              <span className="pin-reporte pin-reporte--estatico" aria-hidden="true">
                <span className="pin-reporte__corpo"><Icone nome={icone} /></span>
                <span className="pin-reporte__ponta" />
              </span>
            )}
          </div>
        ) : null}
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
