import type { NomeIcone } from '../design-system';
import type { Acessibilidade, TipoReporte } from '../tipos/api';

/** Centro de Diamantina (MG): ponto inicial do mapa. */
export const CENTRO = { lat: -18.2494, lng: -43.6006 } as const;

/** Local usado em "Perto de mim" quando a pessoa está longe de Diamantina (Rua da Quitanda, Centro). */
export const LOCAL_EXEMPLO = { lat: -18.2481, lng: -43.6022 } as const;

/** Acima desta distância do centro, a pessoa "está longe de Diamantina" (o servidor usa o mesmo valor para reportes). */
export const RAIO_CIDADE_METROS = 15000;

/** Bairros da lista do cadastro (o ponto de referência fica só como dado; não adivinhamos bairro pela posição). */
export const BAIRROS: ReadonlyArray<{ nome: string; lat: number; lng: number }> = [
  { nome: 'Centro', lat: -18.2499, lng: -43.60036 },
  { nome: 'Rio Grande', lat: -18.25711, lng: -43.60152 },
  { nome: 'Consolação', lat: -18.24439, lng: -43.60793 },
  { nome: 'Palha', lat: -18.25432, lng: -43.5931 },
  { nome: 'Bom Jesus', lat: -18.24064, lng: -43.59536 },
  { nome: 'Cidade Nova', lat: -18.26061, lng: -43.60729 },
  { nome: 'Arraial dos Forros', lat: -18.2459, lng: -43.58998 },
  { nome: 'Bela Vista', lat: -18.24966, lng: -43.59173 },
  { nome: 'Glória', lat: -18.24799, lng: -43.60505 },
  { nome: 'Largo Dom João', lat: -18.24403, lng: -43.5981 },
];

/** Textos de acessibilidade de cada ponto de coleta. */
export const ACESSO: Record<Acessibilidade, { titulo: string; texto: string }> = {
  PLANO: { titulo: 'Acesso plano', texto: 'Calçada sem degraus até o ponto.' },
  RAMPA: { titulo: 'Acesso por rampa', texto: 'Há rampa entre a rua e o ponto.' },
  DECLIVE: { titulo: 'Rua em ladeira', texto: 'A chegada é íngreme. Vá com calma ou peça ajuda.' },
};

/** Tipos de reporte, na ordem dos cartões da tela "Reportar problema". */
export const TIPOS_REPORTE: ReadonlyArray<{ valor: TipoReporte; rotulo: string; descricao: string; icone: NomeIcone }> = [
  { valor: 'LIXO_ACUMULADO', rotulo: 'Lixo acumulado', descricao: 'Sacos ou entulho parados na rua', icone: 'acumulado' },
  { valor: 'LIXEIRA_DANIFICADA', rotulo: 'Lixeira danificada', descricao: 'Quebrada, sem tampa ou caída', icone: 'danificada' },
  { valor: 'DESCARTE_IRREGULAR', rotulo: 'Descarte irregular', descricao: 'Lixo jogado em terreno ou calçada', icone: 'irregular' },
  { valor: 'PONTO_CHEIO', rotulo: 'Ponto de coleta cheio', descricao: 'Contêiner ou ponto sem espaço', icone: 'cheio' },
  { valor: 'OUTRO', rotulo: 'Outro problema', descricao: 'Algo que não está nas opções', icone: 'outro' },
];

export function tipoReporte(valor: TipoReporte) {
  return TIPOS_REPORTE.find((t) => t.valor === valor) ?? TIPOS_REPORTE[TIPOS_REPORTE.length - 1];
}
