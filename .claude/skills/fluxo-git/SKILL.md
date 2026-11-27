---
name: fluxo-git
description: Branches, commits, tags e publicação do Diamantina Limpa (main só com o que roda, dev com tudo, uma branch por fase). Use ao começar ou fechar uma fase, fazer commit, preparar pull request ou publicar a main.
---

# Fluxo de branches

```
fase/NN-nome ──pull request──> dev ──scripts/publicar.sh main──> main ──deploy automático──> Render
                                 └── tag fase-NN a cada merge          └── tag v1.0.0 na entrega
```

| Branch | O que tem | Quem altera |
|---|---|---|
| `dev` | Tudo: código, plano, skills, `CLAUDE.md`, documentos, protótipo, compose de dev | Merge das fases (pull request) |
| `fase/NN-nome` | O trabalho de uma fase, a partir da `dev`. **Não é apagada**: guarda a versão daquela etapa | Você e o Claude Code |
| `main` | Só o que roda: `backend/`, `frontend/`, `Dockerfile`, `docker-compose.yml`, `.env.example`, README do produto | Só `scripts/publicar.sh main` |

A `main` nunca recebe merge nem commit à mão: o script copia da `dev` os caminhos de
`scripts/publicar/main.txt` e cria o commit "publica dev@<hash> em main".

## O Claude Code pode / não pode

- Pode: `git status`, `diff`, `log`, `add`, `commit`, `branch` na branch da fase.
- Não pode (bloqueado em `.claude/settings.json`): `push`, `merge`, trocar para `main`, rodar `publicar.sh`,
  `docker compose down -v`. Essas ações são da pessoa.

## Commits

Mensagem em português, no imperativo, com prefixo:

| Prefixo | Quando |
|---|---|
| `feat:` | funcionalidade nova (`feat: filtros por tipo no mapa`) |
| `fix:` | correção (`fix: foto em PNG transparente fica com fundo branco`) |
| `refactor:` | mudança sem alterar comportamento (registre em `docs/PROCESSO.md`) |
| `test:` | só testes |
| `docs:` | documentos, README, manual, processo |
| `chore:` | configuração, dependências, Docker |
| `style:` | só CSS/visual |

Commits pequenos por assunto. Nunca `.env`, `node_modules`, `target`, `dist`, fotos de pessoas reais ou dados
do teste de usabilidade com nome.

## Fechar a fase

1. Testes e lint passando. 2. `docs/PROCESSO.md` e checkbox do `docs/PLANO.md` atualizados (skill `documentacao`).
3. `git add -A && git commit -m "feat: ..."`. 4. Diga à pessoa os comandos dela:

```bash
git push -u origin fase/NN-nome
gh pr create --base dev --fill
# a tag só é criada se o merge der certo (o && interrompe a linha se algo falhar)
gh pr merge fase/NN-nome --merge && git switch dev && git pull --ff-only && git tag fase-NN && git push origin fase-NN
```

A tag marca o merge na `dev`: nunca a crie antes do merge (senão ela aponta para a fase anterior). Se isso
acontecer: `git switch dev && git pull && git tag -f fase-NN && git push -f origin fase-NN`.

## Publicar a main (pessoa, depois das fases 12 e 13)

```bash
git switch dev && git pull
bash scripts/publicar.sh main
git push origin main                     # o Render publica sozinha
git tag -a v1.0.0 main -m "Diamantina Limpa 1.0" && git push origin v1.0.0   # só na entrega
```
