import { useRef } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { AvisoFlutuante } from '../avisos/ProvedorAvisos';
import { useAnuncioRota } from '../hooks/useAnuncioRota';

/** Casca de todas as páginas: "Pular para o conteúdo", anúncio da troca de rota e aviso flutuante. */
export default function LayoutRaiz() {
  const anuncio = useRef<HTMLParagraphElement>(null);
  useAnuncioRota(anuncio);
  return (
    <div className="dl app">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <Outlet />
      <p id="anuncio-rota" className="so-leitor" aria-live="polite" ref={anuncio} />
      <AvisoFlutuante />
      <ScrollRestoration />
    </div>
  );
}
