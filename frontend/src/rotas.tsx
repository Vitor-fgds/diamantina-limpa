/** Todas as rotas do app (tabela na skill dl-identidade). Mapa e admin carregam sob demanda. */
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
import Entrar from './paginas/cidadao/Entrar';
import CriarConta from './paginas/cidadao/CriarConta';
import Reportar from './paginas/cidadao/Reportar';
import MeusReportes from './paginas/cidadao/MeusReportes';
import DetalheReporte from './paginas/cidadao/DetalheReporte';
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
          { path: 'entrar', Component: Entrar },
          { path: 'criar-conta', Component: CriarConta },
          {
            element: <RotaProtegida perfil="USUARIO" />,
            children: [
              { path: 'reportar', Component: Reportar },
              { path: 'meus-reportes', Component: MeusReportes },
              { path: 'meus-reportes/:id', Component: DetalheReporte },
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
