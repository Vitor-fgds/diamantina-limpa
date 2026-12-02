# Diamantina Limpa — guia da coleta de lixo de Diamantina (Engenharia de Software, UFVJM)

Visitante vê os tipos de coleta, o mapa de pontos e rotas (com filtros por tipo), "Perto de mim" e "Onde descarto isso?".
Cidadão com conta reporta problemas (foto opcional) e acompanha. Administrador mantém pontos e rotas e resolve reportes.
Requisitos: `docs/REQUISITOS.md` · Contrato da API: `docs/API.md` · Banco: `docs/BANCO_DE_DADOS.md` · Plano: `docs/PLANO.md`.
Telas aprovadas: `docs/prototipo/index.html` (475 KB: NUNCA leia inteiro; use o mapa de linhas da skill `dl-identidade`).

## Estrutura (um repositório, duas pastas)

```
backend/      Spring Boot (Maven wrapper) — API /api; empacotado, serve também o frontend
frontend/     React + Vite + TypeScript — design system pronto em src/design-system, CSS em src/estilos
docs/         PLANO, REQUISITOS, API, BANCO_DE_DADOS, PROCESSO, MANUAL_DO_USUARIO, banco/, prototipo/, usabilidade/
deploy/       render/README.md (tutorial do Render)
scripts/      publicar.sh (dev → main), sus.mjs (nota do SUS)
compose.dev.yaml      desenvolvimento: db + backend + frontend (o .env aponta COMPOSE_FILE para ele)
docker-compose.yml    produção local: db + app (Fase 12; é o que vai para a main)
```

## Stack (fixa — não trocar sem pedir)

- Java 25 (Temurin), Spring Boot 4.x estável mais recente, Maven wrapper. Web, Data JPA, Validation, Security +
  OAuth2 Resource Server (JWT HS256 em cookie HttpOnly), Flyway, Actuator (só health), springdoc (só no perfil dev).
- PostgreSQL 17 (`postgres:17-alpine`). Migrations vêm de `docs/banco/` (prontas e testadas).
- React 19, Vite 8, TypeScript 6 strict, React Router 8, TanStack Query 5, react-hook-form + zod 4, Leaflet 1.9 +
  react-leaflet 5. Testes: JUnit 5 + MockMvc no backend; Vitest + Testing Library no frontend.
- Dúvida sobre API de versão nova (Boot 4, Security 7, Jackson 3, React Router 8, Vite 8, zod 4): consulte o Context7
  antes de escrever. Nada depreciado.

## Docker primeiro (ninguém instala JDK nem Node para rodar)

```bash
docker compose up -d                      # dev: db (24532) + backend (24080) + frontend (24173); .env tem COMPOSE_FILE=compose.dev.yaml e as portas PORTA_DB/PORTA_API/PORTA_WEB
docker compose logs -f backend            # acompanhar
docker compose restart backend            # depois de mudar código Java (recompila e sobe de novo)
docker compose run --rm backend ./mvnw -q verify     # testes do backend (banco diamantina_teste), em container à parte
docker compose exec frontend npm run lint && docker compose exec frontend npm test
docker compose exec frontend npm run build
```
Abra http://localhost:24173 (portas incomuns de propósito; mude no .env se precisar). O Vite manda `/api` e `/actuator` para o backend.

## Regras de domínio (resumo; detalhes e mensagens em docs/REQUISITOS.md)

- Ponto: ≥ 1 tipo; cada tipo com ≥ 1 horário (dias + início < fim). Tirar de uso = inativar; excluir de vez só com confirmação (RN07). Tipos do ponto =
  tipos que têm horário.
- Rota: 1 tipo, ≥ 1 dia, início < fim, ≥ 1 bairro, trajeto com ≥ 2 pontos.
- Reporte: tipo, descrição 10–500, local a até 15 km do centro, foto opcional (JPG/PNG/WebP ≤ 5 MB). Protocolo
  `DL-<ano>-<0000>`. Status ABERTO → RESOLVIDO (só admin, observação opcional). Autor nunca aparece em público;
  o cidadão só vê os próprios reportes; reportes nunca vão ao mapa público.
- Conta: e-mail único (sem diferenciar maiúsculas), senha ≥ 8 com letras e números, BCrypt. Admin inicial vem de `ADMIN_*`.

## Convenções

- Backend: skill `spring-api-padroes`. Frontend: `dl-identidade` + `react-padroes` (+ `mapa-leaflet` em tela com mapa).
  Docker: `docker-ambiente`. Render: `render-deploy`. Git: `fluxo-git`. Documentos: `documentacao`. SUS: `usabilidade-sus`.
- Código, comentários, commits e textos da interface em português do Brasil. Tom de voz da skill `dl-identidade`.
- Entidades JPA nunca saem do service: a API recebe e devolve DTOs (`record`) no formato de `docs/API.md`.
  Mudou o contrato? Atualize `docs/API.md`, `frontend/src/tipos/api.ts` e o DTO no mesmo commit.
- Segredos só em variáveis de ambiente / `.env` (no `.gitignore`). Sem valor padrão inseguro no `application.yml`.
- Migration aplicada nunca é editada: crie `V4__...`.
- Responsivo sempre: 320 a 1920 px, retrato e paisagem, zoom de 200%, teclado. Confira 360, 768, 1024 e 1440 px.
- Trabalhe só na branch da fase (`fase/NN-nome`). Nunca commit na `main`: ela muda só por `scripts/publicar.sh`.

## Ao fechar cada fase (obrigatório, curto)

1. Testes e lint passando (comandos acima).
2. Skill `documentacao`: uma entrada no "Diário das fases" de `docs/PROCESSO.md` (≤ 8 linhas) e, se surgiu,
   padrão de projeto, refatoração ou medida de segurança na tabela certa. Tela nova de usuário → seção no
   `docs/MANUAL_DO_USUARIO.md`. Nada de arquivos novos de resumo.
3. Marque o checkbox da fase em `docs/PLANO.md` e faça o commit (skill `fluxo-git`).

## Economia de tokens (seguir sempre)

- Respostas curtas. Não repita código já escrito nem faça resumos longos no fim.
- Leia só o necessário: `grep` antes de abrir arquivo; do protótipo, só o trecho da tela (mapa na `dl-identidade`).
- Os componentes, estilos, utilitários e textos já existem no frontend: use, não reescreva.
- Builds e testes em modo silencioso (`-q`); mostre só as falhas relevantes.
- Não crie arquivos fora do pedido (nada de `NOTES.md`, `SUMMARY.md`).
