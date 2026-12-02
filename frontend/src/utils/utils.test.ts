import { describe, expect, it } from 'vitest';
import { diaDeHoje, formatarDataHora, formatarDataLonga, formatarDias, formatarDistancia, formatarDuracao, formatarFaixa, formatarHora, formatarTamanho, listarComE } from './formatar';
import { distanciaMetros, emDiamantina, linkComoChegar, linkNoMapa, pontosMaisPerto } from './geo';
import { buscarItens, normalizar, resolverBusca } from './busca';
import { requisitosSenha, senhaValida, validarFoto } from './validar';
import type { ItemDescarte, Ponto } from '../tipos/api';

describe('formatar', () => {
  it('horas', () => {
    expect(formatarHora('08:00')).toBe('8h');
    expect(formatarHora('07:30')).toBe('7h30');
    expect(formatarHora('13:00:00')).toBe('13h');
  });
  it('dias', () => {
    expect(formatarDias(['SEG', 'QUA', 'SEX'])).toBe('segunda, quarta e sexta-feira');
    expect(formatarDias(['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'])).toBe('de segunda a sábado');
    expect(formatarDias(['SAB'])).toBe('sábado');
    expect(formatarDias(['SEX', 'TER'])).toBe('terça e sexta-feira');
    expect(formatarDias(['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'])).toBe('todos os dias');
  });
  it('faixa, listas, distância, tamanho', () => {
    expect(formatarFaixa('00:00', '23:59')).toBe('aberto 24 horas');
    expect(formatarFaixa('08:00', '12:30')).toBe('das 8h às 12h30');
    expect(listarComE(['Centro', 'Palha', 'Glória'])).toBe('Centro, Palha e Glória');
    expect(formatarDistancia(347)).toBe('350 m');
    expect(formatarDistancia(1234)).toBe('1,2 km');
    expect(formatarDuracao(40)).toBe('1 min');
    expect(formatarDuracao(754)).toBe('13 min');
    expect(formatarDuracao(3900)).toBe('1 h 05 min');
    expect(formatarDuracao(7200)).toBe('2 h');
    expect(formatarTamanho(1887436)).toBe('1,8 MB');
  });
  it('datas no horário de Brasília', () => {
    expect(formatarDataLonga('2026-11-03T09:05:00-03:00')).toBe('3 de novembro de 2026');
    expect(formatarDataHora('2026-11-03T09:05:00-03:00')).toBe('3 de novembro de 2026, 9h05');
    expect(diaDeHoje(new Date('2026-11-27T12:00:00-03:00'))).toBe('SEX');
    expect(diaDeHoje(new Date('2026-11-29T02:00:00Z'))).toBe('SAB'); // ainda sábado em Diamantina
  });
});

const ponto = (id: number, lat: number, lng: number, tipos: Ponto['tipos'], ativo = true): Ponto => ({
  id, nome: `P${id}`, endereco: '', bairro: '', lat, lng, tipos, horarios: [], acessibilidade: 'PLANO', ativo,
});

describe('geo', () => {
  it('como chegar, com e sem origem', () => {
    expect(linkComoChegar({ lat: -18.24705, lng: -43.60062 })).toBe('https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=%3B-18.24705%2C-43.60062');
    expect(linkComoChegar({ lat: -18.2, lng: -43.6 }, { lat: -18.3, lng: -43.5 })).toBe('https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=-18.3%2C-43.5%3B-18.2%2C-43.6');
  });
  it('distância e cidade', () => {
    const d = distanciaMetros({ lat: -18.2494, lng: -43.6006 }, { lat: -18.25648, lng: -43.60152 });
    expect(d).toBeGreaterThan(780);
    expect(d).toBeLessThan(800);
    expect(emDiamantina({ lat: -18.25, lng: -43.6 })).toBe(true);
    expect(emDiamantina({ lat: -19.92, lng: -43.94 })).toBe(false); // Belo Horizonte
    expect(linkNoMapa({ lat: -18.25, lng: -43.6 })).toBe('https://www.openstreetmap.org/?mlat=-18.25&mlon=-43.6#map=18/-18.25/-43.6');
  });
  it('perto de mim respeita filtros e ignora inativos', () => {
    const pontos = [ponto(1, -18.25, -43.6, ['vidro']), ponto(2, -18.2481, -43.6022, ['comum'], false), ponto(3, -18.26, -43.6, ['comum'])];
    const r = pontosMaisPerto({ lat: -18.2481, lng: -43.6022 }, pontos, ['comum', 'vidro']);
    expect(r.map((x) => x.ponto.id)).toEqual([1, 3]);
  });
});

const item = (id: number, nome: string, sinonimos: string[]): ItemDescarte => ({ id, nome, sinonimos, tipo: 'comum', dica: '', destaque: false });

describe('busca', () => {
  const itens = [item(1, 'Pilha', ['pilha AA', 'bateria pequena']), item(2, 'Caixa de pizza', ['pizza']), item(3, 'Lâmpada fluorescente', ['lâmpada de LED'])];
  it('ignora acentos e maiúsculas', () => {
    expect(normalizar('  LÂMPADA  de Led ')).toBe('lampada de led');
    expect(resolverBusca(itens, 'lampada')?.id).toBe(3);
  });
  it('plural e sinônimos', () => {
    expect(resolverBusca(itens, 'pilhas')?.id).toBe(1);
    expect(buscarItens(itens, 'bateria')[0]).toMatchObject({ sinonimo: 'bateria pequena' });
    expect(resolverBusca(itens, 'geladeira')).toBeNull();
  });
});

describe('validar', () => {
  it('senha', () => {
    expect(senhaValida('senha1234')).toBe(true);
    expect(senhaValida('12345678')).toBe(false);
    expect(requisitosSenha('abc').filter((r) => r.ok)).toHaveLength(1);
  });
  it('foto', () => {
    expect(validarFoto({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(validarFoto({ type: 'image/gif', size: 1000 })).toMatch(/JPG, PNG ou WebP/);
    expect(validarFoto({ type: 'image/png', size: 7.4 * 1048576 })).toBe('a foto tem 7,4 MB. O tamanho máximo é 5 MB.');
  });
});
