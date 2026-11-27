---
name: spring-api-padroes
description: Padrões do backend Spring Boot do Diamantina Limpa (pacotes, camadas, configuração, JPA com arrays e coleções, erros em ProblemDetail, segurança com JWT em cookie + CSRF + limites, upload seguro de fotos, seed e testes no Docker). Use em qualquer tarefa em backend/.
---

# Padrões do backend

Spring Boot 4 (Java 25), Spring Security 7, Hibernate 7, Jackson 3. Em dúvida sobre uma API nova, Context7
antes de escrever. Sem Lombok. Contrato: `docs/API.md`. Regras e mensagens: `docs/REQUISITOS.md`.

## Pacotes (por assunto) e camadas

```
br.ufvjm.diamantina
  config/      PropriedadesDl (record @ConfigurationProperties("dl") @Validated), Jackson, Web (SPA, cache)
  comum/       erros (ErroDeNegocio, NaoEncontrado, Conflito, LimiteExcedido, ArquivoInvalido) + TratadorDeErros
  seguranca/   ConfiguracaoSeguranca, ServicoJwt, CookieSessao, FiltroRenovacaoSessao, LimitadorDeTentativas, AdminBootstrap
  conta/       Usuario, UsuarioRepository, ContaController (/api/auth), ContaService, dto
  coleta/      TipoColeta (enum), PontoColeta, HorarioPonto, Rota, Coordenada, ItemDescarte, controllers público e admin, services
  reporte/     Reporte, ReporteRepository, ReporteService, ProcessadorDeImagem, ArmazenamentoDeFotos, controllers
  painel/      PainelController, PainelService
  seed/        SeedDemo (só com dl.seed-demo=true)
```
Controller (só HTTP: `@Valid` no DTO, status, cabeçalhos) → Service (`@Transactional`, regras, mapeamento) →
Repository (Spring Data). Entidade nunca sai do service: DTOs são `record` no formato de `docs/API.md`.
Mapeamento em métodos estáticos `XxxDto.de(entidade)`.

## Configuração (`application.yml`)

```yaml
spring:
  datasource: { url: "${DB_URL:jdbc:postgresql://${DB_HOST:db}:${DB_PORT:5432}/${DB_NAME:diamantina}}", username: ${DB_USER}, password: ${DB_PASSWORD} }
  jpa: { open-in-view: false, hibernate.ddl-auto: validate, properties.hibernate.jdbc.time_zone: America/Sao_Paulo }
  jackson.time-zone: America/Sao_Paulo
  servlet.multipart: { max-file-size: 5MB, max-request-size: 6MB }
server:
  port: ${PORT:24080}   # o Render injeta PORT (10000); localmente vem do .env (PORTA_API)
  error: { include-message: never, include-stacktrace: never }
management: { endpoints.web.exposure.include: health, endpoint.health.show-details: never }
springdoc: { api-docs.enabled: false, swagger-ui.enabled: false }   # true só no perfil dev
dl:
  jwt-secret: ${JWT_SECRET}
  cookie-seguro: ${COOKIE_SECURE:true}
  upload-dir: ${UPLOAD_DIR}
  seed-demo: ${DL_SEED_DEMO:false}
  demo-senha: ${DEMO_SENHA:}
  admin: { nome: ${ADMIN_NOME}, email: ${ADMIN_EMAIL}, senha: ${ADMIN_SENHA} }
```
- Perfis: `dev` (Swagger e logs de SQL lentos), `test` (`DB_URL_TESTE`, seed desligado), `prod`
  (`server.forward-headers-strategy: native`, `server.compression.enabled: true`).
- Sem valor padrão para segredo. `PropriedadesDl` valida no start: `JWT_SECRET` com 32+ bytes, e-mail do admin
  válido, senha do admin forte no perfil prod. Falhou → a aplicação não sobe e diz qual variável falta.

## JPA (o schema já existe: `ddl-auto=validate`)

- Ids `Long` com `@GeneratedValue(strategy = IDENTITY)`. `tipo_coleta.ordem` é `smallint` → `Short`.
- `TipoColeta` é **enum** (`COMUM("comum")`...) com `AttributeConverter` para a coluna `tipo_id` e
  `@JsonValue` devolvendo `"comum"`. Ordem fixa: comum, reciclável, vidro, eletrônico.
- Arrays (`dias`, `bairros`, `sinonimos`): `@JdbcTypeCode(SqlTypes.ARRAY) @Column(columnDefinition = "text[]") List<String>`.
  Dias sempre ordenados SEG→DOM antes de salvar.
