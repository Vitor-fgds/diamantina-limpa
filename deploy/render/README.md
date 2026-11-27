# Publicar o Diamantina Limpa no Render (passo a passo)

Ao final você terá o site num endereço público com HTTPS (o cadeado no navegador), como
`https://diamantina-limpa.onrender.com`, que se atualiza sozinho a cada publicação na branch `main`.

Tempo total: cerca de 30 minutos, a maior parte esperando o primeiro deploy. Não precisa instalar nada.

> [!NOTE]
> Conferido em 27/11/2026 com a documentação do Render (render.com/docs: blueprint-spec, free, docker,
> health-checks, postgresql-creating-connecting). O Render muda nomes de botões de vez em quando: se algum não
> bater, procure o mais parecido.

## Antes de começar

- [ ] A branch `main` no GitHub tem `Dockerfile` e `render.yaml` na raiz. Se não tem, publique (veja "Atualizar o site").
- [ ] Você tem acesso ao repositório no GitHub (ele pode ser privado).
- [ ] Você escolheu duas senhas, cada uma com **8 ou mais caracteres, letras e números**: a do administrador e a das contas de demonstração. Recomendado: 12 ou mais.
- [ ] Você leu os limites do plano gratuito logo abaixo.

### O que o plano gratuito significa na prática

| Limite | O que você vai notar | O que fazer |
|---|---|---|
| O site **adormece** após 15 minutos sem acesso | O primeiro acesso depois disso leva cerca de 1 minuto (o Render mostra uma página de espera) | Antes de uma apresentação ou do teste SUS, abra o endereço 2 minutos antes |
| O banco gratuito **expira 30 dias** depois de criado. Há 14 dias de carência; depois ele é apagado | O site para de funcionar quando o banco expira. O Render avisa por e-mail antes | Anote a data de criação. Crie tudo perto da data em que vai precisar |
| Só **1 banco gratuito** por conta (workspace) | O Blueprint falha se você já tem outro banco gratuito | Apague o banco gratuito antigo ou use outra conta |
| O disco do site **não é permanente** | Fotos enviadas pelos cidadãos somem quando o site reinicia, adormece ou recebe deploy | Normal na demonstração: as 4 fotos de exemplo voltam sozinhas e as outras aparecem como "Sem foto" |
| 750 horas gratuitas por mês | Chega para um site ligado o mês inteiro | Nada |
| 512 MB de memória e 0,1 CPU | A subida leva de 1 a 2 minutos; o build, vários minutos | Paciência; o `render.yaml` já ajusta a memória do Java |
| Sem terminal (shell) no plano gratuito | Não dá para entrar no servidor | Tudo se resolve pelos **Logs** e pelas variáveis |

Preços e limites mudam: confira em render.com/pricing e render.com/docs/free.

## Como vai ficar

```
Visitante ──HTTPS──> site "diamantina-limpa" (React + API, construídos pelo Dockerfile)
                        └── rede privada ──> banco "diamantina-db" (PostgreSQL 17 do Render)
GitHub, branch main ──a cada publicação──> deploy automático
```

O banco não aceita conexão de fora do Render (`ipAllowList: []` no `render.yaml`): só o site fala com ele.

## Passo 1 — Criar a conta

1. Abra **render.com** e clique em **Get Started** (ou **Sign up**).
2. Escolha **GitHub** e autorize o Render.
3. Se o Render pedir para criar um workspace, use o seu nome. O plano **Hobby** é o gratuito.

**Deu certo se** você vê o painel (Dashboard) do Render.

**Se pedir cartão:** o Render pode pedir um meio de pagamento para liberar recursos. O plano gratuito não cobra; leia o aviso antes de informar.

## Passo 2 — Criar o banco e o site pelo Blueprint

O `render.yaml` da `main` descreve o banco e o site. O Render lê o arquivo e cria os dois juntos.

1. No Dashboard, clique em **New** (botão **+ New**, no alto) → **Blueprint**.
2. Na lista de repositórios, clique em **Connect** ao lado de `diamantina-limpa`.
   Se ele não aparecer, clique em **Configure GitHub App** (ou **Configure account**), libere o repositório e volte.
3. Preencha:
   - **Blueprint Name**: `diamantina-limpa`
   - **Branch**: `main`
   - **Blueprint Path**: deixe em branco (usa `render.yaml`).
4. O Render mostra o que vai criar. Confira:
   - **diamantina-db**: PostgreSQL, plano **Free**, região **Virginia**;
   - **diamantina-limpa**: Web Service (Docker), plano **Free**, região **Virginia**.

**Deu certo se** aparecem esses dois itens.

**Se der errado:** "render.yaml not found" quer dizer que a `main` ainda não tem o arquivo. Publique a `main` e recomece.

## Passo 3 — Preencher os quatro valores que o Render pergunta

