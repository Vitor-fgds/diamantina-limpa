/** /mapa — pontos e rotas com filtros na URL, painel com a lista equivalente e "Perto de mim". O Leaflet vem à parte (lazy). */
import { Component, Suspense, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Alternancia, Botao, ChipFiltro, Icone, LegendaMapa, MensagemErro, PainelMapa, type EstadoPainel, type OpcaoAlternancia } from '../../design-system';
import { estadoDe, usePontos, useRotas } from '../../api/publico';
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';
import { COMPUTADOR, useMediaQuery } from '../../hooks/useMediaQuery';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import type { Ponto, Rota } from '../../tipos/api';
import { pontosMaisPerto } from '../../utils/geo';
import ConteudoPainel from './ConteudoPainel';
import {
  alternarPerto, alternarTipo, escreverFiltros, idLinkPonto, idLinkRota, lerFiltros, mudarModo, pontoEscolhido, resumoLista, resumoPerto, rotaEscolhida, selecionarPonto,
  tituloLista, voltarLista,
  type EstadoMapa, type ModoMapa,
} from './filtros';
import type { MapaLeafletProps } from './MapaLeaflet';
import BuscaEndereco from './BuscaEndereco';
import { usePertoDeMim, type LocalManual } from './usePertoDeMim';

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
  const computador = useMediaQuery(COMPUTADOR);

  // Endereço buscado: vale enquanto o "Perto de mim" estiver ligado; desligar volta ao GPS na próxima vez.
  const [manual, setManual] = useState<LocalManual | null>(null);
  const [pertoAntes, setPertoAntes] = useState(estado.perto);
  if (pertoAntes !== estado.perto) {
    setPertoAntes(estado.perto);
    if (!estado.perto) setManual(null);
  }
  const { perto, tentar: tentarPerto } = usePertoDeMim(estado.perto, manual);
  const voce = perto?.estado === 'ok' ? perto : null;
  const pertoLista = useMemo(() => (voce ? pontosMaisPerto(voce, pontos, estado.tipos) : NENHUM), [voce, pontos, estado.tipos]);

  const pontoSel = pontoEscolhido(estado, pontos);
  const rotaSel = rotaEscolhida(estado, rotas);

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

  const abrirPonto = useCallback((p: Ponto) => ir(selecionarPonto(estado, p)), [ir, estado]);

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
    if (voce) resumo = resumoPerto(pertoLista.length, estado.tipos);
  } else {
    titulo = tituloLista(estado.modo, estado.tipos, pontos, rotas);
    resumo = resumoLista(estado.tipos);
  }

  const nenhum = estado.tipos.length === 0;

  return (
    <>
      <h1 className="so-leitor">Mapa da coleta</h1>
      <div className="mapa-palco">
        <div className="mapa-filtros">
          <h2 className="mapa-filtros__titulo so-computador">Mapa da coleta</h2>
          <div className="mapa-filtros__linha">
            <Alternancia rotulo="Mostrar no mapa" opcoes={OPCOES_MODO} valor={estado.modo} onMudar={(m) => ir(mudarModo(estado, m))} />
            <Botao variante="secundario" icone="local" aria-pressed={estado.perto} onClick={() => ir(alternarPerto(estado))}>Perto de mim</Botao>
          </div>
          <BuscaEndereco rotulo="Buscar endereço" onEscolher={(e) => { setManual(e); ir({ ...estado, modo: 'pontos', perto: true, ponto: null, rota: null }); }} />
          <div role="group" aria-labelledby="rotulo-tipos">
            <span className="campo__rotulo so-leitor-celular" id="rotulo-tipos">Tipos de coleta</span>
            <div className="faixa-chips">
              {ORDEM_TIPOS.map((t) => (
                <ChipFiltro key={t} tipo={t} marcado={estado.tipos.includes(t)} erro={nenhum}
                  onAlternar={(marcado) => ir(alternarTipo(estado, t, marcado, { pontos, rotas }))} />
              ))}
            </div>
          </div>
          {nenhum ? (
            <p className="campo__erro"><Icone nome="erro" /><span>Erro: escolha pelo menos um tipo.</span></p>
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
              tentarPerto={tentarPerto}
              sairPerto={() => ir({ ...estado, perto: false })}
            />
          </PainelMapa>
        </div>

        <div className="mapa-area mapa-area--tiles">
          <LimiteErroMapa
            key={tentativaMapa}
            fallback={
              <div className="mapa-estado">
                <div className="mapa-estado__caixa">
                  <MensagemErro titulo="o mapa não carregou." onTentarDeNovo={() => setTentativaMapa((n) => n + 1)}>
                    {computador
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
                computador={computador}
                onAbrirPonto={abrirPonto}
              />
            </Suspense>
          </LimiteErroMapa>
          <div className="mapa-legenda"><LegendaMapa aberta={computador} /></div>
        </div>
      </div>
    </>
  );
}
