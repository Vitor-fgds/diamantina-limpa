/**
 * Sua posição no mapa: pedida ao abrir a página e acompanhada enquanto ela está aberta (watchPosition).
 * Fica só na memória da página. Só sai do aparelho quando você pede para traçar uma rota (vai ao nosso servidor, que
 * consulta o serviço de rotas do OpenStreetMap e não guarda nada).
 */
import { useCallback, useEffect, useState } from 'react';
import { emDiamantina } from '../../utils/geo';
import type { FalhaLocalizacao } from '../../utils/localizacao';

export type EstadoPosicao =
  | { estado: 'pedindo' }
  | { estado: 'negada'; falha: FalhaLocalizacao }
  /** Achou, mas a mais de 15 km de Diamantina: as distâncias não fariam sentido. */
  | { estado: 'longe'; lat: number; lng: number }
  | { estado: 'ok'; lat: number; lng: number; precisao: number };

/** Só atualiza a posição quando ela anda mais que isto (evita redesenhar a cada tremida do GPS). */
const PASSO_METROS = 8;

function falhaDe(erro: GeolocationPositionError): FalhaLocalizacao {
  if (erro.code === erro.PERMISSION_DENIED) return 'negada';
  return erro.code === erro.TIMEOUT ? 'tempo' : 'indisponivel';
}

function erroInicial(): EstadoPosicao | null {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return { estado: 'negada', falha: 'inseguro' };
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return { estado: 'negada', falha: 'sem-suporte' };
  return null;
}

function andou(a: EstadoPosicao, lat: number, lng: number): boolean {
  if (a.estado !== 'ok' && a.estado !== 'longe') return true;
  const dLat = (lat - a.lat) * 111320;
  const dLng = (lng - a.lng) * 111320 * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng) >= PASSO_METROS;
}

/** Estado da posição e `tentar` (pede de novo depois de uma recusa ou falha). */
export function usePosicao() {
  const [tentativa, setTentativa] = useState(0);
  const [posicao, setPosicao] = useState<EstadoPosicao>(() => erroInicial() ?? { estado: 'pedindo' });

  useEffect(() => {
    if (erroInicial()) return undefined;
    const geo = navigator.geolocation;
    let altaPrecisao = true;
    let id = 0;
    const ok = (p: GeolocationPosition) => {
      const { latitude: lat, longitude: lng, accuracy } = p.coords;
      setPosicao((antes) => {
        const longe = !emDiamantina({ lat, lng });
        if (longe) return antes.estado === 'longe' && !andou(antes, lat, lng) ? antes : { estado: 'longe', lat, lng };
        const precisao = Math.round(accuracy);
        if (antes.estado === 'ok' && !andou(antes, lat, lng) && Math.abs(antes.precisao - precisao) < 10) return antes;
        return { estado: 'ok', lat, lng, precisao };
      });
    };
    const assistir = () => {
      id = geo.watchPosition(ok, erro, { enableHighAccuracy: altaPrecisao, timeout: altaPrecisao ? 12000 : 20000, maximumAge: 30000 });
    };
    // Sem GPS (comum no computador): tenta de novo com a localização aproximada (rede/Wi-Fi) antes de desistir.
    function erro(e: GeolocationPositionError) {
      const falha = falhaDe(e);
      if (falha !== 'negada' && altaPrecisao) {
        geo.clearWatch(id);
        altaPrecisao = false;
        assistir();
        return;
      }
      // Já com posição, uma falha passageira (túnel, sinal fraco) não apaga o que se sabe.
      setPosicao((antes) => (antes.estado === 'ok' || antes.estado === 'longe') && falha !== 'negada' ? antes : { estado: 'negada', falha });
    }
    assistir();
    return () => geo.clearWatch(id);
  }, [tentativa]);

  const tentar = useCallback(() => {
    setPosicao(erroInicial() ?? { estado: 'pedindo' });
    setTentativa((n) => n + 1);
  }, []);

  return { posicao, tentar };
}
