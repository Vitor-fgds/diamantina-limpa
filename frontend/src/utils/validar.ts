/**
 * Validações do lado do navegador (o servidor valida de novo: estas só dão retorno rápido).
 * Os limites são os mesmos do backend (docs/REQUISITOS.md).
 */
import { formatarTamanho } from './formatar';

export const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const FOTO_MAX = 5 * 1024 * 1024;
export const DESCRICAO_MIN = 10;
export const DESCRICAO_MAX = 500;
export const SENHA_MIN = 8;

export function emailValido(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());
}

/** Requisitos da senha, para o componente RequisitosSenha. */
export function requisitosSenha(s: string) {
  const v = String(s || '');
  return [
    { texto: `Pelo menos ${SENHA_MIN} caracteres`, ok: v.length >= SENHA_MIN },
    { texto: 'Letras', ok: /[A-Za-zÀ-ÿ]/.test(v) },
    { texto: 'Números', ok: /[0-9]/.test(v) },
  ];
}

export function senhaValida(s: string): boolean {
  return requisitosSenha(s).every((r) => r.ok);
}

/** Mensagem de erro (sem "Erro:") ou null quando a foto serve. */
export function validarFoto(arquivo: Pick<File, 'type' | 'size'>): string | null {
  if (!(FOTO_TIPOS as ReadonlyArray<string>).includes(arquivo.type)) return 'o arquivo não é JPG, PNG ou WebP. Escolha outra foto.';
  if (arquivo.size > FOTO_MAX) return `a foto tem ${formatarTamanho(arquivo.size)}. O tamanho máximo é 5 MB.`;
  return null;
}
