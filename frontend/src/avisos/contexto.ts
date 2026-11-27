import { createContext } from 'react';
import type { EstadoAviso } from '../design-system';

export interface AvisoAtual { id: number; estado: EstadoAviso; texto: string }

export interface ContextoAvisos {
  aviso: AvisoAtual | null;
  /** Mostra o aviso flutuante. O texto começa com minúscula (o componente põe "Sucesso:", "Erro:"...). */
  avisar: (estado: EstadoAviso, texto: string) => void;
  fechar: () => void;
}

export const Avisos = createContext<ContextoAvisos | null>(null);
