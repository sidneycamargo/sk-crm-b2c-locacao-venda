// Pipelines e túneis de vendas (Negócios/CRM), isolados por tenant:
//  - deal_pipelines: um pipeline de vendas por linha ("Pipeline padrão", ...);
//  - deal_stages: fases do pipeline, com cor (hex) e tipo
//    (progress = EM ANDAMENTO, success = BEM SUCEDIDO, failure = FALHA).
//
// Semeia o "Pipeline padrão" com as fases da referência (Bitrix24) para cada
// tenant existente. Idempotente: em base vazia é no-op.
migrate(
  (app) => {
    const sameTenant = "@request.auth.id != '' && tenant = @request.auth.tenant"

    const pipelines = new Collection({
      name: 'deal_pipelines',
      type: 'base',
      listRule: sameTenant,
      viewRule: sameTenant,
      createRule: sameTenant,
      updateRule: sameTenant,
      deleteRule: sameTenant,
      fields: [
        {
          name: 'tenant',
          type: 'relation',
          required: true,
          collectionId: app.findCollectionByNameOrId('tenants').id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'name', type: 'text', required: true, max: 255 },
        { name: 'is_default', type: 'bool' },
        { name: 'sort', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_deal_pipelines_tenant ON deal_pipelines (tenant, sort)'],
    })
    app.save(pipelines)

    const stages = new Collection({
      name: 'deal_stages',
      type: 'base',
      listRule: sameTenant,
      viewRule: sameTenant,
      createRule: sameTenant,
      updateRule: sameTenant,
      deleteRule: sameTenant,
      fields: [
        {
          name: 'tenant',
          type: 'relation',
          required: true,
          collectionId: app.findCollectionByNameOrId('tenants').id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'pipeline',
          type: 'relation',
          required: true,
          collectionId: pipelines.id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'name', type: 'text', required: true, max: 255 },
        { name: 'color', type: 'text', max: 7 },
        {
          name: 'kind',
          type: 'select',
          required: true,
          values: ['progress', 'success', 'failure'],
          maxSelect: 1,
        },
        { name: 'sort', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_deal_stages_pipeline ON deal_stages (pipeline, sort)'],
    })
    app.save(stages)

    // Seed: "Pipeline padrão" com as fases da referência, por tenant existente.
    const stageRows = [
      { name: 'Em Desenvolvimento', color: '#2f7de1', kind: 'progress' },
      { name: 'Criar documentos', color: '#45b6f2', kind: 'progress' },
      { name: 'Fatura', color: '#25c4de', kind: 'progress' },
      { name: 'Em andamento', color: '#38dcb8', kind: 'progress' },
      { name: 'Fatura final', color: '#f7a80d', kind: 'progress' },
      { name: 'Negócio ganho', color: '#85c808', kind: 'success' },
      { name: 'Negócio perdido', color: '#ff5752', kind: 'failure' },
      { name: 'Análise perdida', color: '#ff8a80', kind: 'failure' },
    ]

    const tenants = app.findCollectionByNameOrId('tenants')
    const tenantRecords = app.findRecordsByFilter(tenants.id, '', '', 0, 0)
    for (const tenant of tenantRecords) {
      try {
        app.findFirstRecordByFilter(pipelines.id, 'tenant = {:tenant} && is_default = true', {
          tenant: tenant.id,
        })
        continue // já tem pipeline padrão — nada a fazer
      } catch (_) {
        // não encontrado: semeia abaixo
      }

      let pipelineRecord = new Record(pipelines)
      pipelineRecord.set('tenant', tenant.id)
      pipelineRecord.set('name', 'Pipeline padrão')
      pipelineRecord.set('is_default', true)
      pipelineRecord.set('sort', 100)
      app.save(pipelineRecord)

      stageRows.forEach((row, i) => {
        const stage = new Record(stages)
        stage.set('tenant', tenant.id)
        stage.set('pipeline', pipelineRecord.id)
        stage.set('name', row.name)
        stage.set('color', row.color)
        stage.set('kind', row.kind)
        stage.set('sort', (i + 1) * 100)
        app.save(stage)
      })
    }
  },
  (app) => {
    // down: remove as coleções criadas (fases por cascata).
    try {
      app.delete(app.findCollectionByNameOrId('deal_stages'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('deal_pipelines'))
    } catch (_) {}
  },
)
