import { describe, expect, it } from 'vitest';
import { destinoAoEntrar, hrefEntrar, motivoDoVoltar, voltarSeguro } from './voltar';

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

describe('destinoAoEntrar', () => {
  it('volta para a página pedida', () => {
    expect(destinoAoEntrar('/reportar?lat=-18.2&lng=-43.6', false)).toBe('/reportar?lat=-18.2&lng=-43.6');
  });
  it('sem voltar (ou voltar inseguro ou para o próprio formulário) vai para o início do perfil', () => {
    expect(destinoAoEntrar(null, false)).toBe('/');
    expect(destinoAoEntrar('//mal.com', true)).toBe('/admin');
    expect(destinoAoEntrar('/entrar?saiu=1', false)).toBe('/');
    expect(destinoAoEntrar('/criar-conta', true)).toBe('/admin');
  });
});

describe('motivoDoVoltar', () => {
  it('explica o motivo conforme o destino', () => {
    expect(motivoDoVoltar('/reportar')).toMatch(/reportar um problema/);
    expect(motivoDoVoltar('/meus-reportes/3')).toBe('entre para ver os seus reportes.');
    expect(motivoDoVoltar('/admin/pontos')).toMatch(/administrador/);
    expect(motivoDoVoltar('/mapa')).toBeNull();
  });
});
