import type { TipoColeta } from '../design-system';

/**
 * Textos das páginas estáticas de cada tipo de coleta (conteúdo editorial, fora da API).
 * "naoPode" diz para onde cada coisa vai. A lista "Pode descartar" vem dos itens da API (GET /api/itens).
 * Fonte: TEXTOS_TIPOS do protótipo (docs/prototipo/index.html, linhas 1254–1317).
 */
export interface TextoTipo {
  oQueE: string;
  comoFunciona: string;
  naoPode: ReadonlyArray<{ nome: string; vaiEm: TipoColeta }>;
  preparo: ReadonlyArray<string>;
}

export const TEXTOS_TIPOS: Record<TipoColeta, TextoTipo> = {
  comum: {
    oQueE: 'Tudo o que não dá para reciclar: restos de comida, papel sujo, fraldas e o lixo do banheiro.',
    comoFunciona: 'O caminhão da coleta comum passa de segunda a sábado, de manhã cedo. Deixe o saco fechado na calçada até 1 hora antes. Perdeu o horário? Use um contêiner de lixo comum.',
    naoPode: [
      { nome: 'Pilhas, baterias e lâmpadas', vaiEm: 'eletronico' },
      { nome: 'Garrafas e potes de vidro', vaiEm: 'vidro' },
      { nome: 'Papelão, latas e plástico limpos', vaiEm: 'reciclavel' },
    ],
    preparo: [
      'Use saco resistente e feche bem com nó.',
      'Embrulhe cacos de vidro e espelho em jornal e escreva “cuidado”.',
      'Escorra o líquido dos restos de comida antes de pôr no saco.',
      'Ponha o saco na lixeira alta ou na calçada, longe dos cachorros.',
    ],
  },
  reciclavel: {
    oQueE: 'Papel, papelão, plástico e metal que podem virar produto de novo. Eles precisam estar limpos e secos.',
    comoFunciona: 'A coleta seletiva passa duas vezes por semana em alguns bairros. Nos outros dias, leve a um ecoponto. A associação de catadores separa tudo depois.',
    naoPode: [
      { nome: 'Papel higiênico e guardanapo usados', vaiEm: 'comum' },
      { nome: 'Caixa de pizza suja de gordura', vaiEm: 'comum' },
      { nome: 'Garrafas e potes de vidro', vaiEm: 'vidro' },
      { nome: 'Pilhas, cabos e aparelhos', vaiEm: 'eletronico' },
    ],
    preparo: [
      'Esvazie e enxágue embalagens com resto de comida.',
      'Desmonte e dobre as caixas de papelão.',
      'Amasse latas e garrafas PET para ocupar menos espaço.',
      'Junte tudo num saco só, separado do lixo comum.',
    ],
  },
  vidro: {
    oQueE: 'Garrafas, potes e frascos de vidro. O vidro volta a ser vidro quantas vezes for preciso.',
    comoFunciona: 'O caminhão do vidro passa às sextas-feiras à tarde no Centro e no Bom Jesus. Nos outros bairros, leve aos contêineres de vidro dos ecopontos.',
    naoPode: [
      { nome: 'Espelho', vaiEm: 'comum' },
      { nome: 'Copo e vidro de janela quebrados', vaiEm: 'comum' },
      { nome: 'Louça, cerâmica e porcelana', vaiEm: 'comum' },
      { nome: 'Lâmpadas', vaiEm: 'eletronico' },
    ],
    preparo: [
      'Esvazie e enxágue rápido.',
      'Tire as tampas de metal e de plástico: elas vão no reciclável.',
      'Não precisa tirar o rótulo.',
      'Leve inteiro. Se quebrar, embrulhe em jornal e ponha no lixo comum.',
    ],
  },
  eletronico: {
    oQueE: 'Aparelhos que usam pilha, bateria ou tomada, e as próprias pilhas e baterias. Eles têm metais que contaminam a terra e a água.',
    comoFunciona: 'Não há coleta na porta de casa. Leve a um ponto de eletrônicos ou entregue ao caminhão de recolhimento, que passa aos sábados de manhã na rota indicada.',
    naoPode: [
      { nome: 'Caixas e manuais dos aparelhos', vaiEm: 'reciclavel' },
      { nome: 'Isopor limpo da embalagem', vaiEm: 'reciclavel' },
      { nome: 'Lâmpada antiga, de filamento', vaiEm: 'comum' },
    ],
    preparo: [
      'Tire as pilhas dos aparelhos e leve separadas.',
      'Apague seus dados e tire o chip e o cartão de memória.',
      'Cubra os polos das baterias com fita adesiva.',
      'Lâmpadas: não quebre. Leve na caixa ou embrulhada.',
    ],
  },
};

/** Ordem fixa dos tipos em listas, chips e legendas. */
export const ORDEM_TIPOS: ReadonlyArray<TipoColeta> = ['comum', 'reciclavel', 'vidro', 'eletronico'];
