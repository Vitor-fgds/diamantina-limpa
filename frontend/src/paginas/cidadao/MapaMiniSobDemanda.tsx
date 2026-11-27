/** Carrega o mapa pequeno (Leaflet) só quando a tela precisa. Se o mapa não carregar, mostra `reserva` no lugar. */
import { Component, lazy, Suspense, type ReactNode } from 'react';
import type { MapaMiniProps } from './MapaMini';

const MapaMini = lazy(() => import('./MapaMini'));

/** Se o Leaflet não carregar (sem internet, erro no módulo), mostra `reserva` no lugar do mapa. */
export class LimiteMapa extends Component<{ reserva: ReactNode; children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() { return this.state.falhou ? this.props.reserva : this.props.children; }
}

/** `envolver` monta a moldura (`.mapa-mini` com papel e rótulo); a reserva fica fora dela. */
export default function MapaMiniSobDemanda({ reserva, envolver, ...props }: MapaMiniProps & {
  reserva: ReactNode;
  envolver: (mapa: ReactNode) => ReactNode;
}) {
  return (
    <LimiteMapa reserva={reserva}>
      {envolver(<Suspense fallback={null}><MapaMini {...props} /></Suspense>)}
    </LimiteMapa>
  );
}
