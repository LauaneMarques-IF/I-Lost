# I Lost

Aplicação de achados e perdidos para o IFAL — Campus Viçosa.

## Componentes

- `frontend/`: aplicação Angular, catálogo, anúncios, solicitações e painel administrativo.
- `backend/`: API NestJS, autenticação Google OIDC, autorização por perfil e acesso ao PostgreSQL com Prisma. Fotos opcionais dos anúncios são armazenadas em `backend/uploads/items` durante o desenvolvimento.
- `backend/prisma/`: modelo e migrations do banco.

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior
- PostgreSQL
- Google OAuth Client ID do tipo Web

## Banco de dados

Inicie o PostgreSQL e crie um banco vazio chamado `i_lost`. Não crie tabelas manualmente; as migrations Prisma fazem isso. Na raiz:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edite `backend/.env` e ajuste `DATABASE_URL` para seu usuário/senha do PostgreSQL. Defina também `JWT_SECRET` com um valor aleatório longo (pelo menos 32 caracteres) e informe o mesmo Google Client ID que será configurado no frontend.

Então, na raiz do projeto:

```powershell
npm run db:generate
npm run db:migrate
```

Isso gera o cliente Prisma e cria/atualiza as tabelas. A migration inicial está em `backend/prisma/migrations/20261130170000_init`; a migration de contas, solicitações e revisão está em `backend/prisma/migrations/20261130185000_accounts_claims_admin`.

## Google Workspace do IFAL

No Google Cloud Console, crie um OAuth Client ID para aplicação Web e adicione `http://localhost:4200` às origens JavaScript autorizadas. Copie o **Client ID público** para:

- `backend/.env`: `GOOGLE_CLIENT_ID`
- `frontend/public/app-config.json`: `googleClientId`

Não coloque client secret no frontend. Em produção, configure também a origem real do site e `FRONTEND_URL` no backend.

O backend valida a assinatura, audiência e validade do ID token recebido do Google e exige `email_verified=true`, `hd` exatamente `ifal.edu.br` ou `aluno.ifal.edu.br`, e domínio do e-mail correspondente. O emissor usado pela verificação do Google é `https://accounts.google.com`. As contas são identificadas internamente pelo `sub` estável do Google. A sessão fica em cookie HTTP-only por até 12 horas. Veja a [documentação OIDC do Google](https://developers.google.com/identity/openid-connect/openid-connect) e o [guia oficial de verificação no backend](https://developers.google.com/identity/sign-in/web/backend-auth).

## Executar localmente

Em dois terminais, na raiz:

```powershell
npm start
npm run start:backend
```

Frontend: `http://localhost:4200`. API: `http://localhost:3000/api`. O servidor Angular encaminha `/api` ao backend no desenvolvimento.

Para compilar ambos:

```powershell
npm run build
```

## Preparar hospedagem com Docker

A configuração incluída usa um servidor com Docker Compose, PostgreSQL 18 e Caddy como proxy HTTPS. Ela mantém o banco, as fotos enviadas e os dados de certificados em volumes persistentes; o PostgreSQL não publica uma porta para a internet.

1. Copie `.env.deploy.example` para `.env` (`Copy-Item .env.deploy.example .env`) e preencha `DOMAIN`, `POSTGRES_PASSWORD`, `GOOGLE_CLIENT_ID` e `JWT_SECRET`. Use um domínio controlado pelo campus/equipe e uma senha de banco URL-safe (letras e números, sem `@`, `:`, `/` ou `?`). Não envie nem faça commit do `.env`.
2. Aponte o DNS do domínio para o servidor e permita tráfego externo nas portas 80 e 443. O Caddy obtém e renova os certificados HTTPS automaticamente quando DNS e portas estão configurados corretamente ([documentação oficial](https://caddyserver.com/docs/automatic-https)).
3. No Google Cloud, adicione `https://seu-dominio` às origens JavaScript autorizadas do mesmo OAuth Client ID.
4. No servidor, rode `docker compose --profile ops run --rm migrate` para aplicar as migrations e `docker compose up -d --build` para iniciar o site e a API.
5. Entre uma vez com a conta institucional administradora e então promova-a com `docker compose exec api node dist/scripts/promote-admin.js usuario@ifal.edu.br`.

Para publicar atualizações, obtenha o código novo, rode novamente a migration do passo 4 e depois `docker compose up -d --build`. Planeje backups separados dos volumes `postgres_data` e `item_uploads`; volumes persistentes protegem contra reinício do container, mas não substituem backup.

## Primeiro administrador

Entre uma vez na aplicação com a conta institucional que será administradora. Depois, na raiz do projeto, promova a conta pelo e-mail institucional:

```powershell
npm run db:promote-admin -- usuario@ifal.edu.br
```

ou use o domínio de estudante. O endereço é passado somente no terminal local. As solicitações de anúncio e recuperação são protegidas por sessão; ações de revisão exigem o perfil `ADMIN`.

## Fluxo de anúncios e recuperação

1. Entre com uma conta institucional e publique um anúncio de item perdido ou encontrado. A foto é opcional; são aceitos JPEG, PNG e WebP de até 5 MB.
2. Um administrador aprova o anúncio. O link **Painel administrativo** aparece no topo para contas com perfil `ADMIN`.
3. Outra conta institucional pode abrir o anúncio e enviar uma solicitação de recuperação com detalhes que ajudem a identificar o item. A pessoa que publicou o anúncio não pode solicitar a recuperação do próprio anúncio.
4. O administrador aprova ou recusa a solicitação no painel. As notificações aparecem na seção **Avisos** de cada usuário e orientam o próximo passo; não há envio manual de mensagens nem troca de e-mails pessoais.

Para testar o fluxo completo, use duas contas IFAL: uma para publicar e outra para solicitar a recuperação. O administrador pode ser uma dessas contas, após receber o perfil `ADMIN`.

## Rotas principais

- `GET /api/health` — estado da API/banco.
- `GET /api/items` e `GET /api/items/:id` — anúncios públicos aprovados.
- `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/logout` — sessão institucional.
- `POST /api/items` — anúncio autenticado, enviado para revisão.
- `POST /api/items/:itemId/claims`, `GET /api/claims/mine` — solicitação e acompanhamento.
- `GET /api/notifications/mine`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` — avisos privados da conta.
- `GET /api/admin/overview`, `GET /api/admin/items`, `PATCH /api/admin/items/:id/review` — revisão de anúncios.
- `GET /api/admin/claims`, `PATCH /api/admin/claims/:id/decision` — análise de solicitações de recuperação.

O banco precisa de um servidor PostgreSQL ativo, Google Client ID configurado e migrations aplicadas para o fluxo funcionar de ponta a ponta. A migration `20261130230000_recovery_notifications` cria a caixa de notificações da conta. Para aplicá-la em um banco já configurado, execute `npm run db:migrate` na raiz do projeto.

O upload aceita imagens JPEG, PNG e WebP de até 5 MB. O desenvolvimento usa disco local; uma publicação real deve configurar armazenamento persistente de arquivos (por exemplo, um bucket de objetos), pois o disco de algumas hospedagens é temporário.

As notificações internas avisam o responsável pelo anúncio quando chega uma solicitação e avisam as pessoas envolvidas após a decisão administrativa. Quando aprovada, a mensagem orienta que a entrega seja combinada com a equipe responsável do IFAL Campus Viçosa. O sistema não envia e-mails externos nem compartilha e-mails pessoais entre usuários.
