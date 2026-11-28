import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { getBackendProvider, getSupabaseClient } from '@/lib/data'

/**
 * Permissões por role, resolvidas a partir do usuário autenticado.
 *
 * No PocketBase, `user.role` é o id da relação; como o auth record já traz a
 * expansão padrão desabilitada, carregamos a role direto da coleção `roles`
 * (regra pública para usuários autenticados: `@request.auth.id != ''`).
 * No Supabase, `fetchCurrentProfile` devolve o perfil sem os booleanos de
 * permissão (public.users), então aplicamos as permissões do contrato atual:
 * administrador (dono da conta/tenant) e gestor têm acesso; vendedor e
 * instalador, não.
 */

interface Permissions {
  canViewCashFlow: boolean
  canManageCashFlow: boolean
  /** Pode mover negócios entre as fases do kanban (administrador e gestor). */
  canManageDeals: boolean
  /** Pode alterar as preferências de módulos do tenant (aba Recursos). */
  canManageModules: boolean
}

const NO_ACCESS: Permissions = {
  canViewCashFlow: false,
  canManageCashFlow: false,
  canManageDeals: false,
  canManageModules: false,
}

// Fallback por nome de role enquanto o Supabase não expõe os booleanos.
const ROLE_NAMES_WITH_ACCESS = ['Super Admin', 'Gestor', 'administrador', 'Administrador']

function permissionsFromRoleRecord(record: any): Permissions {
  return {
    canViewCashFlow: record?.can_view_cash_flow === true,
    canManageCashFlow: record?.can_manage_cash_flow === true,
    canManageDeals: record?.can_manage_deals === true,
    canManageModules: record?.can_manage_modules === true,
  }
}

export function usePermissions(): Permissions & { loading: boolean } {
  const { user } = useAuth()

  // Resolvida por id da role (PocketBase) ou por nome (Supabase).
  const [roleRecord, setRoleRecord] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    if (!user) {
      setRoleRecord(null)
      setLoading(false)
      return
    }

    if (getBackendProvider() === 'api') {
      // O backend próprio já devolve as permissões da role em /api/auth/me.
      const perms = (user as { permissions?: Partial<Permissions> }).permissions
      setRoleRecord({
        can_view_cash_flow: perms?.canViewCashFlow === true,
        can_manage_cash_flow: perms?.canManageCashFlow === true,
        can_manage_deals: perms?.canManageDeals === true,
        can_manage_modules: perms?.canManageModules === true,
      })
      setLoading(false)
      return () => {
        active = false
      }
    }

    if (getBackendProvider() === 'pocketbase' && user.role) {
      pb.collection('roles')
        .getOne(user.role as string)
        .then((record) => {
          if (active) setRoleRecord(record)
        })
        .catch(() => {
          if (active) setRoleRecord(null)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
      return () => {
        active = false
      }
    }

    // Supabase: tenta expandir o papel do perfil; se indisponível, resolve
    // pelo nome (o perfil traz apenas o id da role).
    if (user.role) {
      const client = getSupabaseClient()
      client
        .from('roles')
        .select('id, name')
        .eq('id', user.role)
        .single()
        .then(({ data }) => {
          if (!active) return
          setRoleRecord(
            data
              ? {
                  ...data,
                  can_view_cash_flow: ROLE_NAMES_WITH_ACCESS.includes(data.name),
                  can_manage_deals: ROLE_NAMES_WITH_ACCESS.includes(data.name),
                }
              : null,
          )
          setLoading(false)
        })
      return () => {
        active = false
      }
    }

    setLoading(false)
    return () => {
      active = false
    }
  }, [user?.id, user?.role])

  if (loading) return { ...NO_ACCESS, loading: true }

  const permissions = roleRecord ? permissionsFromRoleRecord(roleRecord) : NO_ACCESS
  return { ...permissions, loading: false }
}
