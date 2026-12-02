/** /mapa — pontos e rotas com filtros na URL, painel com a lista equivalente e "Perto de mim". O Leaflet vem à parte (lazy). */
import { Component, Suspense, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Alternancia, Botao, ChipFiltro, Icone, LegendaMapa, MensagemErro, PainelMapa, type EstadoPainel, type OpcaoAlternancia } from '../../design-system';
import { ErroApi } from '../../api/cliente';
import { estadoDe, useCaminho, usePontos, useRotas, type PedidoCaminho } from '../../api/publico';
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';
import { PAINEL_LATERAL, useMediaQuery } from '../../hooks/useMediaQuery';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import type { ModoCaminho, Ponto, Rota } from '../../tipos/api';
import { pontosMaisPerto, type Coordenada } from '../../utils/geo';
import ConteudoPainel, { type EstadoCaminho } from './ConteudoPainel';
import {
  alternarPerto, alternarTipo, escreverFiltros, idLinkPonto, idLinkRota, lerFiltros, mudarModo, pontoEscolhido, resumoLista, resumoPerto, rotaEscolhida, selecionarPonto,
  tituloLista, voltarLista,
  type EstadoMapa, type ModoMapa,
} from './filtros';
import type { MapaLeafletProps } from './MapaLeaflet';
import BuscaEndereco from './BuscaEndereco';
import FiltroTipos from './FiltroTipos';
import { usePertoDeMim, type LocalManual } from './usePertoDeMim';
import { usePosicao } from './usePosicao';

const OPCOES_MODO: ReadonlyArray<OpcaoAlternancia<ModoMapa>> = [
  { valor: 'pontos', rotulo: 'Pontos', icone: 'local' },
  { valor: 'rotas', rotulo: 'Rotas', icone: 'caminhao' },
];
const NENHUM: never[] = [];

/** Carrega o módulo do Leaflet uma vez; se falhar, esquece a promessa para o "Tentar de novo" buscar de novo. */
let modMapa: Promise<typeof import('./MapaLeaflet')> | null = null;
function carregarMapa() {
  modMapa ??= import('./MapaLeaflet').catch((erro: unknown) => { modMapa = null; throw erro; });
  return modMapa;
}

function MapaSobDemanda(props: MapaLeafletProps) {
  const { default: MapaLeaflet } = use(carregarMapa());
  return <MapaLeaflet {...props} />;
}

/** Erro ao carregar o mapa: mostra o aviso no lugar dele; a lista continua. */
class LimiteErroMapa extends Component<{ fallback: ReactNode; children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  render() { return this.state.erro ? this.props.fallback : this.props.children; }
}

const CARREGANDO_MAPA = (
  <div className="mapa-estado" aria-busy="true">
    <div className="mapa-estado__caixa">
      <p className="campo__dica" role="status">Carregando o mapa…</p>
      <span className="esqueleto" aria-hidden="true" />
    </div>
  </div>
);

