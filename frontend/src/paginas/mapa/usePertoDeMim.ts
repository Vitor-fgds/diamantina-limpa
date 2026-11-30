/** "Perto de mim": pede a posição ao navegador. A posição fica só na memória da página; nada vai ao servidor. */
import { useCallback, useEffect, useState } from 'react';
import { LOCAL_EXEMPLO } from '../../conteudo/cidade';
import { emDiamantina } from '../../utils/geo';
import { pedirLocalizacao, type FalhaLocalizacao } from '../../utils/localizacao';

export type EstadoPerto =
  | { estado: 'pedindo' }
  | { estado: 'negada'; falha: FalhaLocalizacao }
  | { estado: 'ok'; lat: number; lng: number; longe: boolean; origem?: string };

/** Endereço escolhido na busca: vira o "você está aqui" no lugar do GPS. */
export interface LocalManual { nome: string; lat: number; lng: number }

/** Estado da localização enquanto `ativo` (perto=1 na URL). `tentar` pede de novo. Com `manual`, não usa o GPS. */
export function usePertoDeMim(ativo: boolean, manual: LocalManual | null = null) {
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState<{ tentativa: number; valor: EstadoPerto } | null>(null);
  // Ligou de novo: nova tentativa (não reaproveita a resposta de antes). Ajuste durante o render, sem efeito.
  const [ativoAntes, setAtivoAntes] = useState(ativo);
  if (ativoAntes !== ativo) {
    setAtivoAntes(ativo);
    if (ativo) setTentativa((n) => n + 1);
  }

  useEffect(() => {
    if (!ativo || manual) return undefined;
    let valendo = true;
    const fim = (valor: EstadoPerto) => { if (valendo) setResultado({ tentativa, valor }); };
    void pedirLocalizacao().then((r) => {
      if (!r.ok) { fim({ estado: 'negada', falha: r.falha }); return; }
      fim(emDiamantina(r.posicao) ? { estado: 'ok', ...r.posicao, longe: false } : { estado: 'ok', ...LOCAL_EXEMPLO, longe: true });
    });
    return () => { valendo = false; };
  }, [ativo, tentativa, manual]);

  const tentar = useCallback(() => setTentativa((n) => n + 1), []);
  if (!ativo) return { perto: null, tentar };
  if (manual) return { perto: { estado: 'ok', lat: manual.lat, lng: manual.lng, longe: false, origem: manual.nome } as EstadoPerto, tentar };
  // Resultado de outra tentativa (ou de antes de sair) não vale: enquanto não chega o novo, está "pedindo".
  const perto: EstadoPerto = resultado?.tentativa === tentativa ? resultado.valor : { estado: 'pedindo' };
  return { perto, tentar };
}
