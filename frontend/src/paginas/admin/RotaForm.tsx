/**
 * Nova rota e edição: trajeto desenhado no mapa (cliques, desfazer, limpar), dados, dias, horário e bairros.
 * Protótipo: linhas 3344–3434 (tela) e 3832–3846, 3925–3990, 4235–4271 (lógica).
 */
import { lazy, Suspense, useCallback, useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import type L from 'leaflet';
import { Link, useNavigate, useParams } from 'react-router';
import { Aviso, Botao, CampoTexto, Carregando, Checkbox, DiasSemana, MensagemErro, ResumoErros, Select, TIPOS_COLETA } from '../../design-system';
import { useSalvarRota } from '../../api/admin';
import { ErroApi } from '../../api/cliente';
import { buscarCaminho, useRotas } from '../../api/publico';
import { useAvisos } from '../../avisos/useAvisos';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import type { Rota, TipoColeta } from '../../tipos/api';
import { LimiteMapa } from '../cidadao/MapaMiniSobDemanda';
import NaoEncontradaAdmin from './NaoEncontradaAdmin';
import { formularioRota, marcosTrajeto, nomesDeBairros, paraRotaRequest, redutorRota, textoTrajeto, validarRota, type CamposRota } from './modelos';
import { ErroLinha, MigalhasAdmin, TopoAdmin } from './partes';
import { NADA_PERDIDO } from './apoio';
import { useConfirmarSaida } from './useConfirmarSaida';

const MapaTrajeto = lazy(() => import('./MapaTrajeto'));
const OPCOES_TIPO = TIPOS_COLETA.map((t) => ({ valor: t.tipo, rotulo: t.nome }));
const BAIRROS = nomesDeBairros();

export default function RotaForm() {
  const { id } = useParams();
  const nova = id === undefined;
  const { data: rotas, isPending, isError, refetch } = useRotas();
  useTituloPagina(nova ? 'Nova rota' : 'Editar rota');

  if (nova) return <Formulario rota={null} />;
  if (!/^\d+$/.test(id)) return <NaoEncontradaAdmin />;
  const migalhas = <MigalhasAdmin lista="/admin/rotas" rotuloLista="Rotas" atual="Editar rota" />;
  if (isError) {
    return <>{migalhas}<MensagemErro titulo="Não foi possível carregar a rota" onTentarDeNovo={() => void refetch()}>{NADA_PERDIDO}</MensagemErro></>;
  }
  if (isPending) return <>{migalhas}<Carregando texto="Carregando a rota…" cartoes={1} /></>;
  const rota = rotas.find((r) => r.id === Number(id));
  return rota ? <Formulario key={rota.id} rota={rota} /> : <NaoEncontradaAdmin />;
}

function Formulario({ rota }: { rota: Rota | null }) {
  const [rf, despachar] = useReducer(redutorRota, rota, formularioRota);
  const [inicial] = useState(() => JSON.stringify(paraRotaRequest(formularioRota(rota))));
  const saida = useConfirmarSaida(JSON.stringify(paraRotaRequest(rf)) !== inicial);
  const [tentativa, setTentativa] = useState(0);
  const [mapa, setMapa] = useState<L.Map | null>(null);
  const salvar = useSalvarRota();
  const navegar = useNavigate();
  const { avisar } = useAvisos();

  const val = validarRota(rf);
  const vis = tentativa > 0;
  const c: CamposRota = vis ? val.campos : {};
  const editando = rf.id !== null;
  const titulo = editando ? 'Editar rota' : 'Nova rota';
  const n = rf.trajeto.length;
  const marcos = marcosTrajeto(rf);

  // "Seguir as ruas": cada toque pede ao servidor o caminho de carro desde o último ponto. Um toque por vez.
  const [seguir, setSeguir] = useState(true);
  const [tracando, setTracando] = useState(false);
  const atual = useRef({ seguir, ultimo: rf.trajeto[n - 1] as [number, number] | undefined, tracando: false });
  useEffect(() => { atual.current = { ...atual.current, seguir, ultimo: rf.trajeto[rf.trajeto.length - 1] }; });
  const somar = useCallback((lat: number, lng: number) => {
    const { seguir: pelasRuas, ultimo, tracando: ocupado } = atual.current;
    if (ocupado) return;
    if (!pelasRuas || !ultimo) { despachar({ t: 'somar', lat, lng }); return; }
    atual.current.tracando = true;
    setTracando(true);
    buscarCaminho({ de: { lat: ultimo[0], lng: ultimo[1] }, para: { lat, lng }, modo: 'carro' })
      .then((c) => despachar({ t: 'trecho', pontos: c.trajeto }))
      .catch(() => {
        despachar({ t: 'somar', lat, lng });
        avisar('aviso', 'o serviço de rotas não respondeu. Este ponto foi ligado em linha reta; desfaça se quiser tentar de novo.');
      })
      .finally(() => { atual.current.tracando = false; setTracando(false); });
  }, [avisar]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (salvar.isPending) return;
    if (!val.ok) { setTentativa((x) => x + 1); return; }
    salvar.mutate({ id: rf.id, dados: paraRotaRequest(rf) }, {
      onSuccess: () => {
        saida.liberar();
        void navegar('/admin/rotas');
        avisar('sucesso', `${editando ? 'rota atualizada. ' : 'rota cadastrada. '}A mudança já aparece no mapa público.`);
      },
      onError: (erro) => {
        if (erro instanceof ErroApi && erro.status === 422 && Object.keys(erro.errors).length) {
          despachar({ t: 'servidor', erros: erro.errors });
          setTentativa((x) => x + 1);
        } else avisar('erro', erro.message || 'não foi possível salvar a rota. Tente de novo.');
      },
    });
  };

  return (
    <>
      <MigalhasAdmin lista="/admin/rotas" rotuloLista="Rotas" atual={titulo} />
      <TopoAdmin titulo={titulo} texto={rota?.nome ?? 'Desenhe o trajeto do caminhão no mapa e informe os dias e o horário.'} />
      {vis ? <ResumoErros erros={val.lista} tentativa={tentativa} /> : null}

      <form className="admin-form" onSubmit={enviar} noValidate aria-label={titulo}>
        <section className="bloco-passo admin-form__mapa" aria-labelledby="rf-trajeto">
          <h2 className="bloco-passo__titulo" id="rf-trajeto">Trajeto no mapa</h2>
          <p className="paragrafo" id="rf-dica-mapa">Cada toque no mapa acrescenta um ponto ao trajeto, na ordem em que o caminhão passa. É preciso ter pelo menos 2 pontos.</p>
          <Checkbox id="rota-seguir" checked={seguir} onChange={(e) => setSeguir(e.target.checked)}>
            Seguir as ruas (o trajeto vai do último ponto até o toque pelas ruas, de carro)
          </Checkbox>
          <LimiteMapa reserva={<Aviso estado="aviso">o mapa não carregou. Sem ele não dá para desenhar o trajeto. Tente de novo em instantes.</Aviso>}>
            <div className="mapa-mini mapa-mini--rota" id="rota-mapa" tabIndex={-1} role="group" aria-label="Mapa para desenhar o trajeto da rota" aria-describedby="rf-dica-mapa">
              <Suspense fallback={null}>
                <MapaTrajeto trajeto={rf.trajeto} marcos={marcos} tipo={rf.tipo} onSomar={somar} onMapa={setMapa} />
              </Suspense>
            </div>
          </LimiteMapa>
          <p className="local-texto" aria-live="polite">{tracando ? 'Traçando o trecho pelas ruas…' : textoTrajeto(rf.trechos.length ? marcos.length : n, rf.tipo)}</p>
          {n > 0 ? (
            <ol className="so-leitor" aria-label="Pontos escolhidos do trajeto, na ordem do caminhão">
              {marcos.map((i, ordem) => {
                const [lat, lng] = rf.trajeto[i];
                return <li key={i}>Ponto {ordem + 1}: latitude {lat.toLocaleString('pt-BR')}, longitude {lng.toLocaleString('pt-BR')}</li>;
              })}
            </ol>
          ) : null}
          {c.trajeto ? <ErroLinha texto={c.trajeto} /> : null}
          <div className="admin-trajeto__acoes">
            <Botao variante="secundario" icone="desfazer" disabled={n === 0 || tracando} onClick={() => despachar({ t: 'desfazer' })}>Desfazer último ponto</Botao>
            <Botao variante="secundario" icone="excluir" disabled={n === 0 || tracando} onClick={() => despachar({ t: 'limpar' })}>Limpar trajeto</Botao>
            <Botao variante="secundario" icone="alvo" disabled={!mapa || tracando} onClick={() => { if (mapa) { const ct = mapa.getCenter(); somar(ct.lat, ct.lng); } }}>
              Adicionar ponto no centro do mapa
            </Botao>
          </div>
        </section>

        <div className="admin-form__campos">
          <section className="bloco-passo" aria-labelledby="rf-dados">
            <h2 className="bloco-passo__titulo" id="rf-dados">Dados da rota</h2>
            <CampoTexto id="rota-nome" name="nome" rotulo="Nome da rota" autoComplete="off" value={rf.nome} erro={c.nome}
              onChange={(e) => despachar({ t: 'campo', campo: 'nome', valor: e.target.value })} />
            <Select id="rota-tipo" name="tipo" rotulo="Tipo de coleta" placeholder="Escolha o tipo" opcoes={OPCOES_TIPO} value={rf.tipo} erro={c.tipo}
              dica="A linha no mapa usa a cor e o traço deste tipo." onChange={(e) => despachar({ t: 'tipo', valor: e.target.value as TipoColeta | '' })} />
          </section>

          <section className="bloco-passo" aria-labelledby="rf-quando">
            <h2 className="bloco-passo__titulo" id="rf-quando">Quando o caminhão passa</h2>
            <DiasSemana id="rota-dias" legenda="Dias da semana" valor={rf.dias} erro={c.dias} onMudar={(valor) => despachar({ t: 'dias', valor })} />
            <div className="admin-horas">
              <CampoTexto id="rota-inicio" name="inicio" type="time" rotulo="Início" value={rf.inicio}
                onChange={(e) => despachar({ t: 'campo', campo: 'inicio', valor: e.target.value })} />
              <CampoTexto id="rota-fim" name="fim" type="time" rotulo="Fim" value={rf.fim} erro={c.horas}
                onChange={(e) => despachar({ t: 'campo', campo: 'fim', valor: e.target.value })} />
            </div>
          </section>

          <section className="bloco-passo" aria-labelledby="rf-bairros">
            <h2 className="bloco-passo__titulo" id="rf-bairros">Bairros atendidos</h2>
            <fieldset className="admin-tipos" id="rota-bairros" tabIndex={-1}>
              <legend className="campo__rotulo">Marque os bairros por onde a rota passa.</legend>
              <div className="admin-tipos__lista admin-tipos__lista--bairros">
                {BAIRROS.map((b, i) => (
                  <Checkbox key={b} id={`rota-bairro-${i + 1}`} checked={rf.bairros.includes(b)}
                    onChange={(e) => despachar({ t: 'bairro', nome: b, marcado: e.target.checked })}>{b}</Checkbox>
                ))}
              </div>
              {c.bairros ? <ErroLinha texto={c.bairros} /> : null}
            </fieldset>
          </section>

          <div className="reporte__acoes">
            <Botao type="submit" variante="primario" icone="sucesso" carregando={salvar.isPending}>{editando ? 'Salvar alterações' : 'Cadastrar rota'}</Botao>
            <Link className="botao botao--secundario" to="/admin/rotas">Cancelar</Link>
          </div>
        </div>
      </form>
      {saida.dialogo}
    </>
  );
}
