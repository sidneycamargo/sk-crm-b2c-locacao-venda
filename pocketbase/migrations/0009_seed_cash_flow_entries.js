migrate(
  (app) => {
    // Seed idempotente: lançamentos de exemplo para o tenant do Super Admin,
    // apenas se ele ainda não tiver nenhum lançamento.
    let tenantId = ''
    try {
      const adminRole = app.findFirstRecordByData('roles', 'name', 'Super Admin')
      tenantId = adminRole.getString('tenant')
    } catch (_) {
      return
    }
    if (!tenantId) return

    const existing = app.findRecordsByFilter(
      'cash_flow_entries',
      `tenant = "${tenantId}"`,
      '',
      1,
      0,
    )
    if (existing.length > 0) return

    const entries = app.findCollectionByNameOrId('cash_flow_entries')
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const seedRows = [
      {
        type: 'entrada',
        description: 'Aluguel recebido - Apto Pinheiros',
        category: 'aluguel_recebido',
        amount: 3200,
        status: 'pago',
        day: 5,
      },
      {
        type: 'entrada',
        description: 'Comissão de venda - Casa Vila Madalena',
        category: 'venda_imovel',
        amount: 18500,
        status: 'pago',
        day: 8,
      },
      {
        type: 'entrada',
        description: 'Sinal de locação - Sala Comercial',
        category: 'sinal_locacao',
        amount: 5500,
        status: 'pendente',
        day: 20,
      },
      {
        type: 'saida',
        description: 'Manutenção preventiva - Galpão Industrial',
        category: 'manutencao',
        amount: 1200,
        status: 'pago',
        day: 10,
      },
      {
        type: 'saida',
        description: 'Comissão de corretores',
        category: 'comissao',
        amount: 4200,
        status: 'pago',
        day: 12,
      },
      {
        type: 'saida',
        description: 'Impostos e taxas',
        category: 'impostos',
        amount: 2100,
        status: 'pendente',
        day: 25,
      },
    ]
    for (const row of seedRows) {
      const rec = new Record(entries)
      rec.set('tenant', tenantId)
      rec.set('type', row.type)
      rec.set('description', row.description)
      rec.set('category', row.category)
      rec.set('amount', row.amount)
      rec.set('status', row.status)
      rec.set('due_date', `${year}-${month}-${String(row.day).padStart(2, '0')} 12:00:00.000Z`)
      app.save(rec)
    }
  },
  (app) => {
    // down: remove apenas os lançamentos seedados (mantém a coleção)
    try {
      const adminRole = app.findFirstRecordByData('roles', 'name', 'Super Admin')
      const tenantId = adminRole.getString('tenant')
      const rows = app.findRecordsByFilter(
        'cash_flow_entries',
        `tenant = "${tenantId}"`,
        '',
        500,
        0,
      )
      for (const row of rows) app.delete(row)
    } catch (_) {}
  },
)
