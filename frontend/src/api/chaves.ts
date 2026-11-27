/** Chaves do TanStack Query. Mutations invalidam por elas (salvar ponto → pontos e painel). */
export const chaves = {
  sessao: ['sessao'] as const,
  tipos: ['tipos'] as const,
  pontos: ['pontos'] as const,
  rotas: ['rotas'] as const,
  itens: ['itens'] as const,
  reportesMeus: ['reportes', 'meus'] as const,
  admin: ['admin'] as const,
  painel: ['admin', 'painel'] as const,
  reportesAdmin: ['admin', 'reportes'] as const,
};

/** Listas públicas mudam pouco (o servidor manda Cache-Control de 5 minutos). */
export const CINCO_MINUTOS = 5 * 60 * 1000;
