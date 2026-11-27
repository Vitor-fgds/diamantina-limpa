/** Pergunta antes de sair de um formulário com mudanças não salvas (links do app e fechar ou recarregar a aba). */
import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { Dialogo } from '../../design-system';

export function useConfirmarSaida(sujo: boolean) {
  // Depois de salvar, a navegação para a lista não deve perguntar nada.
  const liberado = useRef(false);
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) =>
    sujo && !liberado.current && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!sujo) return undefined;
    const avisar = (e: BeforeUnloadEvent) => { if (!liberado.current) e.preventDefault(); };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [sujo]);

  const dialogo = (
    <Dialogo
      aberto={bloqueio.state === 'blocked'}
      titulo="Sair sem salvar?"
      confirmar="Sair sem salvar"
      cancelar="Continuar editando"
      onConfirmar={() => bloqueio.proceed?.()}
      onCancelar={() => bloqueio.reset?.()}
    >
      As mudanças deste formulário ainda não foram salvas e serão perdidas.
    </Dialogo>
  );
  return { dialogo, liberar: () => { liberado.current = true; } };
}
