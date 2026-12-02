import { useSyncExternalStore } from 'react';

/** true enquanto a media query casa (ex.: '(min-width: 1024px)'). Sem matchMedia (testes), false. */
export function useMediaQuery(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      if (typeof window.matchMedia !== 'function') return () => {};
      const mq = window.matchMedia(consulta);
      mq.addEventListener('change', avisar);
      return () => mq.removeEventListener('change', avisar);
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(consulta).matches,
    () => false,
  );
}

/** Quebra do computador no mapa (painel lateral, legenda aberta). */
export const COMPUTADOR = '(min-width: 1024px)';

/**
 * Mapa com o painel ao lado (e não embaixo): computador e também telas largas e baixas (notebook com zoom ou escala
 * do Windows, celular deitado). A mesma consulta está no CSS (telas.css, seção do mapa).
 */
export const PAINEL_LATERAL = '(min-width: 1024px), (min-width: 700px) and (max-height: 560px)';
