#!/usr/bin/env node
/**
 * Fotos reais para os reportes de demonstração (uma por tipo de problema), baixadas do Wikimedia Commons.
 *
 * Só aceita licença livre e segura: domínio público, CC0, CC BY e CC BY-SA. A licença é conferida na hora, pela API do
 * Commons; se uma foto mudar de licença, o script para sem gravar nada. Os créditos (autor, licença e link) vão para
 * CREDITOS.md, ao lado das fotos.
 *
 * Grava em backend/src/main/resources/seed/fotos/ (vai dentro do pacote da aplicação: sobe junto no Render, no Railway
 * ou em qualquer hospedagem) e copia para docs/banco/demo/fotos/. Atualiza o "foto" dos reportes em seed/demo.json e
 * docs/banco/demo/demo.json pelo tipo de cada reporte. O SeedDemo grava cada foto em JPEG sem EXIF ao criar os dados
 * (e recria a que sumiu, como no disco temporário do Render).
 *
 * Rodar (sem instalar Node, da raiz do repositório):
 *   docker run --rm -v "$PWD:/app" -w /app node:22-alpine node scripts/fotos-demo.mjs
 */
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const PASTAS = ['backend/src/main/resources/seed/fotos', 'docs/banco/demo/fotos'].map((p) => path.join(RAIZ, p));
const JSONS = ['backend/src/main/resources/seed/demo.json', 'docs/banco/demo/demo.json'].map((p) => path.join(RAIZ, p));
const API = 'https://commons.wikimedia.org/w/api.php';
const AGENTE = 'SeparaAi-demo/1.0 (projeto academico; script de fotos de demonstracao)';
const LARGURA = 1280; // tamanho padrão de miniatura do Commons: mais leve e sem gerar imagem nova no servidor deles
const MAXIMO_BYTES = 5 * 1024 * 1024; // mesmo limite do reporte

/** Uma foto por tipo de reporte. O título é o nome exato do arquivo no Commons. */
const FOTOS = [
  { tipo: 'LIXO_ACUMULADO', arquivo: 'lixo-acumulado.jpg', titulo: 'File:Garbage bags broken by crows in Tokyo.jpg' },
  { tipo: 'DESCARTE_IRREGULAR', arquivo: 'descarte-irregular.jpg', titulo: 'File:Abgeladener Müll neben Glascontainern.jpg' },
  { tipo: 'PONTO_CHEIO', arquivo: 'ponto-cheio.jpg', titulo: 'File:Overflowing paper bin.jpg' },
  { tipo: 'LIXEIRA_DANIFICADA', arquivo: 'lixeira-danificada.jpg', titulo: 'File:Overful trash cans (prague).jpg' },
];

const LICENCA_LIVRE = /^(public domain|pd\b|cc0|cc-zero|cc by(-sa)? \d(\.\d)?)/i;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const semHtml = (s = '') => s.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTIDADES[e]).replace(/\s+/g, ' ').trim();
/** Só o nome do autor: o Commons às vezes junta licença, links e recados no mesmo campo. */
const nomeAutor = (s) => { const n = s.split(/ - | \(|, /)[0].trim(); return n.length > 60 ? `${n.slice(0, 57)}…` : n; };

async function pedir(url, tentativas = 4) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': AGENTE } });
    if (r.ok) return r;
    if (r.status !== 429 || i === tentativas) throw new Error(`${r.status} ao baixar ${url}`);
    const espera = Number(r.headers.get('retry-after')) * 1000 || 15000 * i;
    console.log(`  o Commons pediu para esperar (${Math.round(espera / 1000)} s)…`);
    await esperar(espera);
  }
}

async function informacoes(titulo) {
  const q = new URLSearchParams({
    action: 'query', format: 'json', titles: titulo, prop: 'imageinfo', iiprop: 'url|extmetadata|mime',
    iiurlwidth: String(LARGURA), iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit',
  });
  const dados = await (await pedir(`${API}?${q}`)).json();
  const pagina = Object.values(dados.query?.pages ?? {})[0];
  const ii = pagina?.imageinfo?.[0];
  if (!ii) throw new Error(`não achei ${titulo} no Commons`);
  const meta = ii.extmetadata ?? {};
  return {
    licenca: semHtml(meta.LicenseShortName?.value),
    licencaUrl: meta.LicenseUrl?.value ?? '',
    autor: nomeAutor(semHtml(meta.Artist?.value) || semHtml(meta.Credit?.value)) || 'autor não informado',
    pagina: ii.descriptionurl,
    url: ii.thumburl ?? ii.url,
    mime: ii.mime,
  };
}

