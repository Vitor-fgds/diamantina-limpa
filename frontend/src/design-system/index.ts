/* Diamantina Limpa · design system em React.
   Portado da versão final dos componentes do protótipo (docs/prototipo/index.html, linhas 1760–2318),
   com as mesmas classes CSS. Estilos: src/estilos/index.css (importado uma vez em main.tsx).
   Regras de uso: skill dl-identidade e docs/design-system/. */
export { TIPOS_COLETA, NOME_TIPO, DIAS_SEMANA, cx } from './tipos';
export type { TipoColeta, NomeIcone, CodigoDia } from './tipos';
export { Ligacao, ProvedorLink } from './Ligacao';
export type { LigacaoProps, RenderLigacao } from './Ligacao';
export { Icone } from './Icone';
export type { IconeProps } from './Icone';
export { Botao } from './Botao';
export type { BotaoProps } from './Botao';
export { CampoTexto, AreaTexto, Select, Checkbox } from './Campos';
export type { CampoTextoProps, AreaTextoProps, SelectProps, OpcaoSelect, CheckboxProps } from './Campos';
export { ChipFiltro, SeloTipo, SeloStatus } from './Colecao';
export type { ChipFiltroProps, SeloTipoProps, SeloStatusProps, Status } from './Colecao';
export { Cartao } from './Cartao';
export type { CartaoProps } from './Cartao';
export { Aviso, Dialogo, EstadoVazio, Carregando, MensagemErro } from './Feedback';
export type { AvisoProps, EstadoAviso, DialogoProps, EstadoVazioProps, CarregandoProps, MensagemErroProps } from './Feedback';
export { Cabecalho, Rodape, MenuConta } from './Navegacao';
export type { CabecalhoProps, RodapeProps, LinkNavegacao, UsuarioConta } from './Navegacao';
export { MarcadorMapa, LegendaMapa, TracoRota, PinReporte } from './Mapa';
export type { MarcadorMapaProps, LegendaMapaProps, PinReporteProps } from './Mapa';
export { Alternancia, PainelMapa, Sugestoes } from './Painel';
export type { AlternanciaProps, OpcaoAlternancia, PainelMapaProps, EstadoPainel, SugestoesProps, ItemSugestao } from './Painel';
export { Etapas, OpcoesCartao, RequisitosSenha, CampoFoto, LinhaDoTempo, ItemReporte } from './Cidadao';
export type { EtapasProps, OpcoesCartaoProps, OpcaoCartao, RequisitosSenhaProps, CampoFotoProps, ItemTempo, ItemReporteProps } from './Cidadao';
export { MenuAdmin, Tabela, Contador, DiasSemana, GrupoHorarios, ResumoErros } from './Admin';
export type {
  MenuAdminProps, TabelaProps, ColunaTabela, LinhaTabela, AcaoTabela, CelulaTabela,
  ContadorProps, DiasSemanaProps, LinhaHorario, GrupoHorariosProps, ResumoErrosProps,
} from './Admin';
