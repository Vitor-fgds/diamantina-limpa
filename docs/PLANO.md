# Plano de desenvolvimento do Diamantina Limpa com Claude Code

14 fases (0 a 13) para **uma semana**: duas sessões por dia, cada uma com um objetivo fechado, uma branch,
uma sessão limpa do Claude Code e um pull request para a `dev`. Docker vem primeiro (Fase 1); o tutorial da
O Render é o último passo (Fase 13). O frontend já começa pronto para receber telas: design system em React,
CSS do protótipo, fontes, 40 ícones, logos, textos das páginas estáticas e utilitários testados.

## Agenda da semana

| Dia | Manhã | Tarde |
|---|---|---|
| 1 | Fase 0 (manual, 1 h) + Fase 1 — Docker e esqueleto | Fase 2 — Domínio do backend |
| 2 | Fase 3 — Segurança e contas | Fase 4 — API da coleta |
| 3 | Fase 5 — API de reportes | Fase 6 — Base do frontend |
| 4 | Fase 7 — Telas públicas | Fase 8 — Mapa |
| 5 | Fase 9 — Conta e reportes do cidadão | Fase 10 — Área do administrador |
| 6 | Fase 11 — Revisão de segurança, acessibilidade e responsividade | Fase 12 — Produção |
| 7 | Fase 13 — Render | Folga para correções |

O teste SUS com usuários não faz parte do plano: é aplicado depois da Fase 13, no endereço público
(roteiro em `docs/usabilidade/TESTE_SUS.md`, nota com `node scripts/sus.mjs`).

Atrasou? As fases 11 a 13 não podem ser cortadas. Se faltar fôlego, a Fase 10 entrega primeiro Reportes e
Pontos e deixa o editor de rotas para o começo da 11.

## Rotina de cada fase

```bash
git switch dev && git pull
git switch -c fase/NN-nome          # nome indicado em cada fase
claude                              # na raiz do repositório
```

1. `/clear` (sessão limpa). Nas fases marcadas com **Plan Mode**: `Shift+Tab` até "plan mode", leia o plano
   que o Claude Code propõe, ajuste e aprove. Nas outras, cole o prompt e deixe executar.
2. Cole o prompt da fase. Acompanhe; interrompa (`Esc`) se ele sair do escopo.
3. Revise o diff, rode os testes e confira **Verifique**.
4. Feche: o Claude Code já atualizou `docs/PROCESSO.md`, o checkbox e fez o commit (está no `CLAUDE.md`).
   Você: envie a branch, abra o pull request, faça o merge e só então marque a versão (nessa ordem):
   ```bash
   git push -u origin fase/NN-nome
   gh pr create --base dev --fill
   # a tag só é criada se o merge der certo (o && interrompe a linha se algo falhar)
   gh pr merge fase/NN-nome --merge && git switch dev && git pull --ff-only && git tag fase-NN && git push origin fase-NN
   ```
   Quer revisar o pull request no GitHub antes? Rode só as duas primeiras linhas, revise e rode a última.
   A branch `fase/NN-nome` fica no GitHub: cada etapa do app continua acessível.

## Economia de tokens (o que faz caber em uma semana)

- **Modelo**: `/model sonnet` por padrão. Nas fases com Plan Mode, `/model opusplan` (Opus planeja, Sonnet
  executa). Nunca Opus o tempo todo.
- **Contexto**: `/clear` entre fases; `/compact` se a fase passar de ~60% em `/context`. Desligue em `/plugin`
  o que a fase não usa (tabela abaixo): cada plugin ativo ocupa contexto.
- **O que já está pronto não se refaz**: componentes, CSS, utilitários, textos, SQL e contrato da API. Os
  prompts apontam para arquivos em vez de repetir conteúdo.
- **Protótipo**: 475 KB. O Claude Code lê só o trecho da tela (mapa de linhas na skill `dl-identidade`).
- **Testes**: em modo silencioso, só as falhas.

## Skills e plugins por fase

