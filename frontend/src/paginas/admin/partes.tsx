/** Pedaços repetidos das telas do administrador: topo da página e migalhas. */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icone } from '../../design-system';

export function TopoAdmin({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="pagina-admin__topo">
      <div className="pagina-admin__titulos">
        <p className="rotulo">Administração</p>
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </div>
      {children ? <div className="pagina-admin__acoes">{children}</div> : null}
    </div>
  );
}

/** Botão-link primário com o ícone "mais" ("Novo ponto", "Nova rota"). */
export function LinkNovo({ para, children }: { para: string; children: ReactNode }) {
  return <Link className="botao botao--primario" to={para}><Icone nome="mais" />{children}</Link>;
}

export function MigalhasAdmin({ lista, rotuloLista, atual }: { lista: string; rotuloLista: string; atual: string }) {
  return (
    <nav className="migalhas migalhas--admin" aria-label="Você está em">
      <ol><li><Link to={lista}>{rotuloLista}</Link></li><li><span aria-current="page">{atual}</span></li></ol>
    </nav>
  );
}

/** Erro de um bloco que não é um campo só (mapa, tipos, bairros). */
export function ErroLinha({ texto }: { texto: string }) {
  return <p className="campo__erro" role="alert"><Icone nome="erro" /><span>Erro: {texto}</span></p>;
}
