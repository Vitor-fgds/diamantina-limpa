import { useTituloPagina } from '../hooks/useTituloPagina';

/** Página ainda em construção: só o título. Cada fase troca pela tela do protótipo. */
export default function PaginaProvisoria({ titulo, admin = false }: { titulo: string; admin?: boolean }) {
  useTituloPagina(titulo);
  return admin
    ? <h1 className="titulo-display">{titulo}</h1>
    : <div className="secao"><div className="conteudo"><h1 className="titulo-display">{titulo}</h1></div></div>;
}
