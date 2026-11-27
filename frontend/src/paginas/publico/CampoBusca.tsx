import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { Botao, CampoTexto, Sugestoes, type ItemSugestao } from '../../design-system';
import { useItens } from '../../api/publico';
import { hrefBusca, sugestoesBusca } from './modelos';

interface Props {
  /** "inicio" ou "pagina": forma os ids do campo e da lista (busca-inicio, sug-inicio). */
  id: 'inicio' | 'pagina';
  rotulo: string;
  /** Termo da URL (?q=). Quando muda, o campo acompanha. */
  termoInicial?: string;
}

/**
 * Busca do "Onde descarto isso?" com sugestões (combobox): setas escolhem, Enter busca ou abre a sugestão
 * ativa, Esc fecha a lista. Buscar leva a /onde-descartar?q=.
 */
export default function CampoBusca({ id, rotulo, termoInicial = '' }: Props) {
  const navegar = useNavigate();
  const { data: itens = [] } = useItens();
  const [termo, setTermo] = useState(termoInicial);
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);

  // Voltar do navegador ou outra busca muda o ?q=: o campo mostra o termo novo.
  const [qAnterior, setQAnterior] = useState(termoInicial);
  if (qAnterior !== termoInicial) {
    setQAnterior(termoInicial);
    setTermo(termoInicial);
    setAberto(false);
    setAtivo(-1);
  }

  const sugestoes = termo ? sugestoesBusca(itens, termo) : [];
  const mostrar = aberto && sugestoes.length > 0;
  const itemAtivo = mostrar && ativo >= 0 ? sugestoes[ativo] : undefined;
  const idLista = `sug-${id}`;

  function ir(t: string) {
    setAberto(false);
    setAtivo(-1);
    navegar(hrefBusca(t));
  }

  function escolher(it: ItemSugestao) {
    setTermo(it.rotulo);
    ir(it.rotulo);
  }

  function enviar(e?: FormEvent) {
    e?.preventDefault();
    const t = termo.trim();
    if (t) ir(t);
  }

  function tecla(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAberto(true);
      setAtivo((a) => Math.min(sugestoes.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAtivo((a) => Math.max(-1, a - 1));
    } else if (e.key === 'Enter' && itemAtivo) {
      e.preventDefault();
      escolher(itemAtivo);
    } else if (e.key === 'Escape' && mostrar) {
      e.preventDefault();
      setAberto(false);
      setAtivo(-1);
    }
  }

  return (
    <form className="busca-linha" role="search" onSubmit={enviar}>
      <div className="sugestoes-ancora">
        <CampoTexto
          id={`busca-${id}`}
          rotulo={rotulo}
          busca
          placeholder="Ex.: pilha, caixa de pizza"
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-autocomplete="list"
          aria-controls={idLista}
          aria-expanded={mostrar}
          aria-activedescendant={itemAtivo ? `${idLista}-${itemAtivo.id}` : undefined}
          value={termo}
          onChange={(e) => { setTermo(e.target.value); setAberto(true); setAtivo(-1); }}
          onKeyDown={tecla}
          onFocus={() => { if (termo) setAberto(true); }}
          onBlur={() => { setAberto(false); setAtivo(-1); }}
        />
        {mostrar && <Sugestoes id={idLista} itens={sugestoes} ativo={itemAtivo?.id} onEscolher={escolher} />}
      </div>
      <Botao type="submit" variante="secundario" icone="busca">Buscar</Botao>
    </form>
  );
}