| Skill / plugin | Para quê | Fases |
|---|---|---|
| `fluxo-git` · `documentacao` (projeto) | Commits, branches, diário do processo, manual | todas |
| `docker-ambiente` (projeto) | Compose de dev e de produção, Dockerfile | 1, 12 |
| `spring-api-padroes` (projeto) | Camadas, JPA, segurança, upload, erros, testes | 1–5, 11, 12 |
| `dl-identidade` (projeto) | Telas fiéis ao protótipo, tom de voz, mapa de linhas | 6–10, 12 |
| `react-padroes` (projeto) | Rotas, dados, formulários, responsivo, acessibilidade | 6–10, 12 |
| `mapa-leaflet` (projeto) | Mapa com pinos, rotas, filtros, "Perto de mim", editores | 8–10 |
| `usabilidade-sus` (projeto) | Heurísticas, checklist responsivo, auditoria (o teste SUS vem depois do plano) | 7–11 |
| `render-deploy` (projeto) | Render sem pegadinhas (plano gratuito, banco, porta, `render.yaml`) | 12, 13 |
| `context7` | Documentação atual (Boot 4, Security 7, React Router 8, Vite 8, zod 4) | 1–13 |
| `security-guidance` | Alerta de código inseguro enquanto edita | 3–13 |
| `insecure-defaults` (Trail of Bits) | Auditoria de configurações inseguras | 11, 13 |
| `/security-review` (embutido) | Revisão de segurança do diff | 11 |
| `code-simplifier` | Simplificar sem mudar comportamento | 11 |
| `vercel-react-best-practices` | Desempenho do React | 8, 11 |
| `web-design-guidelines` | Revisão de acessibilidade e UX | 10, 11 |
| Playwright MCP | Abrir as telas e conferir em 360–1440 px | 7–12 |

---

## [ ] Fase 0 — Preparação (manual, 1 hora)

1. Instale **Git**, **Docker Desktop**, **GitHub CLI** (`gh`), **Claude Code** e **Node 22 LTS** (o Node
   serve só às ferramentas do Claude Code: skills e Playwright; o projeto roda dentro do Docker).
   Confira: `docker --version`, `gh auth status`, `claude --version`, `node -v`.
2. Repositório e branches:
   ```bash
   gh repo create diamantina-limpa --private --clone && cd diamantina-limpa
   git commit --allow-empty -m "chore: início do Diamantina Limpa"
   git branch -M main && git push -u origin main
   git switch -c dev
   # copie TODO o conteúdo deste kit para a raiz (inclusive .claude/, .gitignore, .gitattributes, .env.example)
   git add -A && git commit -m "docs: kit de desenvolvimento, plano e frontend inicial"
   git push -u origin dev
   ```
   No GitHub: Settings → Branches → proteja `main` e `dev` (pull request obrigatório).
3. `bash setup-skills.sh` (Windows: Git Bash). Abra `claude` e confira `/plugin`, `/skills`, `/mcp`.
   Faça commit do que o script criou em `.claude/` e `.mcp.json`.
4. `cp .env.example .env` e preencha o `JWT_SECRET` (comando no próprio arquivo).
5. Crie a conta no Render (render.com) com o GitHub (sem publicar nada ainda).

---

## [x] Fase 1 — Docker e esqueleto · `fase/01-docker` · Sonnet

```
Fase 1. Leia CLAUDE.md e use as skills docker-ambiente e spring-api-padroes (seção Configuração). Consulte o Context7 para Spring Boot 4 (versão estável mais recente) e Flyway.
1. Gere backend/ pelo Spring Initializr com curl em start.spring.io (nada instalado na máquina): Maven, Java 25, groupId br.ufvjm, artifactId diamantina-limpa, pacote br.ufvjm.diamantina, classe DiamantinaLimpaApplication; dependências web, data-jpa, validation, flyway, postgresql, actuator, security, oauth2-resource-server. Acrescente flyway-database-postgresql e springdoc-openapi-starter-webmvc-ui.
2. Copie sem alterar docs/banco/01_schema.sql, 02_referencia.sql e 03_cidade.sql para backend/src/main/resources/db/migration/ como V1__schema.sql, V2__dados_referencia.sql e V3__dados_cidade.sql.
3. application.yml com perfis dev, test e prod, como na skill. Segurança provisória: tudo liberado só no perfil dev (a Fase 3 substitui).
4. O compose.dev.yaml, o docker/db/init e os .env.example já existem: use-os; só corrija se algo falhar.
5. Suba: docker compose up -d. Prove: db healthy; curl -s localhost:24080/actuator/health = UP; o Flyway aplicou V1–V3 (consulte flyway_schema_history); http://localhost:24173 mostra a página provisória com "a API respondeu".
6. backend/README.md curto: como rodar e testar só com Docker.
```

