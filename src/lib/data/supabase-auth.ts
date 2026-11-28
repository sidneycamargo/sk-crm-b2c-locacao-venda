import type { SupabaseClient } from '@supabase/supabase-js'
import type { UserProfile } from './types'

/**
 * Autenticação no provedor Supabase, equivalente ao hook PocketBase
 * (pocketbase/hooks/register.js): login/senha, cadastro com criação de tenant
 * (o primeiro usuário vira Owner do tenant) e reset de senha.
 */

export interface SignUpWithTenantInput {
  companyName: string
  fullName: string
  email: string
  password: string
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function mapProfileError(message: string): Error {
  return new Error(`Conta criada, mas o perfil não foi vinculado: ${message}`)
}

/**
 * Cadastro equivalente ao /backend/v1/register do PocketBase:
 * cria o usuário no Supabase Auth (meta dados com nome e empresa) e chama a
 * RPC `register_with_tenant` (definida em supabase/schema.sql), que cria
 * tenant (slug único), role Owner e o perfil — o primeiro usuário do tenant
 * vira Owner, como no hook atual.
 */
export async function signUpWithTenant(
  client: SupabaseClient,
  data: SignUpWithTenantInput,
): Promise<{ error: Error | null }> {
  const { error } = await client.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        company_name: data.companyName,
        full_name: data.fullName,
      },
    },
  })
  if (error) return { error }

  const { error: rpcError } = await client.rpc('register_with_tenant', {
    p_company_name: data.companyName,
    p_full_name: data.fullName,
    p_slug: slugify(data.companyName),
  })
  if (rpcError) return { error: mapProfileError(rpcError.message) }

  return { error: null }
}

/** Lê o perfil do usuário autenticado (public.users) já com tenant/role. */
export async function fetchCurrentProfile(client: SupabaseClient): Promise<UserProfile | null> {
  const {
    data: { user },
  } = await client.auth.getUser()
  if (!user) return null

  const { data, error } = await client
    .from('users')
    .select('id, email, name, avatar_url, tenant_id, role_id, created_at, updated_at')
    .eq('id', user.id)
    .single()
  if (error || !data) return null

  return {
    id: data.id,
    email: data.email,
    name: data.name ?? '',
    avatar: data.avatar_url ?? undefined,
    tenant: data.tenant_id ?? undefined,
    role: data.role_id ?? undefined,
    created: data.created_at,
    updated: data.updated_at,
  }
}
