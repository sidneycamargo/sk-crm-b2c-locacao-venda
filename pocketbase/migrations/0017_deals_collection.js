// Negócios (deals) do kanban, persistidos por fase (deal_stages).
//  - roles.can_manage_deals: quem pode mover negócios entre fases. Marcado
//    para Super Admin/Gestor (administrador e gestor); os demais ficam sem.
//  - deals: a regra de atualização exige can_manage_deals, então mover um
//    negócio é uma alteração de fase restrita também no backend.
// Semeia os 5 negócios de demonstração no "Pipeline padrão" de cada tenant
// que ainda não tem negócios. Idempotente: em base vazia é no-op.
migrate(
  (app) => {
    const sameTenant = "@request.auth.id != '' && tenant = @request.auth.tenant"
    const canManageDeals = sameTenant + ' && @request.auth.role.can_manage_deals = true'

    const roles = app.findCollectionByNameOrId('roles')
    if (!roles.fields.getByName('can_manage_deals')) {
      roles.fields.add(new BoolField({ name: 'can_manage_deals' }))
      app.save(roles)
    }

    const MANAGER_ROLES = ['Super Admin', 'Gestor', 'Administrador', 'administrador']
    for (const role of app.findRecordsByFilter(roles.id, '', '', 0, 0)) {
      const allowed = MANAGER_ROLES.includes(role.getString('name'))
      if (role.getBool('can_manage_deals') !== allowed) {
        role.set('can_manage_deals', allowed)
        app.save(role)
      }
    }

    const pipelines = app.findCollectionByNameOrId('deal_pipelines')
    const stagesCol = app.findCollectionByNameOrId('deal_stages')

    const deals = new Collection({
      name: 'deals',
      type: 'base',
      listRule: sameTenant,
      viewRule: sameTenant,
      createRule: sameTenant,
      updateRule: canManageDeals,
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
          name: 'stage',
          type: 'relation',
          required: true,
          collectionId: stagesCol.id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'title', type: 'text', required: true, max: 255 },
        { name: 'client', type: 'text', max: 255 },
        { name: 'value', type: 'number' },
        {
          name: 'priority',
          type: 'select',
          values: ['high', 'normal', 'low'],
          maxSelect: 1,
        },
        { name: 'date_label', type: 'text', max: 100 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_deals_tenant ON deals (tenant)'],
    })
    app.save(deals)

    // Negócios de demonstração: posição 0..3 mapeia para as fases em ordem.
    const demo = [
      {
        title: 'Compra Apto Pinheiros',
        client: 'Marcos Silva',
        value: 850000,
        priority: 'high',
        date_label: 'Hoje',
        col: 0,
      },
      {
        title: 'Locação Sala Comercial',
        client: 'Tech Solutions LTDA',
        value: 5500,
        priority: 'normal',
        date_label: 'Ontem',
        col: 0,
      },
      {
        title: 'Casa Vila Madalena',
        client: 'Ana Paula',
        value: 1200000,
        priority: 'high',
        date_label: '2 dias atrás',
        col: 1,
      },
      {
        title: 'Galpão Industrial',
        client: 'Logística SP',
        value: 15000,
        priority: 'low',
        date_label: '1 semana',
        col: 2,
      },
      {
        title: 'Cobertura Jardins',
        client: 'Roberto Carlos',
        value: 3500000,
        priority: 'normal',
        date_label: 'Hoje',
        col: 3,
      },
    ]

    const tenants = app.findRecordsByFilter(
      app.findCollectionByNameOrId('tenants').id,
      '',
      '',
      0,
      0,
    )
    for (const tenant of tenants) {
      const existing = app.findRecordsByFilter(deals.id, 'tenant = {:tenant}', '', 1, 0, {
        tenant: tenant.id,
      })
      if (existing.length > 0) continue

      let pipeline
      try {
        pipeline = app.findFirstRecordByFilter(
          pipelines.id,
          'tenant = {:tenant} && is_default = true',
          {
            tenant: tenant.id,
          },
        )
      } catch (_) {
        continue // sem pipeline padrão: nada a semear
      }

      const stages = app.findRecordsByFilter(
        stagesCol.id,
        'pipeline = {:pipeline}',
        'sort,created',
        0,
        0,
        {
          pipeline: pipeline.id,
        },
      )
      if (stages.length === 0) continue

      for (const row of demo) {
        const stage = stages[Math.min(row.col, stages.length - 1)]
        const deal = new Record(deals)
        deal.set('tenant', tenant.id)
        deal.set('stage', stage.id)
        deal.set('title', row.title)
        deal.set('client', row.client)
        deal.set('value', row.value)
        deal.set('priority', row.priority)
        deal.set('date_label', row.date_label)
        app.save(deal)
      }
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('deals'))
    } catch (_) {}
    const roles = app.findCollectionByNameOrId('roles')
    if (roles.fields.getByName('can_manage_deals')) roles.fields.removeByName('can_manage_deals')
    app.save(roles)
  },
)
