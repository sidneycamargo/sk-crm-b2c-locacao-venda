# Migração para Supabase (PostgreSQL)

Este diretório contém o pacote de migração que permite conectar o CRM a um
banco **Supabase/PostgreSQL**, sem alterar o funcionamento atual no PocketBase.

## O que existe aqui

| Arquivo | Papel |
|---|---|
| `schema.sql` | Criação completa do schema: tabelas, enums, FKs, índices, triggers, RPC de cadastro e **RLS com isolamento por tenant**. Idempotente (pode rodar mais de uma vez). |

## 1. Como conectar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Anote a **URL do projeto** e a **anon key** (Settings → API).
3. Em *Authentication → URL Configuration*, adicione a URL do app como
   *Site URL* e em *Redirect URLs* (o app usa `window.location.origin`).

## 2. Como rodar o schema

Opção A — SQL Editor do painel:
1. Abra o projeto no painel do Supabase → **SQL Editor** → *New query*.
2. Cole todo o conteúdo de `supabase/schema.sql` e execute.

Opção B — linha de comando:
```bash
psql "$SUPABASE_DB_URL" -f supabase/schema.sql
```
(use a *Connection string* da aba Database; é idempotente — se rodar duas
vezes, nada quebra).

O script cria: `tenants`, `roles`, `users` (perfil, sincronizado com
`auth.users`), `contacts`, `messages`; enums `message_platform` e
`message_direction`; a RPC `register_with_tenant` (cadastro com criação de
tenant, igual ao hook `/backend/v1/register` do PocketBase — o primeiro
usuário vira Owner) e todas as políticas de RLS por `tenant_id`.

## 3. Variáveis de ambiente

Configure via painel do Skip (Configurações → variáveis de ambiente), nunca em
arquivos `.env` manuais:

| Variável | Valor |
|---|---|
| `VITE_BACKEND_PROVIDER` | `supabase` para trocar de banco (**padrão: `pocketbase`** — sem ela, o app segue exatamente como hoje) |
| `VITE_SUPABASE_URL` | URL do projeto Supabase (Settings → API) |
| `VITE_SUPABASE_ANON_KEY` | Chave pública `anon` (Settings → API) |

Para voltar ao PocketBase, basta remover `VITE_BACKEND_PROVIDER` (ou definir
`pocketbase`) e republicar — nenhuma linha de código muda.

## 4. Exportação/importação dos dados existentes

**Não há migração automática de dados**: os registros atuais vivem no
PocketBase e precisam ser exportados/importados manualmente.

1. No painel do Skip Cloud (aba *Collections*), exporte as coleções
   `tenants`, `users`, `roles`, `contacts` e `messages` (JSON/CSV).
2. Converta os campos para as colunas do Postgres:
   - `tenant` → `tenant_id`, `contact` → `contact_id`
   - `created`/`updated` → `created_at`/`updated_at`
   - `platform`/`direction` já coincidem com os enums do schema
   - ids de usuários: no Postgres eles passam a ser **UUIDs** (vínculo com
     `auth.users`); os demais ids (text de 15 caracteres) podem ser
     preservados como estão.
3. Importe na ordem: `tenants` → `roles` → `tenants` (ajuste referências) →
   `users` → `contacts` → `messages`.
4. Usuários: a senha **não** pode ser copiada (hash bcrypt do PocketBase não é
   compatível). Importe os perfis e peça reset de senha, ou recrie os usuários
   em *Authentication → Users* do Supabase.
5. Depois de importar, confirme as políticas de RLS: o SELECT por tenant só
   retorna linhas cujo `tenant_id` corresponda ao usuário autenticado.

## 5. Como o app decide qual backend usar

O único ponto de troca é `src/lib/data/index.ts`:
- `getDataProvider()` devolve o repositório (PocketBase ou Supabase);
- `getBackendProvider()` lê `VITE_BACKEND_PROVIDER`;
- autenticação equivalente em `src/lib/data/supabase-auth.ts`.

As telas (`Contacts`, `Chat`, `ContactForm`) e os hooks (`use-auth`,
`use-realtime`) só falam com `getDataProvider()` — nunca com um cliente
específico.
