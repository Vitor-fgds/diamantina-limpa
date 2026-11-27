import { useEffect, useState } from 'react';
import { Aviso, Cabecalho, Cartao, LegendaMapa, Rodape, SeloTipo, TIPOS_COLETA } from './design-system';

type EstadoApi = 'verificando' | 'ok' | 'fora';

/**
 * Página provisória: prova que o ambiente (Docker, Vite, estilos, fontes e ícones) está funcionando.
 * A Fase 6 troca este arquivo pelo roteador e pelas páginas de verdade.
 */
export default function App() {
  const [api, setApi] = useState<EstadoApi>('verificando');

  useEffect(() => {
    const controle = new AbortController();
    fetch('/actuator/health', { signal: controle.signal })
      .then((r) => setApi(r.ok ? 'ok' : 'fora'))
      .catch(() => { if (!controle.signal.aborted) setApi('fora'); });
    return () => controle.abort();
  }, []);

  return (
    <div className="dl app">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <Cabecalho logoSrc="/marca/logo-horizontal.svg" links={[]} />
      <main id="conteudo" className="conteudo secao pilha pilha--5">
        <div className="pilha">
          <p className="rotulo">Ambiente de desenvolvimento</p>
          <h1 className="titulo-display">Diamantina Limpa</h1>
          <p className="paragrafo-grande">O frontend está rodando com o design system, as fontes e os ícones.</p>
        </div>
        {api === 'verificando' ? <Aviso estado="info">verificando a API em /actuator/health…</Aviso> : null}
        {api === 'ok' ? <Aviso estado="sucesso">a API respondeu. Backend e banco estão no ar.</Aviso> : null}
        {api === 'fora' ? <Aviso estado="aviso">a API ainda não respondeu. Confira o serviço backend no Docker.</Aviso> : null}
        <Cartao titulo="Tipos de coleta" selos={<>{TIPOS_COLETA.map((t) => <SeloTipo key={t.tipo} tipo={t.tipo} />)}</>}>
          <LegendaMapa />
        </Cartao>
      </main>
      <Rodape logoSrc="/marca/logo-horizontal-negativo.svg" />
    </div>
  );
}
