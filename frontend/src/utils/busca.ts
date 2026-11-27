/**
 * Busca do "Onde descarto isso?": roda no aparelho, sobre os itens de GET /api/itens.
 * Ignora acentos e maiúsculas e procura no nome e nos sinônimos. Nota menor = melhor.
 * Fonte: protótipo (docs/prototipo/index.html, linhas 1391–1423).
 */
import type { ItemDescarte } from '../tipos/api';

export function normalizar(s: string | null | undefined): string {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** 0 = igual, 1 = começa com (ou plural simples), 2 = começa uma palavra, 3 = contém (termo com 4+ letras), -1 = não casa. */
export function notaTexto(candidato: string, termo: string): number {
  if (candidato === termo) return 0;
  if (candidato.startsWith(termo)) return 1;
  if (termo.startsWith(candidato) && termo.length - candidato.length <= 2) return 1; // "pilhas" acha "pilha"
  if ((' ' + candidato).includes(' ' + termo)) return 2;
  if (termo.length >= 4 && candidato.includes(termo)) return 3;
  return -1;
}

export interface ResultadoBusca { item: ItemDescarte; nota: number; /** sinônimo que casou (null = o nome) */ sinonimo: string | null }

export function buscarItens(itens: ReadonlyArray<ItemDescarte>, termo: string): ResultadoBusca[] {
  const t = normalizar(termo);
  if (!t) return [];
  const res: ResultadoBusca[] = [];
  for (const item of itens) {
    const candidatos = [item.nome, ...item.sinonimos];
    let nota = -1;
    let sinonimo: string | null = null;
    for (let k = 0; k < candidatos.length; k++) {
      const n = notaTexto(normalizar(candidatos[k]), t);
      if (n >= 0 && (nota < 0 || n < nota)) { nota = n; sinonimo = k === 0 ? null : candidatos[k]; }
    }
    if (nota >= 0) res.push({ item, nota, sinonimo });
  }
  return res.sort((a, b) =>
    a.nota - b.nota
    || (a.sinonimo ? 1 : 0) - (b.sinonimo ? 1 : 0)
    || a.item.nome.localeCompare(b.item.nome, 'pt'));
}

/** O item que a busca devolve ao apertar Enter, ou null (sem resultado claro). */
export function resolverBusca(itens: ReadonlyArray<ItemDescarte>, termo: string): ItemDescarte | null {
  const res = buscarItens(itens, termo);
  if (!res.length) return null;
  if (res[0].nota <= 2 || res.length === 1) return res[0].item;
  return null;
}
