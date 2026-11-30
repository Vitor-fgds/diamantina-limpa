/**
 * Novo ponto e edição: mapa com marcador, dados, tipos, horários por tipo (GrupoHorarios), acessibilidade e situação.
 * Erros só depois do primeiro "Salvar", no ResumoErros com links; os 422 do servidor entram no mesmo lugar.
 * Protótipo: linhas 3209–3304 (tela) e 3810–3830, 3993–4020, 4962–5003 (lógica).
 */
import { useReducer, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  Alternancia, Aviso, Botao, CampoTexto, Carregando, Checkbox, GrupoHorarios, MensagemErro, NOME_TIPO, ResumoErros, Select,
} from '../../design-system';
import { useSalvarPonto } from '../../api/admin';
import { ErroApi } from '../../api/cliente';
import { usePontos } from '../../api/publico';
import { useAvisos } from '../../avisos/useAvisos';
import { ACESSO } from '../../conteudo/cidade';
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import type { Acessibilidade, CodigoDia, Ponto } from '../../tipos/api';
import MapaMiniSobDemanda from '../cidadao/MapaMiniSobDemanda';
import BuscaEndereco from '../mapa/BuscaEndereco';
import { emDiamantina } from '../../utils/geo';
import { MENSAGEM_FALHA, pedirLocalizacao, type FalhaLocalizacao } from '../../utils/localizacao';
import NaoEncontradaAdmin from './NaoEncontradaAdmin';
import { BAIRRO_OUTRO, formularioPonto, nomesDeBairros, paraPontoRequest, redutorPonto, textoLocalPonto, validarPonto, type CamposPonto } from './modelos';
import { ErroLinha, MigalhasAdmin, TopoAdmin } from './partes';
import { NADA_PERDIDO } from './apoio';
import { useConfirmarSaida } from './useConfirmarSaida';

const OPCOES_ACESSO = (Object.keys(ACESSO) as Acessibilidade[]).map((k) => ({ valor: k, rotulo: ACESSO[k].titulo }));
const OPCOES_BAIRRO = [...nomesDeBairros().map((b) => ({ valor: b, rotulo: b })), { valor: BAIRRO_OUTRO, rotulo: 'Outro (não está na lista)' }];
const OPCOES_SITUACAO = [{ valor: 'ativo', rotulo: 'Ativo' }, { valor: 'inativo', rotulo: 'Inativo' }] as const;

export default function PontoForm() {
  const { id } = useParams();
  const novo = id === undefined;
  const { data: pontos, isPending, isError, refetch } = usePontos();
  useTituloPagina(novo ? 'Novo ponto de coleta' : 'Editar ponto de coleta');

  if (novo) return <Formulario ponto={null} />;
  if (!/^\d+$/.test(id)) return <NaoEncontradaAdmin />;
  const migalhas = <MigalhasAdmin lista="/admin/pontos" rotuloLista="Pontos de coleta" atual="Editar ponto de coleta" />;
  if (isError) {
    return <>{migalhas}<MensagemErro titulo="Não foi possível carregar o ponto" onTentarDeNovo={() => void refetch()}>{NADA_PERDIDO}</MensagemErro></>;
  }
  if (isPending) return <>{migalhas}<Carregando texto="Carregando o ponto…" cartoes={1} /></>;
  const ponto = pontos.find((p) => p.id === Number(id));
  return ponto ? <Formulario key={ponto.id} ponto={ponto} /> : <NaoEncontradaAdmin />;
}

