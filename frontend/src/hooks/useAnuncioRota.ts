import { useEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router';

/**
 * Ao trocar de página (não de filtros na URL): põe o foco no h1 do main e anuncia o título no #anuncio-rota.
 * Na primeira carga não mexe no foco. Os efeitos das páginas rodam antes, então document.title já é o novo.
 */
export function useAnuncioRota(regiao: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  // Compara com o caminho anterior (e não com um "primeira vez"): no StrictMode o efeito roda duas vezes ao montar.
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current === pathname) return undefined;
    anterior.current = pathname;
    const quadro = window.requestAnimationFrame(() => {
      const h1 = document.querySelector<HTMLElement>('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
      if (regiao.current) regiao.current.textContent = document.title;
    });
    return () => window.cancelAnimationFrame(quadro);
  }, [pathname, regiao]);
}
