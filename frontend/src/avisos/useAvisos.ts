import { useContext } from 'react';
import { Avisos } from './contexto';

/** `const { avisar } = useAvisos(); avisar('sucesso', 'ponto salvo.')` */
export function useAvisos() {
  const ctx = useContext(Avisos);
  if (!ctx) throw new Error('useAvisos precisa estar dentro de <ProvedorAvisos>.');
  return ctx;
}
