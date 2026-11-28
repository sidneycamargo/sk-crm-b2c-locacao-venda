# Backend do CRM B2C — Node + Fastify + Knex (MySQL **ou** PostgreSQL)

API REST própria para o front (`VITE_BACKEND_PROVIDER=api`). O mesmo código roda em
PostgreSQL ou MySQL/MariaDB — a escolha é só a variável `DB_CLIENT`.

## Subindo

```bash
cd server
cp .env.example .env            # ajuste JWT_SECRET, DB_CLIENT e credenciais
docker compose --profile postgres up -d     # ou: --profile mysql (DB_CLIENT=mysql, DB_PORT=3306)
npm install
npm run seed                    # migra o banco + cria tenant padrão (+ admin se SEED_ADMIN_* definidos)
npm run dev                     # http://localhost:3001  (migrações também rodam no boot)
```

Produção: `npm run build && NODE_ENV=production npm start` (exige `JWT_SECRET` ≥ 32 caracteres).

Se a porta 8080 estiver ocupada, o Vite sobe na próxima livre (8081…). Ajuste `CORS_ORIGIN` e
`APP_URL` no `server/.env` para a porta real, senão o navegador bloqueia as requisições.

Front: crie `.env.local` na raiz do projeto:

```
VITE_BACKEND_PROVIDER=api
VITE_API_URL=http://localhost:3001
```

## Banco de dados

Migrações em [src/db/migrations.ts](src/db/migrations.ts): `tenants`, `roles`, `users`,
`password_resets`, `contacts`, `messages`, `cash_flow_entries`, `appearance_settings`.
Ids são strings de 15 caracteres (formato PocketBase), geradas pela aplicação.
`npm run rollback` reverte o último lote.

## Testes

```bash
npm test              # PostgreSQL e MySQL (precisa de Docker)
npm test -- pg        # só um deles: pg ou mysql
```

Cada execução cria containers descartáveis, valida migrar → reverter → migrar, sobe o servidor
real e os remove ao final. Não toca nos bancos do `docker compose`.

## Endpoints (prefixo `/api`, JWT em `Authorization: Bearer`)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/register` | Cria tenant + roles padrão + usuário Owner |
| POST | `/auth/login` | Retorna `{ token, user }` |
| GET | `/auth/me` | Perfil + permissões da role |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Recuperação de senha (link de 1 h, uso único) |
| GET/POST/PATCH/DELETE | `/contacts[/:id]` | Contatos do tenant |
| GET/POST | `/messages` | Mensagens do tenant |
| GET/POST/PATCH/DELETE | `/cash-flow-entries[/:id]` | Fluxo de caixa (exige `can_view/manage_cash_flow` da role) |
| GET | `/tenants`, `/roles` | Somente leitura, do próprio tenant |
| GET/PUT | `/appearance` | Preferências do usuário |
| GET | `/events` | SSE de mudanças do tenant (realtime) |

Listagens aceitam `page`, `perPage` (máx. 500) e `sort` (ex.: `-created`, `name`) — só colunas permitidas.
Respostas de lista: `{ items, totalItems, page, perPage }`. Erros: `{ status, message, data: { campo: { code, message } } }`.

Webhooks (mesmos caminhos do PocketBase): `GET|POST /backend/v1/webhook/meta` e `/webhook/whatsapp`.
Em produção é obrigatório definir `META_APP_SECRET` (validação de `X-Hub-Signature-256`).
Leads entram no tenant de slug `WEBHOOK_TENANT_SLUG`.

## Segurança / limites conhecidos

- Toda query é filtrada por `tenant_id` do token; ordenação usa lista branca de colunas.
- Senhas com bcrypt (custo 12); login/registro/recuperação com rate limit; reset não revela se o e-mail existe.
- Redefinir a senha encerra as sessões abertas e invalida os demais links de recuperação.
- Em produção, `JWT_SECRET` próprio é obrigatório e, sem `META_APP_SECRET`, os webhooks POST são recusados.
- Atrás de proxy reverso, defina `TRUST_PROXY` (ex.: `loopback`); sem isso o rate limit enxerga só o IP do proxy.
- Webhooks não deduplicam reentregas do Meta (a mesma mensagem pode ser gravada duas vezes).
- Não há endpoint para convidar usuários ou trocar a role de alguém (hoje só direto no banco).
- Sem `SMTP_HOST`, o link de recuperação é apenas impresso no log do servidor.
- O hub SSE é em memória: com várias instâncias, troque por Redis pub/sub (`src/events.ts`).
- O front ainda usa o PocketBase para `skipConnectors` (integrações do Skip), que não existem aqui.
- Login social (OAuth) não foi implementado.
