/** Todas as rotas do app (tabela na skill dl-identidade). Mapa, telas do cidadão (formulários) e admin carregam sob demanda. */
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import LayoutRaiz from './layouts/LayoutRaiz';
import LayoutPublico from './layouts/LayoutPublico';
import RotaProtegida from './sessao/RotaProtegida';
import ErroRota from './paginas/ErroRota';
import Inicio from './paginas/publico/Inicio';
import TipoColeta from './paginas/publico/TipoColeta';
import OndeDescartar from './paginas/publico/OndeDescartar';
import NaoEncontrada from './paginas/publico/NaoEncontrada';
import RotaNoMapa from './paginas/mapa/RotaNoMapa';

/** `lazy` do React Router a partir de um módulo com export default. */
function sobDemanda(importar: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await importar()).default });
}

export const rotas: RouteObject[] = [
  {
    Component: LayoutRaiz,
    ErrorBoundary: ErroRota,
    HydrateFallback: () => null,
    children: [
      {
        Component: LayoutPublico,
        children: [
          { index: true, Component: Inicio },
          { path: 'coleta/:tipo', Component: TipoColeta },
          { path: 'mapa', lazy: sobDemanda(() => import('./paginas/mapa/PaginaMapa')) },
          { path: 'mapa/rota/:id', Component: RotaNoMapa },
          { path: 'onde-descartar', Component: OndeDescartar },
          { path: 'entrar', lazy: sobDemanda(() => import('./paginas/cidadao/Entrar')) },
          { path: 'criar-conta', lazy: sobDemanda(() => import('./paginas/cidadao/CriarConta')) },
          {
            element: <RotaProtegida perfil="USUARIO" />,
            children: [
              { path: 'reportar', lazy: sobDemanda(() => import('./paginas/cidadao/Reportar')) },
              { path: 'meus-reportes', lazy: sobDemanda(() => import('./paginas/cidadao/MeusReportes')) },
              { path: 'meus-reportes/:id', lazy: sobDemanda(() => import('./paginas/cidadao/DetalheReporte')) },
            ],
          },
          { path: '*', Component: NaoEncontrada },
        ],
      },
      {
        path: 'admin',
        element: <RotaProtegida perfil="ADMIN" />,
        children: [
          {
            lazy: sobDemanda(() => import('./layouts/LayoutAdmin')),
            children: [
              { index: true, lazy: sobDemanda(() => import('./paginas/admin/Painel')) },
              { path: 'pontos', lazy: sobDemanda(() => import('./paginas/admin/Pontos')) },
              { path: 'pontos/novo', lazy: sobDemanda(() => import('./paginas/admin/PontoForm')) },
              { path: 'pontos/:id', lazy: sobDemanda(() => import('./paginas/admin/PontoForm')) },
              { path: 'rotas', lazy: sobDemanda(() => import('./paginas/admin/Rotas')) },
              { path: 'rotas/nova', lazy: sobDemanda(() => import('./paginas/admin/RotaForm')) },
              { path: 'rotas/:id', lazy: sobDemanda(() => import('./paginas/admin/RotaForm')) },
              { path: 'reportes', lazy: sobDemanda(() => import('./paginas/admin/Reportes')) },
              { path: 'reportes/:id', lazy: sobDemanda(() => import('./paginas/admin/ReporteDetalhe')) },
              { path: '*', lazy: sobDemanda(() => import('./paginas/admin/NaoEncontradaAdmin')) },
            ],
          },
        ],
      },
    ],
  },
];
