-- ============================================================================
-- CRM B2C Locação & Venda — Migração PocketBase → Supabase/PostgreSQL
-- ============================================================================
-- Este script recria, em PostgreSQL, as coleções PocketBase do projeto:
-- tenants, users (profiles), roles, contacts e messages.
--
-- Como rodar:
--   psql "$SUPABASE_DB_URL" -f supabase/schema.sql
--   (ou cole o conteúdo no SQL Editor do painel do Supabase)
--
-- O script é idempotente: pode ser executado mais de uma vez sem erro.
--
-- Ids: o PocketBase usa ids alfanuméricos de 15 caracteres. Para preservar os
-- ids na exportação/importação manual, as chaves primárias ficam como `text`.
-- Em um banco novo, os triggers (ver abaixo) geram ids no mesmo formato.
-- ============================================================================

-- Extensões -----------------------------------------------------------------
create extension if not exists "pgcrypto";

-- Enums ---------------------------------------------------------------------
do $$ begin
  create type message_platform as enum ('whatsapp', 'facebook', 'instagram');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type message_direction as enum ('inbound', 'outbound');
exception
  when duplicate_object then null;
end $$;

-- ============================================================================
-- Funções auxiliares
-- ============================================================================

-- Gera ids alfanuméricos de 15 caracteres, mesmo formato do PocketBase,
-- para tabelas criadas sem id explícito.
create or replace function generate_pb_id() returns text as $$
  select substring(
    translate(encode(gen_random_bytes(16), 'base64'), '/+', 'AA') || 'AAAAAAAAAAAAAAA',
    1, 15
  );
$$ language sql volatile;

-- Captura o tenant do usuário autenticado (definido via settings.jwt.claims
-- ou lookup na própria tabela users).
create or replace function current_tenant_id() returns text as $$
  select tenant_id from public.users where id = auth.uid();
$$ language sql stable security definer;

-- Timestamps automáticos (equivalente aos campos autodate do PocketBase).
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================================
-- TENANTS (empresas)
-- ============================================================================
create table if not exists public.tenants (
  id         text primary key default generate_pb_id(),
  name       text not null,
  slug       text not null,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tenants_slug_key unique (slug)
);

drop trigger if exists trg_tenants_updated on public.tenants;
create trigger trg_tenants_updated
  before update on public.tenants
  for each row execute function set_updated_at();

