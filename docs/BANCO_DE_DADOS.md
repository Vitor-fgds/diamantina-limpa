# Banco de dados

PostgreSQL 17. Os scripts em `docs/banco/` foram aplicados e testados num banco de estudo
(contagens: 4 tipos, 26 itens, 10 pontos, 21 horários, 4 rotas, 50 pontos de trajeto).
Na Fase 1 eles viram as migrations do Flyway sem mudar uma vírgula:

| Script | Migration | Conteúdo |
|---|---|---|
| `01_schema.sql` | `V1__schema.sql` | Tabelas, restrições e índices |
| `02_referencia.sql` | `V2__dados_referencia.sql` | 4 tipos de coleta e 26 itens do "Onde descarto isso?" |
| `03_cidade.sql` | `V3__dados_cidade.sql` | 10 pontos (com horários) e 4 rotas (com trajeto), fictícios |
| `04_reporte_descartado.sql` | `V4__reporte_descartado.sql` | Fase 14: status DESCARTADO (reporte falso) com motivo obrigatório |
| `demo/demo.json` + `demo/fotos/` | – (Java, perfil dev) | 3 cidadãos e 9 reportes de demonstração, carregados pelo `SeedDemo` quando `DL_SEED_DEMO=true` |

O administrador não está nos scripts: o `AdminBootstrap` cria a conta a partir de `ADMIN_NOME`, `ADMIN_EMAIL` e
`ADMIN_SENHA` no primeiro start (senha só em BCrypt).

## Diagrama

```mermaid
erDiagram
  tipo_coleta ||--o{ horario_ponto : "tipo"
  tipo_coleta ||--o{ rota : "tipo"
  tipo_coleta ||--o{ item_descarte : "tipo"
  ponto_coleta ||--|{ horario_ponto : "tem"
  rota ||--|{ rota_trajeto : "passa por"
  usuario ||--o{ reporte : "autor"
  usuario |o--o{ reporte : "resolvido por"

  tipo_coleta { varchar id PK "comum, reciclavel, vidro, eletronico" varchar nome smallint ordem }
  ponto_coleta { bigint id PK varchar nome varchar endereco varchar bairro float lat float lng varchar acessibilidade boolean ativo }
  horario_ponto { bigint id PK bigint ponto_id FK varchar tipo_id FK text_array dias time inicio time fim }
  rota { bigint id PK varchar nome varchar tipo_id FK text_array dias time inicio time fim text_array bairros }
  rota_trajeto { bigint rota_id PK int ordem PK float lat float lng }
  item_descarte { bigint id PK varchar nome text_array sinonimos varchar tipo_id FK varchar dica boolean destaque }
  usuario { bigint id PK varchar nome varchar email "único sem maiúsculas" varchar senha_hash varchar perfil }
  reporte { bigint id PK varchar protocolo "DL-2026-0001" varchar tipo varchar descricao float lat float lng varchar foto_arquivo varchar status bigint autor_id FK bigint resolvido_por_id FK }
```

## Decisões

- **Tipos do ponto = tipos com horário.** Não há tabela `ponto_tipo`: assim é impossível um tipo sem horário (RN01).
- **Arrays do PostgreSQL** (`text[]`) para dias, bairros e sinônimos, com `CHECK` dos valores aceitos. No JPA:
  `@JdbcTypeCode(SqlTypes.ARRAY) List<String>`.
- **Trajeto em tabela própria** (`rota_trajeto`, ordem + lat + lng), mapeado com `@ElementCollection` + `@OrderColumn`.
  Evita JSON no banco e funciona igual no Hibernate e no SQL puro.
- **Excluir ponto = inativar** (`ativo = false`). Rota pode ser excluída de verdade (`ON DELETE CASCADE` no trajeto).
- **Protocolo** gerado no service com `nextval('reporte_numero_seq')`: `DL-` + ano + número com 4 dígitos.
  O `SeedDemo` acerta a sequência depois de inserir os reportes de demonstração (`setval`).
- **Foto** fica no disco (`UPLOAD_DIR`), com nome aleatório (`uuid.jpg`); o banco guarda só esse nome.
- **Coerência do status**: `CHECK ((status = 'RESOLVIDO') = (resolvido_em IS NOT NULL))`.

## Dicionário resumido

| Tabela | Campos e regras |
|---|---|
| `usuario` | `perfil` USUARIO ou ADMIN · `email` único por `lower(email)` · `senha_hash` BCrypt |
| `ponto_coleta` | `acessibilidade` PLANO, RAMPA ou DECLIVE · `ativo` (inativar em vez de apagar) · `atualizado_em` muda a cada edição |
| `horario_ponto` | `dias` ⊂ {SEG..DOM}, 1 a 7 · `fim > inicio` · apaga junto com o ponto |
| `rota` | `dias` como acima · `fim > inicio` · `bairros` lista livre |
| `rota_trajeto` | chave (`rota_id`, `ordem`) · mínimo 2 pontos (regra no service) |
| `item_descarte` | `nome` único · `destaque` = "mais buscados" |
| `reporte` | `tipo` LIXO_ACUMULADO, LIXEIRA_DANIFICADA, DESCARTE_IRREGULAR, PONTO_CHEIO, OUTRO · `descricao` 10–500 · `status` ABERTO, RESOLVIDO ou DESCARTADO (encerrado ⇔ `resolvido_em` preenchido; descartado exige motivo em `observacao_admin`) · índices por autor e por status |

## Banco de estudo (para conferir os scripts à mão)

```bash
docker compose exec db psql -U "$POSTGRES_USER" -c "CREATE DATABASE estudo"
for f in 01_schema 02_referencia 03_cidade 04_reporte_descartado; do
  docker compose exec -T db psql -U "$POSTGRES_USER" -d estudo -v ON_ERROR_STOP=1 -q < docs/banco/$f.sql
done
docker compose exec db psql -U "$POSTGRES_USER" -c "DROP DATABASE estudo"
```
