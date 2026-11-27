/**
 * Regras e mensagens dos formulários do cidadão (iguais ao protótipo e a docs/REQUISITOS.md).
 * As checagens ficam num superRefine do objeto inteiro: assim a comparação das senhas e o local rodam sempre,
 * mesmo com outro campo errado. O react-hook-form só mostra o erro dos campos que a pessoa já tocou ou enviou.
 */
import { z } from 'zod';
import type { TipoReporte } from '../../tipos/api';
import { DESCRICAO_MAX, DESCRICAO_MIN, emailValido, senhaValida } from '../../utils/validar';
import { emDiamantina } from '../../utils/geo';

type Erros<K extends string> = Partial<Record<K, string>>;

function comErros<T extends z.ZodRawShape, K extends keyof T & string>(forma: T, regras: (v: z.infer<z.ZodObject<T>>) => Erros<K>) {
  return z.object(forma).superRefine((valores, ctx) => {
    for (const [campo, mensagem] of Object.entries(regras(valores)) as Array<[K, string | undefined]>) {
      if (mensagem) ctx.addIssue({ code: 'custom', path: [campo], message: mensagem });
    }
  });
}

// ---------- Entrar ----------
export const esquemaEntrar = comErros(
  { email: z.string(), senha: z.string() },
  (v) => ({
    email: v.email.trim() ? undefined : 'escreva o seu e-mail.',
    senha: v.senha ? undefined : 'escreva a sua senha.',
  }),
);
export type DadosEntrar = z.infer<typeof esquemaEntrar>;

// ---------- Criar conta ----------
export function errosConta(v: { nome: string; email: string; senha: string; senha2: string }): Erros<'nome' | 'email' | 'senha' | 'senha2'> {
  return {
    nome: v.nome.trim().length < 2 ? 'escreva o seu nome.' : undefined,
    email: !v.email.trim() ? 'escreva o seu e-mail.' : !emailValido(v.email) ? 'escreva o e-mail completo, como nome@exemplo.com.' : undefined,
    senha: senhaValida(v.senha) ? undefined : 'a senha ainda não cumpre as regras abaixo.',
    senha2: !v.senha2 ? 'repita a senha.' : v.senha2 !== v.senha ? 'as senhas não são iguais.' : undefined,
  };
}

export const esquemaConta = comErros({ nome: z.string(), email: z.string(), senha: z.string(), senha2: z.string() }, errosConta);
export type DadosConta = z.infer<typeof esquemaConta>;

// ---------- Reportar ----------
export interface DadosReporte {
  /** null enquanto a pessoa não escolheu o local. */
  local: { lat: number; lng: number } | null;
  tipo: TipoReporte | '';
  descricao: string;
}

export function errosReporte(v: DadosReporte): Erros<'local' | 'tipo' | 'descricao'> {
  const n = v.descricao.trim().length;
  return {
    local: !v.local ? 'marque o local do problema no mapa.' : !emDiamantina(v.local) ? 'o local precisa ficar em Diamantina.' : undefined,
    tipo: v.tipo ? undefined : 'escolha o tipo do problema.',
    descricao: n === 0 ? 'descreva o problema.'
      : n < DESCRICAO_MIN ? `escreva pelo menos ${DESCRICAO_MIN} caracteres, para a equipe entender.`
      : n > DESCRICAO_MAX ? `escreva no máximo ${DESCRICAO_MAX} caracteres.` : undefined,
  };
}

export const esquemaReporte = comErros(
  {
    local: z.object({ lat: z.number(), lng: z.number() }).nullable(),
    tipo: z.union([z.enum(['LIXO_ACUMULADO', 'LIXEIRA_DANIFICADA', 'DESCARTE_IRREGULAR', 'PONTO_CHEIO', 'OUTRO']), z.literal('')]),
    descricao: z.string(),
  },
  errosReporte,
);

/** Campo validado em cada etapa do celular (a 4, foto, não tem obrigatório). */
export const CAMPO_DA_ETAPA = ['local', 'tipo', 'descricao'] as const;

/** Local inicial vindo do mapa ("Reportar problema aqui"): ?lat=&lng= válidos, senão nenhum. */
export function localDaUrl(params: URLSearchParams): { lat: number; lng: number } | null {
  const la = params.get('lat');
  const ln = params.get('lng');
  if (la === null || ln === null) return null;
  const lat = Number(la);
  const lng = Number(ln);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
