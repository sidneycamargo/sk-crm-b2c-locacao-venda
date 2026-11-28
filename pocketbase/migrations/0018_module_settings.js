// Preferências de módulos por tenant (aba "Recursos" das Configurações):
// um registro por tenant com os interruptores dos módulos opcionais do CRM.
// Módulos sempre ligados (contatos, negócios, tarefas...) não entram aqui.
//
// Regras: qualquer usuário autenticado do tenant lê (o menu precisa saber o
// que esconder); apenas usuários cuja role tem can_manage_modules = true
// podem criar/alterar (administrador/gestor). Idempotente em base vazia.
migrate(
  (app) => {
    const roles = app.findCollectionByNameOrId('roles')
    if (!roles.fields.getByName('can_manage_modules')) {
      roles.fields.add(new BoolField({ name: 'can_manage_modules' }))
      app.save(roles)
    }

    const sameTenant = "@request.auth.id != '' && tenant = @request.auth.tenant"

    // Somente pode escrever quem tem can_manage_modules na própria role.
    const manageRule =
      "@request.auth.id != '' && tenant = @request.auth.tenant && " +
      '@request.auth.role.can_manage_modules = true'

    const moduleSettings = new Collection({
      name: 'module_settings',
      type: 'base',
      listRule: sameTenant,
      viewRule: sameTenant,
      createRule: manageRule,
      updateRule: manageRule,
      deleteRule: manageRule,
      fields: [
        {
          name: 'tenant',
          type: 'relation',
          required: true,
          collectionId: app.findCollectionByNameOrId('tenants').id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        // Módulos opcionais — padrão false (= desligado); o app aplica os
        // padrões sugeridos quando o registro ainda não existe.
        { name: 'whatsapp_service', type: 'bool' },
        { name: 'ai_service', type: 'bool' },
        { name: 'zerlio_channels', type: 'bool' },
        { name: 'email_module', type: 'bool' },
        { name: 'connected_calendar', type: 'bool' },
        { name: 'voice_calls', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_module_settings_tenant ON module_settings (tenant)'],
    })
    app.save(moduleSettings)
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('module_settings'))
    } catch (_) {}
    try {
      const roles = app.findCollectionByNameOrId('roles')
      if (roles.fields.getByName('can_manage_modules')) {
        roles.fields.removeByName('can_manage_modules')
        app.save(roles)
      }
    } catch (_) {}
  },
)
