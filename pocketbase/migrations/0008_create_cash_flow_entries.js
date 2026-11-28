migrate(
  (app) => {
    const collection = new Collection({
      name: 'cash_flow_entries',
      type: 'base',
      listRule:
        "@request.auth.id != '' && tenant = @request.auth.tenant && @request.auth.role.can_view_cash_flow = true",
      viewRule:
        "@request.auth.id != '' && tenant = @request.auth.tenant && @request.auth.role.can_view_cash_flow = true",
      createRule:
        "@request.auth.id != '' && tenant = @request.auth.tenant && @request.auth.role.can_manage_cash_flow = true",
      updateRule:
        "@request.auth.id != '' && tenant = @request.auth.tenant && @request.auth.role.can_manage_cash_flow = true",
      deleteRule:
        "@request.auth.id != '' && tenant = @request.auth.tenant && @request.auth.role.can_manage_cash_flow = true",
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
          name: 'type',
          type: 'select',
          required: true,
          values: ['entrada', 'saida'],
          maxSelect: 1,
        },
        {
          name: 'description',
          type: 'text',
          required: true,
          max: 255,
        },
        {
          name: 'category',
          type: 'select',
          required: true,
          values: [
            'aluguel_recebido',
            'venda_imovel',
            'sinal_locacao',
            'manutencao',
            'comissao',
            'impostos',
            'despesas_administrativas',
            'outras',
          ],
          maxSelect: 1,
        },
        {
          name: 'amount',
          type: 'number',
          required: false,
          min: 0,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pago', 'pendente'],
          maxSelect: 1,
        },
        {
          name: 'due_date',
          type: 'date',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_cash_flow_entries_tenant_date ON cash_flow_entries (tenant, due_date)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('cash_flow_entries')
    app.delete(collection)
  },
)
