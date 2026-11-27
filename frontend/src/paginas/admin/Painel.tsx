/** Painel do administrador: contadores e os 5 reportes abertos mais recentes. Protótipo: linhas 3120–3164. */
import { Link } from 'react-router';
import { Carregando, Contador, ItemReporte, MensagemErro } from '../../design-system';
import { usePainel } from '../../api/admin';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { contadoresPainel, itemReporte } from './modelos';
import { LinkNovo, TopoAdmin } from './partes';
import { NADA_PERDIDO } from './apoio';

export default function Painel() {
  useTituloPagina('Painel');
  const { data, isPending, isError, refetch } = usePainel();

  return (
    <>
      <TopoAdmin titulo="Painel" texto="Um resumo do que está cadastrado e do que a equipe precisa resolver.">
        <LinkNovo para="/admin/pontos/novo">Novo ponto</LinkNovo>
        <LinkNovo para="/admin/rotas/nova">Nova rota</LinkNovo>
      </TopoAdmin>
      {isError ? (
        <MensagemErro titulo="Não foi possível carregar o painel" onTentarDeNovo={() => void refetch()}>{NADA_PERDIDO}</MensagemErro>
      ) : isPending ? (
        <Carregando texto="Carregando o painel…" cartoes={3} />
      ) : (
        <>
          <ul className="admin-contadores" aria-label="Resumo">
            {contadoresPainel(data).map((k) => <li key={k.rotulo}><Contador {...k} /></li>)}
          </ul>
          <section className="admin-secao" aria-labelledby="painel-recentes">
            <div className="admin-secao__topo">
              <h2 className="subtitulo" id="painel-recentes">Reportes abertos mais recentes</h2>
              <Link className="admin-secao__ver" to="/admin/reportes?status=ABERTO">Ver todos os reportes abertos</Link>
            </div>
            {data.ultimosAbertos.length === 0 ? (
              <p className="paragrafo">Nenhum reporte aberto. A equipe está em dia.</p>
            ) : (
              <ul className="lista-reportes" aria-label={`Os ${data.ultimosAbertos.length} reportes abertos mais recentes`}>
                {data.ultimosAbertos.map((r) => <li key={r.id}><ItemReporte {...itemReporte(r)} /></li>)}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
