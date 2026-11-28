/**
 * Serviço de Pipelines e Túneis de Vendas (Negócios/CRM).
 *
 * Lê e grava nas coleções deal_pipelines e deal_stages (migração 0016), sempre
 * filtrando/isolando pelo tenant do usuário logado.
 */
import pb from '@/lib/pocketbase/client'

export type StageKind = 'progress' | 'success' | 'failure'

export interface DealPipeline {
  id: string
  tenant: string
  name: string
  is_default: boolean
  sort: number
  created: string
  updated: string
}

export interface DealStage {
  id: string
  tenant: string
  pipeline: string
  name: string
  color: string
  kind: StageKind
  sort: number
  created: string
  updated: string
}

export interface NewDealPipeline {
  tenant: string
  name: string
  is_default?: boolean
  sort?: number
}

export interface NewDealStage {
  tenant: string
  pipeline: string
  name: string
  color: string
  kind: StageKind
  sort?: number
}

export interface PipelineWithStages {
  pipeline: DealPipeline
  stages: DealStage[]
}

/** Lista os pipelines do tenant, ordenados, com suas fases agrupadas. */
export async function listPipelinesWithStages(tenantId: string): Promise<PipelineWithStages[]> {
  const pipelines = await pb
    .collection('deal_pipelines')
    .getFullList<DealPipeline>({ filter: `tenant = "${tenantId}"`, sort: 'sort,created' })

  if (pipelines.length === 0) return []

  const stages = await pb
    .collection('deal_stages')
    .getFullList<DealStage>({ filter: `tenant = "${tenantId}"`, sort: 'sort,created' })

  return pipelines.map((pipeline) => ({
    pipeline,
    stages: stages.filter((s) => s.pipeline === pipeline.id),
  }))
}

/** Fases de um pipeline (para o kanban filtrar as colunas). */
export async function listStagesOfPipeline(pipelineId: string): Promise<DealStage[]> {
  return pb.collection('deal_stages').getFullList<DealStage>({
    filter: `pipeline = "${pipelineId}"`,
    sort: 'sort,created',
  })
}

export async function createPipeline(data: NewDealPipeline): Promise<DealPipeline> {
  return pb.collection('deal_pipelines').create<DealPipeline>(data)
}

export async function renamePipeline(id: string, name: string): Promise<DealPipeline> {
  return pb.collection('deal_pipelines').update<DealPipeline>(id, { name })
}

/** Exclui o pipeline (as fases são removidas por cascadeDelete). */
export async function deletePipeline(id: string): Promise<void> {
  await pb.collection('deal_pipelines').delete(id)
}

export async function createStage(data: NewDealStage): Promise<DealStage> {
  return pb.collection('deal_stages').create<DealStage>(data)
}

export async function updateStage(
  id: string,
  data: Partial<Pick<DealStage, 'name' | 'color' | 'kind' | 'sort'>>,
): Promise<DealStage> {
  return pb.collection('deal_stages').update<DealStage>(id, data)
}

export async function deleteStage(id: string): Promise<void> {
  await pb.collection('deal_stages').delete(id)
}

/** Ordem do próximo estágio de um grupo (último sort do grupo + 100). */
export function nextStageSort(stages: DealStage[], kind: StageKind): number {
  const max = Math.max(-100, ...stages.filter((s) => s.kind === kind).map((s) => s.sort ?? 0))
  return max + 100
}

/** Rótulos dos grupos de fases (como no Bitrix24). */
export const STAGE_KIND_LABELS: Record<StageKind, string> = {
  progress: 'EM ANDAMENTO',
  success: 'BEM SUCEDIDO',
  failure: 'FALHA',
}

/** Paleta rápida para recolorir fases (cores da referência + variações). */
export const STAGE_COLOR_PRESETS = [
  '#2f7de1',
  '#45b6f2',
  '#25c4de',
  '#38dcb8',
  '#85c808',
  '#22c55e',
  '#f7a80d',
  '#ff5752',
  '#ff8a80',
  '#8b5cf6',
]

/** Cor do texto sobre a fase (preto/branco por luminância). */
export function contrastText(hex: string): string {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim())
  if (!m) return '#ffffff'
  const int = parseInt(m[1], 16)
  const lum = (0.299 * ((int >> 16) & 255) + 0.587 * ((int >> 8) & 255) + 0.114 * (int & 255)) / 255
  return lum > 0.6 ? '#1e293b' : '#ffffff'
}
