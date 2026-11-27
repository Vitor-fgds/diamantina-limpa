import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Aviso } from '../design-system';
import { Avisos, type AvisoAtual } from './contexto';
import { useAvisos } from './useAvisos';

/** Sucesso e informação somem sozinhos depois deste tempo; atenção e erro ficam até a pessoa fechar. */
const TEMPO_AVISO = 8000;

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<AvisoAtual | null>(null);
  const contador = useRef(0);
  const avisar = useCallback<(e: AvisoAtual['estado'], t: string) => void>((estado, texto) => {
    contador.current += 1;
    setAviso({ id: contador.current, estado, texto });
  }, []);
  const fechar = useCallback(() => setAviso(null), []);

  useEffect(() => {
    if (!aviso || aviso.estado === 'erro' || aviso.estado === 'aviso') return undefined;
    const t = window.setTimeout(() => setAviso((a) => (a?.id === aviso.id ? null : a)), TEMPO_AVISO);
    return () => window.clearTimeout(t);
  }, [aviso]);

  const valor = useMemo(() => ({ aviso, avisar, fechar }), [aviso, avisar, fechar]);
  return <Avisos.Provider value={valor}>{children}</Avisos.Provider>;
}

/** O aviso flutuante do protótipo (canto inferior; no celular, a largura toda). Fica dentro do .dl.app. */
export function AvisoFlutuante() {
  const { aviso, fechar } = useAvisos();
  if (!aviso) return null;
  return (
    <div className="aviso-flutuante">
      <Aviso key={aviso.id} estado={aviso.estado} onFechar={fechar}>{aviso.texto}</Aviso>
    </div>
  );
}
