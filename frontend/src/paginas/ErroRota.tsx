import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { MensagemErro } from '../design-system';

/** errorElement da raiz: falha inesperada ou página que não carregou (ex.: site atualizado enquanto estava aberto). */
export default function ErroRota() {
  const erro = useRouteError();
  useEffect(() => { console.error(erro); }, [erro]);
  return (
    <div className="dl app">
      <main id="conteudo" className="secao"><div className="conteudo">
        <MensagemErro titulo="esta página não carregou." onTentarDeNovo={() => window.location.reload()}>
          Confira sua internet e tente de novo.
        </MensagemErro>
      </div></main>
    </div>
  );
}
