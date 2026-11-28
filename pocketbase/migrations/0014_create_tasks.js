// Coleção de tarefas ("Minhas Tarefas"), isolada por tenant como as demais.
// Qualquer usuário autenticado do tenant pode ver e gerenciar as tarefas do
// próprio tenant (tarefas são usadas por vendedor e instalador também).
migrate(
  (app) => {
    const sameTenant = "@request.auth.id != '' && tenant = @request.auth.tenant"

    const collection = new Collection({
      name: 'tasks',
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
          name: 'title',
          type: 'text',
          required: true,
          max: 255,
        },
        {
          name: 'description',
          type: 'text',
          max: 5000,
        },
        {
          name: 'due_date',
          type: 'date',
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['em_andamento', 'concluida'],
          maxSelect: 1,
        },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'responsible',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'project',
          type: 'text',
          max: 255,
        },
        {
          name: 'tags',
          type: 'text',
          max: 500,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_tasks_tenant_status ON tasks (tenant, status)'],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('tasks')
    app.delete(collection)
  },
)
