import { Icone, Ligacao } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';

/** 404 dentro da área do administrador, igual ao protótipo. */
export default function NaoEncontradaAdmin() {
  useTituloPagina('Página não encontrada');
  return (
    <div className="vazio vazio--esquerda">
      <div className="vazio__figura" aria-hidden="true"><Icone nome="local" tamanho={48} /></div>
      <p className="rotulo">Erro 404</p>
      <h1 className="vazio__titulo">Esta página não existe</h1>
      <p className="vazio__texto">O ponto, a rota ou o reporte pode ter sido removido, ou o endereço está errado.</p>
      <div className="acoes acoes--bloco"><Ligacao className="botao botao--primario" href="/admin">Ir para o painel</Ligacao></div>
    </div>
  );
}