**Verifique**: `docker compose ps` (3 serviços), página em http://localhost:24173 com o aviso verde.
Num segundo computador do grupo: clone, `git switch dev`, `cp .env.example .env`, `JWT_SECRET`, `docker compose up -d`.

---

## [x] Fase 2 — Domínio do backend · `fase/02-dominio` · Sonnet

```
Fase 2. Use a skill spring-api-padroes. Leia docs/BANCO_DE_DADOS.md e docs/API.md.
1. Entidades JPA de todas as tabelas (seção JPA da skill: arrays, horários do ponto, trajeto da rota), repositories, e os DTOs (record) de docs/API.md com mapeadores entidade → DTO. Sem N+1 ao listar pontos e rotas.
2. GlobalExceptionHandler com ProblemDetail em português (formato de docs/API.md) e exceção de regra de negócio com erros por campo.
3. AdminBootstrap (ADMIN_*) e SeedDemo (só com DL_SEED_DEMO=true): copie docs/banco/demo/demo.json e as fotos para backend/src/main/resources/seed/; senha dos cidadãos = DEMO_SENHA; fotos copiadas para UPLOAD_DIR com nome aleatório; acerte a sequência do protocolo.
4. Testes de integração no banco diamantina_teste (perfil test): contexto sobe com ddl-auto=validate; 4 tipos, 26 itens, 10 pontos, 4 rotas; o ponto 1 tem tipos [reciclavel, vidro]; a rota 3 tem 8 pontos em ordem; bootstrap não duplica o admin; SeedDemo é idempotente.
```

**Verifique**: `docker compose run --rm backend ./mvnw -q verify` passa; reinicie o backend e veja nos logs
"Administrador inicial criado" só na primeira vez.

---

## [x] Fase 3 — Segurança e contas · `fase/03-seguranca` · **Plan Mode** (opusplan)

```
Fase 3. Use a skill spring-api-padroes (seção Segurança inteira). Consulte o Context7 para Spring Security 7: csrf.spa(), resource server com JWT HS256 e BearerTokenResolver lendo cookie.
Implemente: GET /api/auth/csrf, POST /api/auth/cadastro (entra logado), POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me; cookie DL_SESSAO com JWT de 60 min e renovação deslizante (RN13); CSRF para SPA; BCrypt; RN10 a RN12 (limites de tentativa) com as mensagens de docs/REQUISITOS.md; cabeçalhos de segurança e CSP da skill; sem CORS (mesma origem); regras de acesso: /api/admin/** só ADMIN, /api/reportes/** só logado, GETs públicos liberados; 401/403 em ProblemDetail. Troque a segurança provisória da Fase 1.
Testes: cadastro (201, cookie HttpOnly, e-mail repetido sem diferenciar maiúsculas → 409, senha fraca → 422), login certo e errado (mensagem genérica), 401 sem cookie, 403 sem CSRF, 403 de cidadão em /api/admin, 429 após 5 tentativas, logout apaga o cookie, token com mais de 15 min é reemitido, token vencido → 401.
```

