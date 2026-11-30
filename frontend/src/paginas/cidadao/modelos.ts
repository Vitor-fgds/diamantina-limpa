/** Dados prontos para as telas de reportes do cidadão (funções puras, com testes). */
import type { ItemTempo } from '../../design-system';
import type { Reporte, StatusReporte } from '../../tipos/api';
import { formatarDataHora, plural } from '../../utils/formatar';

/** Selo do status (ABERTO → aberto...). */
export function seloDoReporte(status: StatusReporte): 'aberto' | 'resolvido' | 'descartado' {
  return status === 'RESOLVIDO' ? 'resolvido' : status === 'DESCARTADO' ? 'descartado' : 'aberto';
}

/** "3 reportes · 1 aberto · 2 resolvidos" (+ "· 1 descartado" quando houver). */
export function resumoReportes(lista: ReadonlyArray<Pick<Reporte, 'status'>>): string {
  const conta = (s: StatusReporte) => lista.filter((r) => r.status === s).length;
  const descartados = conta('DESCARTADO');
  return `${plural(lista.length, 'reporte', 'reportes')} · ${plural(conta('ABERTO'), 'aberto', 'abertos')} · ${plural(conta('RESOLVIDO'), 'resolvido', 'resolvidos')}${
    descartados ? ` · ${plural(descartados, 'descartado', 'descartados')}` : ''}`;
}

/** Linha do tempo: "Aberto em" e "Resolvido em"/"Descartado em" (ou "Aguardando resolução"). */
export function tempoDoReporte(r: Pick<Reporte, 'criadoEm' | 'resolvidoEm' | 'status'>): ItemTempo[] {
  return [
    { rotulo: 'Aberto em', data: formatarDataHora(r.criadoEm), estado: 'feito' },
    r.resolvidoEm
      ? { rotulo: r.status === 'DESCARTADO' ? 'Descartado em' : 'Resolvido em', data: formatarDataHora(r.resolvidoEm), estado: 'feito' }
      : { rotulo: 'Aguardando resolução', estado: 'pendente' },
  ];
}
