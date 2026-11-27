import { Carregando, Icone, Ligacao, MensagemErro, SeloTipo } from '../../design-system';
import { estadoDe, usePontos, useRotas, useTipos } from '../../api/publico';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { diaDeHoje } from '../../utils/formatar';
import CampoBusca from './CampoBusca';
import { CartaoTipo } from './CartaoTipo';
import { caminhaoDeHoje, cartoesTipos } from './modelos';

/** Início: busca, caminhão de hoje, tipos de coleta e como funciona (protótipo, linhas 2322–2413). */
export default function Inicio() {
  useTituloPagina('Início');
  const tipos = useTipos();
  const pontos = usePontos();
  const rotas = useRotas();
  const estadoTipos = estadoDe(tipos, pontos, rotas);

  return (
    <>
      <section className="destaque" aria-labelledby="titulo-inicio">
        <div className="conteudo destaque__grade">
          <div className="destaque__texto">
            <p className="rotulo">Diamantina (MG) · coleta de lixo</p>
            <h1 className="titulo-display" id="titulo-inicio">Saiba onde e quando descartar o seu lixo</h1>
            <p className="paragrafo-grande">Pontos de entrega, dias do caminhão e o jeito certo de separar, perto de você.</p>
            <CampoBusca id="inicio" rotulo="Onde descarto isso?" />
            <div className="acoes acoes--bloco">
              <Ligacao className="botao botao--primario" href="/mapa"><Icone nome="mapa" />Ver mapa</Ligacao>
              <Ligacao className="botao botao--secundario" href="/mapa?perto=1"><Icone nome="local" />Pontos perto de mim</Ligacao>
            </div>
          </div>
          <CaminhaoDeHoje consulta={rotas} />
        </div>
      </section>

      <section className="secao" id="tipos" aria-labelledby="titulo-tipos">
        <div className="conteudo">
          <div className="cabeca-secao">
            <h2 className="titulo-secao" id="titulo-tipos">Tipos de coleta</h2>
            <p className="apoio">Cada tipo tem uma cor, um ícone e um traço no mapa. Escolha um para ver o que vai nele.</p>
          </div>
          {estadoTipos.erro ? (
            <MensagemErro titulo="os tipos de coleta não carregaram." onTentarDeNovo={estadoTipos.tentar}>
              Pode ser a internet. Tente de novo em instantes.
            </MensagemErro>
          ) : estadoTipos.carregando ? (
            <Carregando texto="Carregando os tipos de coleta…" cartoes={2} />
          ) : (
            <div className="grade-tipos grade-tipos--4">
              {cartoesTipos(tipos.data ?? [], pontos.data ?? [], rotas.data ?? []).map((c) => (
                <CartaoTipo key={c.id} cartao={c} completo />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="secao secao--fundo" aria-labelledby="titulo-como">
        <div className="conteudo">
          <div className="cabeca-secao">
            <h2 className="titulo-secao" id="titulo-como">Como funciona a coleta em Diamantina</h2>
          </div>
          <ol className="passos">
            <li className="passo">
              <span className="passo__numero" aria-hidden="true">1</span>
              <h3 className="subtitulo">Separe em casa</h3>
              <p className="paragrafo">Use um saco para o lixo comum e outro para o reciclável. Vidro e eletrônicos ficam à parte.</p>
            </li>
            <li className="passo">
              <span className="passo__numero" aria-hidden="true">2</span>
              <h3 className="subtitulo">Deixe para o caminhão ou leve a um ponto</h3>
              <p className="paragrafo">Ponha o saco na calçada no dia da rota do seu bairro. Fora do dia, leve a um ponto de entrega.</p>
            </li>
            <li className="passo">
              <span className="passo__numero" aria-hidden="true">3</span>
              <h3 className="subtitulo">Avise quando algo der errado</h3>
              <p className="paragrafo">Contêiner cheio ou caminhão que não passou? Abra o ponto no mapa e reporte o problema.</p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}

function CaminhaoDeHoje({ consulta }: { consulta: ReturnType<typeof useRotas> }) {
  const hoje = caminhaoDeHoje(consulta.data ?? [], diaDeHoje());
  return (
    <aside className="hoje" aria-labelledby="titulo-hoje">
      <p className="rotulo">Caminhão da coleta</p>
      <h2 className="subtitulo" id="titulo-hoje">{hoje.titulo}</h2>
      {consulta.isError ? (
        <MensagemErro titulo="as rotas de hoje não carregaram." onTentarDeNovo={() => void consulta.refetch()}>
          Pode ser a internet. Os pontos de entrega continuam abertos.
        </MensagemErro>
      ) : consulta.isPending ? (
        <Carregando texto="Carregando as rotas de hoje…" cartoes={1} />
      ) : hoje.rotas.length > 0 ? (
        <>
          <ul className="hoje__lista">
            {hoje.rotas.map((r) => (
              <li className="hoje__item" key={r.id}>
                <SeloTipo tipo={r.tipo} />
                <p className="paragrafo"><span className="forte">{r.faixa}</span>, em {r.bairros}.</p>
                <Ligacao href={r.href}>Ver a rota no mapa</Ligacao>
              </li>
            ))}
          </ul>
          <p className="apoio">Deixe o saco fechado na calçada até 1 hora antes do horário.</p>
        </>
      ) : (
        <p className="paragrafo">Hoje o caminhão não passa. Os pontos de entrega continuam abertos.</p>
      )}
    </aside>
  );
}
