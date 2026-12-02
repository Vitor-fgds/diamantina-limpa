import { describe, expect, it } from 'vitest';
import type { Ponto } from '../../tipos/api';
import {
  contadoresPainel, erroDeFaixa, escreverFiltrosPontos, filtrarPontos, formularioPonto, formularioRota,
  lerFiltrosPontos, lerFiltrosReportes, paraPontoRequest, redutorPonto, redutorRota, marcosTrajeto, semPrefixo, textoTrajeto, validarPonto, validarRota,
  type AcaoPonto, type AcaoRota,
} from './modelos';

const ponto: Ponto = {
  id: 1, nome: 'Ecoponto Mercado Velho', endereco: 'Praça Barão de Guaicuí, s/n', bairro: 'Centro', lat: -18.24705, lng: -43.60062,
  tipos: ['reciclavel', 'vidro'], acessibilidade: 'PLANO', ativo: true,
  horarios: [
    { tipo: 'vidro', dias: ['SEX'], inicio: '13:00', fim: '16:00' },
    { tipo: 'reciclavel', dias: ['SEG', 'TER'], inicio: '07:00', fim: '19:00' },
  ],
};
const aplicarPonto = (...acoes: AcaoPonto[]) => acoes.reduce(redutorPonto, formularioPonto(null));
const aplicarRota = (...acoes: AcaoRota[]) => acoes.reduce(redutorRota, formularioRota(null));

describe('formulário de ponto', () => {
  it('bairro "Outro": envia o nome escrito, ou "Outro" se ficar vazio; bairro fora da lista volta como Outro', () => {
    const outro = aplicarPonto({ t: 'campo', campo: 'bairro', valor: 'Outro' });
    expect(paraPontoRequest(outro).bairro).toBe('Outro');
    expect(paraPontoRequest(redutorPonto(outro, { t: 'campo', campo: 'bairroOutro', valor: '  Vila  Operária ' })).bairro).toBe('Vila Operária');
    const editado = formularioPonto({ ...ponto, bairro: 'Vila Operária' });
    expect(editado.bairro).toBe('Outro');
    expect(editado.bairroOutro).toBe('Vila Operária');
    expect(formularioPonto(ponto).bairro).toBe('Centro');
  });

  it('vazio: erros na ordem da página, com as mensagens do protótipo', () => {
    const v = validarPonto(formularioPonto(null));
    expect(v.ok).toBe(false);
    expect(v.lista).toEqual([
      { id: 'ponto-mapa', mensagem: 'Marque o local do ponto no mapa.' },
      { id: 'ponto-nome', mensagem: 'Escreva o nome do ponto.' },
      { id: 'ponto-endereco', mensagem: 'Escreva o endereço do ponto.' },
      { id: 'ponto-bairro', mensagem: 'Escolha o bairro.' },
      { id: 'ponto-tipos', mensagem: 'Escolha pelo menos um tipo de coleta.' },
    ]);
  });

  it('marcar um tipo cria a primeira linha; horários errados apontam o grupo', () => {
    const pf = aplicarPonto(
      { t: 'local', lat: -18.24999, lng: -43.600361 },
      { t: 'campo', campo: 'nome', valor: 'Ecoponto' },
      { t: 'campo', campo: 'endereco', valor: 'Rua A, 10' },
      { t: 'tipo', tipo: 'vidro', marcado: true },
      { t: 'tipo', tipo: 'comum', marcado: true },
    );
    expect(pf.bairro).toBe('');
    expect(validarPonto(pf).campos.bairro).toBeTruthy();
    expect(pf.lng).toBe(-43.60036);
    expect(pf.horarios.map((h) => h.tipo)).toEqual(['vidro', 'comum']);
    const v = validarPonto(redutorPonto({ ...pf, bairro: 'Centro' }, { t: 'horario', linha: 'h1', campo: 'fim', valor: '07:00' }));
    expect(v.lista).toEqual([
      { id: 'horarios-comum', mensagem: 'Horários de Comum: escolha pelo menos um dia.' },
      { id: 'horarios-vidro', mensagem: 'Horários de Vidro: escolha pelo menos um dia.' },
    ]);
    expect(v.campos.linhas).toEqual({ h1: 'escolha pelo menos um dia.', h2: 'escolha pelo menos um dia.' });
    const semLinha = validarPonto(redutorPonto(pf, { t: 'remover', linha: 'h2' }));
    expect(semLinha.campos.grupos.comum).toBe('inclua pelo menos um horário de Comum.');
  });

  it('erros 422 do servidor entram nos mesmos campos e somem na próxima mudança', () => {
    const pf = redutorPonto(formularioPonto(ponto), { t: 'servidor', erros: { lat: 'marque o local do ponto no mapa.', 'horarios.vidro': 'o fim precisa ser depois do início.' } });
    const v = validarPonto(pf);
    expect(v.campos.local).toBe('marque o local do ponto no mapa.');
    expect(v.campos.grupos.vidro).toBe('o fim precisa ser depois do início.');
    expect(v.lista.map((e) => e.id)).toEqual(['ponto-mapa', 'horarios-vidro']);
    expect(validarPonto(redutorPonto(pf, { t: 'campo', campo: 'nome', valor: 'Outro nome' })).ok).toBe(true);
  });

  it('corpo do envio: tipos e dias na ordem oficial, só dos tipos marcados', () => {
    const pf = redutorPonto(formularioPonto(ponto), { t: 'horario', linha: 'h2', campo: 'dias', valor: ['TER', 'SEG'] });
    const sem = redutorPonto(pf, { t: 'tipo', tipo: 'vidro', marcado: false });
    expect(paraPontoRequest(pf).horarios.map((h) => h.tipo)).toEqual(['reciclavel', 'vidro']);
    expect(paraPontoRequest(pf).horarios[0].dias).toEqual(['SEG', 'TER']);
    expect(paraPontoRequest(sem).horarios.map((h) => h.tipo)).toEqual(['reciclavel']);
  });
});

