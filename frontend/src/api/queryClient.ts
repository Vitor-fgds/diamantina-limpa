import { QueryClient } from '@tanstack/react-query';
import { ErroApi } from './cliente';

/** Erros 4xx não melhoram tentando de novo; falhas de rede e 5xx têm uma segunda chance. */
export function criarQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (vezes, erro) => vezes < 1 && !(erro instanceof ErroApi && erro.status >= 400 && erro.status < 500),
        refetchOnWindowFocus: false,
      },
    },
  });
}
