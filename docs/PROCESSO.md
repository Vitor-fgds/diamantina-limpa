# Diamantina Limpa · processo de desenvolvimento

> Documento vivo: o Claude Code completa uma parte ao fechar cada fase (skill `documentacao`).
> Meta: no máximo 12 páginas em PDF. Frases curtas, tabelas no lugar de parágrafos, sem código longo.

## 1. Visão geral

Aplicativo web responsivo que informa a população de Diamantina (MG) sobre a coleta de lixo e recebe reportes de
problemas. Primeira versão desenvolvida em uma semana, em 14 fases, com Claude Code. Escopo e regras:
`docs/REQUISITOS.md`.

<!-- Fase 12: 1 parágrafo com o que foi entregue e o endereço publicado. -->

## 2. Arquitetura

| Camada | Tecnologia | Papel |
|---|---|---|
| Interface | React 19 + Vite + TypeScript, React Router, TanStack Query, Leaflet | Telas, mapa, busca no aparelho |
| API | Spring Boot 4 (Java 25): Web, Security, Data JPA, Validation | Regras de negócio, sessão, upload |
| Dados | PostgreSQL 17 + Flyway | Pontos, rotas, itens, usuários, reportes |
| Execução | Docker (dev: 3 containers; produção: banco + aplicação) e Render | Mesmo ambiente em qualquer computador |

<!-- Fase 12: completar com a organização das pastas (1 tabela) e o caminho de uma requisição (lista de 4 a 6 passos). -->

## 3. Processo e ferramentas

- **Scrum adaptado**: cada fase é uma sprint curta com objetivo, critério de pronto ("Verifique" do plano) e revisão.
- **Git**: `main` só com o que roda; `dev` com tudo; uma branch `fase/NN-nome` por fase, pull request e tag `fase-NN`.
- **Claude Code**: `CLAUDE.md` com as regras do projeto, skills do projeto e de terceiros, Plan Mode nas fases
  de maior risco, Sonnet para implementar e Opus para planejar.
- **Protótipo primeiro**: identidade visual e telas feitas antes no Claude Design; o código segue o protótipo.

<!-- Fase 12: tabela "Skills usadas" (skill · para quê · fases) e 3 a 5 lições sobre trabalhar com o Claude Code. -->

## 4. Padrões de projeto

| Padrão | Onde | Por quê |
|---|---|---|
| <!-- ex.: Camadas (Controller → Service → Repository) --> | | |

## 5. Refatorações

| Fase | O que mudou | Motivo | Resultado |
|---|---|---|---|
| <!-- ex.: 11 --> | | | |

## 6. Segurança (OWASP Top 10)

| Risco | Medida | Onde |
|---|---|---|
| A02:2025 Configuração incorreta | Segredos só no `.env`, sem valor padrão; `PropriedadesDl` barra a subida se faltar algum; portas só em 127.0.0.1; erros e health sem detalhes | `application.yml`, `config/PropriedadesDl.java`, `compose.dev.yaml` |

## 7. Testes

| Tipo | Ferramenta | O que cobre | Quantidade |
|---|---|---|---|
| Integração da API | JUnit 5 + MockMvc | Flyway V1–V3, health público, acesso fechado fora do dev | 3 |
| Componentes | Vitest + Testing Library | Design system e página provisória | 11 |

## 8. Usabilidade e acessibilidade

<!-- Fase 11: problemas da auditoria (gravidade · tela · correção). Fase 12: nota do piloto do SUS, participantes, tarefas, principais problemas e correções. Fase 13: nota do teste final, se houver. -->

## 9. Diário das fases

<!-- Uma entrada por fase, no máximo 8 linhas:
### Fase NN — nome (data)
- Entregue: ...
- Decisões: ...
- Problemas e soluções: ...
- Claude Code: modelo, Plan Mode sim/não, o que precisou de correção humana.
-->

### Fase 01 — Docker e esqueleto (27/11)
- Entregue: `backend/` pelo Spring Initializr (Boot 4.2.0, Java 25), migrations V1–V3, `application.yml` com perfis dev/test/prod, segurança provisória, README do backend.
- Decisões: springdoc 3.2.1 (linha para Boot 4); dev libera tudo, os demais perfis só o health (a Fase 3 substitui).
- Problemas e soluções: nenhum; o compose e o init do banco de testes funcionaram sem ajuste.
- Claude Code: Sonnet, sem Plan Mode, sem correção humana.

## 10. Limitações e próximos passos

<!-- Fase 12: o que ficou de fora (de docs/REQUISITOS.md) e o que faria a seguir. -->
