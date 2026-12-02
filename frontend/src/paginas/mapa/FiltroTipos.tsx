/**
 * Tipos de coleta do mapa no celular: um botão "Tipos" (com os ícones dos marcados) que abre um painel com os 4
 * tipos em grade 2 × 2. Substitui a faixa de chips que rolava para o lado. Esc ou toque fora fecha.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { ChipFiltro, Icone, NOME_TIPO, type TipoColeta } from '../../design-system';
import { ORDEM_TIPOS } from '../../conteudo/tipos-coleta';

interface Props {
  tipos: ReadonlyArray<TipoColeta>;
  erro: boolean;
  onAlternar: (tipo: TipoColeta, marcado: boolean) => void;
}

export default function FiltroTipos({ tipos, erro, onAlternar }: Props) {
  const [aberto, setAberto] = useState(false);
  const id = `tipos-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); botao.current?.focus(); } };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', tecla); };
  }, [aberto]);

  const resumo = tipos.length === ORDEM_TIPOS.length ? 'todos' : tipos.length === 0 ? 'nenhum' : tipos.map((t) => NOME_TIPO[t]).join(', ');
  return (
    <div className="filtro-tipos" ref={caixa} data-qtd={tipos.length}>
      <button ref={botao} type="button" className={`filtro-tipos__botao${erro ? ' filtro-tipos__botao--erro' : ''}`}
        aria-label={`Tipos: ${resumo}`} aria-expanded={aberto} aria-controls={id} onClick={() => setAberto((x) => !x)}>
        <span className="filtro-tipos__rotulo" aria-hidden="true">Tipos</span>
        <span className="filtro-tipos__marcados" aria-hidden="true">
          {tipos.length
            ? tipos.map((t) => <span key={t} className={`filtro-tipos__ponto tipo-${t}`}><Icone nome={t} tamanho={16} /></span>)
            : <span className="filtro-tipos__nenhum">Nenhum</span>}
        </span>
        <Icone nome="chevron" tamanho={20} className={aberto ? 'filtro-tipos__seta--aberta' : undefined} />
      </button>
      {aberto ? (
        <div className="filtro-tipos__painel" id={id} role="group" aria-label="Tipos de coleta">
          {ORDEM_TIPOS.map((t) => (
            <ChipFiltro key={t} tipo={t} marcado={tipos.includes(t)} erro={erro} onAlternar={(m) => onAlternar(t, m)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
