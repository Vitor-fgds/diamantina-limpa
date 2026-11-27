import { useState } from 'react';

interface Props {
  url: string;
  protocolo: string;
  idTitulo: string;
}

/**
 * Seção "Foto" do detalhe (cidadão e admin). Se o arquivo sumiu (no plano gratuito do Render o disco é apagado a
 * cada reinício), a imagem quebrada dá lugar a "Sem foto", nunca a um erro.
 */
export function FotoDoReporte({ url, protocolo, idTitulo }: Props) {
  const [falhou, setFalhou] = useState(false);
  return (
    <section className="pilha" aria-labelledby={idTitulo}>
      <h2 className="subtitulo" id={idTitulo}>Foto</h2>
      {falhou ? (
        <p className="apoio">Sem foto: a imagem enviada não está mais disponível.</p>
      ) : (
        <img className="detalhe__foto" src={url} alt={`Foto enviada com o reporte ${protocolo}`} onError={() => setFalhou(true)} />
      )}
    </section>
  );
}
