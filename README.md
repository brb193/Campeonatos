# Plataforma de Gestão de Campeonatos Amadores

Sistema web para organizar campeonatos amadores de futsal, vôlei de areia e basquete 3x3: cadastro de equipes e jogadores, inscrições em campeonatos, partidas com árbitro e súmulas com as estatísticas de cada jogador.

## Tecnologias

- Node.js 18 ou superior, com Express
- PostgreSQL acessado pelo Sequelize (ORM)
- EJS nas views do sistema web
- `express-session` para o login web e `jsonwebtoken` para o login da API
- `bcryptjs` para guardar as senhas com hash
- `swagger-ui-express` para a documentação da API

## Como executar

### 1. Instalar as dependências

```bash
npm install
```

### 2. Configurar o `.env`

Copie o arquivo `.env.example` para `.env` e preencha os valores:

```env
PORT=3000
DATABASE_URL=postgresql://usuario:senha@host:5432/postgres
SESSION_SECRET=um-segredo-longo
JWT_SECRET=outro-segredo-longo
JWT_EXPIRES_IN=8h
```

> A conexão com o banco usa SSL ([src/config/database.js](src/config/database.js)), como exigem bancos na nuvem, por exemplo o Supabase. Para usar um PostgreSQL local sem SSL, remova o bloco `dialectOptions.ssl` desse arquivo.

### 3. Criar as tabelas e os dados iniciais

```bash
npm run seed
```

Esse comando sincroniza as tabelas com os models e cria os três usuários de teste e as modalidades futsal, vôlei de areia e basquete 3x3. Rode-o de novo sempre que mudar um model.

> O seed usa `sync({ alter: true })`, que **apaga do banco as colunas que não existem mais nos models**. Faça backup antes de rodá-lo em um banco com dados reais e não use o mesmo banco para versões diferentes do projeto. O `npm start` só cria tabelas que faltam.

Com `NODE_ENV=production`, os usuários de teste não são criados: defina `ADMIN_EMAIL` e `ADMIN_SENHA` no `.env` para criar o primeiro administrador.

### 4. Iniciar o servidor

```bash
npm start      # produção
npm run dev    # desenvolvimento (reinicia ao salvar, com nodemon)
```

| Endereço | O que é |
|---|---|
| http://localhost:3000/login | Sistema web |
| http://localhost:3000/api/v1 | API REST |
| http://localhost:3000/api-docs | Documentação da API (Swagger) |

### 5. Rodar os testes

```bash
npm test                  # regras, datas e escudos, sem banco
npm run test:integracao   # API e telas, em um schema temporário do banco do .env
```

### Usuários de teste

| Perfil | E-mail | Senha |
|---|---|---|
| ADMIN | admin@teste.com | Admin@123 |
| CAPITAO | capitao@teste.com | Capitao@123 |
| ARBITRO | arbitro@teste.com | Arbitro@123 |

## Banco de dados

O banco tem oito tabelas de negócio, além de `sessoes` (login web): `usuarios`, `modalidades`, `campeonatos`, `equipes`, `jogadores`, `inscricoes_campeonato`, `partidas` e `sumulas_estatisticas`. As associações estão em [src/models/index.js](src/models/index.js).

**Relacionamentos N:N**

| Tabelas | Tabela de ligação | Dados extras na ligação |
|---|---|---|
| Campeonato ↔ Equipe | `Inscricoes_Campeonato` | status e pontos |
| Partida ↔ Jogador | `Sumulas_Estatistica` | gols ou pontos, assistências e cartões |

**Relacionamentos 1:N**

| Um (1) | Muitos (N) | Chave estrangeira |
|---|---|---|
| Modalidade | Campeonatos | `modalidade_id` |
| Usuário (capitão) | Equipes | `capitao_id` |
| Equipe | Jogadores | `equipe_id` |
| Campeonato | Partidas | `campeonato_id` |
| Equipe | Partidas como mandante | `equipe_mandante_id` |
| Equipe | Partidas como visitante | `equipe_visitante_id` |
| Usuário (árbitro) | Partidas | `arbitro_id` |

## Perfis e permissões

| Recurso | ADMIN | CAPITAO | ARBITRO |
|---|---|---|---|
| Usuários | CRUD | — | — |
| Modalidades | CRUD | lê | lê |
| Campeonatos | CRUD | lê | lê |
| Equipes | CRUD | lê; cria, edita e exclui **as suas** | lê |
| Jogadores | CRUD | CRUD dos jogadores **das suas equipes** | lê |
| Inscrições | CRUD; aprova ou recusa | inscreve **suas equipes** em campeonato `ABERTO` e cancela a inscrição | lê |
| Partidas | CRUD | lê | lê; edita placar e status **das partidas que apita** |
| Súmulas | CRUD | lê | CRUD **das partidas que apita** |

### Regras das partidas

| Modalidade | Pontos (vitória / empate / derrota) | Placar final |
|---|---|---|
| Futsal | 3 / 1 / 0 | Aceita empate |
| Vôlei de areia | 2 / – / 1 | Em sets: 2 x 0 ou 2 x 1 |
| Basquete 3x3 | 1 / – / 0 | Não aceita empate |

- As duas equipes precisam ter inscrição **aprovada** no campeonato.
- Uma equipe com partidas marcadas não pode ter a inscrição cancelada ou alterada.
- Depois de finalizada, só o ADMIN altera a partida e as súmulas dela. O árbitro deve lançar a súmula **antes** de finalizar.
- Os horários são sempre os de Brasília. Na API, um horário sem fuso é lido como Brasília.