- `PontoColeta` 1–N `HorarioPonto`: `@OneToMany(mappedBy = "ponto", cascade = ALL, orphanRemoval = true)`.
  Os tipos do ponto = tipos distintos dos horários, na ordem do enum (calculados no DTO).
- `Rota.trajeto`: `@ElementCollection @CollectionTable(name = "rota_trajeto", joinColumns = @JoinColumn(name = "rota_id"))
  @OrderColumn(name = "ordem") List<Coordenada>` (`@Embeddable record`/classe com lat, lng).
- Sem N+1: `@EntityGraph(attributePaths = "horarios")` ao listar pontos; `"trajeto"` ao listar rotas; reportes do
  admin com `join fetch r.autor`.
- `@PreUpdate` atualiza `atualizadoEm`. Datas `OffsetDateTime`; horas `LocalTime` com `@JsonFormat(pattern = "HH:mm")`.

## Erros (ProblemDetail em português)

`@RestControllerAdvice` estendendo `ResponseEntityExceptionHandler`:

| Exceção | Status | `detail` |
|---|---|---|
| `MethodArgumentNotValidException` / `ErroDeNegocio` | 422 | "Corrija os campos marcados." + `errors: { campo: mensagem }` |
| `HttpMessageNotReadableException` | 400 | "Não entendemos os dados enviados." |
| `NaoEncontrado` | 404 | "Não encontramos o que você procurou." |
| `Conflito` | 409 | mensagem da regra |
| `ArquivoInvalido` | 413 / 415 | mensagens de RN05 |
| `MaxUploadSizeExceededException` | 413 | "a foto tem mais de 5 MB. O tamanho máximo é 5 MB." |
| `LimiteExcedido` | 429 | mensagem de RN11/RN12 + cabeçalho `Retry-After` |
| qualquer outra | 500 | "Algo deu errado do nosso lado. Tente de novo em instantes." (log com id, sem detalhes na resposta) |

Chaves de `errors` = nomes dos campos do JSON (`nome`, `horarios.vidro`, `trajeto`, `descricao`, `email`...).
O frontend liga cada chave ao campo da tela.

## Segurança

- **Cadeia** (`SecurityFilterChain`): `csrf(c -> c.spa())` (cookie `XSRF-TOKEN` + cabeçalho `X-XSRF-TOKEN`);
  `sessionManagement(STATELESS)`; `oauth2ResourceServer(jwt)` com `BearerTokenResolver` que lê **só** o cookie
  `DL_SESSAO`; `JwtAuthenticationConverter` transforma a claim `perfil` em `ROLE_USUARIO`/`ROLE_ADMIN`.
- **Acesso**: `GET /api/tipos|pontos|rotas|itens/**`, `/api/auth/csrf|login|cadastro|logout` e `/actuator/health`
  liberados; `/api/admin/**` → `hasRole("ADMIN")`; `/api/**` restante → autenticado; fora de `/api` (SPA e
  arquivos) liberado. 401 e 403 viram ProblemDetail JSON (entry point e access denied handler próprios;
  CSRF inválido: "Sua sessão de segurança expirou. Recarregue a página.").
- **JWT**: HS256 com `NimbusJwtEncoder`/`NimbusJwtDecoder.withSecretKey`; claims `sub` (id), `perfil`, `iat`,
  `exp` = 60 min. `FiltroRenovacaoSessao`: token válido com mais de 15 min → reemite o cookie (RN13).
- **Cookie**: `ResponseCookie.from("DL_SESSAO", jwt).httpOnly(true).secure(props.cookieSeguro()).sameSite("Lax").path("/").maxAge(60 min)`.
  Logout: mesmo cookie com `maxAge(0)`.
- **Senhas**: `BCryptPasswordEncoder(12)`. Login com e-mail inexistente também roda um `matches` contra um hash
  fixo (mesmo tempo de resposta) e devolve a mesma mensagem genérica.
- **Limites**: `LimitadorDeTentativas` em memória (janela deslizante com `ConcurrentHashMap`; limpeza periódica):
  login 5/min por IP+e-mail, cadastro 5/h por IP. Reportes: 10 por dia por autor contando no banco (fuso de
  Brasília). IP = `request.getRemoteAddr()`; no prod, `forward-headers-strategy: native` (RemoteIpValve: só confia em proxy interno e lê o `X-Forwarded-For` da direita). Nunca `framework`: ele usa o 1º valor, que o cliente forja.
