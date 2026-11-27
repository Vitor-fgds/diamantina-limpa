# Publicar o Diamantina Limpa no Render (passo a passo)

> [!NOTE]
> Rascunho escrito antes do código. Na Fase 13 o Claude Code confere cada passo contra o código real e a
> documentação atual do Render (os nomes dos botões mudam de vez em quando) e completa este tutorial.

Ao final você terá o site num endereço público com HTTPS (o cadeado no navegador), como
`https://diamantina-limpa.onrender.com`, atualizado sozinho a cada publicação na branch `main`.

## Antes de começar

- [ ] A branch `main` do repositório no GitHub já tem o `Dockerfile` e o `render.yaml` (depois da Fase 12 e de `bash scripts/publicar.sh main`).
- [ ] Você tem acesso ao repositório no GitHub (ele pode ser privado).
- [ ] Você escolheu duas senhas: a do administrador (12 ou mais caracteres, com letras e números) e a das contas de demonstração.
- [ ] Você leu os **limites do plano gratuito** logo abaixo. Confira os preços atuais em render.com/pricing.

### O que o plano gratuito significa na prática

| Limite | O que você vai notar | O que fazer |
|---|---|---|
| O site **adormece** após 15 minutos sem acesso | O primeiro acesso depois disso leva cerca de 1 minuto para abrir | Antes do teste SUS, abra o endereço 2 minutos antes de chamar a pessoa |
| O banco gratuito **expira 30 dias** depois de criado (mais 14 dias de carência, depois é apagado) | O site para de funcionar quando o banco expira | Anote a data de criação. Crie tudo perto do teste final; para continuar, passe o banco para um plano pago |
| O disco do site **não é permanente** | As fotos dos reportes somem quando o site reinicia ou recebe um deploy novo | Ok para demonstração (as fotos de exemplo voltam sozinhas). Para guardar fotos de verdade, veja "Guardar as fotos" no fim |
| 750 horas gratuitas por mês | Chega para um site só | Nada |
| Memória de 512 MB | A primeira subida é lenta (vários minutos) | Paciência; veja a solução de problemas |

## Como vai ficar

```
Visitante ──HTTPS──> site "diamantina-limpa"  (o React e a API, construídos pelo Dockerfile)
                        └── rede privada ──> banco "diamantina-db" (PostgreSQL do Render)
GitHub, branch main ──a cada publicação──> deploy automático
```

## Passo 1 — Criar a conta

1. Abra **render.com** e clique em **Get Started**.
2. Escolha **GitHub** para entrar e autorize.
3. Se o Render pedir um nome de equipe (workspace), use o seu nome. O plano **Hobby** é o gratuito.

**Deu certo se** você vê o painel (Dashboard) do Render.
**Se pedir cartão**: o plano gratuito pode pedir um meio de pagamento para cobrir uso extra. Leia o aviso antes de informar o cartão.

## Passo 2 — Criar tudo pelo Blueprint

O arquivo `render.yaml` da `main` descreve o banco e o site. O Render lê e cria os dois.

1. No Dashboard, clique em **+ New** → **Blueprint**.
2. Em **Connect a repository**, escolha `diamantina-limpa`. Se ele não aparecer, clique em **Configure account** (ou "Configure GitHub App") e libere o acesso a ele.
3. Em **Branch**, escolha **`main`**.
4. Dê um nome ao Blueprint (por exemplo, `diamantina-limpa`) e continue.
5. O Render mostra o que vai criar: **diamantina-db** (banco) e **diamantina-limpa** (site), os dois no plano **Free**.

**Deu certo se** aparecem esses dois itens. Se disser que não achou o `render.yaml`, a `main` ainda não o tem: volte e publique (veja "Atualizar o site").

## Passo 3 — Preencher os quatro valores que o Render pergunta

O Render pede só o que não pode ficar no repositório:

| Campo | O que colocar |
|---|---|
| `ADMIN_NOME` | Seu nome (nome do administrador) |
| `ADMIN_EMAIL` | Seu e-mail. É com ele que você entra no painel |
| `ADMIN_SENHA` | A senha forte do administrador (12+ caracteres, letras e números) |
| `DEMO_SENHA` | A senha das 3 contas de demonstração (para o teste com usuários) |

O `JWT_SECRET` (que assina as sessões) **você não precisa gerar**: o Render cria um valor aleatório e forte.

Clique em **Deploy Blueprint**.

> [!WARNING]
> Nunca escreva senhas reais no `render.yaml` nem em qualquer arquivo do repositório. Elas ficam só no Render.

## Passo 4 — Acompanhar o primeiro deploy

1. Clique no serviço **diamantina-limpa** → aba **Logs**.
2. Você vai ver duas fases: o **build** (monta a imagem pelo Dockerfile; leva vários minutos) e depois a aplicação subindo.
3. Procure por `Started DiamantinaLimpaApplication` e por uma linha dizendo que o serviço detectou a porta.

**Deu certo se** o status do serviço fica **Live** (verde). O primeiro deploy pode levar 10 minutos ou mais.

## Passo 5 — Descobrir o endereço

No topo da página do serviço aparece o endereço, terminado em `.onrender.com`. Anote-o. Se o nome `diamantina-limpa` já existir no Render, ele acrescenta letras ao final.

## Passo 6 — Testar

