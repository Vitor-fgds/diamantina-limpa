/**
 * Formatação de horas, dias, distâncias e datas, como o protótipo mostra.
 * Fonte: utilitários do protótipo (docs/prototipo/index.html, linhas 1322–1520).
 */
import type { CodigoDia, Horario } from '../tipos/api';

export const ORDEM_DIAS: ReadonlyArray<CodigoDia> = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'];
const NOME_DIA: Record<CodigoDia, string> = {
  SEG: 'segunda', TER: 'terça', QUA: 'quarta', QUI: 'quinta', SEX: 'sexta', SAB: 'sábado', DOM: 'domingo',
};
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function maiuscula(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** "3 pontos", "1 ponto". */
export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

/** "08:00" → "8h", "07:30" → "7h30". */
export function formatarHora(h: string): string {
  const [hh, mm = '00'] = h.split(':');
  const horas = parseInt(hh, 10);
  return mm.startsWith('00') ? `${horas}h` : `${horas}h${mm.slice(0, 2)}`;
}

/** "SEG" → "segunda-feira", "SAB" → "sábado". */
export function comFeira(d: CodigoDia): string {
  return ['SEG', 'TER', 'QUA', 'QUI', 'SEX'].includes(d) ? `${NOME_DIA[d]}-feira` : NOME_DIA[d];
}

/** ["SEG","QUA","SEX"] → "segunda, quarta e sexta-feira"; seis dias seguidos → "de segunda a sábado". */
export function formatarDias(dias: ReadonlyArray<CodigoDia>): string {
  const ds = ORDEM_DIAS.filter((d) => dias.includes(d));
  if (!ds.length) return '';
  if (ds.length === 7) return 'todos os dias';
  if (ds.length === 1) return comFeira(ds[0]);
  const idx = ds.map((d) => ORDEM_DIAS.indexOf(d));
  const seguidos = idx.every((v, k) => k === 0 || v === idx[k - 1] + 1);
  if (seguidos && ds.length >= 3) return `de ${NOME_DIA[ds[0]]} a ${comFeira(ds[ds.length - 1])}`;
  const nomes = ds.map((d) => NOME_DIA[d]);
  nomes[nomes.length - 1] = comFeira(ds[ds.length - 1]);
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** "das 8h às 12h"; 00:00–23:59 → "aberto 24 horas". */
export function formatarFaixa(inicio: string, fim: string): string {
  if (inicio.startsWith('00:00') && fim.startsWith('23:59')) return 'aberto 24 horas';
  return `das ${formatarHora(inicio)} às ${formatarHora(fim)}`;
}

/** "Segunda, quarta e sexta-feira, das 8h às 12h". */
export function formatarHorario(h: Pick<Horario, 'dias' | 'inicio' | 'fim'>): string {
  return `${maiuscula(formatarDias(h.dias))}, ${formatarFaixa(h.inicio, h.fim)}`;
}

/** ["a","b","c"] → "a, b e c". */
export function listarComE(xs: ReadonlyArray<string>): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`;
}

/** Tempo de caminho: 40 → "1 min", 754 → "13 min", 3900 → "1 h 05 min". */
export function formatarDuracao(segundos: number): string {
  const min = Math.max(1, Math.round(segundos / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  return resto ? `${h} h ${String(resto).padStart(2, '0')} min` : `${h} h`;
}

/** 347 → "350 m", 1234 → "1,2 km". */
export function formatarDistancia(m: number): string {
  if (m < 995) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(Math.round(m / 100) / 10).toFixed(1).replace('.', ',')} km`;
}

function partesData(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
  return m ? { a: +m[1], mes: +m[2], d: +m[3], h: m[4], min: m[5] } : null;
}

/** "2026-11-03T09:05:00-03:00" → "3 de novembro de 2026" (lê a data como está, no horário de Brasília). */
export function formatarDataLonga(iso: string): string {
  const p = partesData(iso);
  return p ? `${p.d} de ${MESES[p.mes - 1]} de ${p.a}` : '';
}

/** "3 de novembro de 2026, 9h05". */
export function formatarDataHora(iso: string): string {
  const p = partesData(iso);
  return p ? `${formatarDataLonga(iso)}, ${formatarHora(`${p.h}:${p.min}`)}` : '';
}

/** "novembro de 2026". */
export function nomeDoMes(iso: string): string {
  const p = partesData(iso);
  return p ? `${MESES[p.mes - 1]} de ${p.a}` : '';
}

/** 1887436 → "1,8 MB"; 34000 → "33 KB". */
export function formatarTamanho(bytes: number): string {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Dia da semana de hoje em Diamantina (America/Sao_Paulo), independente do fuso do aparelho. */
export function diaDeHoje(agora: Date = new Date()): CodigoDia {
  const curto = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/Sao_Paulo' }).format(agora);
  const mapa: Record<string, CodigoDia> = { Mon: 'SEG', Tue: 'TER', Wed: 'QUA', Thu: 'QUI', Fri: 'SEX', Sat: 'SAB', Sun: 'DOM' };
  return mapa[curto] ?? 'SEG';
}
