import { useEffect } from 'react';

export const NOME_SITE = 'Separa Aí';

/** `useTituloPagina('Mapa da coleta')` → "Mapa da coleta · Separa Aí". Lido também pelo anúncio da troca de rota. */
export function useTituloPagina(titulo: string | null | undefined) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${NOME_SITE}` : NOME_SITE;
  }, [titulo]);
}
