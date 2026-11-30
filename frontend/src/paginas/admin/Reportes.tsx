/** Reportes enviados pela população, com filtros de situação e tipo na URL. Protótipo: linhas 3436–3473. */
import { useSearchParams } from 'react-router';
import { Alternancia, Botao, Carregando, Icone, MensagemErro, Select, Tabela } from '../../design-system';
import { useReportesAdmin } from '../../api/admin';
import { TIPOS_REPORTE } from '../../conteudo/cidade';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import type { StatusReporte } from '../../tipos/api';
import { plural } from '../../utils/formatar';
import { COLUNAS_REPORTES, escreverFiltrosReportes, lerFiltrosReportes, linhasReportes, type FiltrosReportesUrl } from './modelos';
import { TopoAdmin } from './partes';

type OpcaoStatus = StatusReporte | 'todos';
const OPCOES_STATUS: ReadonlyArray<{ valor: OpcaoStatus; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' }, { valor: 'ABERTO', rotulo: 'Abertos' }, { valor: 'RESOLVIDO', rotulo: 'Resolvidos' },
  { valor: 'DESCARTADO', rotulo: 'Descartados' },
];
const OPCOES_TIPO = TIPOS_REPORTE.map((t) => ({ valor: t.valor, rotulo: t.rotulo }));

export default function Reportes() {
  useTituloPagina('Reportes');
  const [params, setParams] = useSearchParams();
  const filtros = lerFiltrosReportes(params);
  const mudar = (p: Partial<FiltrosReportesUrl>) => setParams(escreverFiltrosReportes({ ...filtros, ...p }));
  const { data: reportes, isPending, isError, refetch } = useReportesAdmin(filtros);

  return (
    <>
      <TopoAdmin titulo="Reportes" texto="Problemas enviados pela população. Só a equipe vê esta lista: os reportes não aparecem no mapa público." />
      <div className="filtros-admin" role="search" aria-label="Filtrar reportes">
        <div className="filtros-admin__campo">
          <Alternancia rotulo="Situação" rotuloVisivel opcoes={OPCOES_STATUS} valor={filtros.status || 'todos'}
            onMudar={(v) => mudar({ status: v === 'todos' ? '' : v })} />
        </div>
        <div className="filtros-admin__campo">
          <Select id="reportes-tipo" rotulo="Tipo de problema" placeholder="Todos os tipos" opcoes={OPCOES_TIPO} value={filtros.tipo}
            onChange={(e) => mudar({ tipo: e.target.value as FiltrosReportesUrl['tipo'] })} />
        </div>
      </div>

      {isError ? (
        <MensagemErro titulo="Não foi possível carregar os reportes" onTentarDeNovo={() => void refetch()}>
          Pode ser a internet. Os reportes já enviados continuam salvos.
        </MensagemErro>
      ) : isPending ? (
        <Carregando texto="Carregando os reportes…" cartoes={3} />
      ) : (
        <>
          <p className="apoio" role="status">{plural(reportes.length, 'reporte', 'reportes')}, do mais recente para o mais antigo</p>
          {reportes.length === 0 ? (
            <div className="vazio vazio--esquerda">
              <div className="vazio__figura" aria-hidden="true"><Icone nome="megafone" tamanho={48} /></div>
              <h2 className="vazio__titulo">Nenhum reporte encontrado</h2>
              <p className="vazio__texto">Nenhum reporte combina com os filtros escolhidos.</p>
              <div className="acoes acoes--bloco"><Botao variante="secundario" onClick={() => setParams(new URLSearchParams())}>Limpar filtros</Botao></div>
            </div>
          ) : (
            <Tabela legenda="Reportes, do mais recente para o mais antigo" colunas={COLUNAS_REPORTES} linhas={linhasReportes(reportes)} />
          )}
        </>
      )}
    </>
  );
}
