# Backend — Separa Aí (Diamantina Limpa)

API Spring Boot 4 (Java 25) em `/api`, com PostgreSQL 17 e migrations Flyway em
`src/main/resources/db/migration` (V1–V3 são cópias exatas de `docs/banco/`). Contrato: `docs/API.md`.

Para rodar, você precisa só de **Git e Docker**: o JDK e o Maven ficam dentro do container.

## Rodar (na raiz do repositório)

```bash
cp .env.example .env        # uma vez; preencha o JWT_SECRET (comando no próprio arquivo)
docker compose up -d        # db + backend + frontend
docker compose logs -f backend          # espere "Started DiamantinaLimpaApplication"
curl -s localhost:24080/actuator/health # {"status":"UP"}
```

- Mudou código Java? `docker compose restart backend` (recompila e sobe de novo).
- Perfil `dev`: Swagger em http://localhost:24080/swagger-ui.html.
- Banco à mão: `docker compose exec db psql -U diamantina -d diamantina`.

## Testar

```bash
docker compose run --rm backend ./mvnw -q verify
```

Os testes usam o perfil `test` e o banco `diamantina_teste` (criado na primeira subida do volume; se faltar:
`docker compose exec db createdb -U diamantina diamantina_teste`). O `.env` não liga a demonstração nos testes:
o `pom.xml` força `dl.seed-demo=false`.

## Pacotes

`comum` (erros e `TratadorDeErros`) · `config` · `seguranca` (incl. `AdminBootstrap`) · `conta` · `coleta`
(pontos, rotas, itens) · `reporte` (incl. fotos) · `painel` · `seed` (`SeedDemo`, só com `DL_SEED_DEMO=true`,
lê `src/main/resources/seed/`).

## Configuração

Tudo vem de variáveis de ambiente (`.env`), sem valor padrão para segredo. Se faltar `JWT_SECRET` (≥ 32 bytes),
`UPLOAD_DIR` ou `ADMIN_*`, a aplicação não sobe e diz o que corrigir. Perfis: `dev`, `test` e `prod`.
