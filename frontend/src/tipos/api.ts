/**
 * Formatos da API (o contrato completo está em docs/API.md).
 * Mesmo formato do objeto DADOS do protótipo, com ids numéricos e horas "HH:mm".
 * Mudou a API? Mude aqui, em docs/API.md e nos DTOs do backend, no mesmo commit.
 */
import type { CodigoDia, TipoColeta } from '../design-system';

export type { CodigoDia, TipoColeta };

export interface TipoColetaDto { id: TipoColeta; nome: string; resumo: string }

export interface Horario { tipo: TipoColeta; dias: CodigoDia[]; inicio: string; fim: string }

export type Acessibilidade = 'PLANO' | 'RAMPA' | 'DECLIVE';

export interface Ponto {
  id: number;
  nome: string;
  endereco: string;
  bairro: string;
  lat: number;
  lng: number;
  /** Tipos aceitos, na ordem comum → reciclável → vidro → eletrônico. */
  tipos: TipoColeta[];
  horarios: Horario[];
  acessibilidade: Acessibilidade;
  ativo: boolean;
}

export interface Rota {
  id: number;
  nome: string;
  tipo: TipoColeta;
  dias: CodigoDia[];
  inicio: string;
  fim: string;
  bairros: string[];
  /** [lat, lng] na ordem em que o caminhão passa. */
  trajeto: Array<[number, number]>;
}

export interface ItemDescarte {
  id: number;
  nome: string;
  sinonimos: string[];
  tipo: TipoColeta;
  dica: string;
  /** Aparece em "mais buscados" quando a busca não acha nada. */
  destaque: boolean;
}

export type Perfil = 'USUARIO' | 'ADMIN';
export interface Usuario { id: number; nome: string; email: string; perfil: Perfil }

export type TipoReporte = 'LIXO_ACUMULADO' | 'LIXEIRA_DANIFICADA' | 'DESCARTE_IRREGULAR' | 'PONTO_CHEIO' | 'OUTRO';
export type StatusReporte = 'ABERTO' | 'RESOLVIDO' | 'DESCARTADO';

export interface Reporte {
  id: number;
  protocolo: string;
  tipo: TipoReporte;
  descricao: string;
  lat: number;
  lng: number;
  /** "/api/reportes/{id}/foto" (só o autor e o administrador conseguem abrir) ou null. */
  fotoUrl: string | null;
  status: StatusReporte;
  /** ISO 8601 com fuso, ex.: "2026-11-03T09:05:00-03:00". */
  criadoEm: string;
  resolvidoEm: string | null;
  observacaoAdmin: string | null;
}

/** Reporte visto pelo administrador: inclui quem reportou. */
export interface ReporteAdmin extends Reporte { autor: { nome: string; email: string } }

export interface Painel {
  pontosAtivos: number;
  pontosTotal: number;
  rotas: number;
  reportesAbertos: number;
  resolvidosNoMes: number;
  ultimosAbertos: ReporteAdmin[];
}

// ---------- Corpos de requisição ----------
export interface CadastroRequest { nome: string; email: string; senha: string }
export interface LoginRequest { email: string; senha: string }
export interface ReporteRequest { tipo: TipoReporte; descricao: string; lat: number; lng: number }
export interface PontoRequest {
  nome: string; endereco: string; bairro: string; lat: number; lng: number;
  acessibilidade: Acessibilidade; ativo: boolean; horarios: Horario[];
}
export interface RotaRequest {
  nome: string; tipo: TipoColeta; dias: CodigoDia[]; inicio: string; fim: string;
  bairros: string[]; trajeto: Array<[number, number]>;
}

/** Erro da API (RFC 9457 ProblemDetail), mensagens em português. */
export interface Problema {
  type?: string;
  title: string;
  status: number;
  /** Frase pronta para mostrar na tela. */
  detail?: string;
  /** Erros por campo: { "email": "já existe uma conta com este e-mail." } */
  errors?: Record<string, string>;
}

/** GET /api/enderecos?q= — resultado da busca de endereços em Diamantina. */
export interface Endereco {
  nome: string;
  lat: number;
  lng: number;
}

/** GET /api/caminho?de=&para=&modo= — caminho pelas ruas até um ponto (o servidor consulta o OSRM). */
export type ModoCaminho = 'pe' | 'carro';
export interface Caminho {
  /** Distância pelas ruas, em metros. */
  metros: number;
  /** Tempo estimado, em segundos. */
  segundos: number;
  /** [lat, lng] do começo ao fim. */
  trajeto: Array<[number, number]>;
}
