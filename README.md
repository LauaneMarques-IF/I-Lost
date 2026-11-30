# I Lost

Aplicação de achados e perdidos para o IFAL — Campus Viçosa.

## Estado atual

- frontend/: aplicação Angular com busca e filtros, detalhes e formulário de anúncios.
- backend/: API NestJS para consultar e cadastrar anúncios.
- backend/prisma/: modelo de dados PostgreSQL e configuração do Prisma.

Quando a API está disponível, o frontend lê os anúncios do banco e envia novos cadastros para ela. Se a API não responder, a página mostra exemplos demonstrativos e mantém novos anúncios apenas durante a sessão atual do navegador.

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior
- PostgreSQL

## Preparar o banco local

Na raiz do projeto, copie o arquivo de exemplo e ajuste a URL para a instalação local do PostgreSQL:

    Copy-Item backend/.env.example backend/.env

Depois de configurar DATABASE_URL em backend/.env, gere o Prisma Client e aplique a migração inicial:

    npm run db:generate
    npm run db:migrate

A migração inicial está em backend/prisma/migrations/20261130170000_init.

## Executar em desenvolvimento

Em dois terminais do VS Code, na raiz do projeto:

    npm start
    npm run start:backend

O frontend fica em http://localhost:4200 e a API em http://localhost:3000/api. O servidor Angular encaminha as chamadas /api ao backend durante o desenvolvimento.

Para compilar os dois projetos:

    npm run build

## API inicial

- GET /api/health — confirma conexão com o banco.
- GET /api/items — lista anúncios ativos; aceita search, category, type e take.
- GET /api/items/:id — consulta um anúncio ativo.
- POST /api/items — cadastra um anúncio após validar os campos.

Os valores de categoria enviados à API são ACCESSORIES, ELECTRONICS, SCHOOL_SUPPLIES, BOTTLES, DOCUMENTS e OTHER. O tipo é LOST ou FOUND.

## Antes de publicar

O cadastro da API ainda não exige autenticação; mantenha o serviço em desenvolvimento local. Antes de publicar, implementar autenticação e autorização, revisão administrativa dos anúncios, solicitações de recuperação, limites de requisição, política de privacidade, backups e monitoramento.