Na mesma tela, o Render pede os valores que não podem ficar no repositório (no `render.yaml` eles estão com `sync: false`).
**Ele só pergunta agora**, na criação; depois, mude em **Environment** (veja "Conferir ou mudar as variáveis").

| Campo | O que colocar |
|---|---|
| `ADMIN_NOME` | O nome do administrador (aparece no painel) |
| `ADMIN_EMAIL` | O e-mail do administrador. É com ele que você entra |
| `ADMIN_SENHA` | A senha do administrador (8+ caracteres, letras e números) |
| `DEMO_SENHA` | A senha das 3 contas de demonstração (mesma regra) |

Os outros valores o Render preenche sozinho:

- `JWT_SECRET` (assina as sessões): gerado aleatório e forte (`generateValue: true`).
- `DATABASE_URL`, `DB_USER`, `DB_PASSWORD`: vêm do banco criado no passo anterior.

Clique em **Deploy Blueprint** (ou **Apply**).

> [!WARNING]
> Nunca escreva senhas reais no `render.yaml` nem em outro arquivo do repositório. Elas ficam só no Render.

## Passo 4 — Acompanhar o primeiro deploy

1. No Dashboard, clique no serviço **diamantina-limpa** e abra **Logs**.
2. Primeiro vem o **build**: o Render monta a imagem pelo `Dockerfile` (instala o site, baixa as dependências do Java e
   empacota tudo). Leva de 5 a 15 minutos.
3. Depois a aplicação sobe. Procure estas linhas:
   - `Tomcat started on port 10000` (a aplicação achou a porta que o Render informa);
   - `Started DiamantinaLimpaApplication`;
   - `Dados de demonstração criados: 3 cidadãos e 9 reportes.`
4. O Render chama `/actuator/health` e espera a resposta `UP`.

**Deu certo se** o status do serviço fica **Live** (verde).

**Se der errado:** o motivo quase sempre está nas últimas linhas dos Logs. Veja "Solução de problemas".

## Passo 5 — Descobrir o endereço

No topo da página do serviço aparece o endereço terminado em `.onrender.com`. Anote. Se o nome
`diamantina-limpa` já estiver em uso no Render, ele acrescenta letras no fim.

## Passo 6 — Testar

| Teste | Como | Deu certo se |
|---|---|---|
| HTTPS | Abra o endereço | Aparece o cadeado e o Início |
| Mapa | **Ver mapa**; desligue e ligue os tipos | Pinos e rotas aparecem e somem |
| Administrador | **Entrar** com `ADMIN_EMAIL` e `ADMIN_SENHA` | Abre o **Painel** |
| Demonstração | Entre com `maria.souza@exemplo.com` e a `DEMO_SENHA` | **Meus reportes** lista os reportes dela com foto |
| Reporte com foto | Numa janela anônima, crie uma conta e envie um reporte com foto | Aparece o protocolo e a foto no detalhe |
| Celular | Abra o endereço no celular e toque em **Perto de mim** | O navegador pede a localização (só funciona com HTTPS) |
| Sessão | Fique 60 minutos sem usar e clique em algo da conta | Volta para **Entrar** com "sua sessão expirou" |

## Atualizar o site

Toda publicação na `main` gera um deploy novo, sozinho (`autoDeployTrigger: commit`):

```bash
git switch dev && git pull
bash scripts/publicar.sh main
git push origin main
```

Para acompanhar: página do serviço → **Events** (lista de deploys) e **Logs**. Se o deploy novo falhar, o Render
mantém a versão anterior no ar.

## Conferir ou mudar as variáveis

Página do serviço → **Environment**. Depois de mudar, escolha **Save, rebuild, and deploy** (ou **Save and deploy**).

| Variável | Para que serve |
|---|---|
| `DATABASE_URL`, `DB_USER`, `DB_PASSWORD` | Ligam o site ao banco pela rede privada. O Render preenche; a aplicação converte o endereço `postgresql://` para o formato do Java |
| `JWT_SECRET` | Assina a sessão de quem entra. Nunca compartilhe. Trocar derruba todas as sessões |
| `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_SENHA` | Criam o administrador **na primeira subida**. Mudar depois não troca a senha de quem já existe |
| `DL_SEED_DEMO`, `DEMO_SENHA` | Criam 3 cidadãos e 9 reportes de demonstração. Para uso real, troque `DL_SEED_DEMO` para `false` |
| `COOKIE_SECURE` | `true`: a sessão só trafega por HTTPS |
| `UPLOAD_DIR` | Pasta das fotos (temporária no plano gratuito) |
| `JAVA_TOOL_OPTIONS` | Limita a memória do Java para caber nos 512 MB |
| `PORT` | **Não defina.** O Render informa (10000) e a aplicação lê |

## Solução de problemas

