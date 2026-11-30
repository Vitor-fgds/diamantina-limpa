/** O mapa em si (Leaflet). Carrega sob demanda: é o único arquivo com o Leaflet e o CSS dele. */
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useReducer, useState } from 'react';
import { MapContainer, Polyline, TileLayer } from 'react-leaflet';
import { Botao, Icone, MarcadorMapa } from '../../design-system';
import { CENTRO } from '../../conteudo/cidade';
import type { Ponto, Rota } from '../../tipos/api';
import { coordenadasAlvo, pino, pontosVisiveis, rotasVisiveis, type EstadoMapa } from './filtros';

export interface MapaLeafletProps {
  estado: EstadoMapa;
  pontos: ReadonlyArray<Ponto>;
  rotas: ReadonlyArray<Rota>;
  /** Posição de "Perto de mim" (só com estado ok). Referência estável. */
  voce: { lat: number; lng: number } | null;
  pertoLista: ReadonlyArray<{ ponto: Ponto }>;
  computador: boolean;
  onAbrirPonto: (p: Ponto) => void;
}

/**
 * Classe e "não clicável" vão como props da Polyline (entram no construtor do Leaflet). Em `pathOptions` elas
 * só chegam via setStyle, que não aplica className: em produção as rotas ficavam no azul padrão.
 */
const opcoes = (className: string): L.PolylineOptions => ({ className, interactive: false });

/** Classe extra da rota: destaca a escolhida e apaga as outras; sem escolha, nenhuma. */
function modificadorRota(id: number, escolhida: number | null): string {
  if (escolhida === null) return '';
  return id === escolhida ? ' rota--sel' : ' rota--fundo';
}

/** Ordem dos pinos: o escolhido por cima, depois os ativos, os inativos embaixo. */
function camadaPino(selecionado: boolean, ativo: boolean): number {
  if (selecionado) return 3;
  return ativo ? 2 : 1;
}

/** Folga do enquadramento: o painel lateral (computador) ou o painel inferior por cima do mapa (celular). */
function folga(mapa: L.Map, computador: boolean) {
  const area = mapa.getContainer().parentElement;
  if (computador) {
    // A legenda aberta fica à direita, por cima do mapa: não enquadre nada embaixo dela.
    const legenda = area?.querySelector<HTMLElement>('.mapa-legenda')?.offsetWidth ?? 0;
    return { t: 40, r: Math.round(Math.min(Math.max(330, legenda + 40), mapa.getSize().x * 0.7)), b: 48, l: 88 };
  }
  const painel = area?.parentElement?.querySelector('.painel-mapa');
  const h = mapa.getSize().y;
  const cobre = area && painel ? Math.max(0, area.getBoundingClientRect().bottom - painel.getBoundingClientRect().top) : 0;
  return { t: 72, r: 32, b: Math.max(24, Math.min(cobre + 24, h - 160)), l: 80 };
}

function enquadrar(mapa: L.Map, coords: Array<[number, number]>, minimo: number, computador: boolean) {
  const caixa = coords.length ? L.latLngBounds(coords) : L.latLngBounds([[CENTRO.lat, CENTRO.lng]]);
  caixa.extend(caixa.getCenter().toBounds(minimo));
  const f = folga(mapa, computador);
  mapa.fitBounds(caixa, { paddingTopLeft: [f.l, f.t], paddingBottomRight: [f.r, f.b], maxZoom: 18, animate: false });
}

function Controles({ mapa, onVerTudo }: { mapa: L.Map; onVerTudo: () => void }) {
  return (
    <div className="mapa-controles">
      <Botao variante="icone" icone="mais" aria-label="Aproximar o mapa" onClick={() => mapa.zoomIn(1, { animate: false })} />
      <Botao variante="icone" icone="menos" aria-label="Afastar o mapa" onClick={() => mapa.zoomOut(1, { animate: false })} />
      <Botao variante="icone" icone="mapa" aria-label="Ver o mapa inteiro" onClick={onVerTudo} />
    </div>
  );
}

interface CamadaProps extends Pick<MapaLeafletProps, 'estado' | 'pontos' | 'voce' | 'onAbrirPonto'> {
  mapa: L.Map;
  inicioRota: [number, number] | null;
}

