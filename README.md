# Save Point

Seu backlog de games, no seu ritmo. Uso pessoal.

Monorepo pnpm + Turborepo:

| Pacote | O que tem |
|---|---|
| `apps/web` | App Next.js (App Router): telas, serviços, hooks e o login com Supabase |
| `packages/core` | Regras de negócio sem tela: status, fila, tempo, datas e schemas (zod) |
| `packages/ui` | Design system Save Point: tokens, tema MUI (claro/escuro) e componentes |
| `supabase/migrations` | Banco: tabelas, segurança por usuário (RLS), gatilhos e funções |

## Primeira configuração

### 1. Criar o projeto no Supabase

1. Em [supabase.com](https://supabase.com), clique em **New project**.
   - Nome: `savepoint`.
   - Região: **South America (São Paulo)**.
   - Crie uma senha forte para o banco e guarde num gerenciador de senhas. O app não usa essa senha, mas ela é pedida em manutenções.
2. Espere o projeto ficar pronto (leva uns 2 minutos).

### 2. Criar as tabelas

1. No menu lateral, abra **SQL Editor → New query**.
2. Cole o conteúdo de `supabase/migrations/0001_inicial.sql` e clique em **Run**. Deve aparecer “Success. No rows returned”.
3. Abra outra query, cole `supabase/migrations/0002_funcoes.sql` e clique em **Run**.

As migrações seguem a ordem do número. Nas próximas etapas, rode só os arquivos novos.

### 3. Deixar o cadastro fechado (o app é só seu)

1. Abra **Authentication → Sign In / Providers**.
2. Em **User Signups**, desligue **Allow new users to sign up** e salve.
3. Confira que o provedor **Email** continua ligado.

### 4. Criar o seu usuário

1. Abra **Authentication → Users → Add user → Create new user**.
2. Informe e-mail e senha e marque **Auto Confirm User**.

O perfil (tema e meta do ano) é criado sozinho, por um gatilho do banco.

### 5. Ligar o app ao projeto

1. Abra **Project Settings → API Keys** e copie a **Project URL** e a **Publishable key** (começa com `sb_publishable_`).
2. Copie o exemplo de variáveis e preencha:

```bash
cp apps/web/.env.example apps/web/.env.local
```

Nunca use a chave **secret** no app: ela ignora a segurança por usuário.

### 6. Rodar

```bash
pnpm install
pnpm dev
```

Abra http://localhost:3000. Você vai para `/entrar`; entre com o usuário criado no passo 4.

### 7. Busca de jogos (IGDB)

O IGDB é da Twitch, e o acesso usa uma credencial de desenvolvedor da Twitch (gratuita, nada aparece no seu canal).

1. Entre em twitch.tv e ative a **verificação em duas etapas** (Configurações → Segurança e privacidade). A Twitch exige isso.
2. Em [dev.twitch.tv/console](https://dev.twitch.tv/console) → **Applications → Register Your Application**:
   - **Name:** `Save Point` (precisa ser único; se recusar, use outro, como `Save Point Backlog`)
   - **OAuth Redirect URLs:** `http://localhost` (obrigatório, mas não usamos)
   - **Category:** Application Integration · **Client Type:** Confidential
3. Em **Manage**, copie o **Client ID** e gere um **Client Secret** (**New Secret**; ele só aparece uma vez).
4. Preencha `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET` no `apps/web/.env.local` e reinicie o `pnpm dev`.

As chaves ficam só no servidor do app. Sem elas, a tela de adicionar avisa que a busca não foi configurada.

### Jogos de exemplo (opcional)

Até a busca no IGDB chegar (etapa 3), dá para ver as telas com dados: abra
`supabase/exemplos/jogos-de-exemplo.sql`, troque `SEU_EMAIL_AQUI` pelo seu e-mail e rode no SQL Editor.
São 10 jogos em todos os status, com duas sessões no Hollow Knight. Para apagar, rode as duas linhas
comentadas no fim do arquivo (sem os `--`).

## Publicar na Vercel

1. **Subir o código para o GitHub** (repositório privado):
   ```bash
   git remote add origin git@github.com:SEU-USUARIO/savepoint.git
   git push -u origin main
   ```
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório e ajuste:
   - **Root Directory:** `apps/web` (deixe marcado *Include files outside the root directory*, que já vem ligado).
   - **Framework:** Next.js (detectado sozinho). Install e Build ficam no padrão; a Vercel usa o pnpm pelo `pnpm-lock.yaml`.
3. Em **Environment Variables**, adicione as quatro (as mesmas do `.env.local`), marcando *Production* e *Preview*:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`.
4. Clique em **Deploy**. No fim aparece o endereço, algo como `https://savepoint-xxxx.vercel.app`.
5. **Avisar o Supabase do endereço novo:** em **Authentication → URL Configuration**:
   - **Site URL:** o endereço da Vercel;
   - **Redirect URLs:** adicione `https://SEU-ENDERECO.vercel.app/**` e mantenha `http://localhost:3000/**` para o desenvolvimento.
6. Abra o endereço, entre e confira: Início, adicionar um jogo pela busca, registrar uma sessão e trocar o tema.

Daí em diante, cada `git push` na `main` publica sozinho. Mudanças no banco continuam manuais: rode a migração nova no SQL Editor **antes** de subir o código que depende dela.

### Se algo der errado

| O que aparece | Onde olhar |
|---|---|
| Build falha com “Faltam NEXT_PUBLIC_SUPABASE_URL…” | Variáveis da Vercel (passo 3) e faça *Redeploy* |
| Entrar não funciona só em produção | Site URL e Redirect URLs do Supabase (passo 5) |
| “A busca ainda não foi configurada” | `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET` na Vercel |
| “A base de jogos não respondeu” | O secret da Twitch pode ter sido trocado: gere outro e atualize a Vercel |
| Erro de coluna ou função inexistente | Alguma migração não foi rodada (confira 0001 a 0005) |

## Comandos

```bash
pnpm typecheck   # tipos de todos os pacotes
pnpm test        # testes de todos os pacotes
pnpm build       # build de produção
```

## Regras de negócio importantes

- **Tempo** é guardado em minutos (o modal de sessão trabalha com passos de 15 min).
- **Mudar o status** preenche as datas sozinho: a primeira vez em “Jogando” grava o início, “Concluído” grava a conclusão, e só “Quero jogar” tem posição na fila. A regra está no `core` (`status.ts`) e repetida num gatilho do banco.
- **Registrar sessão** soma os minutos e, se o jogo estava na fila, pausado ou abandonado, coloca em “Jogando”. Com “Zerei”, conclui com a nota, usando a data da sessão.
- **O catálogo** (cópia dos dados do IGDB) é compartilhado e só é gravado pela função `adicionar_jogo`.
- **Adicionar um jogo** passa pelo servidor do app (`/api/jogos`), que busca os dados de novo no IGDB: capa e título nunca vêm do navegador.
- **Primeiro acesso**: sem jogos e sem plataformas escolhidas, o Início leva para `/primeiros-passos`.
- **Horas do ano** no Início somam as sessões registradas naquele ano (ajustes manuais de horas nos Detalhes não têm data, então não entram).
- **Kanban**: arrastar entre colunas muda o status (no celular, pelo menu ⋯). A ordem da coluna “Quero jogar” é a fila e alimenta os “Próximos da fila” do Início; com filtros ligados ela não pode ser reordenada, para não salvar uma fila incompleta.
- **Estatísticas**: num ano, os zerados contam pela data de conclusão e as horas pelas sessões do ano; em “Sempre”, as horas somam o total de cada jogo. Status e plataformas mostram sempre a biblioteca inteira, hoje.
- **Tema**: fica salvo na conta (perfis.tema) e também no navegador, para a página não piscar ao abrir.
- **Backup**: o JSON (formato `savepoint-backup`, versão 1) traz jogos, sessões, histórico, plataformas, tema e meta. Importar valida o arquivo antes e mostra um resumo; “Mesclar” só acrescenta jogos que faltam, “Substituir” troca a biblioteca inteira. Tudo numa transação: se algo falhar, nada muda. A planilha (.csv) é só para consulta.
- **Acessibilidade**: auditada com axe-core em todas as telas, nas duas larguras e nos dois temas (zero violações WCAG 2.1 AA). As cores de texto têm testes de contraste em `packages/ui/test/tokens.test.ts`: ao mexer na paleta, rode os testes.
- **Lembrete de pausados**: um jogo pausado há 30 dias ou mais aparece no Início; “Agora não” esconde por 7 dias neste navegador.

## Etapas

1. ✅ Fundação: monorepo, design system, banco, login e navegação
2. ✅ Biblioteca (grade e lista) e Detalhes, com mudança de status
3. ✅ Adicionar jogo com a busca no IGDB e o Onboarding
4. ✅ Início e Registrar sessão, com a Linha do tempo
5. ✅ Kanban
6. ✅ Estatísticas e Ajustes (tema, plataformas, backup)
7. ✅ Revisão (acessibilidade, segurança) e publicação na Vercel
