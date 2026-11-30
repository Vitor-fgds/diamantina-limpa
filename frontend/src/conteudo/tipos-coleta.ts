import type { TipoColeta } from '../design-system';

/**
 * Textos das páginas estáticas de cada tipo de coleta (conteúdo editorial, fora da API).
 * "naoPode" diz para onde cada coisa vai. A lista "Pode descartar" vem dos itens da API (GET /api/itens).
 * Fonte: TEXTOS_TIPOS do protótipo (docs/prototipo/index.html, linhas 1254–1317).
 * "paraOndeVai", "porQueSeparar" e "cuidados" vieram do teste de uso (Fase 14): a página precisava explicar o porquê.
 */
export interface TextoTipo {
  oQueE: string;
  comoFunciona: string;
  /** Para onde vai depois da coleta e o que vira (Fase 14). */
  paraOndeVai: string;
  /** Por que separar: meio ambiente, saúde e quem trabalha na coleta (Fase 14). */
  porQueSeparar: string;
  /** Cuidados com o motivo de cada um (Fase 14). */
  cuidados: ReadonlyArray<{ cuidado: string; porque: string }>;
  naoPode: ReadonlyArray<{ nome: string; vaiEm: TipoColeta }>;
  preparo: ReadonlyArray<string>;
}

export const TEXTOS_TIPOS: Record<TipoColeta, TextoTipo> = {
  comum: {
    oQueE: 'Tudo o que não dá para reciclar: restos de comida, papel sujo, fraldas e o lixo do banheiro.',
    comoFunciona: 'O caminhão da coleta comum passa de segunda a sábado, de manhã cedo. Deixe o saco fechado na calçada até 1 hora antes. Perdeu o horário? Use um contêiner de lixo comum.',
    paraOndeVai: 'O lixo comum vai para o aterro sanitário, um terreno preparado para receber o lixo sem sujar a terra e a água. Ele não volta a ser produto. Por isso, quanto menos lixo comum, melhor.',
    porQueSeparar: 'Reciclável no lixo comum ocupa espaço no aterro e deixa de virar produto novo. Pilha, lâmpada e caco de vidro no saco podem ferir quem coleta e contaminar o aterro.',
    cuidados: [
      { cuidado: 'Feche bem o saco.', porque: 'Saco aberto atrai ratos, baratas e mosquitos, e o lixo se espalha pela rua.' },
      { cuidado: 'Ponha o lixo na calçada só perto do horário do caminhão.', porque: 'Lixo parado vira comida de animais e, com chuva, entope os bueiros.' },
      { cuidado: 'Embrulhe cacos e objetos cortantes.', porque: 'Quem recolhe pega os sacos com as mãos e pode se cortar.' },
      { cuidado: 'Não jogue óleo de cozinha no saco nem na pia.', porque: 'O óleo entope o encanamento e suja rios. Guarde numa garrafa PET fechada.' },
    ],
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
    paraOndeVai: 'O reciclável vai para a associação de catadores. Lá, cada material é separado e vendido para a indústria: papel vira papel, lata vira lata e o plástico vira novos produtos.',
    porQueSeparar: 'Reciclar gasta menos água, energia e matéria-prima do que fabricar do zero. Também diminui o lixo no aterro e gera renda para as famílias que vivem da coleta seletiva.',
    cuidados: [
      { cuidado: 'Enxágue as embalagens.', porque: 'Resto de comida dá mau cheiro, atrai bichos e pode estragar o saco inteiro.' },
      { cuidado: 'Mantenha o papel seco e limpo.', porque: 'Papel molhado ou engordurado não recicla.' },
      { cuidado: 'Não misture com lixo do banheiro.', porque: 'Os catadores separam tudo com as mãos: lixo contaminado traz risco de doença.' },
      { cuidado: 'Não ponha vidro no saco do reciclável.', porque: 'O vidro quebra no caminhão e corta quem separa. Ele tem a coleta própria.' },
    ],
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
    paraOndeVai: 'O vidro é derretido na fábrica e vira garrafa e pote de novo, sem perder a qualidade. Ele pode ser reciclado sem fim.',
    porQueSeparar: 'No aterro, o vidro leva milhares de anos para se desfazer. Separado, ele economiza areia e energia na fábrica e não machuca quem coleta os outros tipos de lixo.',
    cuidados: [
      { cuidado: 'Leve o vidro inteiro.', porque: 'Inteiro, ele é mais seguro de carregar e mais fácil de separar por cor.' },
      { cuidado: 'Separe espelho, louça e vidro de janela.', porque: 'Eles são feitos de outro jeito e estragam o vidro que vai para a fábrica.' },
      { cuidado: 'Ponha no contêiner com cuidado, sem jogar.', porque: 'Garrafa jogada quebra e deixa caco no chão, perigoso para crianças e animais.' },
    ],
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
    paraOndeVai: 'Os aparelhos são desmontados. Metais, plásticos e placas voltam para a indústria, e as peças perigosas recebem tratamento especial.',
    porQueSeparar: 'Pilhas, baterias e placas têm metais pesados, como chumbo, mercúrio e cádmio. No lixo comum, eles vazam para a terra e a água e fazem mal à saúde. Por lei, esses produtos devem voltar para um descarte próprio.',
    cuidados: [
      { cuidado: 'Não jogue pilha nem bateria no lixo comum.', porque: 'Elas vazam, contaminam o solo e podem pegar fogo dentro do caminhão.' },
      { cuidado: 'Cubra os polos das baterias com fita adesiva.', porque: 'Assim uma não encosta na outra e não dá curto-circuito.' },
      { cuidado: 'Não quebre lâmpadas.', porque: 'A lâmpada fluorescente tem mercúrio, que faz mal quando respirado.' },
      { cuidado: 'Apague seus dados antes de entregar.', porque: 'Celular e computador guardam fotos, senhas e conversas.' },
    ],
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
