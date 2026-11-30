import { useParams } from 'react-router';
import { Carregando, Icone, Ligacao, MensagemErro, NOME_TIPO, type TipoColeta as Tipo } from '../../design-system';
import { estadoDe, useItens, usePontos, useRotas, useTipos } from '../../api/publico';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { CartaoTipo } from './CartaoTipo';
import { cartoesTipos, modeloTipo } from './modelos';
import NaoEncontrada from './NaoEncontrada';

function ehTipo(v: string | undefined): v is Tipo {
  return v !== undefined && Object.hasOwn(NOME_TIPO, v);
}

export default function TipoColeta() {
  const { tipo } = useParams();
  if (!ehTipo(tipo)) return <NaoEncontrada />;
  return <PaginaTipo tipo={tipo} />;
}

/** Página de um tipo de coleta (protótipo, linhas 2415–2518). Textos em src/conteudo; "Pode descartar" vem dos itens. */
function PaginaTipo({ tipo }: { tipo: Tipo }) {
  useTituloPagina(`Coleta ${NOME_TIPO[tipo]}`);
  const tipos = useTipos();
  const pontos = usePontos();
  const rotas = useRotas();
  const itens = useItens();
  const estado = estadoDe(tipos, pontos, rotas, itens);
  const pronto = !estado.carregando && !estado.erro;
  const tp = modeloTipo(tipo, tipos.data ?? [], pontos.data ?? [], rotas.data ?? [], itens.data ?? []);

  return (
    <>
      <div className="destaque">
        <div className="conteudo">
          <nav className="migalhas" aria-label="Você está em">
            <ol>
              <li><Ligacao href="/">Início</Ligacao></li>
              <li><Ligacao href="/#tipos">Tipos de coleta</Ligacao></li>
              <li><span aria-current="page">{tp.nome}</span></li>
            </ol>
          </nav>
          <div className="tipo-cabeca">
            <span className={`tipo-cabeca__quadro tipo-${tipo}`} aria-hidden="true"><Icone nome={tipo} tamanho={48} /></span>
            <div className="pilha pilha--4">
              <p className="rotulo">Tipo de coleta</p>
              <h1 className="titulo-display">{tp.nome}</h1>
              {tp.resumo && <p className="paragrafo-grande">{tp.resumo}</p>}
              <div className="acoes acoes--bloco">
                <Ligacao className="botao botao--primario" href={tp.hrefPontos}><Icone nome="local" />Ver pontos no mapa</Ligacao>
                {pronto && tp.rota && (
                  <Ligacao className="botao botao--secundario" href={tp.hrefRota}><Icone nome="caminhao" />Ver rota do caminhão</Ligacao>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="secao" aria-label="Sobre a coleta">
        <div className="conteudo pilha pilha--5">
          <div className="grade-duas">
            <div className="pilha">
              <h2 className="subtitulo">O que é</h2>
              <p className="paragrafo">{tp.oQueE}</p>
            </div>
            <div className="pilha">
              <h2 className="subtitulo">Como funciona</h2>
              <p className="paragrafo">{tp.comoFunciona}</p>
            </div>
            <div className="pilha">
              <h2 className="subtitulo">Para onde vai</h2>
              <p className="paragrafo">{tp.paraOndeVai}</p>
            </div>
            <div className="pilha">
              <h2 className="subtitulo">Por que separar</h2>
              <p className="paragrafo">{tp.porQueSeparar}</p>
            </div>
          </div>

          {estado.erro ? (
            <MensagemErro titulo="os dias e os pontos de entrega não carregaram." onTentarDeNovo={estado.tentar}>
              Pode ser a internet. Tente de novo em instantes.
            </MensagemErro>
          ) : estado.carregando ? (
            <Carregando texto="Carregando dias, horários e pontos…" cartoes={2} />
          ) : (
            <>
              <div className="pilha">
                <h2 className="subtitulo">Dias e horários</h2>
                <div className="quando">
                  {tp.rota && (
                    <div className="cartao">
                      <p className="cartao__linha"><Icone nome="caminhao" tamanho={20} /><span className="forte">Caminhão na porta</span></p>
                      <p className="paragrafo">{tp.rota.dias}, {tp.rota.faixa}.</p>
                      <p className="apoio">Bairros: {tp.rota.bairros}.</p>
                      <Ligacao href={tp.hrefRota}>Ver a rota no mapa</Ligacao>
                    </div>
                  )}
                  <div className="cartao">
                    <p className="cartao__linha"><Icone nome="local" tamanho={20} /><span className="forte">Pontos de entrega</span></p>
                    <p className="paragrafo">{tp.pontosTexto}</p>
                    <Ligacao href={tp.hrefPontos}>Ver pontos no mapa</Ligacao>
                  </div>
                </div>
              </div>

              <div className="grade-duas">
                <div className="pilha">
                  <h2 className="bloco-titulo titulo-pode"><Icone nome="sucesso" />Pode descartar</h2>
                  <ul className="lista-marcada lista-marcada--pode">
                    {tp.pode.map((nome) => (
                      <li key={nome}><Icone nome="check" /><span className="lista-marcada__nome">{nome}</span></li>
                    ))}
                  </ul>
                </div>
                <div className="pilha">
                  <h2 className="bloco-titulo titulo-nao"><Icone nome="erro" />Não pode descartar</h2>
                  <p className="apoio">Cada item mostra onde ele deve ser descartado.</p>
                  <ul className="lista-marcada lista-marcada--nao">
                    {tp.naoPode.map((n) => (
                      <li key={n.nome}>
                        <Icone nome="fechar" />
                        <span className="lista-marcada__nome">{n.nome}</span>
                        <span className="vai-em__destino">
                          <span className="vai-em__rotulo">Descarte em:</span>
                          <Ligacao className="vai-em" href={n.href}>
                            <span className={`selo-mini tipo-${n.vaiEm}`} aria-hidden="true" />{NOME_TIPO[n.vaiEm]}
                          </Ligacao>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}

          <div className="pilha">
            <h2 className="subtitulo">Como preparar</h2>
            <ol className="preparo">
              {tp.preparo.map((texto, i) => (
                <li key={texto}><span className="preparo__n" aria-hidden="true">{i + 1}</span><span>{texto}</span></li>
              ))}
            </ol>
          </div>

          <div className="pilha">
            <h2 className="subtitulo">Cuidados e por quê</h2>
            <ul className="cuidados">
              {tp.cuidados.map((c) => (
                <li key={c.cuidado}>
                  <Icone nome="aviso" />
                  <div className="cuidados__texto">
                    <p className="forte">{c.cuidado}</p>
                    <p className="paragrafo">{c.porque}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {pronto && (
        <section className="secao secao--fundo" aria-labelledby="titulo-outros">
          <div className="conteudo">
            <div className="cabeca-secao"><h2 className="titulo-secao" id="titulo-outros">Outros tipos de coleta</h2></div>
            <div className="grade-tipos grade-tipos--3">
              {cartoesTipos(tipos.data ?? [], pontos.data ?? [], rotas.data ?? [])
                .filter((c) => c.id !== tipo)
                .map((c) => <CartaoTipo key={c.id} cartao={c} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
