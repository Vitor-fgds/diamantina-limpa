/** Dados prontos para as telas de reportes do cidadão (funções puras, com testes). */
import type { ItemTempo } from '../../design-system';
import type { Reporte } from '../../tipos/api';
import { formatarDataHora, plural } from '../../utils/formatar';

/** "3 reportes · 1 aberto · 2 resolvidos". */
export function resumoReportes(lista: ReadonlyArray<Pick<Reporte, 'status'>>): string {
  const abertos = lista.filter((r) => r.status === 'ABERTO').length;
  const resolvidos = lista.length - abertos;
  return `${plural(lista.length, 'reporte', 'reportes')} · ${plural(abertos, 'aberto', 'abertos')} · ${plural(resolvidos, 'resolvido', 'resolvidos')}`;
}

/** Linha do tempo: "Aberto em" e "Resolvido em" (ou "Aguardando resolução"). */
export function tempoDoReporte(r: Pick<Reporte, 'criadoEm' | 'resolvidoEm'>): ItemTempo[] {
  return [
    { rotulo: 'Aberto em', data: formatarDataHora(r.criadoEm), estado: 'feito' },
    r.resolvidoEm
      ? { rotulo: 'Resolvido em', data: formatarDataHora(r.resolvidoEm), estado: 'feito' }
      : { rotulo: 'Aguardando resolução', estado: 'pendente' },
  ];
}
