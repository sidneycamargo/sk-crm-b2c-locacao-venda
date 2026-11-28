// Log de auditoria: um registro por operação (create/update/delete) em
// entidades do CRM. Gravado server-side pelos hooks em pocketbase/hooks/audit.js
// com o usuário autenticado, a ação, a entidade, o id do registro e o tenant.
migrate(
  (app) => {
    let exists = false
    try {
      app.findCollectionByNameOrId('audit_log')
      exists = true
    } catch (_) {
      exists = false
    }
    if (exists) return

    const sameTenant = "@request.auth.id != '' && tenant = @request.auth.tenant"
    const audit = new Collection({
      name: 'audit_log',
      type: 'base',
      // Somente leitura pelo próprio tenant; escrita acontece só via hooks.
      listRule: sameTenant,
      viewRule: sameTenant,
      createRule: null,
      updateRule: null,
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
        {
          name: 'action',
          type: 'select',
          required: true,
          values: ['create', 'update', 'delete'],
          maxSelect: 1,
        },
        { name: 'entity', type: 'text', required: true, max: 64 },
        { name: 'record_id', type: 'text', required: true, max: 32 },
        { name: 'user_id', type: 'text', max: 32 },
        { name: 'user_name', type: 'text', max: 255 },
        { name: 'user_email', type: 'text', max: 255 },
        { name: 'detail', type: 'json', maxSize: 2000000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_audit_log_entity_record ON audit_log (entity, record_id)',
        'CREATE INDEX idx_audit_log_tenant_created ON audit_log (tenant, created)',
      ],
    })
    app.save(audit)
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('audit_log'))
    } catch (_) {}
  },
)
