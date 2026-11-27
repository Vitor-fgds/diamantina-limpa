# Diamantina Limpa

Guia da coleta de lixo de Diamantina (MG): tipos de coleta, mapa de pontos e rotas, "Perto de mim",
"Onde descarto isso?" e reporte de problemas com foto. Trabalho da disciplina de Engenharia de Software (UFVJM).

Endereço público: veja a descrição do repositório. Para publicar a sua cópia no Render (gratuito), siga
`deploy/render/README.md`.

## Início rápido (só com Git e Docker)

Você precisa de:

- **Git**: <https://git-scm.com/downloads>
- **Docker**: Docker Desktop no Windows e no macOS; no Linux, Docker Engine com o plugin Compose
  (`docker compose version` precisa responder).

### 1. Baixar

```bash
git clone <endereço-deste-repositório> diamantina-limpa
cd diamantina-limpa
```

### 2. Criar o arquivo de configuração `.env`

Linux, macOS ou Git Bash:

```bash
cp .env.example .env
openssl rand -base64 48        # copie o resultado para JWT_SECRET no .env
```

Windows (PowerShell):

```powershell
Copy-Item .env.example .env
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))   # copie para JWT_SECRET
```

Abra o `.env` num editor de texto e preencha:

| Variável | O que colocar |
|---|---|
| `JWT_SECRET` | O valor que o comando acima gerou (obrigatório) |
| `POSTGRES_PASSWORD` | Uma senha sua para o banco (obrigatório) |
| `ADMIN_EMAIL` e `ADMIN_SENHA` | O seu login de administrador (senha com 8+ caracteres, letras e números) |
| `DEMO_SENHA` | Senha das 3 contas de demonstração (mesma regra), ou `DL_SEED_DEMO=false` para não criá-las |

### 3. Subir

```bash
docker compose up -d --build
docker compose ps              # espere "healthy" no app (a primeira vez leva alguns minutos)
```

Abra **<http://localhost:24080>**. Para parar: `docker compose stop`. Para subir de novo: `docker compose up -d`.

## Contas de demonstração

Com `DL_SEED_DEMO=true`, a primeira subida cria 9 reportes de exemplo e três cidadãos, todos com a senha `DEMO_SENHA`:

| Perfil | E-mail |
|---|---|
| Administrador | o `ADMIN_EMAIL` do seu `.env` (senha `ADMIN_SENHA`) |
| Cidadão | `maria.souza@exemplo.com` |
| Cidadão | `joao.pereira@exemplo.com` |
| Cidadão | `ana.lima@exemplo.com` |

O administrador é criado uma vez só: mudar `ADMIN_SENHA` depois não troca a senha dele.

## Atualizar para a versão mais nova

```bash
git pull
docker compose up -d --build
```

O banco e as fotos ficam guardados nos volumes do Docker e continuam lá.

## Solução de problemas

| Sintoma | O que fazer |
|---|---|
| `port is already allocated` | A porta 24080 está em uso. Troque `PORTA_APP` no `.env` (por exemplo, `24081`), rode `docker compose up -d` e abra a porta nova |
| O app não fica `healthy` | `docker compose logs app`. Faltou `JWT_SECRET`, `ADMIN_EMAIL` ou `ADMIN_SENHA`, ou a senha não segue a regra: corrija o `.env` e rode `docker compose up -d` |
| `defina POSTGRES_... no .env` | O `.env` não existe ou está sem essa linha: refaça o passo 2 |
| Entra e cai fora da conta na hora | Sem HTTPS, deixe `COOKIE_SECURE=false` no `.env` e rode `docker compose up -d` |
| "Perto de mim" não acha você | O navegador só libera a localização em `https://` ou em `http://localhost`. Pelo IP da rede (`http://192.168...`) ele bloqueia |
| Quero começar do zero (apaga banco e fotos) | `docker compose down -v` e depois `docker compose up -d --build` |
| Esqueci a senha do administrador | Sem banco zerado não há como recuperar. Apague tudo (linha acima) e use a nova `ADMIN_SENHA` |

## Como é feito

Um container com o site (React + TypeScript) e a API (Spring Boot 4, Java 25), e outro com o PostgreSQL 17.
O banco não tem porta aberta no seu computador e o site só atende em `127.0.0.1`. Código-fonte, documentação,
plano e testes estão na branch `dev`.