async function main() {
  // 1. Confere todas as licenças antes de baixar qualquer coisa.
  const lista = [];
  for (const f of FOTOS) {
    const info = await informacoes(f.titulo);
    if (!LICENCA_LIVRE.test(info.licenca)) throw new Error(`${f.titulo}: licença "${info.licenca}" não é livre. Nada foi gravado.`);
    if (info.mime !== 'image/jpeg') throw new Error(`${f.titulo}: não é JPEG (${info.mime}).`);
    console.log(`ok  ${f.arquivo}  ${info.licenca}  ${info.autor}`);
    lista.push({ ...f, ...info });
    await esperar(1500);
  }

  // 2. Baixa e confere os bytes (JPEG de verdade, até 5 MB).
  const baixadas = [];
  for (const f of lista) {
    const bytes = Buffer.from(await (await pedir(f.url)).arrayBuffer());
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`${f.arquivo}: o arquivo baixado não é JPEG.`);
    if (bytes.length > MAXIMO_BYTES) throw new Error(`${f.arquivo}: passou de 5 MB.`);
    baixadas.push({ ...f, bytes });
    console.log(`baixada  ${f.arquivo}  ${Math.round(bytes.length / 1024)} KB`);
    await esperar(1500);
  }

  // 3. Grava nas duas pastas (tira as fotos sintéticas antigas) com os créditos.
  const creditos = [
    '# Créditos das fotos de demonstração',
    '',
    'Fotos reais do Wikimedia Commons, de outras cidades, usadas só nos reportes de demonstração.',
    'Geradas por `scripts/fotos-demo.mjs`, que confere a licença de cada uma. Na subida, o servidor regrava as fotos em JPEG sem EXIF.',
    '',
    '| Arquivo | Usada em | Autor | Licença | Fonte |',
    '|---|---|---|---|---|',
    ...baixadas.map((f) => `| ${f.arquivo} | ${f.tipo} | ${f.autor.replace(/\|/g, '/')} | [${f.licenca}](${f.licencaUrl || f.pagina}) | [Commons](${f.pagina}) |`),
    '',
  ].join('\n');
  for (const pasta of PASTAS) {
    await mkdir(pasta, { recursive: true });
    for (const antigo of await readdir(pasta)) if (/^exemplo-\d+\.png$/.test(antigo)) await rm(path.join(pasta, antigo));
    for (const f of baixadas) await writeFile(path.join(pasta, f.arquivo), f.bytes);
    await writeFile(path.join(pasta, 'CREDITOS.md'), creditos);
  }

  // 4. Cada reporte que já tinha foto passa a usar a foto do seu tipo (quem não tinha continua sem, para mostrar os dois casos).
  const porTipo = Object.fromEntries(baixadas.map((f) => [f.tipo, f.arquivo]));
  for (const arquivoJson of JSONS) {
    const texto = await readFile(arquivoJson, 'utf8');
    let trocas = 0;
    const novo = texto.replace(/("tipo":\s*"([A-Z_]+)"[\s\S]*?"foto":\s*)("[^"]*"|null)/g, (todo, antes, tipo, atual) => {
      if (atual === 'null' || !porTipo[tipo]) return todo;
      trocas++;
      return `${antes}"${porTipo[tipo]}"`;
    });
    await writeFile(arquivoJson, novo);
    console.log(`${path.relative(RAIZ, arquivoJson)}: ${trocas} reportes com foto real`);
  }
  console.log([
    'Pronto. Faça o commit: as fotos vão dentro do pacote da aplicação.',
    'Hospedagem com disco temporário (Render grátis, Railway sem volume): as fotos novas entram na próxima subida.',
    'Docker local ou disco permanente: o seed só recria a foto que sumiu. Em DESENVOLVIMENTO, apague as antigas e reinicie:',
    '  docker compose exec backend sh -c "rm -f /data/uploads/reportes/*" && docker compose restart backend',
  ].join('
'));
}

main().catch((e) => { console.error(`Erro: ${e.message}`); process.exit(1); });
