/** Corpo do painel do mapa: lista de pontos ou rotas (o equivalente acessível do mapa), detalhes e "Perto de mim". */
import { useNavigate } from 'react-router';
import { Aviso, Botao, Carregando, EstadoVazio, Icone, Ligacao, MensagemErro, NOME_TIPO, SeloStatus, SeloTipo } from '../../design-system';
import { ACESSO } from '../../conteudo/cidade';
import type { Ponto, Rota } from '../../tipos/api';
import { formatarDias, formatarDistancia, formatarFaixa, formatarHorario, listarComE, maiuscula } from '../../utils/formatar';
import { distanciaMetros, linkComoChegar } from '../../utils/geo';
import { MENSAGEM_FALHA } from '../../utils/localizacao';
import { emOrdem, hrefMapa, idLinkPonto, idLinkRota, pontosVisiveis, rotasVisiveis, selecionarPonto, selecionarRota, type EstadoMapa } from './filtros';
import type { EstadoPerto } from './usePertoDeMim';

interface PertoNaLista { ponto: Ponto; metros: number }

interface Props {
  estado: EstadoMapa;
  pontos: ReadonlyArray<Ponto>;
  rotas: ReadonlyArray<Rota>;
  carregando: boolean;
  erro: boolean;
  tentar: () => void;
  pontoSel?: Ponto;
  rotaSel?: Rota;
  perto: EstadoPerto | null;
  pertoLista: ReadonlyArray<PertoNaLista>;
  tentarPerto: () => void;
  sairPerto: () => void;
}

function LinhaEndereco({ p }: { p: Ponto }) {
  return <p className="cartao__linha"><Icone nome="local" tamanho={20} /><span>{p.endereco} · {p.bairro}</span></p>;
}

function CartaoPonto({ p, estado, metros }: { p: Ponto; estado: EstadoMapa; metros?: number }) {
  if (!p.ativo) {
    return (
      <article className="cartao cartao-lista cartao-inativo">
        <div className="selos"><SeloStatus status="inativo" /></div>
        <h3 className="cartao__titulo">{p.nome}</h3>
        <LinhaEndereco p={p} />
        <p className="cartao__linha"><Icone nome="pausa" tamanho={20} /><span>Em manutenção. Use outro ponto por perto.</span></p>
      </article>
    );
  }
  return (
    <article className="cartao cartao--link cartao-lista">
      <div className="selos">{emOrdem(p.tipos).map((t) => <SeloTipo key={t} tipo={t} />)}</div>
      <h3 className="cartao__titulo"><Ligacao id={idLinkPonto(p.id)} href={hrefMapa(selecionarPonto(estado, p))}>{p.nome}</Ligacao></h3>
      <LinhaEndereco p={p} />
      {metros !== undefined ? (
        <p className="cartao__linha distancia"><Icone nome="seta" tamanho={20} /><span><span className="forte">{formatarDistancia(metros)}</span> de você</span></p>
      ) : null}
    </article>
  );
}

/** Todos os pontos dos tipos marcados, sem distância. */
function ListaPontos({ pontos, estado }: { pontos: ReadonlyArray<Ponto>; estado: EstadoMapa }) {
  return pontosVisiveis(pontos, estado.tipos).map((p) => <CartaoPonto key={p.id} p={p} estado={estado} />);
}

function DetalhePonto({ p, perto }: { p: Ponto; perto: EstadoPerto | null }) {
  const navegar = useNavigate();
  const origem = perto?.estado === 'ok' ? perto : null;
  const acesso = ACESSO[p.acessibilidade];
  return (
    <div className="detalhe">
      <div className="selos">
        {emOrdem(p.tipos).map((t) => <SeloTipo key={t} tipo={t} />)}
        <SeloStatus status={p.ativo ? 'ativo' : 'inativo'} />
      </div>
      {!p.ativo ? <Aviso estado="aviso">este ponto está em manutenção e não recebe lixo agora. Use outro ponto por perto.</Aviso> : null}
      <div className="detalhe__bloco">
        <LinhaEndereco p={p} />
        {origem ? (
          <p className="cartao__linha distancia"><Icone nome="seta" tamanho={20} /><span className="forte">{formatarDistancia(distanciaMetros(origem, p))} de você</span></p>
        ) : null}
      </div>
      <div className="detalhe__bloco">
        <h3 className="detalhe__titulo">Dias e horários</h3>
        <ul className="horarios">
          {p.horarios.map((h) => (
            <li key={h.tipo}><SeloTipo tipo={h.tipo} /><span className="paragrafo">{formatarHorario(h)}</span></li>
          ))}
        </ul>
      </div>
      <div className="detalhe__bloco">
        <h3 className="detalhe__titulo">Acessibilidade</h3>
        <p className="cartao__linha"><Icone nome="info" tamanho={20} /><span><span className="forte">{acesso.titulo}.</span> {acesso.texto}</span></p>
      </div>
      <div className="painel-acoes">
        <a className="botao botao--primario" href={linkComoChegar(p, origem)} target="_blank" rel="noopener noreferrer">
          <Icone nome="mapa" />Como chegar<span className="so-leitor"> (abre o OpenStreetMap em outra aba)</span>
        </a>
        <Botao variante="secundario" icone="megafone" onClick={() => navegar(`/reportar?lat=${p.lat}&lng=${p.lng}`)}>
          Reportar problema aqui
        </Botao>
      </div>
    </div>
  );
}