1. Abra o endereço: o Início aparece com o cadeado de HTTPS. (Se demorar cerca de 1 minuto, é o site acordando.)
2. **Ver mapa**: pontos e rotas aparecem; filtre por Vidro.
3. **Entrar** com `ADMIN_EMAIL` e `ADMIN_SENHA` → painel do administrador.
4. Em outra janela anônima, crie uma conta de cidadão, reporte um problema e veja em **Meus reportes**.
5. No celular: abra o endereço e teste **Perto de mim** (aqui funciona, porque é HTTPS).

## Atualizar o site

Toda publicação na `main` gera um deploy novo, sozinho:

```bash
git switch dev && git pull
bash scripts/publicar.sh main
git push origin main
```

Para ver o resultado: página do serviço → **Events** (lista de deploys) e **Logs**.

## Conferir ou mudar as variáveis

Página do serviço → **Environment**. Alterou algo? Clique em **Save, rebuild, and deploy** (ou equivalente) e espere o deploy.

| Variável | Para que serve |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Ligam o site ao banco pela rede privada. O Render preenche. |
| `JWT_SECRET` | Assina a sessão de quem entra. Nunca compartilhe. |
| `ADMIN_*` | Criam o administrador na primeira vez que o site sobe. |
| `DL_SEED_DEMO`, `DEMO_SENHA` | Criam 3 cidadãos e 9 reportes de demonstração. Troque `DL_SEED_DEMO` para `false` se o site for usado de verdade. |
| `COOKIE_SECURE` | A sessão só trafega por HTTPS. |
| `UPLOAD_DIR` | Pasta das fotos (temporária no plano gratuito). |
| `JAVA_TOOL_OPTIONS` | Limita a memória do Java para caber nos 512 MB. |
| `PORT` | Você **não** define: o Render injeta (10000) e a aplicação lê. |

## Solução de problemas

| O que aparece | O que fazer |
|---|---|
| Deploy falha com "No open ports detected" ou "timed out" | A aplicação precisa escutar a porta da variável `PORT`. Confira nos Logs se a aplicação chegou a subir; se parou antes, o motivo está logo acima (quase sempre uma variável faltando). |
| "Health check failed" | O caminho `/actuator/health` precisa responder 200 sem login. No primeiro start o banco é criado e demora; espere e veja os Logs. |
| A aplicação cita uma variável vazia | Preencha em **Environment** (ex.: `ADMIN_SENHA`). O Render refaz o deploy. |
| `OutOfMemoryError` ou o serviço reinicia sozinho | O plano gratuito tem 512 MB. Confira `JAVA_TOOL_OPTIONS`; se persistir, use um plano pago pequeno. |
| Primeiro acesso demora 1 minuto | É o site acordando depois de 15 minutos parado. Normal no plano gratuito. |
| Login funciona e a sessão cai na hora | Confira `COOKIE_SECURE=true` e se o endereço começa com `https://`. |
| O site parou e o banco "expirou" | O banco gratuito dura 30 dias. Crie um novo (ou passe para plano pago dentro da carência de 14 dias) e refaça o Passo 2. |
| Foto some depois de um tempo | Esperado no plano gratuito. Veja "Guardar as fotos". |
| Build falha com `mvnw: not found` ou `^M` | O `mvnw` foi salvo com fim de linha do Windows. Na dev: `git add --renormalize . && git commit -m "chore: normaliza fins de linha"` e publique de novo. |
| O Blueprint não encontra o `render.yaml` | Ele precisa estar na raiz da branch `main`. Rode `bash scripts/publicar.sh main` e `git push origin main`. |

## Plano B — Criar pelo painel, sem o Blueprint

1. **+ New** → **Postgres**: nome `diamantina-db`, banco `diamantina`, usuário `diamantina`, versão 17, região **Virginia**, plano **Free** → **Create Database**.
2. **+ New** → **Web Service** → repositório `diamantina-limpa`, branch `main`, **Language/Runtime: Docker**, mesma região, plano **Free**.
3. Em **Advanced**, **Health Check Path** = `/actuator/health`.
4. Em **Environment**, adicione as variáveis da tabela acima. Para `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`, copie os valores da página **Info** do banco (use a conexão **interna**, a do mesmo Render). `JWT_SECRET`: gere com `openssl rand -base64 48` (Linux/macOS/Git Bash) ou `[Convert]::ToBase64String((1..48 | % { Get-Random -Max 256 }))` (PowerShell).
5. **Create Web Service** e continue no Passo 4.

## Guardar as fotos (opcional, plano pago)

No plano gratuito as fotos somem. Para mantê-las, o site precisa de um plano pago (a partir de cerca de US$ 7 por mês, confira em render.com/pricing) e de um **disco**:

1. Página do serviço → plano → escolha um plano pago.
2. Aba **Disks** → **Add Disk**: nome `fotos`, caminho de montagem **`/data/uploads`**, 1 GB (o disco custa cerca de US$ 0,25 por GB por mês).
3. Com disco, cada deploy troca o site com uma pausa de alguns segundos.

> [!NOTE]
> A aplicação roda com um usuário sem privilégio. Se, depois de anexar o disco, o envio de foto der erro de
> permissão, avise o Claude Code: a Fase 13 confere na documentação atual do Render como liberar a escrita no disco.
