// Auditoria + exclusão lógica de contatos (pedido do usuário):
//  - contacts: campos created_by/updated_by (quem fez), deleted/deleted_by/deleted_at
//    (soft delete — exclusão lógica, nunca física);
//  - coleção audit_log: quem fez o quê, em qual registro, quando e em qual tenant;
//  - listagem de contatos ignora registros excluídos (deleted != true).
// A limpeza definitiva (purge) é só por endpoint restrito a superusuário
// (pocketbase/hooks/contacts_audit.js) — sem botão no app.
//
// Idempotente: só adiciona campos/coleção que ainda não existem.
migrate(
  (app) => {
    const tenantRule = "@request.auth.id != '' && tenant = @request.auth.tenant"
    const listRule = tenantRule + ' && deleted != true'

    const contacts = app.findCollectionByNameOrId('contacts')
    if (!contacts.fields.getByName('created_by')) {
      contacts.fields.add(new TextField({ name: 'created_by', max: 30 }))
    }
    if (!contacts.fields.getByName('updated_by')) {
      contacts.fields.add(new TextField({ name: 'updated_by', max: 30 }))
    }
    if (!contacts.fields.getByName('deleted')) {
      contacts.fields.add(new BoolField({ name: 'deleted' }))
    }
    if (!contacts.fields.getByName('deleted_by')) {
      contacts.fields.add(new TextField({ name: 'deleted_by', max: 30 }))
    }
    if (!contacts.fields.getByName('deleted_at')) {
      contacts.fields.add(new DateField({ name: 'deleted_at' }))
    }
    // Regras: exclusão lógica some da listagem; sem exclusão física pela API
    // (deleteRule null = só superusuário/purpe endpoint).
    contacts.listRule = listRule
    contacts.viewRule = listRule
    contacts.createRule = tenantRule
    contacts.updateRule = tenantRule
    contacts.deleteRule = null
    app.save(contacts)

    // Coleção de auditoria: criação/alteração/exclusão de registros.
    let audit
    try {
      audit = app.findCollectionByNameOrId('audit_log')
    } catch (_) {
      audit = new Collection({
        name: 'audit_log',
        type: 'base',
        // Escrita só pelos hooks do servidor; leitura por quem tem tenant.
        listRule: tenantRule,
        viewRule: tenantRule,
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
          { name: 'action', type: 'text', required: true, max: 20 }, // create|update|delete|purge
          { name: 'entity', type: 'text', required: true, max: 50 }, // contacts, ...
          { name: 'record_id', type: 'text', max: 30 },
          { name: 'record_label', type: 'text', max: 255 },
          { name: 'user_id', type: 'text', max: 30 },
          { name: 'user_name', type: 'text', max: 255 },
          { name: 'details', type: 'json', maxSize: 100000 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        ],
        indexes: ['CREATE INDEX idx_audit_log_tenant ON audit_log (tenant, created)'],
      })
      app.save(audit)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('audit_log'))
    } catch (_) {}
    const contacts = app.findCollectionByNameOrId('contacts')
    for (const name of ['created_by', 'updated_by', 'deleted', 'deleted_by', 'deleted_at']) {
      if (contacts.fields.getByName(name)) contacts.fields.removeByName(name)
    }
    const rule = "@request.auth.id != '' && tenant = @request.auth.tenant"
    contacts.listRule = rule
    contacts.viewRule = rule
    contacts.createRule = rule
    contacts.updateRule = rule
    contacts.deleteRule = rule
    app.save(contacts)
  },
)
