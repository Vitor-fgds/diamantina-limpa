# Contrato da API

Base: `/api`. JSON em UTF-8. Mesmo formato do objeto `DADOS` do protótipo, com ids numéricos.
Tipos em TypeScript: `frontend/src/tipos/api.ts`. Mudou algo aqui? Mude lá e no DTO do backend no mesmo commit.

## Convenções

- **Horas** `"HH:mm"` (`@JsonFormat(pattern = "HH:mm")` no `LocalTime`). **Datas** ISO 8601 com fuso:
  `"2026-11-03T09:05:00-03:00"` (`OffsetDateTime` no fuso `America/Sao_Paulo`).
- **Dias** `"SEG" | "TER" | "QUA" | "QUI" | "SEX" | "SAB" | "DOM"`, sempre nessa ordem.
- **Tipos de coleta** `"comum" | "reciclavel" | "vidro" | "eletronico"`; listas de tipos sempre nessa ordem.
- **Sessão**: cookie `DL_SESSAO` (JWT, HttpOnly, SameSite=Lax, Secure em produção, 60 min). Toda chamada autenticada
  com token emitido há mais de 15 min recebe um cookie novo de 60 min (RN13). Nas rotas públicas o cookie é ignorado.
- **CSRF**: o servidor manda o cookie `XSRF-TOKEN`; todo `POST/PUT/PATCH/DELETE` manda o cabeçalho
  `X-XSRF-TOKEN` com o valor dele (o cliente em `frontend/src/api/cliente.ts` faz isso). Sem ele → 403
  "Sua sessão de segurança expirou. Recarregue a página."
