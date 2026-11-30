/** Detalhe de um reporte da pessoa: tipo, status, descrição, linha do tempo, foto e local. Outro id → 404. */
import { Link, useParams } from 'react-router';
import { Aviso, Carregando, Icone, LinhaDoTempo, MensagemErro, SeloStatus } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { useReporte } from '../../api/reportes';
import { ErroApi } from '../../api/cliente';
import { tipoReporte } from '../../conteudo/cidade';
import { linkNoMapa } from '../../utils/geo';
import NaoEncontrada from '../publico/NaoEncontrada';
import MapaMiniSobDemanda from './MapaMiniSobDemanda';
import { FotoDoReporte } from './FotoDoReporte';
import { seloDoReporte, tempoDoReporte } from './modelos';

function Migalhas({ atual }: { atual: string }) {
  return (
    <nav className="migalhas" aria-label="Você está em">
      <ol><li><Link to="/">Início</Link></li><li><Link to="/meus-reportes">Meus reportes</Link></li><li><span aria-current="page">{atual}</span></li></ol>
    </nav>
  );
}

export default function DetalheReporte() {
  const { id } = useParams();
  const valido = !!id && /^\d+$/.test(id);
  const { data: r, isPending, isError, error, refetch } = useReporte(id);
  useTituloPagina(r ? `Reporte ${r.protocolo}` : 'Detalhe do reporte');

  if (!valido || (error instanceof ErroApi && error.status === 404)) return <NaoEncontrada />;
  if (isError) {
    return (
      <div className="conteudo reporte">
        <Migalhas atual="Reporte" />
        <MensagemErro titulo="Não foi possível carregar o reporte" onTentarDeNovo={() => void refetch()}>
          Pode ser a internet. O reporte continua salvo.
        </MensagemErro>
      </div>
    );
  }
  if (isPending) {
    return <div className="conteudo reporte"><Migalhas atual="Reporte" /><Carregando texto="Carregando o reporte…" cartoes={1} /></div>;
  }

  const tipo = tipoReporte(r.tipo);

  return (
    <div className="conteudo reporte">
      <Migalhas atual={r.protocolo} />
      <div className="detalhe__cabeca">
        <span className="detalhe__icone" aria-hidden="true"><Icone nome={tipo.icone} tamanho={32} /></span>
        <div className="pilha">
          <p className="protocolo-pequeno"><span className="so-leitor">Protocolo: </span>{r.protocolo}</p>
          <h1 className="titulo-secao">{tipo.rotulo}</h1>
          <div><SeloStatus status={seloDoReporte(r.status)} /></div>
        </div>
      </div>
      <div className="detalhe__grade">
        <div className="pilha pilha--4 detalhe__texto">
          <section className="pilha" aria-labelledby="detalhe-desc">
            <h2 className="subtitulo" id="detalhe-desc">O que foi relatado</h2>
            <p className="paragrafo">{r.descricao}</p>
          </section>
          <section className="pilha" aria-labelledby="detalhe-andamento">
            <h2 className="subtitulo" id="detalhe-andamento">Andamento</h2>
            <LinhaDoTempo itens={tempoDoReporte(r)} rotuloLista="Andamento do reporte" />
            {r.observacaoAdmin ? (
              <p className="paragrafo">{r.status === 'DESCARTADO' ? 'Motivo do descarte' : 'Resposta da prefeitura'}: {r.observacaoAdmin}</p>
            ) : null}
          </section>
          {r.fotoUrl ? <FotoDoReporte url={r.fotoUrl} protocolo={r.protocolo} idTitulo="detalhe-foto" /> : null}
        </div>
        <section className="pilha detalhe__mapa" aria-labelledby="detalhe-local">
          <h2 className="subtitulo" id="detalhe-local">Local</h2>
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
      <div className="acoes acoes--bloco"><Link className="botao botao--secundario" to="/meus-reportes">Voltar aos meus reportes</Link></div>
    </div>
  );
}
