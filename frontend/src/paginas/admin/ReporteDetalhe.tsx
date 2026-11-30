/** Detalhe do reporte para o administrador: autor, foto, mapa, andamento e "Marcar como resolvido". Protótipo: linhas 3475–3551. */
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Aviso, Botao, Carregando, Dialogo, Icone, LinhaDoTempo, MensagemErro, SeloStatus } from '../../design-system';
import { useDescartarReporte, useReporteAdmin, useResolverReporte } from '../../api/admin';
import { ErroApi } from '../../api/cliente';
import { useAvisos } from '../../avisos/useAvisos';
import { tipoReporte } from '../../conteudo/cidade';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { linkNoMapa } from '../../utils/geo';
import MapaMiniSobDemanda from '../cidadao/MapaMiniSobDemanda';
import { FotoDoReporte } from '../cidadao/FotoDoReporte';
import { seloDoReporte, tempoDoReporte } from '../cidadao/modelos';
import NaoEncontradaAdmin from './NaoEncontradaAdmin';
import { MigalhasAdmin } from './partes';
import { focarDepois } from './apoio';

export default function ReporteDetalhe() {
  const { id } = useParams();
  const valido = !!id && /^\d+$/.test(id);
  const { data: r, isPending, isError, error, refetch } = useReporteAdmin(id);
  const resolver = useResolverReporte();
  const { avisar } = useAvisos();
  const descartar = useDescartarReporte();
  const [dialogo, setDialogo] = useState<'resolver' | 'descartar' | null>(null);
  const [obs, setObs] = useState('');
  const [erroMotivo, setErroMotivo] = useState('');
  useTituloPagina(r ? `Reporte ${r.protocolo}` : 'Reporte');

  if (!valido || (error instanceof ErroApi && error.status === 404)) return <NaoEncontradaAdmin />;
  if (isError) {
    return (
      <>
        <MigalhasAdmin lista="/admin/reportes" rotuloLista="Reportes" atual="Reporte" />
        <MensagemErro titulo="Não foi possível carregar o reporte" onTentarDeNovo={() => void refetch()}>Pode ser a internet. O reporte continua salvo.</MensagemErro>
      </>
    );
  }
  if (isPending) {
    return <><MigalhasAdmin lista="/admin/reportes" rotuloLista="Reportes" atual="Reporte" /><Carregando texto="Carregando o reporte…" cartoes={1} /></>;
  }

  const tipo = tipoReporte(r.tipo);
  const aberto = r.status === 'ABERTO';

  const abrir = (qual: 'resolver' | 'descartar') => { setObs(''); setErroMotivo(''); setDialogo(qual); };
  const conflito = (e: Error, acao: string) => {
    avisar('erro', e instanceof ErroApi && e.status === 409 ? e.message : e.message || `não foi possível ${acao} o reporte. Tente de novo.`);
    void refetch();
  };

  const confirmar = () => {
    resolver.mutate({ id: r.id, observacao: obs }, {
      onSuccess: () => { focarDepois(); avisar('sucesso', 'reporte marcado como resolvido. A pessoa que o enviou verá a mudança em Meus reportes.'); },
      onError: (e) => conflito(e, 'resolver'),
    });
    setDialogo(null);
  };

  const confirmarDescarte = () => {
    if (!obs.trim()) { setErroMotivo('escreva o motivo do descarte.'); return; }
    descartar.mutate({ id: r.id, motivo: obs }, {
      onSuccess: () => { focarDepois(); avisar('sucesso', 'reporte descartado. Ele saiu da lista principal e a foto foi apagada.'); },
      onError: (e) => conflito(e, 'descartar'),
    });
    setDialogo(null);
  };

  return (
    <>
      <MigalhasAdmin lista="/admin/reportes" rotuloLista="Reportes" atual={r.protocolo} />
      <div className="detalhe__cabeca">
        <span className="detalhe__icone" aria-hidden="true"><Icone nome={tipo.icone} tamanho={32} /></span>
        <div className="pilha">
          <p className="protocolo-pequeno"><span className="so-leitor">Protocolo: </span>{r.protocolo}</p>
          <h1 className="titulo-secao">{tipo.rotulo}</h1>
          <div><SeloStatus status={seloDoReporte(r.status)} /></div>
        </div>
      </div>
      {aberto ? (
        <div className="acoes">
          <Botao variante="primario" icone="sucesso" carregando={resolver.isPending} onClick={() => abrir('resolver')}>Marcar como resolvido</Botao>
          <Botao variante="perigo" icone="excluir" carregando={descartar.isPending} onClick={() => abrir('descartar')}>Descartar (falso ou golpe)</Botao>
        </div>
      ) : null}
      <div className="detalhe__grade">
        <div className="pilha pilha--4 detalhe__texto">
          <section className="pilha" aria-labelledby="ar-desc">
            <h2 className="subtitulo" id="ar-desc">O que foi relatado</h2>
            <p className="paragrafo">{r.descricao}</p>
          </section>
          {r.fotoUrl ? <FotoDoReporte url={r.fotoUrl} protocolo={r.protocolo} idTitulo="ar-foto" /> : null}
          <section className="pilha" aria-labelledby="ar-andamento">
            <h2 className="subtitulo" id="ar-andamento">Andamento</h2>
            <LinhaDoTempo itens={tempoDoReporte(r)} rotuloLista="Andamento do reporte" />
            {r.observacaoAdmin ? (
              <div className="admin-obs"><p className="rotulo">{r.status === 'DESCARTADO' ? 'Motivo do descarte' : 'Observação da equipe'}</p><p className="paragrafo">{r.observacaoAdmin}</p></div>
            ) : null}
          </section>
        </div>
        <div className="pilha pilha--4 detalhe__mapa">
          <section className="pilha" aria-labelledby="ar-autor">
            <h2 className="subtitulo" id="ar-autor">Quem reportou</h2>
            <dl className="admin-autor">
              <div><dt>Nome</dt><dd>{r.autor.nome}</dd></div>
              <div><dt>E-mail</dt><dd>{r.autor.email ? <a href={`mailto:${r.autor.email}`}>{r.autor.email}</a> : null}</dd></div>
            </dl>
            <p className="apoio">Só o administrador vê o nome e o e-mail de quem reporta.</p>
          </section>
          <section className="pilha" aria-labelledby="ar-local">
            <h2 className="subtitulo" id="ar-local">Local</h2>
            <p className="apoio">
              <a href={linkNoMapa(r)} target="_blank" rel="noopener noreferrer">Abrir o local no OpenStreetMap<span className="so-leitor"> (abre em outra aba)</span></a>
            </p>
            <MapaMiniSobDemanda
              modo="ver"
              posicao={r}
              zoom={17}
              envolver={(mapa) => (
                <div className="mapa-mini mapa-mini--ver" role="img" aria-label="Mapa com o local do reporte.">{mapa}</div>
              )}
              reserva={<Aviso estado="aviso">o mapa não carregou. Use o link “Abrir o local no OpenStreetMap” para ver onde fica.</Aviso>}
            />
          </section>
        </div>
      </div>
      <div className="acoes acoes--bloco"><Link className="botao botao--secundario" to="/admin/reportes">Voltar aos reportes</Link></div>

      <Dialogo
        aberto={dialogo === 'resolver'}
        titulo={`Marcar o reporte ${r.protocolo} como resolvido?`}
        confirmar="Marcar como resolvido"
        perigo={false}
        campo={{ rotulo: 'Observação', dica: 'A pessoa que enviou o reporte vê esta resposta em Meus reportes.', valor: obs, maxLength: 500, onMudar: setObs }}
        onCancelar={() => setDialogo(null)}
        onConfirmar={confirmar}
      >
        O reporte passa a constar como resolvido, e a pessoa que o enviou vê a mudança em Meus reportes.
      </Dialogo>
      <Dialogo
        aberto={dialogo === 'descartar'}
        titulo={`Descartar o reporte ${r.protocolo}?`}
        confirmar="Descartar reporte"
        campo={{
          rotulo: 'Motivo do descarte', obrigatorio: true, erro: erroMotivo, valor: obs, maxLength: 500,
          dica: 'Ex.: foto de outra cidade, golpe, informação falsa. A pessoa que enviou vê este motivo.',
          onMudar: (v) => { setObs(v); if (v.trim()) setErroMotivo(''); },
        }}
        onCancelar={() => setDialogo(null)}
        onConfirmar={confirmarDescarte}
      >
        Use para reportes falsos, golpes ou fake news. Ele sai da lista principal (fica em “Descartados”), a foto é apagada e não dá para desfazer.
      </Dialogo>
    </>
  );
}
