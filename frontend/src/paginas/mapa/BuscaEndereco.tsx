/**
 * Busca por endereço (rua, praça, lugar) em Diamantina. Não é um <form>: também vive dentro do formulário de ponto.
 * Busca ao apertar Enter ou "Buscar" (nunca a cada letra) e mostra até 5 lugares para escolher.
 */
import { useId, useState, type KeyboardEvent } from 'react';
import { Botao, CampoTexto, Icone } from '../../design-system';
import { useBuscaEndereco } from '../../api/publico';
import { ErroApi } from '../../api/cliente';
import type { Endereco } from '../../tipos/api';

interface Props {
  rotulo?: string;
  dica?: string;
  onEscolher: (e: Endereco) => void;
}

export default function BuscaEndereco({ rotulo = 'Buscar endereço', dica, onEscolher }: Props) {
  const id = `busca-end-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [texto, setTexto] = useState('');
  const [termo, setTermo] = useState('');
  const [erroCampo, setErroCampo] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const { data, isFetching, isError, error } = useBuscaEndereco(termo);

  const buscar = () => {
    const t = texto.trim().replace(/\s+/g, ' ');
    if (t.length < 3) { setErroCampo('digite pelo menos 3 letras do endereço.'); return; }
    setErroCampo('');
    setEscolhido(null);
    setTermo(t);
  };
  const tecla = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); buscar(); }
  };
  const escolher = (e: Endereco) => { setEscolhido(e.nome); onEscolher(e); };

  const mostrarLista = termo && !isFetching && !escolhido;
  return (
    <div className="busca-endereco" role="search" aria-label={rotulo}>
      <div className="busca-endereco__linha">
        <CampoTexto id={id} busca rotulo={rotulo} autoComplete="street-address" enterKeyHint="search" aria-describedby={dica ? `${id}-ajuda` : undefined}
          placeholder="Ex.: Rua da Quitanda" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla} />
        <Botao variante="secundario" icone="busca" carregando={isFetching} onClick={buscar}>Buscar</Botao>
      </div>
      {dica ? <p className="campo__dica" id={`${id}-ajuda`}>{dica}</p> : null}
      {erroCampo ? <p className="campo__erro" role="alert"><Icone nome="erro" /><span>Erro: {erroCampo}</span></p> : null}
      <div aria-live="polite">
        {isError && !isFetching ? (
          <p className="campo__erro"><Icone nome="erro" /><span>Erro: {error instanceof ErroApi ? error.message : 'a busca não respondeu. Tente de novo.'}</span></p>
        ) : null}
        {mostrarLista && data && data.length === 0 ? (
          <p className="campo__dica">Não encontramos “{termo}” em Diamantina. Tente só o nome da rua, sem número, ou marque no mapa.</p>
        ) : null}
        {mostrarLista && data && data.length > 0 ? (
          <ul className="busca-endereco__lista" aria-label="Endereços encontrados">
            {data.map((e) => (
              <li key={`${e.lat},${e.lng}`}>
                <button type="button" className="busca-endereco__opcao" onClick={() => escolher(e)}>
                  <Icone nome="local" /><span>{e.nome}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {escolhido ? <p className="campo__dica">Mostrando: {escolhido}.</p> : null}
      </div>
    </div>
  );
}