| O que aparece | O que fazer |
|---|---|
| Logs param com uma mensagem como `defina ADMIN_SENHA` ou `ADMIN_SENHA precisa ter letras e números` | A aplicação recusa subir sem um valor válido. Corrija em **Environment** e salve: o Render refaz o deploy |
| `DEMO_SENHA precisa ter de 8 a 72 caracteres...` | O site sobe, mas sem as contas de demonstração. Corrija `DEMO_SENHA` e faça um deploy novo |
| "No open ports detected" ou o deploy fica parado em "In progress" | A aplicação caiu antes de abrir a porta. O motivo está logo acima nos Logs (quase sempre uma variável) |
| "Health check failed" / o deploy é cancelado | `/actuator/health` precisa responder `UP` em até 5 segundos, e o Render espera até 15 minutos. Veja nos Logs se o banco conectou (`Connection refused` = banco ainda criando: faça **Manual Deploy** depois) |
| `DATABASE_URL precisa começar com postgresql://` | A variável foi editada à mão. Apague `DATABASE_URL` e use o valor **Internal Database URL** da página do banco |
| `OutOfMemoryError` ou o serviço reinicia sozinho | Confira `JAVA_TOOL_OPTIONS`. Se continuar, só um plano pago resolve |
| O primeiro acesso demora 1 minuto | É o site acordando depois de 15 minutos parado. Normal no plano gratuito |
| Entra na conta e cai fora na hora | Confira `COOKIE_SECURE=true` e se o endereço começa com `https://` |
| Uma foto aparece como "Sem foto" | O disco do plano gratuito foi apagado num reinício. Esperado (veja "Guardar as fotos") |
| O site parou e o banco "expirou" | O banco gratuito dura 30 dias. Na carência de 14 dias, passe para um plano pago; depois disso, apague o banco e o serviço e refaça o Passo 2 |
| Build falha com `mvnw: not found` ou `bad interpreter ^M` | O `mvnw` foi salvo com fim de linha do Windows. Na `dev`: `git add --renormalize .`, faça o commit e publique de novo |
| Build falha por falta de minutos | O plano gratuito tem uma cota mensal de minutos de build. Espere o mês virar ou adicione um meio de pagamento |
| Pessoas diferentes recebem "muitas contas criadas por aqui" logo no começo | O limite está contando o IP do proxy, não o de cada pessoa (nos Logs, as linhas "Login recusado ... (IP x)" mostram sempre o mesmo IP). Em **Environment**, crie `SERVER_TOMCAT_REMOTEIP_REMOTEIPHEADER=CF-Connecting-IP` e salve |

## Plano B — Criar pelo painel, sem o Blueprint

1. **New** → **Postgres**: Name `diamantina-db`, Database `diamantina`, User `diamantina`, Region **Virginia**,
   PostgreSQL Version **17**, Plan **Free** → **Create Database**. Espere ficar **Available**.
2. Na página do banco, em **Connections**, copie **Internal Database URL**, **Username** e **Password**.
3. **New** → **Web Service** → repositório `diamantina-limpa`, Branch `main`, Language **Docker**, Region **Virginia**
   (a mesma do banco), Instance Type **Free**.
4. Em **Advanced**, **Health Check Path** = `/actuator/health`.
5. Em **Environment Variables**, adicione:

   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | a **Internal Database URL** |
   | `DB_USER` e `DB_PASSWORD` | **Username** e **Password** do banco |
   | `JWT_SECRET` | gere com `openssl rand -base64 48` (Linux, macOS ou Git Bash) ou, no PowerShell, `[Convert]::ToBase64String((1..48 \| % { Get-Random -Max 256 }))` |
   | `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `DEMO_SENHA` | como no Passo 3 |
   | `DL_SEED_DEMO` | `true` |
   | `COOKIE_SECURE` | `true` |
   | `UPLOAD_DIR` | `/data/uploads` |
   | `JAVA_TOOL_OPTIONS` | `-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:+ExitOnOutOfMemoryError` |

6. **Deploy Web Service** (ou **Create Web Service**) e continue no Passo 4.

## Guardar as fotos (opcional, plano pago)

Disco permanente só existe nos planos pagos (confira o preço em render.com/pricing). Com ele:

1. Página do serviço → **Settings** → troque o Instance Type para um plano pago.
2. **Disks** → **Add Disk**: Mount Path **`/data/uploads`** (o mesmo `UPLOAD_DIR`), 1 GB.
3. Faça um deploy e envie um reporte com foto. Se aparecer erro de permissão nos Logs ao gravar a foto, o disco
   foi montado sem permissão de escrita para o usuário da aplicação: abra um chamado no grupo antes de usar com
   pessoas reais (este caminho não foi testado no plano gratuito).

Com disco, cada deploy tem uma pausa de alguns segundos (o Render não sobe a versão nova antes de parar a antiga).
