// Coleção `contracts` (relatório de contratos de locação) + seed de exemplo.
// Padrão das demais coleções do CRM: tenant isolado por regra, audit fields
// created_by/updated_by, soft delete (deleted/deleted_by/deleted_at) e
// exclusão física recusada (deleteRule null) — ver pocketbase/hooks/contracts_audit.js.
migrate(
  (app) => {
    const tenantRule = "@request.auth.id != '' && tenant = @request.auth.tenant"
    const listRule = tenantRule + ' && deleted != true'

    // cria só se não existe (idempotente)
    let exists = true
    try {
      app.findCollectionByNameOrId('contracts')
    } catch (_) {
      exists = false
    }
    if (!exists) {
      const collection = new Collection({
        name: 'contracts',
        type: 'base',
        listRule: listRule,
        viewRule: listRule,
        createRule: tenantRule,
        updateRule: tenantRule,
        deleteRule: null,
        fields: [
          {
            name: 'tenant',
            type: 'relation',
            required: true,
            collectionId: app.findCollectionByNameOrId('tenants').id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          { name: 'numero', type: 'number' },
          { name: 'ano', type: 'number' },
          { name: 'situacao', type: 'text', max: 50 },
          {
            name: 'cliente',
            type: 'relation',
            collectionId: app.findCollectionByNameOrId('contacts').id,
            maxSelect: 1,
            cascadeDelete: false,
          },
          { name: 'telefone', type: 'text', max: 40 },
          { name: 'data', type: 'date' },
          { name: 'data_instalacao', type: 'date' },
          { name: 'data_devolucao', type: 'date' },
          { name: 'diarias', type: 'number' },
          { name: 'valor_diaria', type: 'number' },
          { name: 'total', type: 'number' },
          { name: 'recibo', type: 'number' },
          { name: 'numero_recibo', type: 'text', max: 60 },
          { name: 'observacao', type: 'text', max: 2000 },
          { name: 'created_by', type: 'text', max: 30 },
          { name: 'updated_by', type: 'text', max: 30 },
          { name: 'deleted', type: 'bool' },
          { name: 'deleted_by', type: 'text', max: 30 },
          { name: 'deleted_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_contracts_tenant ON contracts (tenant, numero, ano)'],
      })
      app.save(collection)
    }

    // ------- Seed: 10 contratos de exemplo para a lista não nascer vazia -------
    let tenantId = ''
    try {
      const adminRole = app.findFirstRecordByData('roles', 'name', 'Super Admin')
      tenantId = adminRole.getString('tenant')
    } catch (_) {
      return
    }
    if (!tenantId) return

    const existing = app.findRecordsByFilter('contracts', `tenant = "${tenantId}"`, '', 1, 0)
    if (existing.length > 0) return

    // contatos do tenant para vincular como cliente (até 10)
    let contacts = []
    try {
      contacts = app.findRecordsByFilter(
        'contacts',
        `tenant = "${tenantId}" && deleted != true`,
        '-created',
        10,
        0,
      )
    } catch (_) {}

    const col = app.findCollectionByNameOrId('contracts')
    const now = new Date()
    const year = now.getFullYear()
    const pad = (n) => String(n).padStart(2, '0')
    const iso = (d) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 12:00:00.000Z`
    const addDays = (d, n) => new Date(d.getTime() + n * 86400000)

    // [numero, situacao, diarias, valor_diaria, obs, offsetData, offsetInstalacao]
    const seedRows = [
      [242, 'Ok', 13, 43.92, 'RENAULT DUSTER 2012 PAGO 100,00.', 0, 27],
      [241, 'Ok', 11, 51.18, 'JEEP RENEGADE PAGO.', 1, 20],
      [240, 'Ok', 5, 80.4, 'JEEP COMPASS ' + year, 1, 0],
      [239, 'Ok', 11, 59.63, 'TIGGO 8 ' + year + ' - PAGO', 2, 27],
      [238, 'Ok', 6, 85.33, 'FIAT FREEMONT 2012 PAGO 100,00.', 2, 26],
      [237, 'Ok', 10, 52.4, 'FIAT FASTBACK ' + year + ' PAGO 100,00', 2, 23],
      [236, 'Ok', 11, 51.18, 'NISSAN VERSA 2018 PAGO 100,00.', 3, 23],
      [235, 'Ok', 9, 58.0, 'FIAT ARGO 2025 PAGO 100,00.', 3, 31],
      [234, 'Ok', 16, 39.25, 'JEEP RENEGADE 2020 PAGO 100,00.', 4, 35],
      [233, 'Ok', 3, 36.66, 'TIGGO 8 2024', 5, 9],
    ]

    for (let i = 0; i < seedRows.length; i++) {
      const row = seedRows[i]
      const contato = contacts[i % Math.max(contacts.length, 1)]
      const data = addDays(now, -row[5])
      const instalacao = addDays(data, row[6])
      const devolucao = addDays(instalacao, row[2])
      const rec = new Record(col)
      rec.set('tenant', tenantId)
      rec.set('numero', row[0])
      rec.set('ano', year)
      rec.set('situacao', row[1])
      if (contato) {
        rec.set('cliente', contato.id)
        try {
          rec.set('telefone', contato.getString('phone') || '')
        } catch (_) {
          rec.set('telefone', '')
        }
      } else {
        rec.set('telefone', '4399967' + pad(1000 + i).slice(1))
      }
      rec.set('data', iso(data))
      rec.set('data_instalacao', iso(instalacao))
      rec.set('data_devolucao', iso(devolucao))
      rec.set('diarias', row[2])
      rec.set('valor_diaria', row[3])
      rec.set('total', Math.round(row[2] * row[3] * 100) / 100)
      rec.set('observacao', row[4])
      app.save(rec)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('contracts'))
    } catch (_) {}
  },
)
