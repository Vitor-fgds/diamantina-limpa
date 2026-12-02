/** Corpo do painel do mapa: lista de pontos ou rotas (o equivalente acessível do mapa), detalhes e "Perto de mim". */
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Alternancia, Aviso, Botao, Carregando, EstadoVazio, Icone, Ligacao, MensagemErro, NOME_TIPO, SeloStatus, SeloTipo, type OpcaoAlternancia } from '../../design-system';
import { ACESSO } from '../../conteudo/cidade';
import type { Caminho, ModoCaminho, Ponto, Rota } from '../../tipos/api';
import { formatarDias, formatarDistancia, formatarDuracao, formatarFaixa, formatarHorario, listarComE, maiuscula } from '../../utils/formatar';
import { distanciaMetros, linkComoChegar, type Coordenada } from '../../utils/geo';
import { MENSAGEM_FALHA } from '../../utils/localizacao';
import { emOrdem, hrefMapa, idLinkPonto, idLinkRota, pontosVisiveis, rotasVisiveis, selecionarPonto, selecionarRota, type EstadoMapa } from './filtros';
import type { EstadoPerto } from './usePertoDeMim';
import type { EstadoPosicao } from './usePosicao';

/** Caminho até o ponto aberto: o modo pedido (null = nenhum) e a resposta do servidor. */
export interface EstadoCaminho {
  modo: ModoCaminho | null;
  carregando: boolean;
  dados?: Caminho;
  erro?: string;
}

const OPCOES_MODO_CAMINHO: ReadonlyArray<OpcaoAlternancia<ModoCaminho>> = [
  { valor: 'pe', rotulo: 'A pé', icone: 'acessibilidade' },
  { valor: 'carro', rotulo: 'De carro', icone: 'caminhao' },
];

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
  /** Sua posição (GPS), acompanhada desde que o mapa abriu. */
  posicao: EstadoPosicao;
  /** De onde contam as distâncias: o GPS ou o endereço buscado. Sem isso, nenhuma distância aparece. */
  origem: Coordenada | null;
  caminho: EstadoCaminho;
  onTracar: (modo: ModoCaminho) => void;
  onLimparCaminho: () => void;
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

/** Todos os pontos dos tipos marcados. Com a sua posição, cada um mostra a distância e os mais perto vêm primeiro. */
function ListaPontos({ pontos, estado, origem }: { pontos: ReadonlyArray<Ponto>; estado: EstadoMapa; origem: Coordenada | null }) {
  const lista = pontosVisiveis(pontos, estado.tipos).map((p) => ({ p, metros: origem ? distanciaMetros(origem, p) : undefined }));
  if (origem) lista.sort((a, b) => Number(b.p.ativo) - Number(a.p.ativo) || (a.metros ?? 0) - (b.metros ?? 0));
  return lista.map(({ p, metros }) => <CartaoPonto key={p.id} p={p} estado={estado} metros={metros} />);
}

/** Linha discreta quando ainda não há posição: diz por que não há distâncias e como ligar. */
function SemPosicao({ posicao, tentar }: { posicao: EstadoPosicao; tentar: () => void }) {
  if (posicao.estado === 'ok') return null;
  if (posicao.estado === 'pedindo') {
    return <p className="dica-posicao" role="status"><Icone nome="alvo" tamanho={20} /><span>Procurando onde você está para mostrar as distâncias…</span></p>;
  }
  if (posicao.estado === 'longe') {
    return <p className="dica-posicao"><Icone nome="alvo" tamanho={20} /><span>Você está longe de Diamantina. As distâncias aparecem quando você estiver na cidade.</span></p>;
  }
  return (
    <p className="dica-posicao">
      <Icone nome="alvo" tamanho={20} />
      <span>Ative a localização para ver a distância até cada ponto. <button type="button" className="link-botao" onClick={tentar}>Ativar localização</button></span>
    </p>
  );
}

interface TracarProps {
  p: Ponto;
  origem: Coordenada | null;
  posicao: EstadoPosicao;
  tentarPosicao: () => void;
  caminho: EstadoCaminho;
  onTracar: (m: ModoCaminho) => void;
  onLimpar: () => void;
}