/** Pinos (botões do design system) por cima do mapa, reposicionados a cada movimento. */
function CamadaPinos({ mapa, estado, pontos, voce, inicioRota, onAbrirPonto }: CamadaProps) {
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    mapa.on('move zoom resize viewreset', redesenhar);
    return () => { mapa.off('move zoom resize viewreset', redesenhar); };
  }, [mapa]);

  const visivel = mapa.getBounds().pad(0.2);
  const posicao = (lat: number, lng: number) => {
    const { x, y } = mapa.latLngToContainerPoint([lat, lng]);
    return { left: Math.round(x), top: Math.round(y) };
  };
  const lista = estado.modo === 'pontos' ? pontosVisiveis(pontos, estado.tipos).filter((p) => visivel.contains([p.lat, p.lng])) : [];

  return (
    <div className="mapa-camada" role="group" aria-label="Pontos no mapa">
      {inicioRota ? (
        <span className="rota-inicio" style={posicao(inicioRota[0], inicioRota[1])} aria-hidden="true">
          <span className="rota-inicio__icone"><Icone nome="caminhao" /></span>Início
        </span>
      ) : null}
      {lista.map((p) => {
        const sel = p.id === estado.ponto;
        const { tipo, extras, rotulo } = pino(p, estado.tipos, sel);
        return (
          <div key={p.id} className="pino" style={{ ...posicao(p.lat, p.lng), zIndex: camadaPino(sel, p.ativo) }}>
            <MarcadorMapa tipo={tipo} nome={p.nome} extras={extras} inativo={!p.ativo} selecionado={sel} aria-label={rotulo} onClick={() => onAbrirPonto(p)} />
          </div>
        );
      })}
      {voce ? <span className="voce" style={posicao(voce.lat, voce.lng)} /> : null}
    </div>
  );
}

export default function MapaLeaflet({ estado, pontos, rotas, voce, pertoLista, computador, onAbrirPonto }: MapaLeafletProps) {
  const [mapa, setMapa] = useState<L.Map | null>(null);
  const [verTudo, pedirVerTudo] = useReducer((x: number) => x + 1, 0);

  const rotasNoMapa = estado.modo === 'rotas' ? rotasVisiveis(rotas, estado.tipos, estado.rota) : [];
  const rotaSel = estado.rota !== null ? rotasNoMapa.find((r) => r.id === estado.rota) : undefined;

  // O painel inferior muda a altura do mapa: o Leaflet precisa saber.
  useEffect(() => {
    const area = mapa?.getContainer().parentElement;
    if (!mapa || !area) return undefined;
    const obs = new ResizeObserver(() => mapa.invalidateSize({ pan: false }));
    obs.observe(area);
    return () => obs.disconnect();
  }, [mapa]);

  // Enquadra ao mudar filtros, seleção, posição ou dados (e no "Ver o mapa inteiro"). As props chegam memorizadas.
  useEffect(() => {
    if (!mapa) return;
    const minimo = estado.ponto !== null && !voce ? 700 : 500;
    enquadrar(mapa, coordenadasAlvo(estado, pontos, rotas, voce, pertoLista), minimo, computador);
  }, [mapa, estado, pontos, rotas, voce, pertoLista, computador, verTudo]);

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
        zoomSnap={0.25}
        zoomDelta={0.5}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          className="mapa-tiles"
          eventHandlers={{ tileerror: (e) => { (e as L.TileErrorEvent).tile.style.visibility = 'hidden'; } }}
        />
        {rotasNoMapa.map((r) => {
          const mod = modificadorRota(r.id, estado.rota);
          // O Leaflet só lê className ao criar a linha: a chave muda junto com a classe.
          return [
            <Polyline key={`c${r.id}${mod}`} positions={r.trajeto} {...opcoes(`rota rota-casca${mod}`)} />,
            <Polyline key={`t${r.id}${mod}`} positions={r.trajeto} {...opcoes(`rota rota-tinta r-${r.tipo}${mod}`)} />,
            <Polyline key={`r${r.id}${mod}`} positions={r.trajeto} {...opcoes(`rota rota-cor r-${r.tipo}${mod}`)} />,
          ];
        })}
      </MapContainer>
      {mapa ? (
        <>
          <CamadaPinos mapa={mapa} estado={estado} pontos={pontos} voce={voce} inicioRota={rotaSel?.trajeto[0] ?? null} onAbrirPonto={onAbrirPonto} />
          <Controles mapa={mapa} onVerTudo={pedirVerTudo} />
        </>
      ) : null}
      <p className="mapa-nota mapa-credito">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores do OpenStreetMap<span className="so-leitor"> (abre em outra aba)</span></a>
      </p>
    </>
  );
}
