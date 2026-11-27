import { useSearchParams } from 'react-router';
import { Carregando, Icone, Ligacao, MensagemErro, SeloTipo } from '../../design-system';
import { estadoDe, useItens, usePontos } from '../../api/publico';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { resolverBusca } from '../../utils/busca';
import CampoBusca from './CampoBusca';
import { hrefBusca, modeloResultado } from './modelos';

/** Onde descarto isso? (/onde-descartar?q=), protótipo linhas 2755–2820. A busca roda no aparelho, sobre GET /api/itens. */
export default function OndeDescartar() {
  useTituloPagina('Onde descartar');
  const [params] = useSearchParams();
  const termo = (params.get('q') ?? '').trim();
  const itens = useItens();
  const pontos = usePontos();
  const estado = estadoDe(itens, pontos);
  const pronto = !estado.carregando && !estado.erro;

  const item = pronto && termo ? resolverBusca(itens.data ?? [], termo) : null;
  const res = item ? modeloResultado(item, pontos.data ?? []) : null;
  const maisBuscados = (itens.data ?? []).filter((i) => i.destaque).sort((a, b) => a.id - b.id);

  return (
    <div className="conteudo">
      <div className="busca-pagina">
        <div className="pilha">
          <h1 className="titulo-display">Onde descarto isso?</h1>
          <p className="paragrafo">Escreva o nome do objeto. Pode ser sem acento: a busca também conhece outros nomes, como “latinha” ou “pet”.</p>
        </div>
        <CampoBusca id="pagina" rotulo="O que você quer descartar?" termoInicial={termo} />

        <div aria-live="polite" className="pilha pilha--4">
          {termo && estado.carregando && <Carregando texto="Procurando…" cartoes={1} />}

          {estado.erro && (
            <MensagemErro titulo="a busca não funcionou agora." onTentarDeNovo={estado.tentar}>
              Pode ser a internet. Tente de novo em instantes ou veja os tipos de coleta no início.
            </MensagemErro>
          )}

          {res && (
            <article className="cartao resultado">
              <div className="selos"><SeloTipo tipo={res.tipo} /></div>
              <h2 className="cartao__titulo">{res.nome}</h2>
              {res.sinonimos && <p className="apoio">{res.sinonimos}</p>}
              <p className="paragrafo-grande">{res.dica}</p>
              <div className="cartao__acoes acoes--bloco">
                <Ligacao className="botao botao--primario" href={res.hrefMapa}><Icone nome="mapa" />{res.rotuloMapa}</Ligacao>
                <Ligacao className="botao botao--secundario" href={res.hrefTipo}>{res.rotuloTipo}</Ligacao>
              </div>
            </article>
          )}

          {pronto && termo && !res && (
            <div className="vazio">
              <div className="vazio__figura" aria-hidden="true"><Icone nome="busca" tamanho={48} /></div>
              <h2 className="vazio__titulo">Nada encontrado para “{termo}”</h2>
              <p className="vazio__texto">Confira a escrita ou tente uma palavra mais simples. Se tiver dúvida, ponha no lixo comum, nunca pilhas e baterias.</p>
              <Ligacao className="botao botao--secundario" href="/#tipos">Ver os tipos de coleta</Ligacao>
            </div>
          )}
        </div>

        {maisBuscados.length > 0 && (
          <div className="pilha">
            <h2 className="subtitulo">Mais buscados</h2>
            <ul className="mais-buscados">
              {maisBuscados.map((i) => (
                <li key={i.id}><Ligacao className="botao botao--secundario" href={hrefBusca(i.nome)}>{i.nome}</Ligacao></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
