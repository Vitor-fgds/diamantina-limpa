---
name: docker-ambiente
description: Ambientes Docker do Diamantina Limpa — desenvolvimento (compose.dev.yaml com banco, backend e frontend) e produção (Dockerfile multi-stage + docker-compose.yml com banco e aplicação). Use ao subir, depurar ou mudar containers, ao rodar testes e na Fase 12.
---

# Docker

Objetivo: qualquer computador com **Git e Docker** roda o projeto. Ninguém instala JDK nem Node para rodar.

## Portas e isolamento (para não bater com outros projetos e containers)

| O quê | Porta no seu computador | Variável do `.env` | Dentro do container |
|---|---|---|---|
| Site (Vite, dev) | 24173 | `PORTA_WEB` | 24173 |
| API (Spring, dev) | 24080 | `PORTA_API` | 24080 |
| Banco (PostgreSQL) | 24532 | `PORTA_DB` | 5432 (só visível dentro da rede do compose) |
| Site + API (produção local) | 24080 | `PORTA_APP` | 24080 |

- Sempre `127.0.0.1:` à esquerda: nada fica exposto na rede. Fora das faixas comuns (3000, 5173, 5432, 8080) e abaixo de 32768 (faixa que o sistema usa para conexões temporárias).
- Nada de `container_name`: o compose usa o nome do projeto (`name: diamantina-limpa`) como prefixo de containers, rede e volumes (`diamantina-limpa-db-1`, `diamantina-limpa_pgdata`), então não colide com outro projeto.
- Ao citar endereços em docs, testes e skills, use sempre estas portas (ou a variável), nunca 8080/5173/5432.
- Se o container do banco de outro projeto já usa 24532, é só trocar `PORTA_DB`; dentro do compose os containers se acham pelo nome (`db`, `backend`).

## Desenvolvimento (branch dev) — já pronto

| Arquivo | Papel |
|---|---|
| `compose.dev.yaml` | `db` (postgres:17-alpine, porta 127.0.0.1:24532) · `backend` (maven:3-eclipse-temurin-25, roda `./mvnw spring-boot:run` com a pasta montada) · `frontend` (node:22-alpine, `npm install && npm run dev`) |
| `.env` (cópia do `.env.example`) | `COMPOSE_FILE=compose.dev.yaml` faz o `docker compose` usar o arquivo de dev sem `-f` |
| `docker/db/init/01-banco-teste.sh` | Cria `diamantina_teste` na primeira subida do volume |

```bash
docker compose up -d                                   # sobe os três
docker compose ps                                      # db healthy, backend e frontend up
docker compose logs -f backend                         # ver o Spring subir (Started DiamantinaLimpaApplication)
docker compose restart backend                         # depois de mudar Java: recompila e sobe
docker compose run --rm backend ./mvnw -q verify       # testes do backend em container à parte
docker compose exec frontend npm test                  # testes do frontend
docker compose exec frontend npm install <pacote>      # dependência nova (atualiza package.json e lock)
docker compose exec db psql -U diamantina -d diamantina   # SQL à mão
```
Volumes nomeados: `pgdata` (banco), `m2` (dependências Maven, baixadas uma vez), `uploads` (fotos),
`node_modules` (do Linux do container, separado do computador).

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| `./mvnw: not found` ou `bad interpreter ^M` | `mvnw` com fim de linha do Windows. O `.gitattributes` corrige: `git add --renormalize . && git commit` |
| Vite não atualiza a página (Windows/macOS) | `VITE_POLLING=1` no `.env` e `docker compose up -d frontend` |
| Porta 24532, 24080 ou 24173 ocupada (`port is already allocated`) | Troque `PORTA_DB`, `PORTA_API` ou `PORTA_WEB` no `.env` e rode `docker compose up -d` de novo. Nunca edite o compose para isso |
| Backend não acha o banco | `db` ainda não está healthy; `docker compose ps` e `logs db` |
| Banco de testes não existe | O volume já existia antes do script: `docker compose exec db createdb -U diamantina diamantina_teste` |
| Arquivos de `backend/target` com dono root (Linux) | Normal (o container roda como root). Apague com `docker compose run --rm backend rm -rf target` |
| Quer zerar o banco | Só a pessoa, nunca o Claude Code: `docker compose down -v` apaga todos os volumes |

## Produção (Fase 12) — vai para a main e para o Render

`Dockerfile` na raiz (um container com React + API):

```dockerfile
# syntax=docker/dockerfile:1
FROM node:22-alpine AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM maven:3-eclipse-temurin-25 AS back
WORKDIR /back
COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn .mvn
RUN ./mvnw -q -B dependency:go-offline
COPY backend/src src
COPY --from=front /front/dist src/main/resources/static
RUN ./mvnw -q -B -DskipTests package && cp target/*.jar app.jar

FROM eclipse-temurin:25-jre-alpine
RUN addgroup -S app && adduser -S app -G app && mkdir -p /data/uploads && chown -R app:app /data
USER app
WORKDIR /app
COPY --from=back /back/app.jar app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError" SPRING_PROFILES_ACTIVE=prod UPLOAD_DIR=/data/uploads
EXPOSE 24080
HEALTHCHECK --interval=15s --timeout=3s --start-period=90s --retries=5 \
  CMD wget -qO- "http://localhost:${PORT:-24080}/actuator/health" | grep -q UP || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
```

`docker-compose.yml` (produção local; sem `COMPOSE_FILE` no `.env` da main ele é o padrão):

```yaml
name: diamantina-limpa
services:
  db:
    image: postgres:17-alpine
    environment: { POSTGRES_DB: "${POSTGRES_DB}", POSTGRES_USER: "${POSTGRES_USER}", POSTGRES_PASSWORD: "${POSTGRES_PASSWORD}", TZ: America/Sao_Paulo }
    volumes: [ "pgdata:/var/lib/postgresql/data" ]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"], interval: 5s, timeout: 3s, retries: 20 }
    restart: unless-stopped                # sem porta publicada: o banco só fala com a aplicação
  app:
    build: .
    env_file: .env
    environment: { DB_URL: "jdbc:postgresql://db:5432/${POSTGRES_DB}", DB_USER: "${POSTGRES_USER}", DB_PASSWORD: "${POSTGRES_PASSWORD}", PORT: "${PORTA_APP:-24080}" }
    ports: [ "127.0.0.1:${PORTA_APP:-24080}:${PORTA_APP:-24080}" ]   # só no seu computador
    volumes: [ "uploads:/data/uploads" ]
    depends_on: { db: { condition: service_healthy } }
    restart: unless-stopped
volumes: { pgdata: {}, uploads: {} }
```

- `.env.producao.example` vira o `.env.example` da main (`scripts/publicar/main.txt`).
- Validação: `docker compose -f docker-compose.yml -p dl-teste --env-file .env up -d --build`; os dois
  containers healthy; no fim `docker compose -p dl-teste down -v` (só o projeto de teste).
- Imagens: confira as tags no Context7/Docker Hub se alguma falhar (`maven:3-eclipse-temurin-25`,
  `eclipse-temurin:25-jre-alpine`, `node:22-alpine`, `postgres:17-alpine`).
- Geolocalização ("Perto de mim", "Usar minha localização") só funciona em `https://` ou `http://localhost`:
  no celular pela rede local (`http://192.168...`) ela é bloqueada pelo navegador. Para testar no celular, use o Render.
