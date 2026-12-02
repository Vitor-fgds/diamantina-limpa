/** O mapa em si (Leaflet). Carrega sob demanda: é o único arquivo da página com o Leaflet e o CSS dele. */
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { memo, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Circle, MapContainer, Polyline } from 'react-leaflet';
import { Botao, Icone, MarcadorMapa } from '../../design-system';
import { CENTRO } from '../../conteudo/cidade';
import type { Caminho, Ponto, Rota } from '../../tipos/api';
import { BlocosMapa, CreditoMapa, LIMITES_CIDADE, OPCOES_MAPA } from './BaseMapa';
import { coordenadasAlvo, pino, pontosVisiveis, rotasVisiveis, type EstadoMapa } from './filtros';

export interface MapaLeafletProps {
  estado: EstadoMapa;
  pontos: ReadonlyArray<Ponto>;
  rotas: ReadonlyArray<Rota>;
  /** "Você está aqui" (GPS ou endereço buscado), com a precisão em metros quando vem do GPS. Referência estável. */
  voce: { lat: number; lng: number; precisao?: number } | null;
  pertoLista: ReadonlyArray<{ ponto: Ponto }>;
  /** Caminho traçado até o ponto escolhido. */
  caminho: Caminho | null;
  /** Painel ao lado (computador ou paisagem) ou embaixo (celular): muda a folga do enquadramento. */
  painelLateral: boolean;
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
function frentePino(selecionado: boolean, ativo: boolean): number {
  if (selecionado) return 2000;
  return ativo ? 1000 : 0;
}

/** Folga do enquadramento: o painel flutuante à esquerda (computador) ou o painel inferior por cima do mapa (celular). */
function folga(mapa: L.Map, lateral: boolean) {
  const area = mapa.getContainer().getBoundingClientRect();
  const palco = mapa.getContainer().closest('.mapa-palco');
  const painel = palco?.querySelector('.mapa-lateral');
  const h = mapa.getSize().y;
  if (lateral) {
    const cobre = painel ? Math.max(0, painel.getBoundingClientRect().right - area.left) : 0;
    const l = Math.min(cobre + 24, mapa.getSize().x * 0.6);
    return { t: 24, r: 72, b: 24, l };
  }
  const sheet = palco?.querySelector('.painel-mapa');
  const cobre = sheet ? Math.max(0, area.bottom - sheet.getBoundingClientRect().top) : 0;
  return { t: 56, r: 72, b: Math.max(32, Math.min(cobre + 24, h - 160)), l: 32 };
}

function enquadrar(mapa: L.Map, coords: Array<[number, number]>, minimo: number, lateral: boolean, animar: boolean) {
  const caixa = coords.length ? L.latLngBounds(coords) : L.latLngBounds([[CENTRO.lat, CENTRO.lng]]);
  caixa.extend(caixa.getCenter().toBounds(minimo));
  const f = folga(mapa, lateral);
  mapa.fitBounds(caixa, { paddingTopLeft: [f.l, f.t], paddingBottomRight: [f.r, f.b], maxZoom: 18, animate: animar, duration: 0.5 });
}

/**
 * Elemento React preso a uma coordenada: um marcador do Leaflet (divIcon) com o conteúdo por portal.
 * O Leaflet posiciona e anima no zoom; o React só desenha quando o conteúdo muda (nada a cada movimento).
 */
const MarcadorPortal = memo(function MarcadorPortal({ mapa, lat, lng, frente = 0, children }: {
  mapa: L.Map; lat: number; lng: number; frente?: number; children: ReactNode;
}) {
  const [caixa] = useState(() => {
    const el = document.createElement('div');
    // Clique e toque no pino não viram clique no mapa.
    L.DomEvent.disableClickPropagation(el);
    return el;
  });
  const [marcador] = useState(() => L.marker([lat, lng], {
    icon: L.divIcon({ html: caixa, className: 'pino-ancora', iconSize: [0, 0], iconAnchor: [0, 0] }),
    keyboard: false,
    interactive: false,
  }));
  useEffect(() => {
    marcador.addTo(mapa);
    return () => { marcador.remove(); };
  }, [mapa, marcador]);
  useEffect(() => { marcador.setLatLng([lat, lng]); }, [marcador, lat, lng]);
  useEffect(() => { marcador.setZIndexOffset(frente); }, [marcador, frente]);
  return createPortal(children, caixa);
});

function Controles({ mapa, onVerTudo, voce }: { mapa: L.Map; onVerTudo: () => void; voce: MapaLeafletProps['voce'] }) {
  return (
    <div className="mapa-controles">
      <Botao variante="icone" icone="mais" aria-label="Aproximar o mapa" onClick={() => mapa.zoomIn(1)} />
      <Botao variante="icone" icone="menos" aria-label="Afastar o mapa" onClick={() => mapa.zoomOut(1)} />
      {voce ? (
        <Botao variante="icone" icone="alvo" aria-label="Centralizar em você" onClick={() => mapa.flyTo([voce.lat, voce.lng], Math.max(mapa.getZoom(), 17), { duration: 0.6 })} />
      ) : null}
      <Botao variante="icone" icone="mapa" aria-label="Ver o mapa inteiro" onClick={onVerTudo} />
    </div>
  );
}

/** Rota com três linhas (halo, contorno e cor do tipo), como na legenda. */
function LinhasRota({ r, escolhida }: { r: Rota; escolhida: number | null }) {
  const mod = modificadorRota(r.id, escolhida);
  // O Leaflet só lê className ao criar a linha: a chave muda junto com a classe.
  return (
    <>
      <Polyline key={`c${mod}`} positions={r.trajeto} {...opcoes(`rota rota-casca${mod}`)} />
      <Polyline key={`t${mod}`} positions={r.trajeto} {...opcoes(`rota rota-tinta r-${r.tipo}${mod}`)} />
      <Polyline key={`r${mod}`} positions={r.trajeto} {...opcoes(`rota rota-cor r-${r.tipo}${mod}`)} />
    </>
  );
}

export default function MapaLeaflet({ estado, pontos, rotas, voce, pertoLista, caminho, painelLateral, onAbrirPonto }: MapaLeafletProps) {
  const [mapa, setMapa] = useState<L.Map | null>(null);
  const [verTudo, pedirVerTudo] = useReducer((x: number) => x + 1, 0);

  const rotasNoMapa = estado.modo === 'rotas' ? rotasVisiveis(rotas, estado.tipos, estado.rota) : [];
  const rotaSel = estado.rota !== null ? rotasNoMapa.find((r) => r.id === estado.rota) : undefined;
  const pinos = estado.modo === 'pontos' ? pontosVisiveis(pontos, estado.tipos) : [];

  // O painel inferior muda a altura do mapa: o Leaflet precisa saber.
  useEffect(() => {
    const area = mapa?.getContainer();
    if (!mapa || !area) return undefined;
    const obs = new ResizeObserver(() => mapa.invalidateSize({ pan: false }));
    obs.observe(area);
    return () => obs.disconnect();
  }, [mapa]);

  // Enquadra só quando o que se quer ver muda (filtros, seleção, caminho, primeira posição, dados, "Ver o mapa inteiro").
  // Andar com o GPS ligado não puxa o mapa de volta a cada passo.
  const chaveAlvo = [estado.modo, estado.tipos.join(), estado.ponto, estado.rota, estado.perto, voce ? 'v' : '',
    estado.perto && voce ? `${voce.lat.toFixed(3)},${voce.lng.toFixed(3)}` : '', pontos.length, rotas.length,
    caminho ? caminho.trajeto.length : 0, painelLateral, verTudo].join('|');
  const ultimaChave = useRef<string | null>(null);
  useEffect(() => {
    if (!mapa || ultimaChave.current === chaveAlvo) return;
    const primeira = ultimaChave.current === null;
    ultimaChave.current = chaveAlvo;
    const coords = caminho && estado.ponto !== null ? caminho.trajeto : coordenadasAlvo(estado, pontos, rotas, estado.perto ? voce : null, pertoLista);
    const minimo = estado.ponto !== null && !caminho ? 700 : 400;
    enquadrar(mapa, coords, minimo, painelLateral, !primeira);
  }, [mapa, chaveAlvo, estado, pontos, rotas, voce, pertoLista, caminho, painelLateral]);

  return (
    <>
      <MapContainer
        ref={setMapa}
        className="mapa-leaflet"
        center={[CENTRO.lat, CENTRO.lng]}
        zoom={15}
        {...OPCOES_MAPA}
        maxBounds={LIMITES_CIDADE}
        maxBoundsViscosity={0.8}
        scrollWheelZoom
      >
        <BlocosMapa />
        {rotasNoMapa.map((r) => <LinhasRota key={r.id} r={r} escolhida={estado.rota} />)}
        {voce?.precisao && voce.precisao > 15 ? (
          <Circle center={[voce.lat, voce.lng]} radius={Math.min(voce.precisao, 500)} pathOptions={{ className: 'voce-precisao', interactive: false }} />
        ) : null}
        {caminho ? (
          <>
            <Polyline key="caminho-casca" positions={caminho.trajeto} {...opcoes('caminho caminho-casca')} />
            <Polyline key="caminho-linha" positions={caminho.trajeto} {...opcoes('caminho caminho-linha')} />
          </>
        ) : null}
      </MapContainer>
      {mapa ? (
        <>
          {rotaSel ? (
            <MarcadorPortal mapa={mapa} lat={rotaSel.trajeto[0][0]} lng={rotaSel.trajeto[0][1]} frente={3000}>
              <span className="rota-inicio" aria-hidden="true"><span className="rota-inicio__icone"><Icone nome="caminhao" /></span>Início</span>
            </MarcadorPortal>
          ) : null}
          {pinos.map((p) => {
            const sel = p.id === estado.ponto;
            const { tipo, extras, rotulo } = pino(p, estado.tipos, sel);
            return (
              <MarcadorPortal key={p.id} mapa={mapa} lat={p.lat} lng={p.lng} frente={frentePino(sel, p.ativo)}>
                <div className="pino">
                  <MarcadorMapa tipo={tipo} nome={p.nome} extras={extras} inativo={!p.ativo} selecionado={sel} aria-label={rotulo} onClick={() => onAbrirPonto(p)} />
                </div>
              </MarcadorPortal>
            );
          })}
          {voce ? (
            <MarcadorPortal mapa={mapa} lat={voce.lat} lng={voce.lng} frente={4000}>
              <span className="voce" role="img" aria-label="Você está aqui" />
            </MarcadorPortal>
          ) : null}
          <Controles mapa={mapa} onVerTudo={pedirVerTudo} voce={voce} />
        </>
      ) : null}
      <CreditoMapa />
    </>
  );
}
