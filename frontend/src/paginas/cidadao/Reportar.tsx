/**
 * Reportar problema: etapas no celular (Local, Tipo, Descrição, Foto) e página única no computador.
 * O que foi digitado fica no formulário ao ir e voltar entre as etapas. Protótipo: tela 2874, lógica 4885–5110.
 */
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router';
import { Aviso, AreaTexto, Botao, CampoFoto, Etapas, Icone, OpcoesCartao } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { COMPUTADOR, useMediaQuery } from '../../hooks/useMediaQuery';
import { useAvisos } from '../../avisos/useAvisos';
import { useEnviarReporte } from '../../api/reportes';
import { ErroApi } from '../../api/cliente';
import { CENTRO, TIPOS_REPORTE, tipoReporte } from '../../conteudo/cidade';
import { bairroMaisProximo, emDiamantina, type Coordenada } from '../../utils/geo';
import { DESCRICAO_MAX, validarFoto } from '../../utils/validar';
import { formatarTamanho } from '../../utils/formatar';
import type { Reporte, TipoReporte } from '../../tipos/api';
import { CAMPO_DA_ETAPA, esquemaReporte, localDaUrl, type DadosReporte } from './esquemas';
import MapaMiniSobDemanda from './MapaMiniSobDemanda';

const ETAPAS = ['Local', 'Tipo', 'Descrição', 'Foto'] as const;
const OPCOES_TIPO = TIPOS_REPORTE.map((t) => ({ valor: t.valor, rotulo: t.rotulo, descricao: t.descricao, icone: t.icone }));
const EXTENSAO: Record<string, string> = { 'image/png': 'PNG', 'image/webp': 'WebP' };

type EstadoGeo = 'pedindo' | 'negada' | 'longe' | 'ok' | null;
interface Foto { arquivo: File; url: string; nome: string; detalhe: string }

/** Etapa (1–3) de cada campo, para voltar à etapa certa quando o servidor recusa. */
const ETAPA_DO_CAMPO: Record<string, number> = { local: 1, lat: 1, lng: 1, tipo: 2, descricao: 3 };

