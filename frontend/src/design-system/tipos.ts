/** Os quatro tipos de coleta (cores fixas, próximas da CONAMA 275). */
export type TipoColeta = 'comum' | 'reciclavel' | 'vidro' | 'eletronico';

export const TIPOS_COLETA: ReadonlyArray<{ tipo: TipoColeta; nome: string; oQueVai: string; traco: string }> = [
  { tipo: 'comum', nome: 'Comum', oQueVai: 'Rejeito e orgânico', traco: 'sólido' },
  { tipo: 'reciclavel', nome: 'Reciclável', oQueVai: 'Papel, plástico e metal', traco: 'tracejado' },
  { tipo: 'vidro', nome: 'Vidro', oQueVai: 'Garrafas, potes e frascos', traco: 'pontilhado' },
  { tipo: 'eletronico', nome: 'Eletrônico', oQueVai: 'Eletrônicos, pilhas e baterias', traco: 'traço-ponto' },
];

export const NOME_TIPO: Record<TipoColeta, string> = {
  comum: 'Comum',
  reciclavel: 'Reciclável',
  vidro: 'Vidro',
  eletronico: 'Eletrônico',
};

/** Nomes dos 40 ícones do sistema (classe CSS `i-<nome>`; SVGs em public/icones/). */
export type NomeIcone =
  | TipoColeta
  | 'busca' | 'menu' | 'fechar' | 'check' | 'chevron' | 'seta' | 'mais' | 'menos' | 'local' | 'mapa'
  | 'caminhao' | 'camera' | 'megafone' | 'excluir' | 'usuario' | 'sair' | 'alvo'
  | 'acumulado' | 'danificada' | 'irregular' | 'cheio' | 'outro'
  | 'painel' | 'editar' | 'rota' | 'desfazer' | 'reativar' | 'acessibilidade' | 'calendario'
  | 'sucesso' | 'aviso' | 'erro' | 'info' | 'relogio' | 'ponto' | 'pausa';

/** Dias da semana (códigos da API) com os nomes curto e longo. */
export type CodigoDia = 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM';

export const DIAS_SEMANA: ReadonlyArray<{ codigo: CodigoDia; curto: string; longo: string }> = [
  { codigo: 'SEG', curto: 'Seg', longo: 'Segunda-feira' },
  { codigo: 'TER', curto: 'Ter', longo: 'Terça-feira' },
  { codigo: 'QUA', curto: 'Qua', longo: 'Quarta-feira' },
  { codigo: 'QUI', curto: 'Qui', longo: 'Quinta-feira' },
  { codigo: 'SEX', curto: 'Sex', longo: 'Sexta-feira' },
  { codigo: 'SAB', curto: 'Sáb', longo: 'Sábado' },
  { codigo: 'DOM', curto: 'Dom', longo: 'Domingo' },
];

/** Junta classes, ignorando vazias. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** Gera um id estável para atributos (useId sem os dois-pontos). */
export function limparId(id: string): string {
  return id.replace(/:/g, '');
}