-- ============================================================================
-- ROLES (grupos de permissões por tenant)
-- ============================================================================
create table if not exists public.roles (
  id          text primary key default generate_pb_id(),
  tenant_id   text not null references public.tenants(id) on delete cascade,
  name        text not null,
  permissions jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_roles_tenant on public.roles (tenant_id);

drop trigger if exists trg_roles_updated on public.roles;
create trigger trg_roles_updated
  before update on public.roles
  for each row execute function set_updated_at();

-- ============================================================================
-- USERS / PROFILES
-- ============================================================================
-- No Supabase, a autenticação vive em auth.users (tabela interna do Supabase).
-- Esta tabela pública guarda o perfil e os vínculos de negócio (tenant/role),
-- com id = auth.users.id, sincronizada por trigger no cadastro do usuário.
create table if not exists public.users (
  -- uuid: casar com auth.users/auth.uid() do Supabase
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  name        text,
  avatar_url  text,
  tenant_id   text references public.tenants(id) on delete set null,
  role_id     text references public.roles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists idx_users_email on public.users (lower(email));
create index if not exists idx_users_tenant on public.users (tenant_id);

drop trigger if exists trg_users_updated on public.users;
create trigger trg_users_updated
  before update on public.users
  for each row execute function set_updated_at();

-- Sincroniza public.users com auth.users (on_auth_user_created, abaixo).
create or replace function handle_new_user() returns trigger as $$
begin
  insert into public.users (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================================
-- CONTACTS (contatos / leads / clientes)
-- ============================================================================
create table if not exists public.contacts (
  id         text primary key default generate_pb_id(),
  tenant_id  text not null references public.tenants(id) on delete cascade,
  name       text not null,
  email      text,
  phone      text,
  type       text,
  source     text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contacts_tenant on public.contacts (tenant_id);
create index if not exists idx_contacts_tenant_created on public.contacts (tenant_id, created_at desc);
create index if not exists idx_contacts_tenant_updated on public.contacts (tenant_id, updated_at desc);

drop trigger if exists trg_contacts_updated on public.contacts;
create trigger trg_contacts_updated
  before update on public.contacts
  for each row execute function set_updated_at();

-- ============================================================================
-- MESSAGES (mensagens dos canais)
-- ============================================================================
create table if not exists public.messages (
  id         text primary key default generate_pb_id(),
  tenant_id  text not null references public.tenants(id) on delete cascade,
  contact_id text references public.contacts(id) on delete set null,
  content    text not null,
  platform   message_platform not null default 'whatsapp',
  direction  message_direction not null default 'inbound',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_messages_tenant on public.messages (tenant_id);
create index if not exists idx_messages_contact on public.messages (contact_id);
create index if not exists idx_messages_tenant_created on public.messages (tenant_id, created_at asc);

drop trigger if exists trg_messages_updated on public.messages;
create trigger trg_messages_updated
  before update on public.messages
  for each row execute function set_updated_at();

-- ============================================================================
-- RPC DE CADASTRO (equivalente ao hook /backend/v1/register do PocketBase)
-- ============================================================================
-- Chamada pelo adaptador Supabase após client.auth.signUp(...): cria o tenant
-- (com slug único), a role Owner e vincula o perfil do usuário autenticado —
-- o primeiro usuário do tenant vira Owner. Roda como security definer porque
-- o usuário recém-cadastrado ainda não tem tenant (as políticas de RLS das
-- demais tabelas não permitiriam o insert).
create or replace function public.register_with_tenant(
  p_company_name text,
  p_full_name    text,
  p_slug         text
) returns void as $$
declare
  v_user_id   uuid;
  v_tenant_id text;
  v_role_id   text;
  v_slug      text := nullif(trim(p_slug), '');
  v_base_slug text := coalesce(nullif(trim(p_slug), ''), 'tenant');
  v_counter   int := 1;
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado';
  end if;

  select id into v_user_id from public.users where id = auth.uid();
  if v_user_id is null then
    raise exception 'Perfil do usuário ainda não criado';
  end if;
  if v_user_id.tenant_id is not null then
    return; -- já vinculado: chamada repetida é no-op
  end if;

  if v_slug is null then
    v_slug := v_base_slug;
  end if;
  while exists (select 1 from public.tenants where slug = v_slug) loop
    v_slug := v_base_slug || '-' || v_counter;
    v_counter := v_counter + 1;
  end loop;

  insert into public.tenants (name, slug, active)
  values (p_company_name, v_slug, true)
  returning id into v_tenant_id;

  insert into public.roles (tenant_id, name, permissions)
  values (v_tenant_id, 'Owner', '{"can_manage": true}'::jsonb)
  returning id into v_role_id;

  update public.users
     set tenant_id = v_tenant_id,
         role_id   = v_role_id,
         name      = coalesce(nullif(trim(p_full_name), ''), name)
   where id = auth.uid();
end;
$$ language plpgsql security definer set search_path = public;

-- ============================================================================
-- ROW LEVEL SECURITY — isolamento por tenant
-- ============================================================================
-- Padrão: o usuário só vê/manipula linhas do próprio tenant (via public.users
-- da sessão autenticada). Sem sessão, nenhuma linha é acessível.

alter table public.tenants  enable row level security;
alter table public.roles    enable row level security;
alter table public.users    enable row level security;
alter table public.contacts enable row level security;
alter table public.messages enable row level security;

-- tenants: usuário autenticado vê apenas o próprio tenant
drop policy if exists "tenants_select_own" on public.tenants;
create policy "tenants_select_own" on public.tenants
  for select using (id = current_tenant_id());

drop policy if exists "tenants_update_own" on public.tenants;
create policy "tenants_update_own" on public.tenants
  for update using (id = current_tenant_id());

-- roles: todas as roles do tenant do usuário (necessário para montar select de permissões)
drop policy if exists "roles_tenant_select" on public.roles;
create policy "roles_tenant_select" on public.roles
  for select using (tenant_id = current_tenant_id());

drop policy if exists "roles_tenant_write" on public.roles;
create policy "roles_tenant_write" on public.roles
  for insert with check (tenant_id = current_tenant_id());

drop policy if exists "roles_tenant_update" on public.roles;
create policy "roles_tenant_update" on public.roles
  for update using (tenant_id = current_tenant_id());

drop policy if exists "roles_tenant_delete" on public.roles;
create policy "roles_tenant_delete" on public.roles
  for delete using (tenant_id = current_tenant_id());

-- users: cada usuário gerencia o próprio perfil; lê os outros do mesmo tenant
drop policy if exists "users_select_same_tenant" on public.users;
create policy "users_select_same_tenant" on public.users
  for select using (tenant_id = current_tenant_id() or id = auth.uid());

drop policy if exists "users_update_self" on public.users;
create policy "users_update_self" on public.users
  for update using (id = auth.uid());

drop policy if exists "users_insert_self" on public.users;
create policy "users_insert_self" on public.users
  for insert with check (id = auth.uid());

-- contacts: CRUD restrito ao tenant
drop policy if exists "contacts_tenant_select" on public.contacts;
create policy "contacts_tenant_select" on public.contacts
  for select using (tenant_id = current_tenant_id());

drop policy if exists "contacts_tenant_insert" on public.contacts;
create policy "contacts_tenant_insert" on public.contacts
  for insert with check (tenant_id = current_tenant_id());

drop policy if exists "contacts_tenant_update" on public.contacts;
create policy "contacts_tenant_update" on public.contacts
  for update using (tenant_id = current_tenant_id());

drop policy if exists "contacts_tenant_delete" on public.contacts;
create policy "contacts_tenant_delete" on public.contacts
  for delete using (tenant_id = current_tenant_id());

-- messages: CRUD restrito ao tenant
drop policy if exists "messages_tenant_select" on public.messages;
create policy "messages_tenant_select" on public.messages
  for select using (tenant_id = current_tenant_id());

drop policy if exists "messages_tenant_insert" on public.messages;
create policy "messages_tenant_insert" on public.messages
  for insert with check (tenant_id = current_tenant_id());

drop policy if exists "messages_tenant_update" on public.messages;
create policy "messages_tenant_update" on public.messages
  for update using (tenant_id = current_tenant_id());

drop policy if exists "messages_tenant_delete" on public.messages;
create policy "messages_tenant_delete" on public.messages
  for delete using (tenant_id = current_tenant_id());