As regras ficam em [src/regras/modalidades.js](src/regras/modalidades.js).

## Arquitetura (MVC)

```
src/
├── app.js               # configuração do Express (sessão, rotas, Swagger, erros)
├── server.js            # conecta ao banco e sobe o servidor
├── config/
│   ├── database.js      # conexão Sequelize
│   └── entidades.js     # descrição de cada entidade: campos, colunas e perfis
├── models/              # Model: tabelas e relacionamentos (Sequelize)
├── views/               # View: telas EJS (login, home, lista e formulário genéricos)
├── public/              # tema Rodada (rodada.css), fontes, ícone e app.js
├── controllers/         # Controller
│   ├── crudController.js      # sistema web (renderiza as views)
│   ├── apiController.js       # API REST (responde em JSON)
│   ├── authController.js      # login e logout web (sessão)
│   └── authApiController.js   # login da API (gera o JWT)
├── regras/              # pontuação e placar de cada modalidade
├── services/            # regras de negócio e acesso aos models
├── middlewares/         # autenticação, autorização, CSRF e limite de login
├── routes/
│   ├── web.js           # rotas do sistema web
│   └── api.js           # rotas da API REST
├── docs/swagger.js      # gera a especificação OpenAPI
└── scripts/seed.js      # cria os dados iniciais
```

As rotas, os formulários, as listagens e a documentação Swagger são gerados a partir de [src/config/entidades.js](src/config/entidades.js). Por isso, as oito entidades seguem o mesmo fluxo e o mesmo código.

## Fluxo de uma requisição

Toda verificação de permissão acontece em middlewares, antes de a requisição chegar ao controller:

```
Requisição
  → authSession (web) ou authJwt (API)   autenticação: quem é o usuário?
  → checkRole(perfis)                    o perfil pode fazer esta ação?
  → checkDono(entidade, ação)            o usuário pode mexer NESTE registro?
  → Controller                           lê os dados da requisição e chama o service
  → Service                              aplica as regras de negócio e usa o Model
  → Model (Sequelize)                    lê e grava no PostgreSQL
  → View (EJS) ou JSON                   resposta
```

| Middleware | Responsabilidade |
|---|---|
| [authSession.js](src/middlewares/authSession.js) | Confere se existe um usuário na sessão; se não, redireciona para `/login`. |
| [authJwt.js](src/middlewares/authJwt.js) | Valida o cabeçalho `Authorization: Bearer <token>`. Responde 401 se o token estiver ausente, inválido ou expirado. |
| [checkRole.js](src/middlewares/checkRole.js) | Confere se o perfil do usuário está na lista de perfis permitidos para a rota (403). |
| [checkDono.js](src/middlewares/checkDono.js) | Carrega o registro pelo `:id` (404 se não existir) e aplica as regras de dono, como "capitão só altera a própria equipe" e "árbitro só altera a partida que apita" (403). Na consulta por ID (`GET /:id`), aplica o mesmo filtro da listagem: o capitão só vê os jogadores das suas equipes e o árbitro só vê as partidas que apita e as súmulas delas. |

## API REST

A documentação completa, com rotas, parâmetros, corpos de requisição e de resposta e códigos de retorno, fica em **`/api-docs`**. A especificação OpenAPI em JSON fica em `/api-docs.json`.

### Autenticação

Peça o token com seu e-mail e senha:

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "admin@teste.com", "senha": "Admin@123" }
```

Resposta:

```json
{
  "token": "eyJhbGciOi...",
  "tipo": "Bearer",
  "expiraEm": "8h",
  "usuario": { "id": 1, "nome": "Administrador", "email": "admin@teste.com", "perfil": "ADMIN" }
}
```

Envie o token em todas as outras requisições:

```http
Authorization: Bearer eyJhbGciOi...
```

### Rotas

Cada recurso (`usuarios`, `modalidades`, `campeonatos`, `equipes`, `jogadores`, `inscricoes`, `partidas`, `sumulas`) tem estas rotas:

| Método | Rota | Ação | Sucesso |
|---|---|---|---|
| GET | `/api/v1/{recurso}` | Lista os registros | 200 |
| POST | `/api/v1/{recurso}` | Cria um registro | 201, com cabeçalho `Location` |
| GET | `/api/v1/{recurso}/{id}` | Consulta um registro | 200 |
| PUT | `/api/v1/{recurso}/{id}` | Atualiza um registro | 200 |
| DELETE | `/api/v1/{recurso}/{id}` | Exclui um registro | 204 |

Também existe a rota `GET /api/v1/equipes/{id}/jogadores`, que lista o elenco de uma equipe.

### Códigos de retorno

| Código | Quando acontece |
|---|---|
| 200 | Sucesso, com corpo na resposta |
| 201 | Registro criado |
| 204 | Registro excluído (sem corpo) |
| 400 | Dados inválidos ou JSON malformado |
| 401 | Token ausente, inválido ou expirado; ou login incorreto |
| 403 | O perfil não tem permissão, ou o registro pertence a outro usuário |
| 404 | Registro ou rota não encontrados |
| 429 | Muitas tentativas de login (10 falhas em 15 minutos) |
| 500 | Erro interno do servidor |

Todos os erros vêm no formato `{ "erro": "mensagem" }`.

### Exemplo com curl

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"capitao@teste.com","senha":"Capitao@123"}' | jq -r .token)

curl -X POST http://localhost:3000/api/v1/equipes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nome":"Unidos da Vila","cidade":"Curitiba"}'
```
