import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provedores } from './Provedores';
import { criarQueryClient } from './api/queryClient';
import { rotas } from './rotas';
import { definirAoExpirar } from './api/cliente';
import { limparSessao } from './sessao/useSessao';
import { hrefEntrar } from './sessao/voltar';

const cliente = criarQueryClient();
const roteador = createBrowserRouter(rotas);

// 401 numa chamada protegida: a sessão venceu. Esquece a pessoa e leva ao /entrar, que traz de volta depois.
// Navega antes de limpar (com flushSync), senão a RotaProtegida da página atual mandaria para /entrar sem o expirou=1.
definirAoExpirar(() => {
  const { pathname, search } = roteador.state.location;
  if (pathname === '/entrar') { limparSessao(cliente); return; }
  void roteador.navigate(hrefEntrar(pathname + search, { expirou: '1' }), { replace: true, flushSync: true })
    .then(() => limparSessao(cliente));
});

export default function App() {
  return (
    <Provedores cliente={cliente}>
      <RouterProvider router={roteador} />
    </Provedores>
  );
}