function Formulario({ ponto }: { ponto: Ponto | null }) {
  const [pf, despachar] = useReducer(redutorPonto, ponto, formularioPonto);
  const [inicial] = useState(() => JSON.stringify(paraPontoRequest(formularioPonto(ponto))));
  const saida = useConfirmarSaida(JSON.stringify(paraPontoRequest(pf)) !== inicial);
  const [tentativa, setTentativa] = useState(0);
  const salvar = useSalvarPonto();
  const navegar = useNavigate();
  const { avisar } = useAvisos();
  const [centralizar, setCentralizar] = useState(0);
  const [geo, setGeo] = useState<'pedindo' | 'longe' | FalhaLocalizacao | null>(null);

  const usarMinhaLocalizacao = () => {
    setGeo('pedindo');
    void pedirLocalizacao().then((r) => {
      if (!r.ok) { setGeo(r.falha); return; }
      if (!emDiamantina(r.posicao)) { setGeo('longe'); return; }
      despachar({ t: 'local', ...r.posicao });
      setCentralizar((n) => n + 1);
      setGeo(null);
    });
  };

  const val = validarPonto(pf);
  const vis = tentativa > 0;
  const c: CamposPonto = vis ? val.campos : { grupos: {}, linhas: {} };
  const editando = pf.id !== null;
  const titulo = editando ? 'Editar ponto de coleta' : 'Novo ponto de coleta';
  const marcados = ORDEM_TIPOS.filter((t) => pf.tipos[t]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (salvar.isPending) return;
    if (!val.ok) { setTentativa((n) => n + 1); return; }
    const dados = paraPontoRequest(pf);
    salvar.mutate({ id: pf.id, dados }, {
      onSuccess: () => {
        saida.liberar();
        void navegar('/admin/pontos');
        avisar('sucesso', `${editando ? 'ponto atualizado. ' : 'ponto cadastrado. '}${dados.ativo
          ? 'A mudança já aparece no mapa público.'
          : 'Ele está inativo e aparece como inativo no mapa público.'}`);
      },
      onError: (erro) => {
        if (erro instanceof ErroApi && erro.status === 422 && Object.keys(erro.errors).length) {
          despachar({ t: 'servidor', erros: erro.errors });
          setTentativa((n) => n + 1);
        } else avisar('erro', erro.message || 'não foi possível salvar o ponto. Tente de novo.');
      },
    });
  };

  return (
    <>
      <MigalhasAdmin lista="/admin/pontos" rotuloLista="Pontos de coleta" atual={titulo} />
      <TopoAdmin titulo={titulo} texto={ponto?.nome ?? 'Preencha o local, os tipos de coleta e os horários.'} />
      {vis ? <ResumoErros erros={val.lista} tentativa={tentativa} /> : null}

      <form className="admin-form" onSubmit={enviar} noValidate aria-label={titulo}>
        <section className="bloco-passo admin-form__mapa" aria-labelledby="pf-local">
          <h2 className="bloco-passo__titulo" id="pf-local">Onde fica o ponto?</h2>
          <p className="paragrafo" id="pf-dica-mapa">Toque no mapa para posicionar o marcador. Depois, arraste ou use as setas do teclado para ajustar.</p>
          <BuscaEndereco rotulo="Buscar o endereço no mapa" dica="Leva o marcador até o lugar. Endereço e bairro continuam por sua conta."
            onEscolher={(e) => { despachar({ t: 'local', lat: e.lat, lng: e.lng }); setCentralizar((n) => n + 1); setGeo(null); }} />
          <MapaMiniSobDemanda
            modo="editar"
            posicao={pf}
            zoom={pf.posOk ? 17 : 15}
            icone="local"
            rotuloPin="Marcador do ponto de coleta. Arraste, ou use as setas do teclado para mover."
            centralizar={centralizar}
            onMover={(p) => despachar({ t: 'local', ...p })}
            envolver={(mapa) => (
              <div className="mapa-mini" id="ponto-mapa" tabIndex={-1} role="group" aria-label="Mapa para marcar o local do ponto" aria-describedby="pf-dica-mapa">{mapa}</div>
            )}
            reserva={<Aviso estado="aviso">o mapa não carregou. Você ainda pode preencher os outros campos, mas o local precisa ser marcado no mapa.</Aviso>}
          />
          <p className="local-texto" aria-live="polite">{textoLocalPonto(pf)}</p>
          <div className="acoes acoes--bloco">
            <Botao variante="secundario" icone="alvo" onClick={usarMinhaLocalizacao} disabled={geo === 'pedindo'}>Usar minha localização</Botao>
          </div>
          {geo === 'pedindo' ? <Aviso estado="info">o navegador vai pedir para usar a sua localização. Toque em “Permitir”.</Aviso> : null}
          {geo === 'longe' ? <Aviso estado="aviso">você parece estar longe de Diamantina. Marque o local do ponto no mapa.</Aviso> : null}
          {geo && geo in MENSAGEM_FALHA ? <Aviso estado="aviso">{MENSAGEM_FALHA[geo as FalhaLocalizacao]} Se preferir, marque o local no mapa.</Aviso> : null}
          {c.local ? <ErroLinha texto={c.local} /> : null}
        </section>

        <div className="admin-form__campos">
          <section className="bloco-passo" aria-labelledby="pf-dados">
            <h2 className="bloco-passo__titulo" id="pf-dados">Dados do ponto</h2>
            <CampoTexto id="ponto-nome" name="nome" rotulo="Nome do ponto" autoComplete="off" value={pf.nome} erro={c.nome}
              onChange={(e) => despachar({ t: 'campo', campo: 'nome', valor: e.target.value })} />
            <CampoTexto id="ponto-endereco" name="endereco" rotulo="Endereço" autoComplete="off" dica="Rua e número, como no endereço público."
              value={pf.endereco} erro={c.endereco} onChange={(e) => despachar({ t: 'campo', campo: 'endereco', valor: e.target.value })} />
            <Select id="ponto-bairro" name="bairro" rotulo="Bairro" placeholder="Escolha o bairro" opcoes={OPCOES_BAIRRO} value={pf.bairro} erro={c.bairro}
              onChange={(e) => despachar({ t: 'campo', campo: 'bairro', valor: e.target.value })} />
            {pf.bairro === BAIRRO_OUTRO ? (
              <CampoTexto id="ponto-bairro-outro" name="bairroOutro" rotulo="Nome do bairro" opcional autoComplete="off" maxLength={80}
                dica="Se não souber, deixe em branco: o mapa mostra “Outro”." value={pf.bairroOutro}
                onChange={(e) => despachar({ t: 'campo', campo: 'bairroOutro', valor: e.target.value })} />
            ) : null}
          </section>

          <section className="bloco-passo" aria-labelledby="pf-tipos">
            <h2 className="bloco-passo__titulo" id="pf-tipos">Tipos de coleta</h2>
            <fieldset className="admin-tipos" id="ponto-tipos" tabIndex={-1}>
              <legend className="campo__rotulo">O que este ponto recebe? Marque pelo menos um.</legend>
              <div className="admin-tipos__lista">
                {ORDEM_TIPOS.map((t) => (
                  <Checkbox key={t} id={`ponto-tipo-${t}`} checked={pf.tipos[t]} onChange={(e) => despachar({ t: 'tipo', tipo: t, marcado: e.target.checked })}>
                    {NOME_TIPO[t]}
                  </Checkbox>
                ))}
              </div>
              {c.tipos ? <ErroLinha texto={c.tipos} /> : null}
            </fieldset>
          </section>

          <section className="bloco-passo" aria-labelledby="pf-horarios">
            <h2 className="bloco-passo__titulo" id="pf-horarios">Horários por tipo</h2>
            {marcados.length === 0 ? <p className="paragrafo">Marque os tipos de coleta acima para informar os horários de cada um.</p> : null}
            {marcados.map((t) => (
              <GrupoHorarios
                key={t}
                tipo={t}
                id={`horarios-${t}`}
                erro={c.grupos[t]}
                linhas={pf.horarios.filter((h) => h.tipo === t).map((h) => ({ ...h, erro: c.linhas[h.id] }))}
                onMudar={(linha, campo, valor) => despachar({ t: 'horario', linha, campo, valor: valor as CodigoDia[] | string })}
                onAdicionar={() => despachar({ t: 'adicionar', tipo: t })}
                onRemover={(linha) => despachar({ t: 'remover', linha })}
              />
            ))}
          </section>

          <section className="bloco-passo" aria-labelledby="pf-acesso">
            <h2 className="bloco-passo__titulo" id="pf-acesso">Acessibilidade e situação</h2>
            <Select id="ponto-acess" name="acessibilidade" rotulo="Como é chegar até o ponto" dica={ACESSO[pf.acess].texto} opcoes={OPCOES_ACESSO}
              value={pf.acess} erro={c.acess} onChange={(e) => despachar({ t: 'acess', valor: e.target.value as Acessibilidade })} />
            <Alternancia rotulo="Situação do ponto" rotuloVisivel opcoes={OPCOES_SITUACAO} valor={pf.ativo ? 'ativo' : 'inativo'}
              onMudar={(v) => despachar({ t: 'ativo', valor: v === 'ativo' })} />
            <p className="campo__dica">Um ponto inativo continua cadastrado, mas aparece como inativo no mapa público.</p>
          </section>

          <div className="reporte__acoes">
            <Botao type="submit" variante="primario" icone="sucesso" carregando={salvar.isPending}>{editando ? 'Salvar alterações' : 'Cadastrar ponto'}</Botao>
            <Link className="botao botao--secundario" to="/admin/pontos">Cancelar</Link>
          </div>
        </div>
      </form>
      {saida.dialogo}
    </>
  );
}
