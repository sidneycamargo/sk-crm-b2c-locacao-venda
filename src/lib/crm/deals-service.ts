/**
 * Negócios (deals) do kanban de Negócios/CRM, na coleção `deals` (migração 0017).
 *
 * Mover um negócio de fase é um update do campo `stage`; a regra da coleção
 * só aceita essa alteração para perfis com can_manage_deals (administrador e
 * gestor), então a restrição vale também no backend.
 */
import pb from '@/lib/pocketbase/client'

export type DealPriority = 'high' | 'normal' | 'low'

export interface Deal {
  id: string
  tenant: string
  stage: string
  title: string
  client: string
  value: number
  priority: DealPriority
  date_label: string
  created: string
  updated: string
}

/** Negócios do tenant do usuário logado. */
export async function listDeals(tenantId: string): Promise<Deal[]> {
  return pb.collection('deals').getFullList<Deal>({
    filter: `tenant = "${tenantId}"`,
    sort: 'created',
  })
}

/** Muda a fase de um negócio e devolve o registro salvo no servidor. */
export async function moveDeal(id: string, stageId: string): Promise<Deal> {
  return pb.collection('deals').update<Deal>(id, { stage: stageId })
}