**Verifique**: os testes passam; no Swagger (http://localhost:24080/swagger-ui.html) `GET /api/auth/me` dá
401 antes do login e 200 depois.

---

## [x] Fase 4 — API da coleta · `fase/04-api-coleta` · Sonnet

```
Fase 4. Use a skill spring-api-padroes. Implemente de docs/API.md: GET /api/tipos, /api/pontos, /api/pontos/{id}, /api/rotas, /api/itens; e no admin: painel, CRUD de pontos (PATCH situacao para inativar/reativar, nunca apagar) e CRUD de rotas. Regras RN01, RN02, RN03 e RN07 com as mensagens de docs/REQUISITOS.md; erros por campo com os nomes do JSON (nome, horarios.vidro, trajeto...). atualizado_em muda a cada edição. Cache-Control de 5 minutos nos GETs públicos.
Testes: formato JSON igual a docs/API.md (horas "HH:mm", tipos na ordem), cada regra com 422 e mensagem, inativar e reativar, excluir rota, 403 para cidadão nas rotas /api/admin.
```

**Verifique**: `curl -s localhost:24080/api/pontos/1` igual ao exemplo de `docs/API.md`.

---

## [x] Fase 5 — API de reportes · `fase/05-api-reportes` · **Plan Mode** (opusplan)

```
Fase 5. Use a skill spring-api-padroes (seções Upload e Segurança). Implemente os reportes de docs/API.md: POST /api/reportes (multipart: dados + foto opcional), GET /api/reportes/meus, GET /api/reportes/{id}, GET /api/reportes/{id}/foto, e no admin: GET /api/admin/reportes (filtros status e tipo), GET /api/admin/reportes/{id}, PATCH /api/admin/reportes/{id}/resolver. Regras RN04 a RN09 e RN12. Protocolo pela sequência. O painel passa a contar reportes abertos e resolvidos no mês (fuso America/Sao_Paulo).
Testes: foto JPG/PNG/WebP aceita e regravada como JPEG sem EXIF; GIF renomeado para .jpg → 415; 6 MB → 413; descrição curta → 422; local em Belo Horizonte → 422; o cidadão A não vê reporte nem foto do cidadão B (404); o JSON do cidadão não tem autor; resolver duas vezes → 409; 11º reporte do dia → 429.
```

**Verifique**: no Swagger, entre como `maria.souza@exemplo.com` (senha `DEMO_SENHA`), crie um reporte com
foto e abra `/api/reportes/{id}/foto`; entre como outro cidadão e veja o 404.

---

## [x] Fase 6 — Base do frontend · `fase/06-front-base` · Sonnet

```
Fase 6. Use as skills dl-identidade e react-padroes. O design system (src/design-system), os estilos, os textos (src/conteudo), os utilitários (src/utils) e os tipos da API (src/tipos/api.ts) já existem: use-os, não reescreva.
1. Roteador (createBrowserRouter) com todas as rotas da tabela da dl-identidade, layout público (Cabecalho + Rodape com links e conta) e layout do administrador (MenuAdmin), páginas provisórias com só o título; a 404 já pronta igual ao protótipo. ProvedorLink ligando o design system ao React Router.
2. api/cliente.ts (CSRF, ProblemDetail → ErroApi, 401 → sessão expirada), hooks de dados com TanStack Query para tipos, pontos, rotas e itens, e useSessao (me, entrar, cadastrar, sair).
3. RotaProtegida por perfil (visitante vai para /entrar?voltar=..., com o voltar só relativo); aviso flutuante (ProvedorAvisos); título da página, foco no h1 e anúncio da troca de rota; "Pular para o conteúdo".
4. Troque o App provisório pelo roteador. Testes: cliente manda X-XSRF-TOKEN; RotaProtegida redireciona; voltar=https://mal.com é ignorado.
```

**Verifique**: navegue por todas as rotas; `/admin` sem login leva a `/entrar?voltar=%2Fadmin`;
teclado: `Tab` mostra "Pular para o conteúdo"; nenhuma rolagem horizontal em 360 px.

---

## [x] Fase 7 — Telas públicas · `fase/07-telas-publicas` · Sonnet

```
Fase 7. Use as skills dl-identidade, react-padroes e usabilidade-sus. Implemente, idênticas ao protótipo e com dados da API, lendo só os trechos indicados no mapa da dl-identidade: Início (busca com sugestões e teclado, caminhão de hoje, cartões dos tipos, como funciona), Tipo de coleta (/coleta/:tipo, textos de src/conteudo, "Pode descartar" vindo dos itens), Onde descarto isso? (/onde-descartar?q=, resultado, sem resultado com "mais buscados"). Estados de carregando, vazio e erro como no protótipo.
No fim, sirva o protótipo (npx -y serve docs/prototipo -l 5050) e compare cada tela com o Playwright MCP em 390 e 1440 px. Corrija as diferenças.
```

**Verifique**: buscar "pilhas", "lampada" e "geladeira"; teclado nas sugestões (setas, Enter, Esc);
360, 768, 1024 e 1440 px.

---

## [x] Fase 8 — Mapa · `fase/08-mapa` · **Plan Mode** (opusplan)

```
Fase 8. Use as skills mapa-leaflet, dl-identidade, react-padroes e vercel-react-best-practices. Implemente a tela /mapa igual ao protótipo: pontos e rotas diferenciados por cor, ícone e traço; filtros por tipo (chips) e alternância Pontos/Rotas com estado na URL; painel lateral no computador e painel inferior no celular com lista, detalhe do ponto (Como chegar, Reportar problema aqui) e detalhe da rota; "Perto de mim" com todos os estados; controles de zoom e legenda; lista equivalente sempre acessível. A página do mapa e o Leaflet carregam sob demanda (lazy).
No fim, compare com o protótipo pelo Playwright MCP em 390 e 1440 px, inclusive com o painel aberto, e teste com o teclado.
```

**Verifique**: links "Ver pontos no mapa" e "Ver rota do caminhão" das páginas de tipo abrem o mapa filtrado;
voltar do navegador desfaz filtros; "Perto de mim" com a permissão negada mostra o aviso e o mapa continua.

---

## [x] Fase 9 — Conta e reportes do cidadão · `fase/09-cidadao` · Sonnet

```
Fase 9. Use as skills dl-identidade, react-padroes, mapa-leaflet (mapa pequeno com pino arrastável) e usabilidade-sus. Implemente igual ao protótipo: Entrar (avisos ?expirou=1 e ?saiu=1, volta para o voltar), Criar conta (requisitos da senha ao vivo, erros do servidor nos campos), Reportar problema (etapas no celular, página única no computador; local por mapa, toque, teclado ou "Usar minha localização"; tipo; descrição com contador; foto com prévia e validação; sucesso com protocolo; "Reportar problema aqui" vindo do mapa já traz o local), Meus reportes e o detalhe com linha do tempo e foto.
No fim, compare com o protótipo pelo Playwright MCP em 390 e 1440 px.
```

**Verifique**: roteiro completo: criar conta → reportar com foto → ver em "Meus reportes" → sair → entrar.
No celular (DevTools), o reporte em etapas não perde o que foi digitado ao voltar.

---

## [x] Fase 10 — Área do administrador · `fase/10-admin` · **Plan Mode** (opusplan)

```
Fase 10. Use as skills dl-identidade, react-padroes, mapa-leaflet e web-design-guidelines. Implemente igual ao protótipo: Painel (contadores e últimos reportes), Pontos (tabela com busca e filtros, inativar/reativar com diálogo), Formulário de ponto (mapa com marcador, horários por tipo com GrupoHorarios, ResumoErros com links), Rotas (lista, excluir com diálogo), Editor de rota (cliques formam o trajeto, desfazer, limpar, linha ao vivo com o traço do tipo), Reportes (filtros) e detalhe (autor, foto, mapa, resolver com observação). Erros 422 do servidor aparecem nos campos.
No fim, compare com o protótipo pelo Playwright MCP em 390 e 1440 px e rode a revisão web-design-guidelines nessas telas.
```

**Verifique**: como administrador: cadastrar ponto com dois tipos, ver no mapa público, inativar (fica cinza),
criar rota, resolver um reporte e ver o resultado em "Meus reportes" do cidadão.

---

## [x] Fase 11 — Revisão de segurança, acessibilidade e responsividade · `fase/11-revisao` · Sonnet

Rode em sessões separadas (`/clear` entre elas) e peça correção só do que for real:

```
/security-review
```
```
Use a skill insecure-defaults para auditar backend/, compose.dev.yaml, .env.example, .env.producao.example e frontend/vite.config.ts.
```
```
Use a skill usabilidade-sus (seção Auditoria). Com o Playwright MCP, percorra todas as telas em 360, 768, 1024 e 1440 px, em paisagem no celular e com zoom de 200%, e só com o teclado. Use também a skill web-design-guidelines. Liste os problemas por gravidade, corrija os graves e médios e registre em docs/PROCESSO.md.
```
```
Use o agente code-simplifier nas pastas backend/.../reporte, backend/.../seguranca e frontend/src/paginas/mapa; não mude comportamento. Registre as refatorações em docs/PROCESSO.md. Rode os testes no fim.
```

---

## [x] Fase 12 — Produção · `fase/12-producao` · Sonnet

```
Fase 12. Use as skills docker-ambiente, spring-api-padroes, documentacao e render-deploy (só a parte que vale para Docker).
1. Produção: Dockerfile multi-stage na raiz e docker-compose.yml (db + app) da skill docker-ambiente; Spring servindo o build do React com fallback da SPA; perfil prod (sem Swagger, HSTS, cookie Secure configurável, server.port=${PORT:24080}, forward-headers-strategy=native, compressão, cache longo em /assets).
2. docs/produto/README.md (vira o README da main): início rápido só com Git e Docker, Windows e Linux/macOS, contas de demonstração, solução de problemas. Revise scripts/publicar/main.txt.
3. Manual: capture com o Playwright as telas da seção Capturas da skill documentacao (390 px) em docs/manual/img/ e complete docs/MANUAL_DO_USUARIO.md. Complete docs/PROCESSO.md (todas as seções).
Validação obrigatória: docker compose stop; depois, num projeto isolado e banco zerado, docker compose -f docker-compose.yml -p dl-teste --env-file .env up -d --build. Os dois containers ficam healthy; http://localhost:24080 abre o Início; login do admin; reporte com foto; frontend e backend com testes passando. No fim: docker compose -p dl-teste down -v (só o projeto de teste). Liste o que eu devo testar à mão.
```

**Depois do merge na `dev`** (você):

```bash
git switch dev && git pull
bash scripts/publicar.sh main
git push origin main
git tag -a v1.0.0 main -m "Diamantina Limpa 1.0" && git push origin v1.0.0
```

Teste num computador limpo seguindo só o README da `main`.

---

## [x] Fase 13 — Render · `fase/13-render` · Sonnet

```
Fase 13. Use as skills render-deploy, insecure-defaults e documentacao. Confira na documentação atual do Render (WebFetch em render.com/docs) o Blueprint (render.yaml), Docker, variável PORT, health check, Postgres gratuito e o plano gratuito de web service; os nomes dos botões mudam.
1. Ajuste o que faltar no perfil prod para o Render, sem quebrar o Docker local: porta (server.port=${PORT:24080}; o Render injeta PORT), proxy HTTPS (forward-headers-strategy=native), banco por DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD (o render.yaml da raiz já usa isso), JAVA_TOOL_OPTIONS para 512 MB, /actuator/health sem login.
2. Fotos no plano gratuito somem a cada reinício: o seed de demonstração deve recopiar as fotos para UPLOAD_DIR quando faltarem, e foto ausente deve aparecer como "sem foto" (nunca erro na tela).
3. Confira e corrija render.yaml (raiz). Reescreva deploy/render/README.md como um tutorial passo a passo bem didático para quem nunca usou o Render, com cada clique do painel, os valores que o Blueprint pede, como conferir que deu certo, os limites do plano gratuito (adormece após 15 min, banco expira em 30 dias, fotos não persistem) e uma seção de solução de problemas. Confira cada passo contra o código real e a documentação atual.
4. Rode insecure-defaults nas configurações de produção. Registre em docs/PROCESSO.md.
Não use a CLI do Render nem faça push.
```

**Depois do merge** (você): `bash scripts/publicar.sh main && git push origin main` e siga
`deploy/render/README.md`. Verifique no endereço público: mapa, login, reporte com foto, HTTPS (cadeado),
sessão que expira após 60 min parada.

---

## [x] Fase 14 — Ajustes do uso · `fase/14-ajustes-uso` · Opus

Pedidos depois do uso: GPS do Perto de mim, busca por endereço, "Usar minha localização" no ponto, bairro sem
preenchimento automático, cabeçalho, ativos primeiro, descartar reporte falso, cores das rotas, páginas de tipo
mais informativas e "Não pode descartar" alinhado. **Depois do merge** (você): igual à Fase 13.

## [x] Fase 15 — Mapa inteligente · `fase/15-mapa-inteligente` · Opus

Pedidos depois do uso: mapa mais rápido e bonito, rotas e pontos coerentes (V5), lista que abre e rola no
notebook, distância de você até cada ponto, "Traçar rota" até o ponto escolhido e visual novo em teste.
**Depois do merge** (você): igual à Fase 13.

## Entrega dos documentos

Ao final, `docs/PROCESSO.md` (processo, padrões, refatorações, segurança, testes) e
`docs/MANUAL_DO_USUARIO.md` (com imagens em `docs/manual/img/`) estão prontos para converter em PDF.
Exemplo com Pandoc: `pandoc docs/MANUAL_DO_USUARIO.md -o manual.pdf --resource-path=docs`.
