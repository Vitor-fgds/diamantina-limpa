/**
 * Redirecionamento seguro: o "voltar" do /entrar só aceita caminho relativo deste site.
 * Recusa https://..., //outro.site, /\outro.site e caracteres de controle (o navegador os remove e /\t/ vira //).
 */
export function voltarSeguro(valor: string | null | undefined): string {
  if (!valor || !valor.startsWith('/')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/^\/[/\\]/.test(valor) || /[\\\u0000-\u001f\u007f]/.test(valor)) return '/';
  return valor;
}

/** Endereço do /entrar que traz a pessoa de volta para `caminho` depois de entrar. */
export function hrefEntrar(caminho: string, extra?: Record<string, string>): string {
  const params = new URLSearchParams(extra);
  if (caminho && caminho !== '/') params.set('voltar', caminho);
  const qs = params.toString();
  return qs ? `/entrar?${qs}` : '/entrar';
}

/** Para onde ir depois de entrar ou criar a conta: o "voltar" seguro (nunca de volta ao próprio formulário) ou a página
 * inicial do perfil. */
export function destinoAoEntrar(voltar: string | null | undefined, admin: boolean): string {
  const v = voltarSeguro(voltar);
  if (v !== '/' && !/^\/(entrar|criar-conta)(?:[/?#]|$)/.test(v)) return v;
  return admin ? '/admin' : '/';
}

/** Explica por que a pessoa caiu no /entrar (texto do protótipo). */
export function motivoDoVoltar(voltar: string | null | undefined): string | null {
  const v = voltarSeguro(voltar);
  if (/^\/admin(?:[/?#]|$)/.test(v)) return 'entre como administrador para acessar a área de administração.';
  if (/^\/reportar(?:[/?#]|$)/.test(v)) return 'entre para reportar um problema. Depois você volta para o reporte.';
  if (/^\/meus-reportes(?:[/?#]|$)/.test(v)) return 'entre para ver os seus reportes.';
  return null;
}

/** Link para a outra tela de conta (Entrar ↔ Criar conta) mantendo o voltar. */
export function comVoltar(caminho: string, voltar: string | null): string {
  const v = voltarSeguro(voltar);
  return v === '/' ? caminho : `${caminho}?voltar=${encodeURIComponent(v)}`;
}
