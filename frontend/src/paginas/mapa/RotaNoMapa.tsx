import { Navigate, useParams } from 'react-router';

/** /mapa/rota/:id (endereço do protótipo) → /mapa?modo=rotas&rota=:id */
export default function RotaNoMapa() {
  const { id = '' } = useParams();
  return <Navigate to={`/mapa?${new URLSearchParams({ modo: 'rotas', rota: id })}`} replace />;
}
