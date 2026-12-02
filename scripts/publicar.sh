#!/usr/bin/env bash
# Publica a dev na main copiando SÓ os caminhos listados em scripts/publicar/main.txt.
# Linha: "origem" ou "origem destino" (renomeia). A main nunca recebe commit à mão nem merge.
# Uso (na dev, sem mudanças pendentes):  bash scripts/publicar.sh main
set -euo pipefail

alvo="${1:-}"
lista="scripts/publicar/${alvo}.txt"
erro() { printf 'Erro: %s\n' "$1" >&2; exit 1; }

[[ "$alvo" == "main" ]] || erro "informe o alvo: main"
[[ -f "$lista" ]] || erro "não encontrei $lista"
[[ "$(git branch --show-current)" == "dev" ]] || erro "rode a partir da branch dev"
git diff --quiet && git diff --cached --quiet || erro "a dev tem mudanças não commitadas"

origem_hash="$(git rev-parse --short HEAD)"
mapfile -t linhas < <(grep -vE '^\s*(#|$)' "$lista" | tr -d '\r')

# Confere se todos os caminhos de origem existem na dev antes de mexer em qualquer branch
for linha in "${linhas[@]}"; do
  read -r de _ <<<"$linha"
  git cat-file -e "dev:$de" 2>/dev/null || erro "'$de' (em $lista) não existe na dev"
done

# Parte sempre da versão mais nova do alvo. Sem isso, num clone sem a branch local a main era recriada do zero
# (--orphan), sem o histórico do GitHub, e o push era recusado (aconteceu na Fase 15).
remoto=""
if git remote get-url origin >/dev/null 2>&1; then
  git fetch -q origin "$alvo" 2>/dev/null || true
  git show-ref --verify --quiet "refs/remotes/origin/$alvo" && remoto="origin/$alvo"
fi

if git show-ref --verify --quiet "refs/heads/$alvo"; then
  if [[ -n "$remoto" ]] && ! git merge-base --is-ancestor "$remoto" "$alvo"; then
    # A local ficou para trás: avança até a do GitHub. Se as duas divergiram, para e explica (nada foi mexido).
    git merge-base --is-ancestor "$alvo" "$remoto" \
      || erro "a $alvo local e a $remoto divergiram. Se a local não tem nada a guardar: git branch -f $alvo $remoto"
    git branch -q -f "$alvo" "$remoto"
  fi
  git switch -q "$alvo"
elif [[ -n "$remoto" ]]; then
  git switch -q -c "$alvo" --track "$remoto"
else
  git switch -q --orphan "$alvo"   # primeira publicação: a main ainda não existe em lugar nenhum
fi
trap 'git switch -q -f dev' EXIT

# Esvazia a árvore rastreada do alvo (arquivos ignorados, como .env e node_modules, ficam)
git rm -r -q --ignore-unmatch . >/dev/null

for linha in "${linhas[@]}"; do
  read -r de para <<<"$linha"
  if [[ -z "${para:-}" ]]; then
    git checkout dev -- "$de"
  else
    mkdir -p "$(dirname "$para")"
    git show "dev:$de" > "$para"
    git add "$para"
  fi
done

if git diff --cached --quiet; then
  echo "Nada mudou em $alvo desde a última publicação."
else
  git commit -q -m "publica dev@${origem_hash} em ${alvo}"
  echo "Publicado: dev@${origem_hash} -> ${alvo}. Agora: git push origin ${alvo}"
fi
