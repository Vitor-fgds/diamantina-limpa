/** Apoio das telas do administrador (fora de partes.tsx para o recarregamento rápido do Vite). */

/** Texto padrão das falhas de carregamento do administrador. */
export const NADA_PERDIDO = 'Pode ser a internet. Nada do que está cadastrado foi perdido.';

/** Depois que a tela se redesenha, leva o foco ao botão com este nome (o que tinha o foco sumiu); sem ele, ao h1. */
export function focarDepois(nomeBotao?: string) {
  window.requestAnimationFrame(() => {
    const botao = nomeBotao ? [...document.querySelectorAll<HTMLElement>('main button')].find((b) => b.getAttribute('aria-label') === nomeBotao) : null;
    const alvo = botao ?? document.querySelector<HTMLElement>('main h1');
    if (alvo && alvo.tagName === 'H1' && !alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo?.focus();
  });
}
