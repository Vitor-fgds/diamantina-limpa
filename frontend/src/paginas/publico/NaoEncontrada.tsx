import { Icone, Ligacao } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';

/** 404 do site público, igual ao protótipo. */
export default function NaoEncontrada() {
  useTituloPagina('Página não encontrada');
  return (
    <div className="conteudo nao-achou">
      <div className="vazio">
        <div className="vazio__figura" aria-hidden="true"><Icone nome="local" tamanho={48} /></div>
        <p className="rotulo">Erro 404</p>
        <h1 className="titulo-display">Esta página não existe</h1>
        <p className="vazio__texto">O endereço pode ter mudado ou ter sido digitado errado. Escolha para onde ir:</p>
        <div className="acoes acoes--bloco">
          <Ligacao className="botao botao--primario" href="/">Ir para o início</Ligacao>
          <Ligacao className="botao botao--secundario" href="/mapa"><Icone nome="mapa" />Ver mapa</Ligacao>
          <Ligacao className="botao botao--secundario" href="/onde-descartar"><Icone nome="busca" />Onde descarto isso?</Ligacao>
        </div>
      </div>
    </div>
  );
}
