/** "Perto de mim": pede a posição ao navegador. A posição fica só na memória da página; nada vai ao servidor. */
import { useCallback, useEffect, useState } from 'react';
import { LOCAL_EXEMPLO } from '../../conteudo/cidade';
import { emDiamantina, type Coordenada } from '../../utils/geo';

export type EstadoPerto =
  | { estado: 'pedindo' }
  | { estado: 'negada' }
  | { estado: 'ok'; lat: number; lng: number; longe: boolean };

/** Estado da localização enquanto `ativo` (perto=1 na URL). `tentar` pede de novo. */
export function usePertoDeMim(ativo: boolean) {
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState<{ tentativa: number; valor: EstadoPerto } | null>(null);
  // Ligou de novo: nova tentativa (não reaproveita a resposta de antes). Ajuste durante o render, sem efeito.
  const [ativoAntes, setAtivoAntes] = useState(ativo);
  if (ativoAntes !== ativo) {
    setAtivoAntes(ativo);
    if (ativo) setTentativa((n) => n + 1);
  }

  useEffect(() => {
    if (!ativo) return undefined;
    let valendo = true;
    const fim = (valor: EstadoPerto) => { if (valendo) setResultado({ tentativa, valor }); };
    if (!('geolocation' in navigator) || !navigator.geolocation) {
      fim({ estado: 'negada' });
      return () => { valendo = false; };
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const aqui: Coordenada = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        fim(emDiamantina(aqui) ? { estado: 'ok', ...aqui, longe: false } : { estado: 'ok', ...LOCAL_EXEMPLO, longe: true });
      },
      () => fim({ estado: 'negada' }),
      { timeout: 10000, maximumAge: 60000 },
    );
    return () => { valendo = false; };
  }, [ativo, tentativa]);

  const tentar = useCallback(() => setTentativa((n) => n + 1), []);
  // Resultado de outra tentativa (ou de antes de sair) não vale: enquanto não chega o novo, está "pedindo".
  const perto: EstadoPerto | null = !ativo ? null : resultado && resultado.tentativa === tentativa ? resultado.valor : { estado: 'pedindo' };
  return { perto, tentar };
}