- **Cabeçalhos**: CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:
  https://tile.openstreetmap.org; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self';
  form-action 'self'; object-src 'none'` · `X-Frame-Options: DENY` · `Referrer-Policy: strict-origin-when-cross-origin`
  · `Permissions-Policy: geolocation=(self), camera=(self), microphone=()` · `nosniff` · HSTS no prod.
  Se o navegador acusar estilo bloqueado no build de produção, acrescente `'unsafe-inline'` só em `style-src`
  e registre o motivo em `docs/PROCESSO.md`.
- **Sem CORS**: frontend e API na mesma origem (Vite faz proxy no dev; o Spring serve o React no prod).
- **Logs**: tentativas de login falhas (e-mail mascarado), ações do admin (ponto criado/inativado, rota excluída,
  reporte resolvido, com ids). Nunca senha, token, cookie ou foto.
- **AdminBootstrap** (`ApplicationRunner`): cria o admin de `ADMIN_*` se o e-mail não existir; nunca altera senha
  de conta existente.

## Upload da foto (RN05)

`ProcessadorDeImagem`:
1. Ignore o nome e o `Content-Type` enviados. Leia os primeiros bytes: JPEG `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`;
   WebP `RIFF....WEBP`. Outro → 415.
2. Antes de decodificar, leia largura e altura pelo `ImageReader`: acima de 8000 px ou 40 megapixels → 415
   ("a imagem é grande demais.") — evita bomba de descompressão.
3. Decodifique (WebP precisa de `com.twelvemonkeys.imageio:imageio-webp`), reduza para no máximo 1600 px no maior
   lado, desenhe numa `BufferedImage` RGB (fundo branco) e grave JPEG com qualidade 0,85. Os metadados (EXIF, GPS)
   não são copiados.
4. `ArmazenamentoDeFotos`: `UPLOAD_DIR/reportes/<UUID>.jpg`; o banco guarda só o nome. Resolva o caminho, normalize
   e confira que continua dentro de `UPLOAD_DIR`. Se o banco falhar depois de gravar, apague o arquivo.
5. `GET /api/reportes/{id}/foto`: confere dono ou admin (senão 404) e devolve `image/jpeg` com
   `Cache-Control: private, max-age=3600` e `Content-Disposition: inline`.

## Reportes e painel

- Cidadão busca por `findByIdAndAutorId` (de outro → 404). Admin por `findById`.
- Protocolo: `String.format("DL-%d-%04d", anoAtual, nextval)` com `select nextval('reporte_numero_seq')`.
- Local a até 15 km de (-18.2494, -43.6006), por haversine (mesma conta de `frontend/src/utils/geo.ts`).
- Resolver: só ABERTO → RESOLVIDO; grava `resolvidoEm`, `resolvidoPor`, `observacaoAdmin` (≤ 500). De novo → 409.
- Painel: contagens com `count` no banco (sem carregar listas); resolvidos no mês corrente de Brasília.

## Seed de demonstração (perfil dev ou `DL_SEED_DEMO=true`)

`SeedDemo` lê `classpath:seed/demo.json` e `seed/fotos/`. Idempotente (sai se `DL-2026-0001` existe). Cidadãos com
`DEMO_SENHA` (vazia → avisa e não cria). Fotos passam pelo `ProcessadorDeImagem`. Reportes resolvidos ficam com o
admin em `resolvidoPor`. No fim: `select setval('reporte_numero_seq', <maior número>)`.

## Web

- SPA: o Spring serve `classpath:/static` (o build do React entra no JAR na Fase 12). Caminho fora de `/api` e
  `/actuator`, sem ponto no último segmento → `forward:/index.html`.
- Cache: `/assets/**` com `max-age=31536000, immutable`; `index.html` com `no-cache`. GETs públicos da API com
  `Cache-Control: max-age=300, public`.

## Testes (no Docker, sem Testcontainers)

- `docker compose run --rm backend ./mvnw -q verify`. Perfil `test` no banco `diamantina_teste` (o Flyway migra).
- `@SpringBootTest @AutoConfigureMockMvc @Transactional @ActiveProfiles("test")`: cada teste volta o banco.
- Sessão nos testes: gere o JWT com o `ServicoJwt` e mande como cookie; CSRF com `csrf()` do spring-security-test.
  Um teste sem `csrf()` prova o 403.
- Upload: `MockMultipartFile`; `UPLOAD_DIR` num `@TempDir` via `@DynamicPropertySource`.
- `LimitadorDeTentativas` com `Clock` injetável e `limpar()` entre testes.
- Teste as regras (RN), o acesso (401/403/404 de outro dono) e o formato do JSON (horas "HH:mm", tipos em ordem),
  não getters e setters.
