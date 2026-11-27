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