describe('formulário de rota', () => {
  it('vazio e com 1 ponto: mensagens do protótipo, na ordem da página', () => {
    expect(validarRota(formularioRota(null)).lista.map((e) => e.id)).toEqual(['rota-mapa', 'rota-nome', 'rota-tipo', 'rota-dias', 'rota-bairros']);
    const um = aplicarRota({ t: 'somar', lat: -18.25, lng: -43.6 }, { t: 'campo', campo: 'fim', valor: '07:00' });
    const v = validarRota(um);
    expect(v.campos.trajeto).toBe('falta pelo menos mais 1 ponto para formar o trajeto.');
    expect(v.campos.horas).toBe('o fim precisa ser depois do início.');
  });

  it('trecho pelas ruas: não repete o ponto de partida, desfazer tira o trecho inteiro e os marcos numeram os toques', () => {
    const rf = aplicarRota(
      { t: 'somar', lat: -18.24398, lng: -43.59666 },
      { t: 'trecho', pontos: [[-18.24398, -43.59666], [-18.244, -43.597], [-18.24657, -43.6013]] },
      { t: 'somar', lat: -18.25, lng: -43.6 },
    );
    expect(rf.trajeto).toEqual([[-18.24398, -43.59666], [-18.244, -43.597], [-18.24657, -43.6013], [-18.25, -43.6]]);
    expect(marcosTrajeto(rf)).toEqual([0, 2, 3]);
    const sem = redutorRota(redutorRota(rf, { t: 'desfazer' }), { t: 'desfazer' });
    expect(sem.trajeto).toEqual([[-18.24398, -43.59666]]);
    // Rota salva (sem trechos): o começo e o fim viram marcos; desfazer tira um vértice.
    const salva = { ...formularioRota(null), trajeto: [[1, 1], [2, 2], [3, 3]] as Array<[number, number]> };
    expect(marcosTrajeto(salva)).toEqual([0, 2]);
    expect(redutorRota(salva, { t: 'desfazer' }).trajeto).toHaveLength(2);
  });

  it('desfazer, limpar e marcar bairros à mão', () => {
    const rf = aplicarRota(
      { t: 'somar', lat: -18.2499, lng: -43.60036 }, { t: 'somar', lat: -18.24064, lng: -43.59536 }, { t: 'somar', lat: 0, lng: 0 },
      { t: 'desfazer' }, { t: 'bairro', nome: 'Palha', marcado: true },
    );
    expect(rf.trajeto).toHaveLength(2);
    expect(rf.bairros).toEqual(['Palha']);
    expect(redutorRota(rf, { t: 'limpar' }).trajeto).toEqual([]);
  });

  it('textos do trajeto', () => {
    expect(textoTrajeto(0, '')).toBe('Nenhum ponto no trajeto ainda. Toque no mapa para começar.');
    expect(textoTrajeto(1, 'vidro')).toBe('1 ponto no trajeto. Falta pelo menos mais 1.');
    expect(textoTrajeto(3, 'vidro')).toBe('3 pontos no trajeto, linha de vidro.');
  });
});

describe('filtros e tabelas', () => {
  it('filtros dos pontos vão e voltam da URL; valores estranhos são ignorados', () => {
    const f = lerFiltrosPontos(new URLSearchParams('q=mercado&tipo=vidro&situacao=inativo'));
    expect(f).toEqual({ busca: 'mercado', tipo: 'vidro', sit: 'inativo' });
    expect(escreverFiltrosPontos(f).toString()).toBe('q=mercado&tipo=vidro&situacao=inativo');
    expect(lerFiltrosPontos(new URLSearchParams('tipo=papel&situacao=x'))).toEqual({ busca: '', tipo: '', sit: 'todos' });
    expect(lerFiltrosReportes(new URLSearchParams('status=ABERTO&tipo=NADA'))).toEqual({ status: 'ABERTO', tipo: '' });
  });

  it('busca sem acento por nome ou rua, tipo e situação', () => {
    expect(filtrarPontos([ponto], { busca: 'barao', tipo: '', sit: 'todos' })).toHaveLength(1);
    expect(filtrarPontos([ponto], { busca: '', tipo: 'comum', sit: 'todos' })).toHaveLength(0);
    expect(filtrarPontos([ponto], { busca: '', tipo: '', sit: 'inativo' })).toHaveLength(0);
  });

  it('células e contadores', () => {
    expect(semPrefixo('de segunda a sábado')).toBe('Segunda a sábado');
    expect(semPrefixo('das 6h às 11h')).toBe('6h às 11h');
    expect(erroDeFaixa('', '10:00')).toBe('preencha o início e o fim.');
    const k = contadoresPainel({ pontosAtivos: 9, pontosTotal: 10, rotas: 1, reportesAbertos: 1, resolvidosNoMes: 2, ultimosAbertos: [] }, new Date('2026-11-27T12:00:00-03:00'));
    expect(k.map((c) => `${c.valor} ${c.rotulo} ${c.apoio}`)).toEqual([
      '9 Pontos ativos de 10 cadastrados', '1 Rota no mapa público', '1 Reporte aberto esperando a equipe', '2 Resolvidos no mês em novembro',
    ]);
  });
});
