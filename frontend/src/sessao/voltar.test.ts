import { describe, expect, it } from 'vitest';
import { hrefEntrar, voltarSeguro } from './voltar';

describe('voltarSeguro', () => {
  it.each(['/meus-reportes', '/mapa?modo=rotas&rota=2', '/admin/pontos/3'])('aceita caminho do site: %s', (v) => {
    expect(voltarSeguro(v)).toBe(v);
  });

  it.each([null, '', 'https://mal.com', '//mal.com', '/\\mal.com', '/\t/mal.com', 'javascript:alert(1)', 'mal.com'])(
    'ignora %s e vai para o início',
    (v) => { expect(voltarSeguro(v)).toBe('/'); },
  );
});

describe('hrefEntrar', () => {
  it('codifica o voltar e não repete o início', () => {
    expect(hrefEntrar('/admin')).toBe('/entrar?voltar=%2Fadmin');
    expect(hrefEntrar('/')).toBe('/entrar');
    expect(hrefEntrar('/reportar', { expirou: '1' })).toBe('/entrar?expirou=1&voltar=%2Freportar');
  });
});