export default function Reportar() {
  useTituloPagina('Reportar problema');
  const [params] = useSearchParams();
  const computador = useMediaQuery(COMPUTADOR);
  const { avisar } = useAvisos();
  const enviar = useEnviarReporte();

  const [passo, setPasso] = useState(1);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [erroFoto, setErroFoto] = useState('');
  const [geo, setGeo] = useState<EstadoGeo>(null);
  const [centralizar, setCentralizar] = useState(0);
  const [enviado, setEnviado] = useState<Reporte | null>(null);

  const { control, handleSubmit, setValue, trigger, clearErrors, setError, formState: { errors, isSubmitted } } = useForm<DadosReporte>({
    resolver: zodResolver(esquemaReporte),
    defaultValues: { local: localDaUrl(params), tipo: '', descricao: '' },
  });
  const local = useWatch({ control, name: 'local' });

  // ---------- foco ao trocar de etapa e no sucesso ----------
  const passoAntes = useRef(passo);
  useEffect(() => {
    if (passoAntes.current === passo) return;
    passoAntes.current = passo;
    const titulo = document.getElementById(`reporte-titulo-${passo}`);
    titulo?.focus({ preventScroll: true });
    titulo?.scrollIntoView?.({ block: 'start' });
  }, [passo]);
  useEffect(() => {
    if (!enviado) return;
    window.scrollTo?.(0, 0);
    document.getElementById('titulo-sucesso')?.focus({ preventScroll: true });
  }, [enviado]);

  // ---------- foto (a URL de prévia é liberada ao trocar, remover ou sair) ----------
  const urlFoto = useRef<string | null>(null);
  useEffect(() => () => { if (urlFoto.current) URL.revokeObjectURL(urlFoto.current); }, []);
  const trocarFoto = (nova: Foto | null) => {
    if (urlFoto.current) URL.revokeObjectURL(urlFoto.current);
    urlFoto.current = nova?.url ?? null;
    setFoto(nova);
  };
  const escolherFoto = (arquivo: File) => {
    const erro = validarFoto(arquivo);
    if (erro) { setErroFoto(erro); return; }
    setErroFoto('');
    trocarFoto({
      arquivo, url: URL.createObjectURL(arquivo), nome: arquivo.name,
      detalhe: `${EXTENSAO[arquivo.type] ?? 'JPG'} · ${formatarTamanho(arquivo.size)}`,
    });
  };

  // ---------- local ----------
  const definirLocal = (c: Coordenada, origem: EstadoGeo = null) => {
    setValue('local', { lat: c.lat, lng: c.lng }, { shouldValidate: !!errors.local });
    setGeo(origem);
  };
  const usarMinhaLocalizacao = () => {
    if (!navigator.geolocation) { setGeo('negada'); return; }
    setGeo('pedindo');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const aqui = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!emDiamantina(aqui)) { setGeo('longe'); return; }
        definirLocal(aqui, 'ok');
        setCentralizar((n) => n + 1);
      },
      () => setGeo('negada'),
      { timeout: 10000, maximumAge: 60000 },
    );
  };

  // ---------- avançar e enviar ----------
  const aoValidar = (dados: DadosReporte) => {
    if (!dados.local || !dados.tipo) return;
    enviar.mutate(
      { dados: { tipo: dados.tipo, descricao: dados.descricao.trim(), lat: dados.local.lat, lng: dados.local.lng }, foto: foto?.arquivo ?? null },
      {
        onSuccess: (novo) => { trocarFoto(null); setEnviado(novo); },
        onError: (e) => {
          if (!(e instanceof ErroApi)) { avisar('erro', 'não foi possível enviar o reporte. Tente de novo.'); return; }
          if (e.status === 413 || e.status === 415) { setErroFoto(e.detail ?? 'escolha outra foto.'); setPasso(4); return; }
          const campos = Object.entries(e.errors).filter(([c]) => c in ETAPA_DO_CAMPO);
          for (const [c, msg] of campos) setError(c === 'lat' || c === 'lng' ? 'local' : (c as 'tipo' | 'descricao' | 'local'), { message: msg });
          if (campos.length) { setPasso(Math.min(...campos.map(([c]) => ETAPA_DO_CAMPO[c]))); return; }
          avisar('erro', e.detail ?? 'não foi possível enviar o reporte. Tente de novo.');
        },
      },
    );
  };

  const avancar = async () => {
    if (enviar.isPending) return;
    if (computador || passo === 4) { await handleSubmit(aoValidar)(); return; }
    if (!(await trigger(CAMPO_DA_ETAPA[passo - 1]))) return;
    clearErrors();
    setPasso(passo + 1);
  };
  const voltar = () => { clearErrors(); setPasso((p) => Math.max(1, p - 1)); };

  // ---------- sucesso ----------
  if (enviado) {
    return (
      <div className="conteudo reporte">
        <Migalhas />
        <div className="sucesso" role="status">
          <div className="vazio__figura sucesso__figura" aria-hidden="true"><Icone nome="sucesso" tamanho={48} /></div>
          <p className="rotulo">Reporte enviado</p>
          <h1 className="titulo-secao" id="titulo-sucesso" tabIndex={-1}>Recebemos o seu reporte</h1>
          <p className="paragrafo">A equipe da prefeitura vai analisar. Guarde o número do protocolo para acompanhar.</p>
          <p className="protocolo-grande"><span className="so-leitor">Protocolo: </span>{enviado.protocolo}</p>
          <p className="apoio">{tipoReporte(enviado.tipo).rotulo}. Só você vê este reporte: ele não aparece no mapa público.</p>
          <div className="acoes acoes--bloco">
            <Link className="botao botao--primario" to="/meus-reportes"><Icone nome="megafone" />Meus reportes</Link>
            <Link className="botao botao--secundario" to={`/meus-reportes/${enviado.id}`}>Ver este reporte</Link>
            <Link className="botao botao--secundario" to="/mapa"><Icone nome="mapa" />Voltar ao mapa</Link>
          </div>
        </div>
      </div>
    );
  }

  const mostra = (n: number) => computador || passo === n;
  const ultimo = computador || passo === 4;
  const temResumoErro = computador && isSubmitted && Object.keys(errors).length > 0;
  const posicao = local ?? CENTRO;

  return (
    <div className="conteudo reporte">
      <Migalhas />
      <div className="pilha pilha--4">
        <h1 className="titulo-secao">Reportar problema</h1>
        <p className="paragrafo">Conte o que você viu. Só você vê o seu reporte: ele não aparece no mapa público.</p>
        {!computador ? <Etapas atual={passo} rotulos={ETAPAS} rotuloLista="Etapas do reporte" /> : null}
        {temResumoErro ? <Aviso estado="erro">falta preencher os campos marcados abaixo.</Aviso> : null}
      </div>

      <form className="reporte__grade" onSubmit={(e) => { e.preventDefault(); void avancar(); }} noValidate aria-label="Reportar problema">
        {mostra(1) ? (
          <section className="bloco-passo bloco-passo--local" aria-labelledby="reporte-titulo-1">
            <h2 className="bloco-passo__titulo" id="reporte-titulo-1" tabIndex={-1}><span className="bloco-passo__num" aria-hidden="true">1</span>Onde fica o problema?</h2>
            <p className="paragrafo" id="dica-local">Arraste o marcador até o local, ou toque no mapa. Também dá para usar a sua localização.</p>
            <MapaMiniSobDemanda
              modo="editar"
              posicao={posicao}
              zoom={local ? 17 : 15}
              onMover={(c) => definirLocal(c)}
              rotuloPin="Marcador do local do problema. Arraste, ou use as setas do teclado para mover."
              centralizar={centralizar}
              envolver={(mapa) => (
                <div className="mapa-mini" role="group" aria-label="Mapa para marcar o local do problema" aria-describedby="dica-local">{mapa}</div>
              )}
              reserva={<Aviso estado="aviso">o mapa não carregou. Use o botão “Usar minha localização” para marcar o local.</Aviso>}
            />
            <p className="local-texto" aria-live="polite">
              {local ? `Local escolhido: perto de ${bairroMaisProximo(local)}.` : 'Local ainda não escolhido. Arraste o marcador ou toque no mapa.'}
            </p>
            <div className="acoes acoes--bloco">
              <Botao variante="secundario" icone="alvo" onClick={usarMinhaLocalizacao}>Usar minha localização</Botao>
            </div>
            {geo === 'pedindo' ? <Aviso estado="info">o navegador vai pedir para usar a sua localização. Toque em “Permitir”.</Aviso> : null}
            {geo === 'negada' ? <Aviso estado="aviso">sem permissão para usar a sua localização. Marque o local no mapa.</Aviso> : null}
            {geo === 'longe' ? <Aviso estado="info">você parece estar longe de Diamantina. Marque o local do problema no mapa.</Aviso> : null}
            {geo === 'ok' ? <Aviso estado="sucesso">o marcador foi para a sua localização. Se precisar, arraste para ajustar.</Aviso> : null}
            {errors.local?.message ? (
              <p className="campo__erro" role="alert"><Icone nome="erro" /><span>Erro: {errors.local.message}</span></p>
            ) : null}
          </section>
        ) : null}

        {mostra(2) ? (
          <section className="bloco-passo" aria-labelledby="reporte-titulo-2">
            <h2 className="bloco-passo__titulo" id="reporte-titulo-2" tabIndex={-1}><span className="bloco-passo__num" aria-hidden="true">2</span>Qual é o problema?</h2>
            <Controller control={control} name="tipo" render={({ field }) => (
              <OpcoesCartao nome="tipo-reporte" legenda="Escolha uma opção" opcoes={OPCOES_TIPO} valor={field.value}
                erro={errors.tipo?.message} onMudar={(v) => { field.onChange(v as TipoReporte); if (errors.tipo) void trigger('tipo'); }} />
            )} />
          </section>
        ) : null}

        {mostra(3) ? (
          <section className="bloco-passo" aria-labelledby="reporte-titulo-3">
            <h2 className="bloco-passo__titulo" id="reporte-titulo-3" tabIndex={-1}><span className="bloco-passo__num" aria-hidden="true">3</span>Descreva o que aconteceu</h2>
            <Controller control={control} name="descricao" render={({ field }) => (
              <AreaTexto id="reporte-descricao" rotulo="Descrição" dica="Diga o que você viu e um ponto de referência perto." rows={5}
                maxLength={DESCRICAO_MAX} contador erro={errors.descricao?.message}
                name={field.name} value={field.value} onBlur={field.onBlur}
                onChange={(e) => { field.onChange(e.target.value.slice(0, DESCRICAO_MAX)); if (errors.descricao) void trigger('descricao'); }} />
            )} />
          </section>
        ) : null}

        {mostra(4) ? (
          <section className="bloco-passo" aria-labelledby="reporte-titulo-4">
            <h2 className="bloco-passo__titulo" id="reporte-titulo-4" tabIndex={-1}><span className="bloco-passo__num" aria-hidden="true">4</span>Uma foto ajuda</h2>
            <CampoFoto id="reporte-foto" rotulo="Foto do problema" opcional dica="JPG, PNG ou WebP, até 5 MB."
              previa={foto} erro={erroFoto || undefined} onEscolher={escolherFoto}
              onRemover={() => { trocarFoto(null); setErroFoto(''); }} />
          </section>
        ) : null}

        <div className="reporte__acoes">
          {!computador && passo > 1 ? <Botao variante="secundario" onClick={voltar}>Voltar</Botao> : null}
          <Botao type="submit" variante="primario" icone={ultimo ? 'megafone' : 'seta'} carregando={enviar.isPending}>
            {ultimo ? 'Enviar reporte' : 'Continuar'}
          </Botao>
        </div>
      </form>
    </div>
  );
}

function Migalhas() {
  return (
    <nav className="migalhas" aria-label="Você está em">
      <ol><li><Link to="/">Início</Link></li><li><span aria-current="page">Reportar problema</span></li></ol>
    </nav>
  );
}