- **Erros**: `application/problem+json` (RFC 9457), mensagens em português, prontas para a tela:
  ```json
  { "title": "Dados inválidos", "status": 422, "detail": "Corrija os campos marcados.",
    "errors": { "descricao": "conte um pouco mais: pelo menos 10 letras." } }
  ```
  400 JSON malformado · 401 sem sessão ("Entre na sua conta para continuar.") ou sessão vencida ("Sua sessão
  expirou. Entre de novo.", e o cookie é apagado) · 403 sem permissão ("Você não tem permissão para fazer isso.") ou sem CSRF · 404 não existe (ou não é seu) ·
  409 conflito · 413 arquivo grande · 415 tipo de arquivo · 422 validação · 429 limite de tentativas.

## Público (sem login)

| Método e caminho | Resposta |
|---|---|
| `GET /api/tipos` | `[{ "id": "comum", "nome": "Comum", "resumo": "Resto de comida, papel sujo e tudo o que não dá para reciclar." }]` |
| `GET /api/pontos` | `[Ponto]` todos: primeiro os ativos, depois os inativos (o mapa mostra inativo cinza) |
| `GET /api/pontos/{id}` | `Ponto` ou 404 |
| `GET /api/rotas` | `[Rota]` |
| `GET /api/itens` | `[ItemDescarte]` (26 itens; a busca roda no navegador) |
| `GET /api/enderecos?q=Rua da Quitanda` | `[{ "nome": "Rua da Quitanda, Diamantina", "lat": -18.24526, "lng": -43.59673 }]` até 5, só a 15 km do centro. O servidor consulta o Nominatim (OpenStreetMap): 1 consulta/s, cache de 24 h, 20 buscas/min por IP (429). `q` com 3–120 caracteres (422 em `errors.q`); Nominatim fora do ar → 503 |
| `GET /api/caminho?de=-18.2452,-43.5967&para=-18.2466,-43.6013&modo=pe` | `Caminho`: o trajeto pelas ruas, com distância (m) e tempo (s). `modo` = `pe` (padrão) ou `carro`. O servidor consulta o OSRM da FOSSGIS (OpenStreetMap): cache de 10 min, 30 caminhos/min por IP (429). `de`/`para` fora do formato → 422 em `errors.de`/`errors.para`; a mais de 15 km do centro → 422; sem caminho → 404; OSRM fora do ar → 503. A posição não é gravada nem registrada em log |

```json
// Ponto
{ "id": 1, "nome": "Ecoponto Mercado Velho", "endereco": "Praça Barão de Guaicuí, s/n", "bairro": "Centro",
  "lat": -18.24398, "lng": -43.59666, "tipos": ["reciclavel", "vidro"],
  "horarios": [{ "tipo": "reciclavel", "dias": ["SEG","TER","QUA","QUI","SEX","SAB"], "inicio": "07:00", "fim": "19:00" }],
  "acessibilidade": "PLANO", "ativo": true }
// Rota
{ "id": 3, "nome": "Rota do vidro Centro e Bom Jesus", "tipo": "vidro", "dias": ["SEX"], "inicio": "13:00", "fim": "16:00",
  "bairros": ["Centro", "Glória", "Bom Jesus"], "trajeto": [[-18.24398, -43.59666], [-18.24412, -43.59689]] }
// Caminho (GET /api/caminho)
{ "metros": 790, "segundos": 632, "trajeto": [[-18.24386, -43.59635], [-18.24372, -43.59647]] }
// ItemDescarte
{ "id": 1, "nome": "Pilha", "sinonimos": ["pilha AA", "pilha palito"], "tipo": "eletronico",
  "dica": "Não jogue no lixo comum. Leve a um ponto de eletrônicos.", "destaque": true }
```

Cache: as quatro listas mudam pouco; o frontend guarda por 5 minutos (TanStack Query `staleTime`). Depois de uma
escrita, o navegador de quem escreveu ignora a cópia guardada por 5 minutos (`cache: 'no-cache'` em `cliente.ts`).

## Conta

| Método e caminho | Corpo | Resposta |
|---|---|---|
| `GET /api/auth/csrf` | – | 204 (só garante o cookie `XSRF-TOKEN`; o app chama ao abrir) |
| `POST /api/auth/cadastro` | `{ "nome", "email", "senha" }` | 201 `Usuario` + cookie de sessão (já entra) · 409 "já existe uma conta com este e-mail." · 422 · 429 "muitas contas criadas por aqui. Espere 1 hora e tente de novo." (5 por hora por IP) |
| `POST /api/auth/login` | `{ "email", "senha" }` | 200 `Usuario` + cookie · 401 "E-mail ou senha incorretos." · 429 "muitas tentativas. Espere 1 minuto e tente de novo." (5 erros por minuto por IP e e-mail) |
| `POST /api/auth/logout` | – | 204 e apaga o cookie |
| `GET /api/auth/me` | – | 200 `Usuario` · 401 |

`Usuario`: `{ "id": 2, "nome": "Maria Souza", "email": "maria.souza@exemplo.com", "perfil": "USUARIO" }` (perfil `USUARIO` ou `ADMIN`).

## Cidadão (perfil USUARIO ou ADMIN)

| Método e caminho | Corpo | Resposta |
|---|---|---|
| `POST /api/reportes` | `multipart/form-data`: parte `dados` (JSON `{ "tipo", "descricao", "lat", "lng" }`, enviada como `Blob` `application/json`) e parte `foto` (opcional) | 201 `Reporte` · 413 · 415 · 422 (`descricao`, `local`, `tipo`, `lat`, `lng`) · 429 |
| `GET /api/reportes/meus` | – | `[Reporte]` só os da pessoa, do mais recente para o mais antigo |
| `GET /api/reportes/{id}` | – | `Reporte` se for da pessoa (ou admin); senão 404 |
| `GET /api/reportes/{id}/foto` | – | `image/jpeg` se for da pessoa (ou admin); senão 404. `Cache-Control: private` |

```json
// Reporte (o cidadão nunca recebe dados do autor)
{ "id": 3, "protocolo": "DL-2026-0003", "tipo": "LIXO_ACUMULADO",
  "descricao": "Sacos de lixo acumulados há três dias na esquina da Rua da Quitanda.",
  "lat": -18.24812, "lng": -43.60224, "fotoUrl": "/api/reportes/3/foto", "status": "ABERTO",
  "criadoEm": "2026-11-03T09:05:00-03:00", "resolvidoEm": null, "observacaoAdmin": null }
```
Tipos de reporte: `LIXO_ACUMULADO`, `LIXEIRA_DANIFICADA`, `DESCARTE_IRREGULAR`, `PONTO_CHEIO`, `OUTRO`.
Status: `ABERTO`, `RESOLVIDO` ou `DESCARTADO` (falso/golpe; `observacaoAdmin` traz o motivo e `resolvidoEm` a data do descarte).

## Administrador (perfil ADMIN; qualquer outro → 403)

| Método e caminho | Corpo | Resposta |
|---|---|---|
| `GET /api/admin/painel` | – | `{ "pontosAtivos": 9, "pontosTotal": 10, "rotas": 4, "reportesAbertos": 6, "resolvidosNoMes": 2, "ultimosAbertos": [ReporteAdmin x5] }` |
| `POST /api/admin/pontos` | `PontoRequest` | 201 `Ponto` · 422 |
| `PUT /api/admin/pontos/{id}` | `PontoRequest` | 200 `Ponto` · 404 · 422 |
| `PATCH /api/admin/pontos/{id}/situacao` | `{ "ativo": false }` | 200 `Ponto` (inativar/reativar; não apaga) |
| `DELETE /api/admin/pontos/{id}` | – | 204 · 404. Exclusão definitiva: o ponto e os horários somem (a interface pede confirmação e sugere inativar) |
| `POST /api/admin/rotas` | `RotaRequest` | 201 `Rota` · 422 |
| `PUT /api/admin/rotas/{id}` | `RotaRequest` | 200 `Rota` · 404 · 422 |
| `DELETE /api/admin/rotas/{id}` | – | 204 · 404 |
| `GET /api/admin/reportes?status=ABERTO&tipo=PONTO_CHEIO` | – | `[ReporteAdmin]` mais recentes primeiro (filtros opcionais; sem `status`, os `DESCARTADO` ficam de fora) |
| `GET /api/admin/reportes/{id}` | – | `ReporteAdmin` · 404 |
| `PATCH /api/admin/reportes/{id}/resolver` | `{ "observacao": "Equipe retirou o colchão." }` (opcional, ≤ 500) | 200 `ReporteAdmin` · 409 já resolvido ou descartado |
| `PATCH /api/admin/reportes/{id}/descartar` | `{ "motivo": "Foto de outra cidade." }` (obrigatório, ≤ 500) | 200 `ReporteAdmin` (status `DESCARTADO`, foto apagada) · 409 já encerrado · 422 sem motivo |

`PontoRequest`: `{ nome, endereco, bairro, lat, lng, acessibilidade, ativo, horarios: [{ tipo, dias, inicio, fim }] }`
(os tipos do ponto saem dos horários). Erros 422 de horário vêm em `errors["horarios.<tipo>"]`
(ex.: `horarios.vidro`); lista vazia em `errors.horarios`; rota: `nome`, `dias`, `fim`, `bairros`, `trajeto`. `RotaRequest`: `{ nome, tipo, dias, inicio, fim, bairros, trajeto }`.
`ReporteAdmin` = `Reporte` + `"autor": { "nome": "Maria Souza", "email": "maria.souza@exemplo.com" }`.

## Fora da API

- `GET /actuator/health` → `{"status":"UP"}` (healthcheck do Docker e do Render).
- `GET /swagger-ui.html` só no perfil `dev`.
- Qualquer outro caminho sem ponto (ex.: `/mapa`, `/admin/pontos/3`) devolve o `index.html` do React.