function DetalheRota({ r, estado }: { r: Rota; estado: EstadoMapa }) {
  return (
    <div className="detalhe">
      <div className="selos"><SeloTipo tipo={r.tipo} /></div>
      <div className="detalhe__bloco">
        <p className="cartao__linha"><Icone nome="caminhao" tamanho={20} /><span className="forte">{maiuscula(formatarDias(r.dias))}</span></p>
        <p className="cartao__linha"><Icone nome="relogio" tamanho={20} /><span className="forte">{maiuscula(formatarFaixa(r.inicio, r.fim))}</span></p>
      </div>
      <div className="detalhe__bloco">
        <h3 className="detalhe__titulo">Bairros atendidos</h3>
        <ul className="bairros">{r.bairros.map((b) => <li key={b}>{b}</li>)}</ul>
      </div>
      <p className="apoio">Deixe o saco fechado na calçada até 1 hora antes. O caminhão passa uma vez em cada rua, nesse horário.</p>
      <div className="painel-acoes">
        <Ligacao className="botao botao--secundario" href={hrefMapa({ ...estado, modo: 'pontos', tipos: [r.tipo], rota: null, ponto: null, perto: false })}>
          <Icone nome="local" />Ver pontos de {NOME_TIPO[r.tipo]}
        </Ligacao>
      </div>
    </div>
  );
}

interface PertoProps extends Pick<Props, 'estado' | 'pontos' | 'pertoLista' | 'tentarPerto' | 'sairPerto'> {
  perto: EstadoPerto;
}

/** "Perto de mim": pedindo permissão, negada (com a lista completa) ou os pontos mais próximos. */
function ConteudoPerto({ perto, estado, pontos, pertoLista, tentarPerto, sairPerto }: PertoProps) {
  switch (perto.estado) {
    case 'pedindo':
      return (
        <>
          <Aviso estado="info">o navegador vai pedir para usar a sua localização. Toque em “Permitir”.</Aviso>
          <Carregando texto="Procurando onde você está…" cartoes={2} />
        </>
      );
    case 'negada':
      return (
        <>
          <Aviso estado="aviso">
            {MENSAGEM_FALHA[perto.falha]} Você também pode buscar um endereço acima. O mapa e a lista abaixo continuam funcionando.
          </Aviso>
          <div className="painel-acoes">
            <Botao variante="secundario" onClick={tentarPerto}>Tentar de novo</Botao>
            <Botao variante="secundario" onClick={sairPerto}>Ver todos os pontos</Botao>
          </div>
          <ListaPontos pontos={pontos} estado={estado} />
        </>
      );
    case 'ok':
      return (
        <>
          {perto.origem ? <Aviso estado="info">distâncias a partir do endereço buscado: {perto.origem}.</Aviso> : null}
          {perto.longe ? <Aviso estado="info">você parece estar longe de Diamantina. As distâncias abaixo contam a partir da Rua da Quitanda, no Centro.</Aviso> : null}
          {estado.tipos.length > 0 && pertoLista.length === 0 ? (
            <EstadoVazio icone="local" nivelTitulo={3} titulo="Nenhum ponto por perto" texto="Nenhum ponto ativo aceita os tipos marcados. Marque outros tipos acima." />
          ) : null}
          {pertoLista.map((r) => <CartaoPonto key={r.ponto.id} p={r.ponto} estado={estado} metros={r.metros} />)}
        </>
      );
  }
}

export default function ConteudoPainel({ estado, pontos, rotas, carregando, erro, tentar, pontoSel, rotaSel, perto, pertoLista, tentarPerto, sairPerto }: Props) {
  if (carregando) return <Carregando texto="Carregando pontos de coleta…" cartoes={3} />;
  if (erro) {
    return (
      <MensagemErro titulo="os pontos e as rotas não carregaram." onTentarDeNovo={tentar}>
        Pode ser a internet. Tente de novo em instantes.
      </MensagemErro>
    );
  }
  if (pontoSel) return <DetalhePonto p={pontoSel} perto={perto} />;
  if (rotaSel) return <DetalheRota r={rotaSel} estado={estado} />;

  const vazioSemFiltro = estado.tipos.length === 0 ? (
    <EstadoVazio icone="mapa" nivelTitulo={3} titulo="Nenhum tipo marcado" texto="Marque pelo menos um tipo de coleta acima para ver os pontos e as rotas." />
  ) : null;

  if (estado.modo === 'rotas') {
    return (
      <>
        {vazioSemFiltro}
        {rotasVisiveis(rotas, estado.tipos, null).map((r) => (
          <article className="cartao cartao--link cartao-lista" key={r.id}>
            <div className="selos"><SeloTipo tipo={r.tipo} /></div>
            <h3 className="cartao__titulo"><Ligacao id={idLinkRota(r.id)} href={hrefMapa(selecionarRota(estado, r))}>{r.nome}</Ligacao></h3>
            <p className="cartao__linha"><Icone nome="caminhao" tamanho={20} /><span>{maiuscula(formatarDias(r.dias))}</span></p>
            <p className="cartao__linha"><Icone nome="relogio" tamanho={20} /><span>{maiuscula(formatarFaixa(r.inicio, r.fim))}</span></p>
            <p className="cartao__linha"><Icone nome="local" tamanho={20} /><span>{listarComE(r.bairros)}</span></p>
          </article>
        ))}
      </>
    );
  }

  return (
    <>
      {vazioSemFiltro}
      {perto ? (
        <ConteudoPerto perto={perto} estado={estado} pontos={pontos} pertoLista={pertoLista} tentarPerto={tentarPerto} sairPerto={sairPerto} />
      ) : (
        <ListaPontos pontos={pontos} estado={estado} />
      )}
    </>
  );
}
