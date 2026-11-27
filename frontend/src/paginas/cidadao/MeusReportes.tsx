/** Meus reportes: só os da pessoa, do mais recente para o mais antigo. Protótipo: tela 2993. */
import { Link } from 'react-router';
import { Carregando, Icone, ItemReporte, MensagemErro } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { useMeusReportes } from '../../api/reportes';
import { tipoReporte } from '../../conteudo/cidade';
import { formatarDataLonga } from '../../utils/formatar';
import { resumoReportes } from './modelos';

function BotaoReportar() {
  return <Link className="botao botao--primario" to="/reportar"><Icone nome="megafone" />Reportar problema</Link>;
}

export default function MeusReportes() {
  useTituloPagina('Meus reportes');
  const { data: reportes, isPending, isError, refetch } = useMeusReportes();
  const temLista = !!reportes && reportes.length > 0;

  return (
    <div className="conteudo reporte">
      <nav className="migalhas" aria-label="Você está em">
        <ol><li><Link to="/">Início</Link></li><li><span aria-current="page">Meus reportes</span></li></ol>
      </nav>
      <div className="meus__topo">
        <div className="pilha">
          <h1 className="titulo-secao">Meus reportes</h1>
          <p className="paragrafo">Só você vê estes reportes: eles não aparecem no mapa público.</p>
          {temLista ? <p className="apoio">{resumoReportes(reportes)}</p> : null}
        </div>
        <BotaoReportar />
      </div>
      {isPending ? <Carregando texto="Carregando os seus reportes…" cartoes={3} /> : null}
      {isError ? (
        <MensagemErro titulo="Não foi possível carregar os seus reportes" onTentarDeNovo={() => void refetch()}>
          Pode ser a internet. Os reportes já enviados continuam salvos.
        </MensagemErro>
      ) : null}
      {reportes && reportes.length === 0 ? (
        <div className="vazio vazio--esquerda">
          <div className="vazio__figura" aria-hidden="true"><Icone nome="megafone" tamanho={48} /></div>
          <h2 className="vazio__titulo">Você ainda não fez nenhum reporte</h2>
          <p className="vazio__texto">Viu lixo acumulado, lixeira quebrada ou descarte irregular? Conte para a prefeitura. Leva um minuto.</p>
          <div className="acoes acoes--bloco"><BotaoReportar /></div>
        </div>
      ) : null}
      {temLista ? (
        <ul className="lista-reportes" aria-label="Seus reportes, do mais recente para o mais antigo">
          {reportes.map((r) => {
            const t = tipoReporte(r.tipo);
            return (
              <li key={r.id}>
                <ItemReporte href={`/meus-reportes/${r.id}`} protocolo={r.protocolo} tipo={t.rotulo} icone={t.icone}
                  data={formatarDataLonga(r.criadoEm)} status={r.status === 'RESOLVIDO' ? 'resolvido' : 'aberto'} miniatura={r.fotoUrl} />
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
