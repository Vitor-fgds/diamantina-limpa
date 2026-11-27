#!/usr/bin/env node
// Calcula a nota do SUS a partir de docs/usabilidade/resultados.csv
// (colunas: participante,q1..q10 com respostas de 1 a 5). Uso: node scripts/sus.mjs [arquivo.csv]
import { readFileSync } from 'node:fs';

const arquivo = process.argv[2] ?? 'docs/usabilidade/resultados.csv';
const linhas = readFileSync(arquivo, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const [cabecalho, ...dados] = linhas;
if (!cabecalho?.toLowerCase().startsWith('participante')) {
  console.error('Erro: a primeira linha precisa ser "participante,q1,q2,...,q10".');
  process.exit(1);
}

const classificar = (n) => (n >= 80.3 ? 'A, excelente' : n >= 74 ? 'B, boa' : n >= 68 ? 'C, na média' : n >= 51 ? 'D, abaixo da média' : 'F, ruim');

const notas = [];
for (const linha of dados) {
  const [quem, ...r] = linha.split(/[;,]/).map((x) => x.trim());
  const v = r.slice(0, 10).map(Number);
  if (v.length !== 10 || v.some((x) => !Number.isInteger(x) || x < 1 || x > 5)) {
    console.error(`Atenção: linha de ${quem || '?'} ignorada (precisa de 10 respostas de 1 a 5).`);
    continue;
  }
  const soma = v.reduce((t, x, i) => t + (i % 2 === 0 ? x - 1 : 5 - x), 0);
  const nota = soma * 2.5;
  notas.push(nota);
  console.log(`${quem.padEnd(14)} ${nota.toFixed(1).padStart(5)}`);
}

if (!notas.length) {
  console.log('Nenhuma resposta ainda. Preencha', arquivo);
  process.exit(0);
}
const media = notas.reduce((a, b) => a + b, 0) / notas.length;
const dp = Math.sqrt(notas.reduce((a, b) => a + (b - media) ** 2, 0) / notas.length);
console.log('-'.repeat(22));
console.log(`Participantes: ${notas.length}`);
console.log(`Nota SUS: ${media.toFixed(1)} (${classificar(media)}) · desvio padrão ${dp.toFixed(1)}`);
console.log(media >= 80 ? 'Meta do projeto atingida (80 ou mais).' : 'Abaixo da meta de 80: corrija os problemas de gravidade alta e média.');