function focar(el: HTMLElement | null) {
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

export default function PaginaMapa() {
  useTituloPagina('Mapa da coleta');
  const [params, setParams] = useSearchParams();
  const estado = useMemo(() => lerFiltros(params), [params]);
  const ir = useCallback((novo: EstadoMapa) => setParams(escreverFiltros(novo)), [setParams]);

  const qPontos = usePontos();
  const qRotas = useRotas();
  const dados = estadoDe(qPontos, qRotas);
  const pontos: ReadonlyArray<Ponto> = qPontos.data ?? NENHUM;
  const rotas: ReadonlyArray<Rota> = qRotas.data ?? NENHUM;
  const lateral = useMediaQuery(PAINEL_LATERAL);

  // Sua posição: pedida ao abrir o mapa e acompanhada; dela vêm as distâncias, o "Perto de mim" e o "Traçar rota".
  const { posicao, tentar: tentarPosicao } = usePosicao();

  // Endereço buscado: vale enquanto o "Perto de mim" estiver ligado; desligar volta ao GPS.
  const [manual, setManual] = useState<LocalManual | null>(null);
  const [pertoAntes, setPertoAntes] = useState(estado.perto);
  if (pertoAntes !== estado.perto) {
    setPertoAntes(estado.perto);
    if (!estado.perto) setManual(null);
  }
  const perto = usePertoDeMim(estado.perto, manual, posicao);
  const pertoOk = perto?.estado === 'ok' ? perto : null;
  const pertoLista = useMemo(() => (pertoOk ? pontosMaisPerto(pertoOk, pontos, estado.tipos) : NENHUM), [pertoOk, pontos, estado.tipos]);

  // De onde contam as distâncias (e onde fica o "Você está aqui"): o endereço buscado ou o GPS.
  const gps = posicao.estado === 'ok' ? posicao : null;
  const origem = useMemo((): (Coordenada & { precisao?: number }) | null => {
    if (manual) return { lat: manual.lat, lng: manual.lng };
    return gps ? { lat: gps.lat, lng: gps.lng, precisao: gps.precisao } : null;
  }, [manual, gps]);
  // No "Perto de mim" longe de Diamantina, o mapa mostra o ponto de exemplo (Centro) como "você".
  const voce = pertoOk?.longe ? pertoOk : origem;

  const pontoSel = pontoEscolhido(estado, pontos);
  const rotaSel = rotaEscolhida(estado, rotas);

  // Traçar rota: vale só para o ponto em que foi pedida (abrir outro ponto limpa).
  const [pedidoRota, setPedidoRota] = useState<{ ponto: number; modo: ModoCaminho } | null>(null);
  const modoCaminho = pedidoRota && pontoSel && pedidoRota.ponto === pontoSel.id && pontoSel.ativo ? pedidoRota.modo : null;
  const pedido = useMemo((): PedidoCaminho | null => (
    modoCaminho && origem && pontoSel ? { de: origem, para: pontoSel, modo: modoCaminho } : null
  ), [modoCaminho, origem, pontoSel]);
  const qCaminho = useCaminho(pedido);
  const caminho: EstadoCaminho = {
    modo: modoCaminho,
    carregando: pedido !== null && qCaminho.isFetching && !qCaminho.data,
    dados: pedido ? qCaminho.data : undefined,
    erro: pedido && qCaminho.isError
      ? (qCaminho.error instanceof ErroApi && qCaminho.error.status !== 401 ? qCaminho.error.message : 'o caminho não carregou. Tente de novo em instantes.')
      : undefined,
  };
  const linhaCaminho = caminho.dados ?? null;

  // Painel inferior (celular): começa recolhido; abre até o meio ao escolher ponto, rota ou "Perto de mim".
  const comFoco = estado.ponto !== null || estado.rota !== null || estado.perto;
  const chaveFoco = `${estado.ponto}|${estado.rota}|${estado.perto}`;
  const [painel, setPainel] = useState<EstadoPainel>(comFoco ? 'meio' : 'recolhido');
  const [chaveAntes, setChaveAntes] = useState(chaveFoco);
  if (chaveAntes !== chaveFoco) {
    setChaveAntes(chaveFoco);
    if (comFoco && painel === 'recolhido') setPainel('meio');
  }

  // Foco: ao abrir um detalhe, no título do painel; ao voltar, no item que estava aberto.
  const selAntes = useRef({ ponto: estado.ponto, rota: estado.rota });
  useEffect(() => {
    const antes = selAntes.current;
    selAntes.current = { ponto: estado.ponto, rota: estado.rota };
    if (antes.ponto === estado.ponto && antes.rota === estado.rota) return undefined;
    const quadro = requestAnimationFrame(() => {
      if (estado.ponto !== null || estado.rota !== null) focar(document.getElementById('painel-titulo'));
      else if (antes.ponto !== null) focar(document.getElementById(idLinkPonto(antes.ponto)));
      else if (antes.rota !== null) focar(document.getElementById(idLinkRota(antes.rota)));
    });
    return () => cancelAnimationFrame(quadro);
  }, [estado.ponto, estado.rota]);

  const estadoAtual = useRef(estado);
  useEffect(() => { estadoAtual.current = estado; }, [estado]);
  const abrirPonto = useCallback((p: Ponto) => ir(selecionarPonto(estadoAtual.current, p)), [ir]);

  const [tentativaMapa, setTentativaMapa] = useState(0);

  let titulo: string;
  let resumo: string | null = null;
  if (dados.carregando || dados.erro) {
    titulo = 'Pontos de coleta';
  } else if (pontoSel) {
    titulo = pontoSel.nome;
  } else if (rotaSel) {
    titulo = rotaSel.nome;
  } else if (estado.perto) {
    titulo = 'Perto de você';
    if (pertoOk) resumo = resumoPerto(pertoLista.length, estado.tipos);
  } else {
    titulo = tituloLista(estado.modo, estado.tipos, pontos, rotas);
    resumo = resumoLista(estado.tipos);
  }

  const nenhum = estado.tipos.length === 0;

  return (
    <>
      <h1 className="so-leitor">Mapa da coleta</h1>
      <div className="mapa-palco">
        <div className="mapa-lateral">
          <div className="mapa-filtros">
            <h2 className="mapa-filtros__titulo so-computador">Mapa da coleta</h2>
            <div className="mapa-filtros__linha">
              <Alternancia rotulo="Mostrar no mapa" opcoes={OPCOES_MODO} valor={estado.modo} onMudar={(m) => ir(mudarModo(estado, m))} />
              <Botao variante="secundario" icone="local" className="mapa-filtros__perto" aria-pressed={estado.perto} onClick={() => ir(alternarPerto(estado))}>Perto de mim</Botao>
            </div>
            <BuscaEndereco rotulo="Buscar endereço" onEscolher={(e) => { setManual(e); ir({ ...estado, modo: 'pontos', perto: true, ponto: null, rota: null }); }} />
            {lateral ? (
              <div className="mapa-filtros__tipos" role="group" aria-labelledby="rotulo-tipos">
                <span className="campo__rotulo" id="rotulo-tipos">Tipos de coleta</span>
                <div className="faixa-chips">
                  {ORDEM_TIPOS.map((t) => (
                    <ChipFiltro key={t} tipo={t} marcado={estado.tipos.includes(t)} erro={nenhum}
                      onAlternar={(marcado) => ir(alternarTipo(estado, t, marcado, { pontos, rotas }))} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mapa-filtros__tipos">
                <FiltroTipos tipos={estado.tipos} erro={nenhum} onAlternar={(t, marcado) => ir(alternarTipo(estado, t, marcado, { pontos, rotas }))} />
              </div>
            )}
            {nenhum ? (
              <p className="campo__erro mapa-filtros__erro"><Icone nome="erro" /><span>Erro: escolha pelo menos um tipo.</span></p>
            ) : null}
          </div>

          <div className="painel-slot">
            <PainelMapa
              id="painel"
              titulo={titulo}
              resumo={resumo}
              estado={painel}
              onMudarEstado={setPainel}
              onVoltar={pontoSel || rotaSel ? () => ir(voltarLista(estado)) : undefined}
            >
              <ConteudoPainel
                estado={estado}
                pontos={pontos}
                rotas={rotas}
                carregando={dados.carregando}
                erro={dados.erro}
                tentar={dados.tentar}
                pontoSel={pontoSel}
                rotaSel={rotaSel}
                perto={perto}
                pertoLista={pertoLista}
                tentarPerto={tentarPosicao}
                sairPerto={() => ir({ ...estado, perto: false })}
                posicao={posicao}
                origem={origem}
                caminho={caminho}
                onTracar={(modo) => { if (pontoSel) setPedidoRota({ ponto: pontoSel.id, modo }); }}
                onLimparCaminho={() => setPedidoRota(null)}
              />
            </PainelMapa>
          </div>
        </div>

        <div className="mapa-area mapa-area--tiles">
          <LimiteErroMapa
            key={tentativaMapa}
            fallback={
              <div className="mapa-estado">
                <div className="mapa-estado__caixa">
                  <MensagemErro titulo="o mapa não carregou." onTentarDeNovo={() => setTentativaMapa((n) => n + 1)}>
                    {lateral
                      ? 'Pode ser a internet. A lista de pontos ao lado continua funcionando.'
                      : 'Pode ser a internet. A lista de pontos continua funcionando: toque em “Mostrar lista”.'}
                  </MensagemErro>
                </div>
              </div>
            }
          >
            <Suspense fallback={CARREGANDO_MAPA}>
              <MapaSobDemanda
                estado={estado}
                pontos={pontos}
                rotas={rotas}
                voce={voce}
                pertoLista={pertoLista}
                caminho={linhaCaminho}
                painelLateral={lateral}
                onAbrirPonto={abrirPonto}
              />
            </Suspense>
          </LimiteErroMapa>
          <div className="mapa-legenda"><LegendaMapa aberta={false} /></div>
        </div>
      </div>
    </>
  );
}
