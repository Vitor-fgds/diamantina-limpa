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