/** O que aparece embaixo da escolha "A pé / De carro": esperando a posição, traçando, erro ou o resumo. */
function SituacaoCaminho({ origem, posicao, tentarPosicao, caminho }: Omit<TracarProps, 'p' | 'onTracar' | 'onLimpar'>) {
  if (!caminho.modo) return null;
  if (!origem) {
    if (posicao.estado === 'negada') {
      return (
        <>
          <Aviso estado="aviso">{MENSAGEM_FALHA[posicao.falha]}</Aviso>
          <div className="painel-acoes"><Botao variante="secundario" icone="alvo" onClick={tentarPosicao}>Tentar de novo</Botao></div>
        </>
      );
    }
    if (posicao.estado === 'longe') return <Aviso estado="info">você está longe de Diamantina. Use “Abrir no OpenStreetMap” para ver o caminho.</Aviso>;
    return <Carregando texto="Procurando onde você está…" cartoes={1} />;
  }
  if (caminho.carregando) return <Carregando texto="Traçando o caminho pelas ruas…" cartoes={1} />;
  if (caminho.erro) return <Aviso estado="erro">{caminho.erro}</Aviso>;
  if (!caminho.dados) return null;
  const d = caminho.dados;
  return (
    <div className="caminho-resumo" role="status">
      <span className="caminho-resumo__tempo">{formatarDuracao(d.segundos)}</span>
      <span>{formatarDistancia(d.metros)} pelas ruas, {caminho.modo === 'carro' ? 'de carro' : 'a pé'}. A linha roxa no mapa mostra o caminho.</span>
    </div>
  );
}

/** "Como chegar": traça a rota a pé ou de carro, do lugar onde você está até o ponto, e desenha no mapa. */
function TracarRota({ p, onTracar, onLimpar, ...resto }: TracarProps) {
  return (
    <div className="detalhe__bloco tracar">
      <h3 className="detalhe__titulo">Como chegar</h3>
      <Alternancia rotulo="Traçar rota" opcoes={OPCOES_MODO_CAMINHO} valor={resto.caminho.modo ?? ('' as ModoCaminho)} onMudar={onTracar} bloco />
      <SituacaoCaminho {...resto} />
      <div className="painel-acoes">
        {resto.caminho.modo ? <Botao variante="secundario" icone="fechar" onClick={onLimpar}>Limpar rota</Botao> : null}
        <a className="botao botao--secundario" href={linkComoChegar(p, resto.origem)} target="_blank" rel="noopener noreferrer">
          <Icone nome="mapa" />Abrir no OpenStreetMap<span className="so-leitor"> (abre em outra aba)</span>
        </a>
      </div>
      <p className="apoio">Para traçar a rota, a sua posição vai ao serviço de rotas do OpenStreetMap. Nada fica guardado.</p>
    </div>
  );
}

function DetalhePonto({ p, origem, children }: { p: Ponto; origem: Coordenada | null; children?: ReactNode }) {
  const navegar = useNavigate();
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
      {p.ativo ? children : null}
      <div className="painel-acoes">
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
          <ListaPontos pontos={pontos} estado={estado} origem={null} />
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

export default function ConteudoPainel({
  estado, pontos, rotas, carregando, erro, tentar, pontoSel, rotaSel, perto, pertoLista, tentarPerto, sairPerto,
  posicao, origem, caminho, onTracar, onLimparCaminho,
}: Props) {
  if (carregando) return <Carregando texto="Carregando pontos de coleta…" cartoes={3} />;
  if (erro) {
    return (
      <MensagemErro titulo="os pontos e as rotas não carregaram." onTentarDeNovo={tentar}>
        Pode ser a internet. Tente de novo em instantes.
      </MensagemErro>
    );
  }
  if (pontoSel) {
    return (
      <DetalhePonto p={pontoSel} origem={origem}>
        <TracarRota p={pontoSel} origem={origem} posicao={posicao} tentarPosicao={tentarPerto} caminho={caminho} onTracar={onTracar} onLimpar={onLimparCaminho} />
      </DetalhePonto>
    );
  }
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
        <>
          {estado.tipos.length ? <SemPosicao posicao={posicao} tentar={tentarPerto} /> : null}
          <ListaPontos pontos={pontos} estado={estado} origem={origem} />
        </>
      )}
    </>
  );
}
