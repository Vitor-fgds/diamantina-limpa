import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ProvedorLink } from './design-system';
import { ProvedorAvisos } from './avisos/ProvedorAvisos';

/** Dados, links do design system como Link do router e avisos. O RouterProvider vai dentro. */
export function Provedores({ cliente, children }: { cliente: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={cliente}>
      <ProvedorLink render={({ href, ...p }) => <Link to={href} {...p} />}>
        <ProvedorAvisos>{children}</ProvedorAvisos>
      </ProvedorLink>
    </QueryClientProvider>
  );
}
