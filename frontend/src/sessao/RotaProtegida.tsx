import { Navigate, Outlet, useLocation } from 'react-router';
import type { Perfil } from '../tipos/api';
import { Carregando, MensagemErro } from '../design-system';
import { useSessao } from './useSessao';
import { hrefEntrar } from './voltar';
import LayoutPublico from '../layouts/LayoutPublico';
import NaoEncontrada from '../paginas/publico/NaoEncontrada';

/**
 * Guarda de rota. perfil="USUARIO": qualquer pessoa conectada · perfil="ADMIN": só administrador.
 * Visitante vai para /entrar?voltar=<rota atual>. Cidadão em rota de admin vê a 404 (não revela que a área existe).
 */
export default function RotaProtegida({ perfil }: { perfil: Perfil }) {
  const { usuario, isError, refetch } = useSessao();
  const { pathname, search } = useLocation();

  if (isError) {
    return (
      <div className="secao"><div className="conteudo">
        <MensagemErro titulo="não foi possível confirmar sua sessão." onTentarDeNovo={() => void refetch()}>
          Confira sua internet e tente de novo.
        </MensagemErro>
      </div></div>
    );
  }
  if (usuario === undefined) {
    return <div className="secao"><div className="conteudo"><Carregando texto="Carregando…" cartoes={1} /></div></div>;
  }
  if (usuario === null) return <Navigate to={hrefEntrar(pathname + search)} replace />;
  if (perfil === 'ADMIN' && usuario.perfil !== 'ADMIN') return <LayoutPublico><NaoEncontrada /></LayoutPublico>;
  return <Outlet />;
}
