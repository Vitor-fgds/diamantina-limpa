---
name: render-deploy
description: Publicação do Diamantina Limpa no Render a partir da branch main (Dockerfile + PostgreSQL gerenciado + render.yaml + domínio HTTPS) e o tutorial didático em deploy/render/README.md. Use nas fases 12 e 13 e para qualquer dúvida de deploy.
---

# Render

O Render constrói a imagem pelo `Dockerfile` da raiz da **main** e faz deploy automático a cada push na main.
O banco é o PostgreSQL gerenciado do Render (o `docker-compose.yml` não é usado lá). O `render.yaml` da raiz
(Blueprint) cria banco e site de uma vez. Antes de escrever ou revisar o tutorial, confira a documentação atual
(WebFetch em render.com/docs: blueprint-spec, free, docker, postgresql-creating-connecting): os nomes no painel mudam.

## Como fica

```
Navegador ──HTTPS──> serviço web "diamantina-limpa" (imagem do Dockerfile: React + API)
                         └── rede privada ──> banco "diamantina-db" (PostgreSQL gerenciado, mesma região)
GitHub (branch main) ──deploy automático──> serviço
```

## Plano gratuito: o que o código e o tutorial precisam assumir

- O site **adormece** após 15 min sem acesso e leva cerca de 1 min para acordar. No SUS final, abrir o site antes.
- O banco gratuito **expira 30 dias** após a criação (14 dias de carência, depois é apagado). Tutorial diz para anotar a data.
- O disco do site é **efêmero** e disco permanente só existe em plano pago. Logo: fotos somem no reinício/deploy.
  O seed de demonstração recopia as fotos de exemplo para `UPLOAD_DIR` quando faltarem, e foto ausente vira
  "sem foto" na tela (404 tratado), nunca erro.
- 512 MB de memória: `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:+ExitOnOutOfMemoryError`; a subida é lenta.
- Sem shell, sem `preDeployCommand` (só pago): o Flyway roda na própria subida da aplicação.
- Preços e limites mudam: confira render.com/pricing e render.com/docs/free antes de afirmar números no tutorial.

## O que o código precisa ter (Fase 12 já deixa pronto)

- `server.port=${PORT:24080}`: o Render injeta `PORT` (padrão 10000) e espera um servidor em `0.0.0.0`. Não defina `PORT` no `render.yaml`.
- `server.forward-headers-strategy=native`: o HTTPS termina no proxy do Render. O Tomcat só aceita `X-Forwarded-*` de proxy interno e pega o IP que o proxy acrescentou (o `framework` pegava o 1º, forjável). Na Fase 13, confira no log "Login recusado ... (IP x)" se é o IP do cliente; se for da Cloudflare, defina `SERVER_TOMCAT_REMOTEIP_REMOTEIPHEADER=CF-Connecting-IP`.
- Perfil `prod` (o Dockerfile já liga): sem Swagger, HSTS, compressão.
- `/actuator/health` respondendo `UP` sem login (é o `healthCheckPath`; precisa responder 2xx).
- Datasource: `url: ${DB_URL:jdbc:postgresql://${DB_HOST:db}:${DB_PORT:5432}/${DB_NAME:diamantina}}`. Local usa `DB_URL`.
  No Render, `fromDatabase` só oferece `connectionString`, `connectionPoolString`, `user`, `password` e `database`
  (`host`/`port` valem só para `fromService`). O Blueprint entrega `DATABASE_URL` (`postgresql://...`, que o JDBC não
  aceita) e `config/UrlDoBancoDoRender.java` converte para `DB_URL`; `DB_USER`/`DB_PASSWORD` vêm separados.

## `render.yaml` (raiz; vai para a main)

- `databases`: `diamantina-db`, plano `free`, região igual à do site, `postgresMajorVersion: "17"`, `ipAllowList: []`
  (só rede privada).
- `services`: web, `runtime: docker`, `plan: free`, `branch: main`, `healthCheckPath: /actuator/health`,
  `autoDeployTrigger: commit`.
- Variáveis: `fromDatabase` (`connectionString` → `DATABASE_URL`, `user`, `password`), `generateValue: true` para o `JWT_SECRET`,
  `sync: false` para `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `DEMO_SENHA` (o painel pergunta na criação),
  valores fixos para `COOKIE_SECURE=true`, `DL_SEED_DEMO`, `UPLOAD_DIR`, `JAVA_TOOL_OPTIONS`.
- Nunca ponha senha real no arquivo. Região não muda depois de criada.
- Disco (`disk:` com `mountPath`) exige plano pago; só entra se a pessoa pedir "guardar as fotos". O disco é montado
  com dono root e a imagem roda com usuário `app`: confira na documentação atual como liberar a escrita antes de documentar.

## Painel (ordem do tutorial)

1. Conta com o GitHub (workspace Hobby).
2. `+ New → Blueprint` → repositório → branch `main` → confere banco e site no plano Free.
3. Preenche os 4 valores pedidos (`ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `DEMO_SENHA`) → Deploy Blueprint.
4. Acompanhar Logs (build; depois `Started DiamantinaLimpaApplication`) até **Live**.
5. Endereço `https://<nome>.onrender.com` no topo da página do serviço. 6. Testar no endereço público.
Plano B (sem Blueprint): criar Postgres e Web Service (Docker) pelo painel e copiar as variáveis.

## Tutorial (`deploy/render/README.md`)

Escreva para quem nunca usou o Render: um passo por número, onde clicar com o nome exato do botão, o que
deve aparecer na tela, como saber que deu certo, e "se der errado" logo abaixo do passo. Inclua: custos e limites do
plano gratuito (tabela), como gerar segredos no Windows e no Linux/macOS (para o Plano B), como atualizar o site
(publicar a main), como ver logs, e solução de problemas (porta não detectada, health check falhou, login cai na
hora, foto some, banco expirou, build falha com `^M`, memória). Nada de senha real no arquivo.

## Pegadinhas

- Build lento ou sem memória: o `dependency:go-offline` no Dockerfile ajuda o cache.
- "No open ports detected": a aplicação não leu `PORT` ou caiu antes de abrir a porta; os Logs dizem o motivo.
- Seed: `DL_SEED_DEMO=true` cria as contas de demonstração com `DEMO_SENHA`; troque para `false` se o site for usado de verdade.
- Portas locais (24080, 24173, 24532) não valem no Render: lá só existe `PORT`.
- Nunca use a CLI do Render nem faça push pelo Claude Code: as publicações são da pessoa.
